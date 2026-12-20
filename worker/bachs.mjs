const encoder=new TextEncoder();
export const checkoutIdPattern=/^chk_[A-Za-z0-9_-]{1,120}$/;
const moneyPattern=/^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/;

export function bachsOrigin(env){
  if(!env.BACHS_WEBHOOK_SECRET) return null;
  const key=env.BACHS_API_KEY;
  if(typeof key!=='string') return null;
  if(/^sk_live_\S+$/.test(key)) return 'https://api.bachs.io';
  if(env.BACHS_ALLOW_SANDBOX==='true'&&/^sk_sandbox_\S+$/.test(key)) return 'https://sandbox-api.bachs.io';
  return null;
}

export function checkoutLink(value){
  if(typeof value!=='string') return false;
  try{
    const url=new URL(value);
    return url.origin==='https://checkout.bachs.io'&&!url.username&&!url.password&&url.pathname.startsWith('/c/')&&url.pathname.length>3;
  }catch{return false;}
}

export function matchesAmount(amount,currency,total){
  const match=typeof amount==='string'&&moneyPattern.exec(amount);
  return currency==='NGN'&&match&&match[1]===String(total)&&Number(match[2]??'0')===0;
}

export async function bachsRequest(env,path,{body,key}={}){
  const headers={Authorization:'Bearer '+env.BACHS_API_KEY,Accept:'application/json'};
  if(body){
    headers['Content-Type']='application/json';
    headers['Idempotency-Key']=key;
  }
  const response=await fetch(bachsOrigin(env)+path,{
    method:body?'POST':'GET',headers,
    body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(12000)
  });
  if(!response.ok) throw new Error('Bachs request failed.');
  return response.json();
}

export async function signedBachsEvent(req,secret){
  const header=req.headers.get('x-bachs-signature-v2')??'';
  if(!secret||header.length>1024) return null;
  const parts=header.split(',').map(part=>part.trim());
  const times=parts.filter(part=>part.startsWith('t='));
  const timestamp=times[0]?.slice(2);
  const signatures=parts.filter(part=>/^v1=[a-f0-9]{64}$/i.test(part));
  if(times.length!==1||!/^\d{10}$/.test(timestamp)||!signatures.length||Math.abs(Date.now()/1000-Number(timestamp))>300) return null;

  const reader=req.body?.getReader();
  if(!reader) return null;
  const prefix=encoder.encode(timestamp+'.');
  const pieces=[prefix];
  let length=prefix.length;
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    length+=value.byteLength;
    if(length>65536){
      await reader.cancel();
      return null;
    }
    pieces.push(value);
  }
  const payload=new Uint8Array(length);
  let offset=0;
  for(const part of pieces){
    payload.set(part,offset);
    offset+=part.byteLength;
  }
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for(const signature of signatures){
    const bytes=Uint8Array.from(signature.slice(3).match(/../g),part=>parseInt(part,16));
    if(await crypto.subtle.verify('HMAC',key,bytes,payload)){
      try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload.subarray(prefix.length)));}catch{return null;}
    }
  }
  return null;
}
