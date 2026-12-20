import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import { listings,products } from '../shop-data.mjs';
import { memoryDatabase,siteSchema } from './preview.mjs';

async function session(secret) {
  const env={DB:memoryDatabase(await siteSchema()),ADMIN_TOKEN:'fixture-admin',BACHS_API_KEY:secret,BACHS_ALLOW_SANDBOX:'true',BACHS_WEBHOOK_SECRET:secret?'fixture-signing-secret':undefined};
  return function call(path,{body,raw,signature,token,method=body?'POST':'GET'}={}) {
    const headers=new Headers();
    if(body) headers.set('content-type','application/json');
    if(token) headers.set('authorization','Bearer '+token);
    if(signature) headers.set('x-bachs-signature-v2',signature);
    return worker.fetch(new Request('https://preview.example'+path,{method,headers,body:raw??(body?JSON.stringify(body):undefined)}),env);
  };
}

const buyer={name:'Checkout fixture',email:'fixture@example.test',phone:'08000000000',location:'Ikeja, Lagos'};
const firstIn=category=>Object.values(listings).find(item=>item.categoryId===category);
const pageFor=item=>'/products/'+encodeURIComponent(item.sku);

test('shows buying details ahead of Add to cart and applies persisted stock changes',async()=>{
  const call=await session();
  for(const item of Object.values(listings)){
    const response=await call(pageFor(item));
    assert.equal(response.status,200,item.sku);
    const markup=await response.text();
    assert.match(markup,/<dt>Stock<\/dt>.*<dt>Warranty<\/dt>.*<dt>Delivery<\/dt>/s);
    if(Object.hasOwn(products,item.sku)) assert(markup.indexOf('<dt>Delivery</dt>')<markup.indexOf('data-add-product'));
    else assert.doesNotMatch(markup,/data-add-product/);
  }
  assert.equal((await call('/products/missing')).status,404);
  const panel=firstIn('panels');
  const body={sku:panel.sku,stock:'unavailable',warranty:'Supplier warranty for this model',delivery:'Ikeja delivery by appointment'};
  assert.equal((await call('/api/admin/catalogue',{method:'PATCH',body})).status,404);
  assert.equal((await call('/api/admin/catalogue',{method:'PATCH',body,token:'fixture-admin'})).status,200);
  const markup=await (await call(pageFor(panel))).text();
  assert.match(markup,/Currently unavailable.*Supplier warranty for this model.*Ikeja delivery by appointment/s);
  assert.doesNotMatch(markup,/data-add-product/);
  const order=await call('/api/shop/orders',{body:{...buyer,token:'a'.repeat(64),cart:[{sku:panel.sku,quantity:1}]}});
  assert.equal(order.status,422);
});

test('initializes and verifies Bachs for all fixed-price categories after staff approval',async t=>{
  const call=await session('sk_sandbox_fixture');
  const transactions=new Map();
  let mismatch=true;
  let failFirst=true;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const endpoint=new URL(url);
    assert.equal(endpoint.origin,'https://sandbox-api.bachs.io');
    assert.equal(options.headers.Authorization,'Bearer sk_sandbox_fixture');
    if(options.method==='POST'){
      assert.equal(endpoint.pathname,'/v1/checkout-sessions');
      const request=JSON.parse(options.body);
      assert.equal(request.pricing.currency,'NGN');
      assert.deepEqual(request.payment_method_types,['NGN_CARD','NGN_BANK_TRANSFER']);
      assert.equal(options.headers['Idempotency-Key'],request.reference);
      assert.equal(request.success_url,'https://preview.example/order?payment=return&order='+request.metadata.order_id);
      assert.equal(request.cancel_url,'https://preview.example/order?payment=cancel&order='+request.metadata.order_id);
      let session=[...transactions.values()].find(x=>x.reference===request.reference);
      if(!session){
        session={reference:request.reference,checkout_id:'chk_fixture'+transactions.size,amount:request.pricing.amount,currency:'NGN'};
        transactions.set(session.checkout_id,session);
      }
      if(failFirst){failFirst=false;throw new Error('Fixture timeout after create');}
      return Response.json({...session,status:'open',checkout_url:'https://checkout.bachs.io/c/'+session.checkout_id},{status:201});
    }
    assert.match(endpoint.pathname,/^\/v1\/checkout-sessions\/chk_/);
    const session=transactions.get(endpoint.pathname.split('/').at(-1));
    return Response.json({...session,status:'completed',payment_status:'succeeded',charge:{status:'succeeded',currency:'NGN',amount_paid:mismatch?'1.00':session.amount}});
  });

  const categories=new Set(Object.values(products).map(item=>item.categoryId));
  let index=0;
  for(const category of categories){
    const item=firstIn(category);
    const token=(++index).toString(16).padStart(64,'0');
    const create=await call('/api/shop/orders',{body:{...buyer,token,cart:[{sku:item.sku,quantity:1}]}});
    assert.equal(create.status,201,category);
    const submitted=await create.json();
    const order='/api/shop/orders/'+submitted.id;
    assert.equal(submitted.paymentAvailable,false,category);
    assert.equal((await call(order+'/payment',{method:'POST',token})).status,409);
    const approved=await call('/api/admin/orders/'+submitted.id,{method:'PATCH',token:'fixture-admin',body:{status:'ready',shipping:4500,note:'Confirmed stock, warranty and delivery.'}});
    assert.equal(approved.status,200,category);
    assert.equal((await (await call(order,{token})).json()).paymentAvailable,true,category);
    if(index===1) assert.equal((await call(order+'/payment',{method:'POST',token})).status,502);
    const started=await call(order+'/payment',{method:'POST',token});
    assert.equal(started.status,200,category);
    assert.equal((await started.json()).url,'https://checkout.bachs.io/c/chk_fixture'+(index-1));
    assert.equal(transactions.size,index,category);
    assert.equal([...transactions.values()].at(-1).amount,(item.price+4500).toFixed(2),category);
    if(mismatch){
      const wrongAmount=await call(order+'/verify',{method:'POST',token});
      assert.equal(wrongAmount.status,409);
      mismatch=false;
    }
    const paid=await call(order+'/verify',{method:'POST',token});
    assert.equal(paid.status,200,category);
    assert.equal((await paid.json()).status,'paid',category);
  }
});

test('only a signed Bachs success for the approved amount marks the order paid',async t=>{
  const {createHmac}=await import('node:crypto');
  const call=await session('sk_sandbox_fixture');
  const item=firstIn('panels');
  const token='b'.repeat(64);
  const submitted=await (await call('/api/shop/orders',{body:{...buyer,token,cart:[{sku:item.sku,quantity:1}]}})).json();
  const order='/api/shop/orders/'+submitted.id;
  const checkoutID='chk_webhook_fixture';
  let reference;
  t.mock.method(globalThis,'fetch',async (_url,options)=>{
    ({reference}=JSON.parse(options.body));
    return Response.json({checkout_id:checkoutID,checkout_url:'https://checkout.bachs.io/c/webhook-fixture',reference},{status:201});
  });
  await call('/api/admin/orders/'+submitted.id,{method:'PATCH',token:'fixture-admin',body:{status:'ready',shipping:0,note:'Confirmed'}});
  assert.equal((await call(order+'/payment',{method:'POST',token})).status,200);
  const deliver=async(overrides={},timeOffset=0,secret='fixture-signing-secret')=>{
    const timestamp=String(Math.floor(Date.now()/1000)+timeOffset);
    const payload=JSON.stringify({
      id:'evt_fixture',type:'collection.succeeded',
      data:{checkout_id:checkoutID,charge_id:'ch_fixture',reference,amount:item.price.toFixed(2),currency:'NGN',status:'SUCCEEDED',...overrides}
    });
    const mac=createHmac('sha256',secret).update(timestamp+'.'+payload).digest('hex');
    return call('/api/shop/bachs/webhook',{method:'POST',raw:payload,signature:'t='+timestamp+',v1='+('1'.repeat(64))+',v1='+mac});
  };
  assert.equal((await deliver({},0,'wrong')).status,400);
  assert.equal((await deliver({},-360)).status,400);
  assert.equal((await deliver({amount:'1.00'})).status,200);
  assert.equal((await deliver({currency:'USD'})).status,200);
  assert.equal((await deliver({reference:'other-order'})).status,200);
  assert.equal((await (await call(order,{token})).json()).status,'ready');
  assert.equal((await deliver()).status,200);
  const paid=await (await call(order,{token})).json();
  assert.equal(paid.status,'paid');
  assert.equal((await deliver()).status,200);
  assert.equal((await (await call(order,{token})).json()).paidAt,paid.paidAt);
});
