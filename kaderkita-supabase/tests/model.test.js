import test from 'node:test';
import assert from 'node:assert/strict';
import {blankState,demoState,transition,bmi,fieldsFor,PROFILES,SERVICE,EDUCATION,FOLLOWUP} from '../public/model.js';
const register=()=>transition(blankState(),{type:'register',profileId:'DEMO-06'});
const measure=(state,id='PG-001')=>transition(state,{type:'advance',id,step:2,data:{bb:56.4,tb:159,sistol:120,diastol:80}});
test('one visit progresses through five stations and cannot be duplicated',()=>{
 let s=register();assert.equal(s.visits[0].step,2);assert.equal(s.visits.length,1);
 assert.throws(()=>transition(s,{type:'register',profileId:'DEMO-06'}),/sudah memiliki/);
 assert.throws(()=>transition(s,{type:'advance',id:'PG-001',step:4,data:{service:SERVICE[0]}}),/berpindah/);
 s=measure(s);assert.equal(s.visits[0].step,3);assert.equal(s.visits[0].data.measure.bb,56.4);assert.equal(bmi(s.visits[0]),'22.3');
 s=transition(s,{type:'advance',id:'PG-001',step:3,data:{checked:true,bb:999}});assert.equal(s.visits[0].data.measure.bb,56.4);
 s=transition(s,{type:'advance',id:'PG-001',step:4,data:{service:SERVICE[0],sugar:110}});
 s=transition(s,{type:'advance',id:'PG-001',step:5,data:{education:EDUCATION[0],follow:FOLLOWUP[2],checked:true}});
 assert.equal(s.visits[0].step,6);assert.equal(s.visits.length,1);assert.equal(s.visits[0].history.length,5);assert.equal(s.visits[0].data.service.sugar,110);
 assert.throws(()=>transition(s,{type:'hold',id:'PG-001',step:6}),/sudah selesai/);
});
test('pending and correction preserve one visit, require review again',()=>{
 let s=measure(register());s=transition(s,{type:'reopen',id:'PG-001'});assert.equal(s.visits[0].step,2);assert.equal(s.visits[0].hold,true);
 s=transition(s,{type:'advance',id:'PG-001',step:2,data:{bb:57,tb:159}});assert.equal(s.visits[0].step,3);assert.equal(s.visits.length,1);assert.equal(s.visits[0].hold,false);assert.equal(s.visits[0].data.measure.bb,57);
 assert.throws(()=>transition(s,{type:'advance',id:'PG-001',step:3,data:{checked:false}}),/Konfirmasi/);
});
test('profile-specific fields and no real identity accepted',()=>{
 assert.throws(()=>transition(blankState(),{type:'register',profileId:'NIK-asli'}),/Pilih/);
 for(const p of PROFILES){
  const s=transition(blankState(),{type:'register',profileId:p.id});
  const sample=Object.fromEntries(fieldsFor(p.group).map(f=>[f.key,f.sample]));
  const n=transition(s,{type:'advance',id:'PG-001',step:2,data:sample});assert.equal(n.visits[0].step,3);
 }
 assert.throws(()=>transition(register(),{type:'advance',id:'PG-001',step:2,data:{bb:'',tb:159}}),/Lengkapi/);
 assert.throws(()=>transition(register(),{type:'advance',id:'PG-001',step:2,data:{bb:56,tb:159,sistol:120}}),/kedua/);
});
test('demo data and reset',()=>{
 const d=demoState();assert.equal(d.visits.length,4);assert.deepEqual(d.visits.map(v=>v.step),[2,3,4,6]);
 const s=transition(d,{type:'reset'});assert.equal(s.visits.length,0);assert.equal(s.version,d.version+1);
});
