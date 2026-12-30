import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../api/session.js';
import http from 'node:http';
test('independent clients share a room, reject stale writes and do not share other rooms',async()=>{
 const db=new Map();const store={async get(k){return structuredClone(db.get(k)||null)},async create(k,v){if(!db.has(k))db.set(k,structuredClone(v))},async compareSet(k,ver,v){if(db.get(k)?.version!==ver)return false;db.set(k,structuredClone(v));return true}};
 const handler=createHandler(store);const srv=http.createServer(handler);
 await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
 try{
  const base='http://127.0.0.1:'+srv.address().port+'/api/session';
  const ra=base+'?room='+'a'.repeat(32), rb=base+'?room='+'b'.repeat(32);
  const a=await (await fetch(ra)).json();const b=await (await fetch(ra)).json();assert.equal(a.state.version,b.state.version);
  const post=(url,expectedVersion,action)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedVersion,action})});
  const ok=await post(ra,a.state.version,{type:'register',profileId:'DEMO-06'});assert.equal(ok.status,200);
  const updated=(await ok.json()).state;const visit=updated.visits.at(-1);assert.equal(visit.step,2);
  const stale=await post(ra,b.state.version,{type:'register',profileId:'DEMO-05'});assert.equal(stale.status,409);
  const read=(await (await fetch(ra)).json()).state;assert.equal(read.visits.at(-1).id,visit.id);
  const advanced=await post(ra,read.version,{type:'advance',id:visit.id,step:2,data:{bb:56.4,tb:159}});assert.equal(advanced.status,200);
  const fromOtherDevice=(await (await fetch(ra)).json()).state.visits.find(v=>v.id===visit.id);assert.equal(fromOtherDevice.step,3);assert.equal(fromOtherDevice.data.measure.bb,56.4);
  assert.equal((await (await fetch(rb)).json()).state.visits.length,4);
  assert.equal((await fetch(base+'?room=bad')).status,400);
 }finally{await new Promise(resolve=>srv.close(resolve))}
});
