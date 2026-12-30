import {demoState,transition} from '../public/model.js';
const TTL=86400;
const prefix='posyandu-demo:v1:';
const roomPattern=/^[a-f0-9]{32}$/;
export function createHandler(store) {
 return async function handler(req,res){
  const reply=(code,body)=>{res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body));};
  const url=new URL(req.url||'/api/session','http://localhost');
  if(req.method==='GET'&&url.searchParams.has('check')){
    if(!store)return reply(200,{enabled:false});
    try{if(store.health)await store.health();return reply(200,{enabled:true});}
    catch{return reply(503,{error:'Supabase belum terhubung. Periksa Project URL, secret key, dan SQL setup pada tutorial.'});}
  }
  if(!store)return reply(503,{error:'Database sesi bersama belum dikonfigurasi.'});
  const room=url.searchParams.get('room');if(!roomPattern.test(room||''))return reply(400,{error:'Tautan sesi tidak valid.'});
  const key=prefix+room;
  try{
    let state=await store.get(key);
    if(!state){
      if(req.method!=='GET')return reply(409,{error:'Sesi belum tersedia. Muat ulang sesi.'});
      await store.create(key,demoState(),TTL);
      state=await store.get(key);
      if(!state)return reply(503,{error:'Sesi belum dapat dibuat. Periksa konfigurasi Supabase.'});
    }
    if(req.method==='GET')return reply(200,{state});
    if(req.method!=='POST')return reply(405,{error:'Metode tidak tersedia.'});
    let body=req.body;
    if(typeof body==='string'){if(body.length>16000)return reply(413,{error:'Permintaan terlalu besar.'});body=JSON.parse(body);}
    if(body===undefined){let raw='';for await(const c of req){raw+=c;if(raw.length>16000)return reply(413,{error:'Permintaan terlalu besar.'})}body=JSON.parse(raw);}
    if(!body||typeof body!=='object'||!Number.isInteger(body.expectedVersion))return reply(400,{error:'Permintaan tidak valid.'});
    if(state.version!==body.expectedVersion)return reply(409,{error:'Catatan berubah di perangkat lain. Muat ulang.'});
    let next;try{next=transition(state,body.action)}catch(e){return reply(400,{error:e.message})}
    if(!await store.compareSet(key,state.version,next,TTL))return reply(409,{error:'Catatan baru saja diubah perangkat lain. Muat ulang.'});
    return reply(200,{state:next});
  }catch(e){return reply(e instanceof SyntaxError?400:503,{error:e instanceof SyntaxError?'Permintaan tidak valid.':'Sesi bersama sedang tidak dapat diakses. Coba kembali.'});}
 }
}
// Only the Vercel server uses the elevated Supabase credential.
// The browser never receives any Supabase key.
export function supabaseStore(url,secret,fetcher=fetch){
 if(!url||!secret)return null;
 const base=url.trim().replace(/\/$/,'')+'/rest/v1/posyandu_demo_sessions';
 const token=secret.trim();
 if(!/^https:\/\//i.test(base)||!token)return null;
 const headers={apikey:token,'Content-Type':'application/json'};
 // Legacy service_role keys are JWTs. New sb_secret_ keys use apikey only.
 if(token.startsWith('eyJ'))headers.Authorization='Bearer '+token;
 async function request(method,filters={},body,preference){
   const endpoint=new URL(base);
   for(const [k,v] of Object.entries(filters))endpoint.searchParams.set(k,String(v));
   const res=await fetcher(endpoint.toString(),{method,headers:{...headers,...(preference?{Prefer:preference}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});
   if(!res.ok)throw new Error('Supabase connection or schema unavailable ('+res.status+')');
   const raw=await res.text();
   return raw?JSON.parse(raw):null;
 }
 const now=()=>new Date().toISOString();
 const expires=ttl=>new Date(Date.now()+ttl*1000).toISOString();
 const row=(k,v,ttl)=>({session_key:k,state:v,version:v.version,expires_at:expires(ttl)});
 return {
   async health(){await request('GET',{select:'version',limit:1});},
   async get(k){
     const rows=await request('GET',{select:'state',session_key:'eq.'+k,expires_at:'gt.'+now(),limit:1});
     return rows?.[0]?.state??null;
   },
   async create(k,v,ttl){
     // Remove only the expired record for this room; never delete an active session.
     await request('DELETE',{session_key:'eq.'+k,expires_at:'lte.'+now()},undefined,'return=minimal');
     await request('POST',{on_conflict:'session_key'},row(k,v,ttl),'resolution=ignore-duplicates,return=minimal');
     return true;
   },
   async compareSet(k,ver,v,ttl){
     // Version filter makes the write atomic; simultaneous stale writes are rejected.
     const rows=await request('PATCH',{select:'version',session_key:'eq.'+k,version:'eq.'+ver,expires_at:'gt.'+now()},{state:v,version:v.version,expires_at:expires(ttl)},'return=representation');
     return Array.isArray(rows)&&rows.length===1;
   }
 };
}
const store=supabaseStore(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY);
export default createHandler(store);
