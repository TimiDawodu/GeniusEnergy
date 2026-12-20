import { bachsOrigin,bachsRequest,checkoutIdPattern,checkoutLink,matchesAmount,signedBachsEvent } from './bachs.mjs';
import { listings,products,orderStates,stockStates } from '../shop-data.mjs';

const tokenFormat=/^[a-f0-9]{64}$/;
const contactEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const transitions={
  submitted:['ready','cancelled'], ready:['submitted','cancelled'],
  paid:['dispatched','completed'],dispatched:['completed'],completed:[],cancelled:[]
};
const textInRange=(value,min,max)=>typeof value==='string'&&value.trim().length>=min&&value.length<=max;
const changes=result=>result.meta?.changes??result.changes;
const orderReference=(id,session)=>'ge-'+id+'-'+session;
const timestamp=()=>new Date().toISOString();

export async function catalogueTerms(db) {
  const {results}=await db.prepare('SELECT sku,stock,warranty,delivery,updated FROM product_terms').all();
  return Object.fromEntries(results.map(({sku,...terms})=>[sku,terms]));
}
function assembleItems(cart) {
  if(!Array.isArray(cart)||cart.length===0||cart.length>40) return null;
  const skus=new Set();
  const items=[];
  for(const item of cart){
    if(!item||typeof item.sku!=='string'||!Object.hasOwn(products,item.sku)||skus.has(item.sku)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>25) return null;
    skus.add(item.sku);
    items.push({...products[item.sku],quantity:item.quantity});
  }
  return {items,subtotal:items.reduce((sum,item)=>sum+item.price*item.quantity,0)};
}
const totalFor=row=>row.subtotal+row.shipping;
const referenceFor=row=>orderReference(row.id,row.payment_session);
const payable=row=>row.status==='ready'&&Number.isInteger(row.shipping);
const checkoutPath=row=>'/v1/checkout-sessions/'+row.bachs_checkout_id;

async function markPaid(db,row){
  const paid=timestamp();
  await db.prepare("UPDATE shop_orders SET status='paid',updated=?,paid_at=? WHERE id=? AND status='ready' AND bachs_checkout_id=?").bind(paid,paid,row.id,row.bachs_checkout_id).run();
  return db.prepare('SELECT * FROM shop_orders WHERE id=?').bind(row.id).first();
}

async function startBachs(req,env,row,{id,send,error}){
  const db=env.DB;
  try{
    if(row.bachs_checkout_id){
      const current=await bachsRequest(env,checkoutPath(row));
      if(current.checkout_id!==row.bachs_checkout_id||current.reference!==referenceFor(row)) throw new Error('Unexpected checkout identity.');
      if(current.status==='open'&&checkoutLink(row.payment_url)) return send(200,{url:row.payment_url});
      const replaceable=['expired','cancelled'].includes(current.status)&&
        current.payment_status!=='processing'&&(!current.charge||['failed','canceled','cancelled'].includes(current.charge.status));
      if(!replaceable) return error(409,'Check this order’s payment status before trying again.');
      const reset=await db.prepare("UPDATE shop_orders SET bachs_checkout_id=NULL,payment_url=NULL,payment_session=NULL,payment_started=NULL,bachs_return_origin=NULL WHERE id=? AND status='ready' AND bachs_checkout_id=?").bind(row.id,row.bachs_checkout_id).run();
      if(!changes(reset)) return error(409,'Reload your order and check its payment status.');
    }else if(row.payment_url){
      return error(409,'Contact Genius Energy to review the existing payment on this order.');
    }
    const origin=new URL(req.url).origin;
    await db.prepare("UPDATE shop_orders SET payment_session=?,payment_started=?,bachs_return_origin=? WHERE id=? AND status='ready' AND payment_session IS NULL").bind(id(),timestamp(),origin,row.id).run();
    row=await db.prepare('SELECT * FROM shop_orders WHERE id=?').bind(row.id).first();
    if(!payable(row)) return error(409,'This order is not ready for payment.');
    if(row.bachs_checkout_id&&checkoutLink(row.payment_url)) return send(200,{url:row.payment_url});
    // Bachs retains successful idempotency responses for 24 hours. Never replay an old uncertain write.
    if(!row.bachs_return_origin||!(Date.now()-Date.parse(row.payment_started)<23*60*60*1000)){
      return error(409,'Contact Genius Energy to check the earlier checkout attempt.');
    }
    const buyer=JSON.parse(row.payload);
    const success=new URL('/order?payment=return',row.bachs_return_origin);
    success.searchParams.set('order',row.id);
    const cancel=new URL(success);
    cancel.searchParams.set('payment','cancel');
    const reference=referenceFor(row);
    const result=await bachsRequest(env,'/v1/checkout-sessions',{
      key:reference,
      body:{
        pricing:{amount:totalFor(row).toFixed(2),currency:'NGN'},
        customer:{email:buyer.email,name:buyer.name},
        payment_method_types:['NGN_CARD','NGN_BANK_TRANSFER'],
        reference,success_url:success.href,cancel_url:cancel.href,metadata:{order_id:row.id}
      }
    });
    if(typeof result.checkout_id!=='string'||!checkoutIdPattern.test(result.checkout_id)||!checkoutLink(result.checkout_url)||result.reference!==reference) throw new Error('Unexpected checkout response.');
    const saved=await db.prepare("UPDATE shop_orders SET bachs_checkout_id=?,payment_url=? WHERE id=? AND status='ready' AND payment_session=? AND (bachs_checkout_id IS NULL OR bachs_checkout_id=?)").bind(result.checkout_id,result.checkout_url,row.id,row.payment_session,result.checkout_id).run();
    if(!changes(saved)) return error(409,'Reload your order and check its payment status.');
    return send(200,{url:result.checkout_url});
  }catch{
    return error(502,'Bachs checkout could not be opened. Try again shortly.');
  }
}

async function verifyBachs(env,row){
  const checkout=await bachsRequest(env,checkoutPath(row));
  const charge=checkout.charge;
  const total=totalFor(row);
  if(checkout.checkout_id!==row.bachs_checkout_id||checkout.reference!==referenceFor(row)||
     checkout.status!=='completed'||checkout.payment_status!=='succeeded'||
     !matchesAmount(checkout.amount,checkout.currency,total)||
     charge?.status!=='succeeded'||!matchesAmount(charge.amount_paid??charge.amount,charge.currency,total)) return null;
  return markPaid(env.DB,row);
}

async function bachsWebhook(req,env,{send,error}){
  if(req.method!=='POST') return error(405,'Method unavailable.');
  if(!bachsOrigin(env)) return error(404,'Online payment is unavailable.');
  const event=await signedBachsEvent(req,env.BACHS_WEBHOOK_SECRET);
  if(!event||typeof event.type!=='string') return error(400,'Invalid Bachs delivery.');
  const data=event.data;
  if(event.type!=='collection.succeeded'||data?.status!=='SUCCEEDED'||!data.charge_id||
     typeof data.checkout_id!=='string'||!checkoutIdPattern.test(data.checkout_id)) return send(200,{received:true});
  const row=await env.DB.prepare('SELECT * FROM shop_orders WHERE bachs_checkout_id=?').bind(data.checkout_id).first();
  if(row&&payable(row)&&data.reference===referenceFor(row)&&matchesAmount(data.amount,data.currency,totalFor(row))) await markPaid(env.DB,row);
  return send(200,{received:true});
}
function summary(row,online) {
  const {items}=JSON.parse(row.payload);
  return {id:row.id,created:row.created,items,subtotal:row.subtotal,shipping:row.shipping,status:row.status,note:row.note,updated:row.updated,paidAt:row.paid_at,paymentAvailable:!!online&&payable(row)&&(!row.payment_url||!!row.bachs_checkout_id),paymentStarted:!!row.bachs_checkout_id};
}
export async function shopApi(req,env,path,{json,send,error,id,secret,sameSecret,isStaff}){
  const db=env.DB;
  const method=req.method;
  const online=Boolean(bachsOrigin(env));
  if(path==='/api/shop/bachs/webhook') return bachsWebhook(req,env,{send,error});
  if(path==='/api/shop/catalogue'&&method==='GET'){
    const terms=await catalogueTerms(db);
    return send(200,{products,terms,onlinePayment:online});
  }
  if(path==='/api/admin/catalogue'){
    if(!await isStaff(req,env)) return error(404,'Unavailable.');
    if(method==='GET') return send(200,{listings,terms:await catalogueTerms(db),states:stockStates});
    if(method==='PATCH'){
      const {sku,stock,warranty,delivery}=await json(req);
      if(typeof sku!=='string'||!Object.hasOwn(listings,sku)||typeof stock!=='string'||!Object.hasOwn(stockStates,stock)||!textInRange(warranty,0,420)||!textInRange(delivery,0,420)) return error(422,'Review the selected product, stock, warranty and delivery.');
      const updated=timestamp();
      await db.prepare('INSERT INTO product_terms(sku,stock,warranty,delivery,updated) VALUES(?,?,?,?,?) ON CONFLICT(sku) DO UPDATE SET stock=excluded.stock,warranty=excluded.warranty,delivery=excluded.delivery,updated=excluded.updated').bind(sku,stock,warranty.trim(),delivery.trim(),updated).run();
      return send(200,{stock,warranty:warranty.trim(),delivery:delivery.trim(),updated});
    }
    return error(405,'Method unavailable.');
  }
  if(path==='/api/shop/orders'&&method==='POST'){
    const {cart,token,name,email,phone,location}=await json(req);
    if(typeof token!=='string'||!tokenFormat.test(token)||!textInRange(name,2,120)||!textInRange(email,3,180)||!contactEmail.test(email)||!textInRange(phone,7,40)||!textInRange(location,2,150)) return error(422,'Check the order contact and delivery details.');
    const assembled=assembleItems(cart);
    if(!assembled) return error(422,'Review the items in your cart.');
    const hash=await secret(token);
    const existing=await db.prepare('SELECT * FROM shop_orders WHERE token_hash=?').bind(hash).first();
    if(existing) return send(200,summary(existing,online));
    const terms=await catalogueTerms(db);
    if(assembled.items.some(({sku})=>terms[sku]?.stock==='unavailable')) return error(422,'Remove any unavailable products from your cart.');
    const orderId=id();
    const payload=JSON.stringify({name:name.trim(),email:email.trim(),phone:phone.trim(),location:location.trim(),items:assembled.items});
    await db.prepare('INSERT OR IGNORE INTO shop_orders(id,created,token_hash,payload,subtotal) VALUES(?,?,?,?,?)').bind(orderId,timestamp(),hash,payload,assembled.subtotal).run();
    const saved=await db.prepare('SELECT * FROM shop_orders WHERE token_hash=?').bind(hash).first();
    if(!saved) return error(503,'We could not save the order. Please retry.');
    return send(saved.id===orderId?201:200,summary(saved,online));
  }
  const match=path.match(/^\/api\/shop\/orders\/([a-f0-9]{18})(?:\/(payment|verify))?$/);
  if(match){
    const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const row=token?await db.prepare('SELECT * FROM shop_orders WHERE id=?').bind(match[1]).first():null;
    if(!row||!sameSecret(await secret(token),row.token_hash)) return error(404,'Open your private order link.');
    if(method==='GET'&&!match[2]) return send(200,summary(row,online));
    if(!online||method!=='POST') return error(404,'Online payment is unavailable.');
    if(match[2]==='payment'&&payable(row)) return startBachs(req,env,row,{id,send,error});
    if(match[2]==='verify'&&['paid','dispatched','completed'].includes(row.status)) return send(200,summary(row,online));
    if(match[2]==='verify'&&payable(row)&&row.bachs_checkout_id){
      try{
        const verified=await verifyBachs(env,row);
        if(!verified) return error(409,'Payment is still unconfirmed. Check again after paying.');
        return send(200,summary(verified,online));
      }catch{return error(502,'Payment verification is temporarily unavailable.');}
    }
    return error(409,'This order is not ready for payment.');
  }
  if(path.startsWith('/api/admin/orders')){
    if(!await isStaff(req,env)) return error(404,'Unavailable.');
    if(path==='/api/admin/orders'&&method==='GET'){
      const {results}=await db.prepare('SELECT * FROM shop_orders ORDER BY created DESC,id DESC LIMIT 100').all();
      return send(200,{orders:results.map(row=>{
        const {items,...buyer}=JSON.parse(row.payload);
        return {...summary(row,online),buyer,paymentLocked:!!row.payment_session,transitions:row.payment_session&&row.status==='ready'?[]:transitions[row.status]};
      }),states:orderStates});
    }
    const target=path.match(/^\/api\/admin\/orders\/([a-f0-9]{18})$/);
    if(target&&method==='PATCH'){
      const {status,note,shipping}=await json(req);
      const row=await db.prepare('SELECT * FROM shop_orders WHERE id=?').bind(target[1]).first();
      if(!row) return error(404,'Order unavailable.');
      const updateShipping=row.status==='submitted'||row.status==='ready';
      if(!transitions[row.status]?.includes(status)||!textInRange(note,0,600)||(status==='ready'&&(!Number.isInteger(shipping)||shipping<0||shipping>10000000))||(row.status==='ready'&&row.payment_session)) return error(422,'Choose an available next stage. Confirm a delivery fee before approving payment.');
      const result=await db.prepare("UPDATE shop_orders SET status=?,note=?,updated=?,shipping=? WHERE id=? AND status=? AND (payment_session IS NULL OR status IN ('paid','dispatched'))").bind(status,note,timestamp(),updateShipping&&status==='ready'?shipping:row.shipping,row.id,row.status).run();
      if(!changes(result)) return error(409,'This order changed. Refresh and review it.');
      return send(200,{status});
    }
  }
  return error(404,'Unavailable.');
}
