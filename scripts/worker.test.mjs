import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import { memoryDatabase,memoryBucket,siteSchema } from './preview.mjs';

const DB=memoryDatabase(await siteSchema());
const env={DB,OWNER_FILES:memoryBucket(),ADMIN_TOKEN:'fixture-token'};
function call(path,{data,token,method=data?'POST':'GET'}={}) {
  const headers=new Headers();
  if(data) headers.set('content-type','application/json');
  if(token) headers.set('authorization','Bearer '+token);
  return worker.fetch(new Request('https://preview.example'+path,{method,headers,body:data?JSON.stringify(data):undefined}),env);
}
test('serves multipage routes, an error page and embedded assets',async()=>{
  for(const path of ['/','/planner','/calculator','/solutions?category=panels','/insights/battery-runtime','/how-it-works','/faq','/contact','/owners']){
    const response=await call(path);
    assert.equal(response.status,200);
    assert.match(await response.text(),/<h1[ >]/);
  }
  assert.equal((await call('/missing')).status,404);
  const image=await call('/assets/hero.webp');
  assert.equal(image.headers.get('content-type'),'image/webp');
  assert.equal(Buffer.from(await image.arrayBuffer()).subarray(0,4).toString(),'RIFF');
});
test('persists quote details and protects staff intake',async()=>{
  const needs={location:'Ikeja, Lagos',budget:400000,backup:4,loads:[{name:'Fan',watts:55,qty:1,hours:6,essential:true,concurrent:true,surge:1.5}]};
  const response=await call('/api/requests',{data:{kind:'quote',name:'Fixture',phone:'',email:'qa@example.com',location:needs.location,message:'Fixture quote',setup:'meco-1',needs}});
  assert.equal(response.status,201);
  const receipt=await response.json();
  assert.equal((await call('/api/admin/requests')).status,404);
  const verified=await call('/api/admin/requests',{token:env.ADMIN_TOKEN});
  assert.equal(verified.status,200);
  const {requests}=await verified.json();
  assert.equal(requests.find(item=>item.id===receipt.id).data.estimate.id,'meco-1');
});
test('enforces report token and records check-ins atomically',async()=>{
  const record={model:'Fixture inverter',installed:'2025-01',location:'Ikeja',capacity:5,price:1500000,scope:'Equipment',load:400,observed:6,charging:'none'};
  const created=await call('/api/reports',{data:record});
  assert.equal(created.status,201);
  const {id,token}=await created.json();
  const route='/api/reports/'+id;
  assert.equal((await call(route)).status,404);
  assert.equal((await call(route,{token:'a'.repeat(64)})).status,404);
  assert.equal((await call(route,{token})).status,200);
  const saved=await call(route+'/sessions',{token,data:{load:350,observed:7,charging:'none',followup:'yes',email:'qa@example.com',note:'Fixture session'}});
  assert.equal(saved.status,201);
  assert.equal((await saved.json()).sessions[0].observed,7);
  const {requests}=await (await call('/api/admin/requests',{token:env.ADMIN_TOKEN})).json();
  assert(requests.some(item=>item.data.reportId===id));
});

test('commercial assessment carries scope and supports private tracked status',async()=>{
  const needs={location:'Kano',budget:1000000000,backup:12,loads:[{name:'Production line',watts:125000,qty:1,hours:12,essential:true,concurrent:true,surge:2}]};
  const quote=await call('/api/requests',{data:{kind:'quote',name:'Commercial fixture',phone:'',email:'qa@example.com',location:'Kano',message:'Fixture assessment',setup:'commercial',needs}});
  assert.equal(quote.status,201);
  const {id,token}=await quote.json();
  assert.equal((await call('/api/requests/'+id)).status,404);
  assert.equal((await call('/api/admin/requests/'+id,{method:'PATCH',token:env.ADMIN_TOKEN,data:{status:'assessment',note:'Confirm equipment footprint.'}})).status,200);
  const progress=await (await call('/api/requests/'+id,{token})).json();
  assert.equal(progress.status,'assessment');
  assert.equal(progress.update_note,'Confirm equipment footprint.');
  assert.equal(progress.token_hash,undefined);
});

test('private warranty and evidence file with staff review',async()=>{
  const record={model:'Fixture inverter',installed:'2025-01',location:'Ikeja',capacity:5,price:1500000,scope:'Equipment',load:400,observed:6,charging:'none'};
  const {id,token}=await (await call('/api/reports',{data:record})).json();
  const route='/api/reports/'+id;
  const warranty={provider:'Fixture supplier',expires:'2030-10-01',notes:'Keep invoice.'};
  assert.equal((await call(route+'/warranty',{token,data:warranty})).status,200);
  assert.deepEqual((await (await call(route,{token})).json()).report.warranty,warranty);
  const pdf=new TextEncoder().encode('%PDF-1.5 fixture');
  const upload=await worker.fetch(new Request('https://preview.example'+route+'/evidence',{
    method:'POST',body:pdf,headers:{Authorization:'Bearer '+token,'Content-Type':'application/pdf','X-Evidence-Kind':'invoice'}
  }),env);
  assert.equal(upload.status,201);
  const file=await upload.json();
  assert.equal((await call(route+'/evidence/'+file.id)).status,404);
  assert.equal((await call('/api/admin/evidence/'+file.id,{method:'PATCH',token:env.ADMIN_TOKEN,data:{status:'reviewed'}})).status,200);
  const download=await call(route+'/evidence/'+file.id,{token});
  assert.equal(download.headers.get('content-disposition'),'attachment; filename="invoice.pdf"');
  assert.deepEqual(new Uint8Array(await download.arrayBuffer()),pdf);
  assert.equal((await (await call(route,{token})).json()).evidence[0].status,'reviewed');
});

test('cart orders use canonical prices, retry safely and stay private',async()=>{
  const catalogue=await (await call('/api/shop/catalogue')).json();
  const product=Object.values(catalogue.products).find(item=>item.name==='itel Power Go Pro');
  const token='c'.repeat(64);
  const data={cart:[{sku:product.sku,quantity:2,price:1}],token,name:'Checkout fixture',email:'qa@example.com',phone:'08000000000',location:'Ikeja, Lagos'};
  const submitted=await call('/api/shop/orders',{data});
  assert.equal(submitted.status,201);
  const order=await submitted.json();
  assert.equal(order.subtotal,318000);
  assert.equal((await call('/api/shop/orders',{data})).status,200);
  assert.equal((await call('/api/shop/orders/'+order.id)).status,404);
  assert.equal((await call('/api/shop/orders/'+order.id,{token})).status,200);
  assert.equal((await call('/api/shop/orders',{data:{...data,cart:[data.cart[0],data.cart[0]]}})).status,422);
  assert.equal((await call('/api/shop/orders',{data:{...data,cart:[{sku:'fake',quantity:1}]}})).status,422);
  const inbox=await call('/api/admin/orders',{token:env.ADMIN_TOKEN});
  assert((await inbox.json()).orders.some(item=>item.id===order.id));
  assert.equal((await call('/api/admin/orders/'+order.id,{method:'PATCH',token:env.ADMIN_TOKEN,data:{status:'paid',shipping:1000,note:''}})).status,422);
  assert.equal((await call('/api/admin/orders/'+order.id,{method:'PATCH',token:env.ADMIN_TOKEN,data:{status:'ready',shipping:2400,note:'Warranty and stock confirmed.'}})).status,200);
  const ready=await (await call('/api/shop/orders/'+order.id,{token})).json();
  assert.equal(ready.shipping,2400);
  assert.equal(ready.paymentAvailable,false);
  assert.equal((await call('/api/shop/orders/'+order.id+'/payment',{method:'POST',token})).status,404);
});
