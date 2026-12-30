import test from 'node:test';
import assert from 'node:assert/strict';
import {supabaseStore,createHandler} from '../api/session.js';
import {demoState,transition} from '../public/model.js';
import http from 'node:http';

// Mock the REST transport to exercise new Supabase adapter without real credentials.
// Models PostgREST filters + conflict handling, not a substitute for live DB testing.
function mockSupabase(){
 const rows=new Map(), seen=[];
 const respond=(json=null,status=200)=>new Response(json===null?null:JSON.stringify(json),{status});
 async function fetcher(url,opts){
   const u=new URL(url), q=u.searchParams, key=q.get('session_key')?.slice(3);
   seen.push({url,method:opts.method,headers:opts.headers,body:opts.body});
   assert.equal(u.pathname,'/rest/v1/posyandu_demo_sessions');
   const obj=key?rows.get(key):undefined;
   if(opts.method==='GET'){
      if(!key)return respond([]);
      return respond(obj&&new Date(obj.expires_at)>new Date(q.get('expires_at').slice(3))?[{state:structuredClone(obj.state)}]:[]);
   }
   if(opts.method==='DELETE'){
      if(obj&&new Date(obj.expires_at)<=new Date(q.get('expires_at').slice(4)))rows.delete(key);
      return respond(null,204);
   }
   if(opts.method==='POST'){
      const body=JSON.parse(opts.body);
      if(!rows.has(body.session_key))rows.set(body.session_key,structuredClone(body));
      return respond(null,201);
   }
   if(opts.method==='PATCH'){
      const body=JSON.parse(opts.body);
      if(!obj||obj.version!==Number(q.get('version').slice(3))||new Date(obj.expires_at)<=new Date(q.get('expires_at').slice(3)))return respond([]);
      rows.set(key,{...obj,...structuredClone(body)});
      return respond([{version:body.version}]);
   }
   throw new Error('Unexpected HTTP request');
 }
 return {rows,seen,fetcher};
}

test('secret key stays on server REST header, missing config disabled, health and expiry handling',async()=>{
  assert.equal(supabaseStore('',null),null);
  const mock=mockSupabase(),store=supabaseStore('https://demo.supabase.co','sb_secret_fake_test',mock.fetcher);
  await store.health();
  const key='posyandu-demo:v1:'+'a'.repeat(32);
  assert.equal(await store.get(key),null);
  const initial=demoState();await store.create(key,initial,86400);
  assert.deepEqual(await store.get(key),initial);
  await store.create(key,{...initial,version:100},86400);
  assert.equal((await store.get(key)).version,initial.version,'active sessions cannot be overwritten');
  const updated=transition(initial,{type:'register',profileId:'DEMO-06'});
  assert.equal(await store.compareSet(key,initial.version,updated,86400),true);
  assert.equal(await store.compareSet(key,initial.version,updated,86400),false);
  assert.deepEqual(await store.get(key),updated);
  mock.rows.get(key).expires_at='2000-01-01T00:00:00.000Z';
  assert.equal(await store.get(key),null);
  await store.create(key,initial,86400);
  assert.deepEqual(await store.get(key),initial);
  assert.ok(mock.seen.every(c=>c.headers.apikey==='sb_secret_fake_test'&&!('Authorization' in c.headers)));
  assert.ok(mock.seen.every(c=>!c.url.includes('sb_secret_fake_test')));
  const legacy=mockSupabase();await supabaseStore('https://demo.supabase.co','eyJtestLegacy',legacy.fetcher).health();
  assert.equal(legacy.seen[0].headers.Authorization,'Bearer eyJtestLegacy');
});

test('API two client handoff using Supabase REST adapter',async()=>{
  const mock=mockSupabase(),store=supabaseStore('https://demo.supabase.co','sb_secret_fake_test',mock.fetcher);
  const server=http.createServer(createHandler(store));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const root='http://127.0.0.1:'+server.address().port+'/api/session';
    assert.deepEqual(await (await fetch(root+'?check=1')).json(),{enabled:true});
    const room=root+'?room='+'c'.repeat(32);
    const initial=(await (await fetch(room)).json()).state;
    const post=(state,action)=>fetch(room,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedVersion:state.version,action})});
    const registration=(await (await post(initial,{type:'register',profileId:'DEMO-06'})).json()).state;
    const id=registration.visits.at(-1).id;
    const other=(await (await fetch(room)).json()).state;
    assert.equal(other.visits.at(-1).id,id);
    const measured=(await (await post(other,{type:'advance',id,step:2,data:{bb:56.4,tb:159}})).json()).state;
    assert.equal(measured.visits.at(-1).step,3);
    assert.equal((await post(other,{type:'register',profileId:'DEMO-05'})).status,409);
    const observed=(await (await fetch(room)).json()).state;
    assert.equal(observed.visits.at(-1).data.measure.bb,56.4);
    assert.equal(observed.visits.at(-1).step,3);
    assert.ok(!JSON.stringify(observed).includes('sb_secret_fake_test'));
  }finally{await new Promise(resolve=>server.close(resolve));}
});

test('invalid database config is reported without exposing secrets',async()=>{
 const store=supabaseStore('https://demo.supabase.co','sb_secret_fake_test',async()=>new Response('unauthorized',{status:401}));
 const server=http.createServer(createHandler(store));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/session?check=1');
  assert.equal(r.status,503);
  const body=await r.json();assert.match(body.error,/Supabase belum terhubung/);assert.ok(!JSON.stringify(body).includes('sb_secret_fake_test'));
 }finally{await new Promise(resolve=>server.close(resolve))}
});
