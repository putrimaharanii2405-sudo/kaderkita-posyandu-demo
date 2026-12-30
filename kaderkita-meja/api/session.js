import {demoState,transition} from '../public/model.js';
const TTL=86400;
const prefix='posyandu-demo:v1:';
const roomPattern=/^[a-f0-9]{32}$/;
export function createHandler(store) {
 return async function handler(req,res){
  const reply=(code,body)=>{res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body));};
  const url=new URL(req.url||'/api/session','http://localhost');
  if(req.method==='GET'&&url.searchParams.has('check'))return reply(200,{enabled:Boolean(store)});
  if(!store)return reply(503,{error:'Database sesi bersama belum dikonfigurasi.'});
  const room=url.searchParams.get('room');if(!roomPattern.test(room||''))return reply(400,{error:'Tautan sesi tidak valid.'});
  const key=prefix+room;
  try{
    let state=await store.get(key);
    if(!state){
      if(req.method!=='GET')return reply(409,{error:'Sesi belum tersedia. Muat ulang sesi.'});
      await store.create(key,demoState(),TTL);
      state=await store.get(key);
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
export function redisStore(url,token){
 if(!url||!token)return null;
 async function cmd(...args){
  const r=await fetch(url.replace(/\/$/,''),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args)});
  if(!r.ok)throw new Error('Storage unavailable');const b=await r.json();if(b.error)throw new Error('Storage unavailable');return b.result;
 }
 const lua="local raw=redis.call('GET',KEYS[1]); if not raw then return 0 end; local state=cjson.decode(raw); if state.version~=tonumber(ARGV[1]) then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1";
 return {async get(k){const r=await cmd('GET',k);return r?JSON.parse(r):null;},async create(k,v,ttl){return await cmd('SET',k,JSON.stringify(v),'NX','EX',ttl)},async compareSet(k,ver,v,ttl){return Number(await cmd('EVAL',lua,1,k,ver,JSON.stringify(v),ttl))===1}};
}
const store=redisStore(process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN);
export default createHandler(store);
