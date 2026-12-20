import { bachsOrigin } from './bachs.mjs';
import { catalogueTerms,shopApi } from './shop.mjs';
import { render } from '../views.mjs';
import { estimate, ownerSummary, systems } from '../public/planner.js';
import assets from 'genius-assets';
import { requestStages, evidenceKinds, evidenceStates, evidenceType, evidenceFilename, uploadLimit } from '../public/after-sales.js';

const mime = {'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webm':'video/webm','.mp4':'video/mp4','.zip':'application/zip'};
const hex = bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const secret = async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
const sameSecret=(a,b)=>{
  if(a.length!==b.length) return false;
  let difference=0;
  for(let i=0;i<a.length;i++) difference|=a.charCodeAt(i)^b.charCodeAt(i);
  return difference===0;
};
const randomHex = size=>hex(crypto.getRandomValues(new Uint8Array(size)));
const id = ()=>randomHex(9);
const now = ()=>new Date().toISOString();
const validNumber = (n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const validString = (s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max;
const kinds = new Set(['general','quote','checkin','support']);
const chargingModes = new Set(['none','solar','grid','both']);
const checkins = new Set(['yes','no']);

const responseHeaders = {
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};
const send = (status,data,type='application/json; charset=utf-8',cache='no-store',head=false) =>
  new Response(head?null:type.startsWith('application/json')&&!(data instanceof Uint8Array)?JSON.stringify(data):data,{
    status,headers:{...responseHeaders,'Content-Type':type,'Cache-Control':cache}
  });
const error = (status,message)=>send(status,{error:message});
class InputError extends Error {
  constructor(message,status=400){super(message);this.status=status;}
}
async function json(req){
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new InputError('Send the form as JSON.',415);
  const reader=req.body?.getReader();
  if(!reader) throw new InputError('The form could not be read.');
  const text=new TextDecoder();
  let size=0,raw='';
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>32000){await reader.cancel();throw new InputError('The form is too large.',413);}
    raw+=text.decode(value,{stream:true});
  }
  raw+=text.decode();
  try {
    const value=JSON.parse(raw);
    if(value&&typeof value==='object'&&!Array.isArray(value)) return value;
  } catch {}
  throw new InputError('The form could not be read.');
}
async function getReport(req,db,reportId) {
  const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!token) return null;
  const row=await db.prepare('SELECT * FROM reports WHERE id=?').bind(reportId).first();
  if(!row||!sameSecret(await secret(token),row.token_hash)) return null;
  return {id:row.id,created:row.created,...JSON.parse(row.payload)};
}
function getAge(month) {
  if(typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return -1;
  const date=new Date();
  const [year,num]=month.split('-').map(Number);
  return year<1990?-1:(date.getUTCFullYear()-year)*12+date.getUTCMonth()+1-num;
}
function validSession(data) {
  return validNumber(data.load,1,10000000)&&validNumber(data.observed,.1,168)&&chargingModes.has(data.charging);
}
async function ownerPayload(db,report,latest=report) {
  const assumptions=ownerSummary({capacity:report.capacity,ageMonths:getAge(report.installed),load:latest.load,observed:latest.observed});
  const sessions=(await db.prepare('SELECT created,payload FROM sessions WHERE report_id=? ORDER BY id DESC LIMIT 60').bind(report.id).all()).results.map(r=>({created:r.created,...JSON.parse(r.payload)}));
  const evidence=(await db.prepare('SELECT id,kind,created,status FROM evidence WHERE report_id=? ORDER BY created DESC LIMIT 20').bind(report.id).all()).results;
  return {report,assumptions,sessions,evidence};
}
async function isStaff(req,env) {
  const signedIn=req.headers.get('oai-authenticated-user-id');
  const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if(signedIn&&email&&env.STAFF_EMAIL&&email===env.STAFF_EMAIL.trim().toLowerCase()) return true;
  const supplied=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  return Boolean(supplied&&env.ADMIN_TOKEN&&sameSecret(await secret(supplied),await secret(env.ADMIN_TOKEN)));
}
async function readUpload(req){
  const reader=req.body?.getReader();
  if(!reader) throw new InputError('Choose a file.');
  const pieces=[];
  let size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>uploadLimit){await reader.cancel();throw new InputError('Files must be 4 MB or less.',413);}
    pieces.push(value);
  }
  const buffer=new Uint8Array(size);
  let offset=0;
  for(const part of pieces){buffer.set(part,offset);offset+=part.byteLength;}
  return buffer;
}
async function evidenceAccess(req,env,match) {
  const [,reportId,fileId]=match;
  const report=await getReport(req,env.DB,reportId);
  if(!report&&!await isStaff(req,env)) return error(404,'File unavailable.');
  if(!env.OWNER_FILES) return error(503,'The private file vault is unavailable.');
  if(req.method==='GET'&&fileId){
    const row=await env.DB.prepare('SELECT * FROM evidence WHERE id=? AND report_id=?').bind(fileId,reportId).first();
    if(!row) return error(404,'File unavailable.');
    const object=await env.OWNER_FILES.get(reportId+'/'+fileId);
    if(!object) return error(404,'File unavailable.');
    return new Response(object.body,{headers:{...responseHeaders,'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="${evidenceFilename(row.kind,row.content_type)}"`,'Cache-Control':'no-store'}});
  }
  if(req.method!=='POST'||fileId||!report) return error(404,'File unavailable.');
  const kind=req.headers.get('x-evidence-kind');
  const type=req.headers.get('content-type');
  if(!Object.hasOwn(evidenceKinds,kind)||!['image/jpeg','image/png','application/pdf'].includes(type)) return error(422,'Choose a file type and upload a JPG, PNG or PDF.');
  const count=await env.DB.prepare('SELECT count(*) AS count FROM evidence WHERE report_id=?').bind(reportId).first();
  if(count.count>=20) return error(422,'This report has reached its 20-file limit.');
  const bytes=await readUpload(req);
  if(!evidenceType(bytes,type)) return error(422,'The contents do not match the selected file type.');
  const file=id();
  const key=reportId+'/'+file;
  await env.OWNER_FILES.put(key,bytes,{httpMetadata:{contentType:type}});
  try{
    const saved=await env.DB.prepare('INSERT INTO evidence (id,report_id,kind,created,content_type) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM evidence WHERE report_id=?) < 20').bind(file,reportId,kind,now(),type,reportId).run();
    if(!(saved.meta?.changes??saved.changes)) throw new InputError('This report has reached its 20-file limit.',422);
  }catch(e){
    await env.OWNER_FILES.delete(key);
    throw e;
  }
  return send(201,{id:file,status:'pending'});
}
async function api(req,env,path){
  const db=env.DB;
  const method=req.method;
  if(['POST','PATCH'].includes(method) && ['cross-site','same-site'].includes(req.headers.get('sec-fetch-site'))) return error(403,'Open the form from Genius Energy to submit it.');
  if(path.startsWith('/api/shop/')||path.startsWith('/api/admin/orders')||path==='/api/admin/catalogue') return shopApi(req,env,path,{json,send,error,id,secret,sameSecret,isStaff});
  if(path==='/api/requests'&&method==='POST'){
    const data=await json(req);
    const {kind,name,email,phone,location,message,setup,needs}=data;
    if(!kinds.has(kind)||!validString(name,1,100)||!validString(email,3,180)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!validString(phone,0,35)||!validString(location,1,100)||!validString(message,1,2000)||!validString(setup,0,35)) return error(422,'Check the required contact details and try again.');
    if(setup&&setup!=='commercial'&&!systems.some(s=>s.id===setup)) return error(422,'Choose a setup from the planner.');
    const calculation=needs?estimate(needs):null;
    if(needs&&(!setup||!calculation)) return error(422,'Review the power plan attached to this request.');
    const requestId=id();
    const token=randomHex(32);
    const payload={kind,name,email,phone,location,message,setup,...(calculation?{needs,estimate:setup==='commercial'?calculation.commercial:calculation.results.find(item=>item.id===setup)}:{})};
    await db.prepare('INSERT INTO requests (id,created,payload,token_hash) VALUES (?,?,?,?)').bind(requestId,now(),JSON.stringify(payload),await secret(token)).run();
    return send(201,{id:requestId,token});
  }
  const tracking=path.match(/^\/api\/requests\/([a-f0-9]{18})$/);
  if(tracking&&method==='GET'){
    const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if(!token) return error(404,'Open your private request link.');
    const row=await db.prepare('SELECT id,created,status,update_note,updated,token_hash FROM requests WHERE id=?').bind(tracking[1]).first();
    if(!row?.token_hash||!sameSecret(await secret(token),row.token_hash)) return error(404,'Open your private request link.');
    const {token_hash,...receipt}=row;
    return send(200,receipt);
  }
  const evidence=path.match(/^\/api\/reports\/([a-f0-9]{18})\/evidence(?:\/([a-f0-9]{18}))?$/);
  if(evidence) return evidenceAccess(req,env,evidence);
  if(path==='/api/reports'&&method==='POST'){
    const data=await json(req);
    const {model,installed,location,capacity,price,scope,load,observed,charging}=data;
    const ageMonths=getAge(installed);
    if(!validString(model,1,150)||ageMonths<0||!validString(location,1,100)||!validNumber(capacity,.1,50000)||(price!==null&&!validNumber(price,0,1000000000))||!validString(scope,0,600)||!validSession(data)) return error(422,'Check the setup details, installation month and runtime.');
    const reportId=id();
    const token=randomHex(32);
    await db.prepare('INSERT INTO reports VALUES (?,?,?,?)').bind(reportId,await secret(token),now(),JSON.stringify({model,installed,location,capacity,price,scope,load,observed,charging})).run();
    return send(201,{id:reportId,token});
  }
  const match=path.match(/^\/api\/reports\/([a-f0-9]{18})(\/sessions|\/warranty)?$/);
  if(match && (method==='GET'||method==='POST'&&match[2])){
    const report=await getReport(req,db,match[1]);
    if(!report) return error(404,'Open your report using its private recovery link.');
    if(method==='POST'&&match[2]==='/warranty'){
      const {provider,expires,notes}=await json(req);
      const validDate=expires===''||typeof expires==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(expires)&&!Number.isNaN(Date.parse(expires))&&new Date(expires).toISOString().slice(0,10)===expires;
      if(!validString(provider,0,140)||!validDate||!validString(notes,0,600)) return error(422,'Check the warranty details and date.');
      const warranty={provider,expires,notes};
      await db.prepare("UPDATE reports SET payload=json_set(payload,'$.warranty',json(?)) WHERE id=?").bind(JSON.stringify(warranty),report.id).run();
      return send(200,{warranty});
    }
    if(method==='POST'){
      const data=await json(req);
      if(!validSession(data)||!checkins.has(data.followup)||!validString(data.note,0,600)||(data.followup==='yes'&&(!validString(data.email,3,180)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)))) return error(422,'Check the runtime and load fields.');
      const {load,observed,charging,followup,note}=data;
      const session={load,observed,charging,followup,note};
      const statements=[db.prepare('INSERT INTO sessions (report_id,created,payload) VALUES (?,?,?)').bind(report.id,now(),JSON.stringify(session))];
      if(followup==='yes') statements.push(db.prepare('INSERT INTO requests (id,created,payload) VALUES (?,?,?)').bind(id(),now(),JSON.stringify({kind:'checkin',reportId:report.id,email:data.email,session})));
      await db.batch(statements);
      return send(201,await ownerPayload(db,report,session));
    }
    const latest=await db.prepare('SELECT payload FROM sessions WHERE report_id=? ORDER BY id DESC LIMIT 1').bind(report.id).first();
    return send(200,await ownerPayload(db,report,latest?JSON.parse(latest.payload):report));
  }
  if(path.startsWith('/api/admin/')){
    if(!await isStaff(req,env)) return error(404,'Unavailable.');
    if(path==='/api/admin/requests'&&method==='GET'){
      const limit=100;
      const before=new URL(req.url).searchParams.get('before')||'9999';
      const {results:rows}=await db.prepare('SELECT id,created,payload,status,update_note,updated FROM requests WHERE created < ? ORDER BY created DESC, id DESC LIMIT ?').bind(before,limit).all();
      return send(200,{requests:rows.map(({payload,...row})=>({...row,data:JSON.parse(payload)})),next:rows.length===limit?rows.at(-1).created:null});
    }
    const requestUpdate=path.match(/^\/api\/admin\/requests\/([a-f0-9]{18})$/);
    if(requestUpdate&&method==='PATCH'){
      const {status,note}=await json(req);
      if(!Object.hasOwn(requestStages,status)||!validString(note,0,600)) return error(422,'Choose a valid request stage.');
      const result=await db.prepare('UPDATE requests SET status=?,update_note=?,updated=? WHERE id=?').bind(status,note,now(),requestUpdate[1]).run();
      if(!(result.meta?.changes??result.changes)) return error(404,'Request unavailable.');
      return send(200,{status,note});
    }
    if(path==='/api/admin/evidence'&&method==='GET'){
      const {results}=await db.prepare('SELECT id,report_id,kind,created,status FROM evidence ORDER BY created DESC LIMIT 100').all();
      return send(200,{evidence:results});
    }
    const review=path.match(/^\/api\/admin\/evidence\/([a-f0-9]{18})$/);
    if(review&&method==='PATCH'){
      const {status}=await json(req);
      if(!Object.hasOwn(evidenceStates,status)) return error(422,'Choose a valid evidence status.');
      const result=await db.prepare('UPDATE evidence SET status=? WHERE id=?').bind(status,review[1]).run();
      if(!(result.meta?.changes??result.changes)) return error(404,'File unavailable.');
      return send(200,{status});
    }
  }
  return error(404,'Unavailable.');
}

function asset(path,head){
  const file=path.slice(1);
  const type=mime[file.slice(file.lastIndexOf('.'))];
  if(!Object.hasOwn(assets,file)||!type) return error(404,'File unavailable.');
  return send(200,head?null:Uint8Array.from(atob(assets[file]),c=>c.charCodeAt(0)),type,'public, max-age=3600',head);
}
export default {
  async fetch(req,env) {
    try {
      const url=new URL(req.url);
      const path=decodeURIComponent(url.pathname).replace(/\/$/,'')||'/';
      if(path.startsWith('/api/')) return await api(req,env,path);
      if(path==='/staff'&&!await isStaff(req,env)) return error(404,'Unavailable.');
      if(!['GET','HEAD'].includes(req.method)) return error(405,'Method unavailable.');
      const head=req.method==='HEAD';
      if(path.startsWith('/assets/')||['/styles.css','/energy.css','/app.js','/planner.js','/solar.js','/after-sales.js','/shop.js','/shop.css'].includes(path)) return asset(path,head);
      if(path==='/favicon.ico') return Response.redirect(new URL('/assets/icon.svg',req.url),302);
      const terms=path==='/solutions'||path.startsWith('/products/')?await catalogueTerms(env.DB):{};
      const page=render(path,url.searchParams,{terms,onlinePayment:Boolean(bachsOrigin(env))});
      return send(page.status,page.html,'text/html; charset=utf-8','no-store',head);
    } catch(e) {
      if(e instanceof InputError) return error(e.status,e.message);
      if(e instanceof URIError) return error(400,'Invalid URL.');
      console.error('Request failed',e);
      return error(500,'The service could not finish the request. Try again.');
    }
  }
};
