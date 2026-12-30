import {STATIONS,PROFILES,EDUCATION,SERVICE,FOLLOWUP,fieldsFor,bmi,profileFor,demoState,blankState,transition} from './model.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:2});
const key='alur-posyandu-demo-v1';
let qp=new URLSearchParams(location.search);
let room=/^[a-f0-9]{32}$/.test(qp.get('room')||'')?qp.get('room'):null;
let view=Number(qp.get('meja')||0);if(!Number.isInteger(view)||view<0||view>5)view=0;
let memoryLocal=null;
let state=blankState(), selected=null, selectedProfile=null, search='',dirty=false,busy=false,remoteError='', toastTimer;
function getLocal(){try{const s=JSON.parse(localStorage.getItem(key));if(s&&Array.isArray(s.visits)&&typeof s.version==='number')return s;}catch{return memoryLocal||demoState();}return memoryLocal||demoState();}
function storeLocal(s){memoryLocal=structuredClone(s);try{localStorage.setItem(key,JSON.stringify(s));}catch{toast('Penyimpanan browser tidak tersedia; data hanya bertahan selama halaman terbuka.');}}
function toast(msg){const e=$('toast');e.textContent=msg;e.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.style.display='none',4200)}
async function api(params={},action=null){
  const url=new URL('/api/session',location.origin);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  const res=await fetch(url,{method:action?'POST':'GET',headers:action?{'Content-Type':'application/json'}:{},body:action?JSON.stringify(action):undefined,cache:'no-store'});
  let body;try{body=await res.json();}catch{throw new Error('Sesi bersama belum tersedia. Gunakan mode lokal atau atur database.');}
  if(!res.ok||body.error){const e=new Error(body.error||'Gagal menghubungi sesi bersama.');e.conflict=res.status===409;throw e;}
  return body;
}
function urlFor(n=0,r=room){const u=new URL(location.href);u.search='';if(r)u.searchParams.set('room',r);if(n)u.searchParams.set('meja',n);u.hash='';return u.toString()}
function statusOf(v){return v.step===6?'Selesai':v.hold?'Tertunda · Meja '+v.step:'Antrean meja '+v.step}
function tag(v){return '<span class="tag '+(v.step===6?'green':v.hold?'amber':'')+'">'+esc(statusOf(v))+'</span>'}
function stepLabel(n){return STATIONS[n-1]?.short||'Selesai'}
function counts(n){return n===1?PROFILES.length-state.visits.length:state.visits.filter(v=>v.step===n).length}
function setView(n,visit=null){if(dirty&&!confirm('Isian belum disimpan. Pindah tampilan dan buang isian?'))return;dirty=false;view=n;selected=visit;selectedProfile=null;search='';history.replaceState(null,'',urlFor(n));render();if(innerWidth<790&&view!==0)$('workspace').scrollIntoView({behavior:'smooth',block:'start'});else if(innerWidth<790)window.scrollTo({top:0,behavior:'smooth'});}
function chooseVisit(id){if(dirty&&!confirm('Isian belum disimpan. Buka catatan lain?'))return;dirty=false;selected=id;renderList();renderDetail();if(innerWidth<790)$('detail')?.scrollIntoView({behavior:'smooth',block:'start'});}
function chooseProfile(id){if(dirty&&!confirm('Isian belum disimpan. Buka sasaran lain?'))return;dirty=false;selectedProfile=id;renderList();renderDetail();if(innerWidth<790)$('detail')?.scrollIntoView({behavior:'smooth',block:'start'});}
function stats(){const total=state.visits.length,done=state.visits.filter(x=>x.step===6).length,hold=state.visits.filter(x=>x.hold).length;
 const a=[['Terdaftar',total,''],['Belum selesai',total-done,''],['Tertunda',hold,''],['Selesai',done,'']];
 $('stats').innerHTML=a.map(([name,note,sub])=>'<article class="stat"><span>'+name+'</span><b>'+note+'</b><small>'+sub+'</small></article>').join('');
}
function render(){
 const active=STATIONS.find(x=>x.n===view);
 document.body.classList.toggle("station-view",view!==0);
 document.querySelectorAll('[data-guide]').forEach(a=>{const u=new URL('panduan.html',location.href);if(room)u.searchParams.set('room',room);if(view)u.searchParams.set('meja',view);u.hash=a.dataset.guide;a.href=u.toString()});
 $('mobile-home').classList.toggle('active',view===0);$('mobile-meja').classList.toggle('active',view!==0);
 $('page-title').textContent=active?'Meja '+view+' · '+active.short:'Ringkasan kegiatan';
 $('page-date').textContent='Posyandu Keluarga Demo  ·  '+new Date(state.date+'T08:00:00+07:00').toLocaleDateString('id-ID',{dateStyle:'long'})+'  ·  '+(room?'Sesi bersama':'Sesi browser');
 const b=$('mode-badge');b.textContent=room?(remoteError?'Koneksi terputus':'Sesi bersama'):'Latihan di perangkat ini';b.className='tag '+(room&&!remoteError?'green':remoteError?'amber':'');
 $('nav').innerHTML=[{n:0,short:'Ringkasan'},...STATIONS].map(x=>'<button class="navbtn '+(x.n===view?'active':'')+'" data-view="'+x.n+'" '+(x.n===view?'aria-current="page"':'')+'><span class="navnum">'+(x.n||'☷')+'</span>'+x.short+'</button>').join('');
 $('flow').innerHTML=STATIONS.map(x=>'<button class="flowbtn '+(x.n===view?'active':'')+'" data-view="'+x.n+'"><span class="number">MEJA '+x.n+'</span><b>'+x.short+'</b><small>'+counts(x.n)+(x.n===1?' belum daftar':' dalam antrean')+'</small></button>').join('');
 document.querySelectorAll('[data-view]').forEach(e=>e.onclick=()=>setView(+e.dataset.view));
 stats();
 if(remoteError){
   $('workspace').className='workspace full';$('workspace').innerHTML='<section class="panel card"><h2>Sesi belum tersambung</h2><p class="muted">'+esc(remoteError)+'</p><div class="actions"><button class="btn" id="retry">Coba lagi</button><button class="btn secondary" id="local-back">Latihan sendiri</button></div></section>';
   $('retry').onclick=initialize;$('local-back').onclick=()=>location.href=urlFor(0,null);return;
 }
 if(view===0){
   $('workspace').className='workspace full';$('workspace').innerHTML='<section class="card panel"><div class="section-head"><div><h2>Daftar kunjungan hari ini</h2><p class="muted">Pilih peserta untuk melanjutkan pelayanan.</p></div><button class="btn" id="register-start">+ Pendaftaran baru</button></div><div id="overview-table"></div><div class="actions"><button class="btn secondary small" id="fresh">Mulai simulasi dari kosong</button><button class="btn secondary small" id="export">Unduh rekap simulasi (CSV)</button></div></section>';
   $('register-start').onclick=()=>setView(1);$('fresh').onclick=()=>{if(confirm('Kosongkan seluruh kunjungan fiktif dalam sesi ini?'))act({type:'reset'},()=>{selected=null;selectedProfile=null;setView(1)})};$('export').onclick=exportCsv; renderOverview();return;
 }
 $('workspace').className='workspace';
 $('workspace').innerHTML='<section class="card panel"><h2>'+(view===1?'Cari peserta':'Antrean meja '+view)+'</h2><p class="muted">'+(view===1?'Cari nama atau kode peserta.':'Pilih peserta yang sedang menunggu.')+'</p><input id="query" type="search" class="search" placeholder="'+(view===1?'Cari nama atau kode…':'Cari nama atau kode…')+'" aria-label="Cari peserta" value="'+esc(search)+'"><div id="list" class="list"></div></section><section class="card panel" id="detail"></section>';
 $('query').oninput=e=>{search=e.target.value;renderList()};
 if(view!==1&&!state.visits.some(v=>v.id===selected&&v.step===view))selected=state.visits.find(v=>v.step===view)?.id||null;
 if(view===1&&!PROFILES.some(p=>p.id===selectedProfile))selectedProfile=null;
 renderList();renderDetail();
}
function renderOverview(){
 const el=$('overview-table');
 if(!state.visits.length){el.innerHTML='<p class="empty">Belum ada kunjungan. Mulai dari meja 1 untuk melihat perpindahan catatan antarmeja.</p>';return;}
 el.innerHTML='<div class="tablewrap"><table><thead><tr><th>Kode</th><th>Sasaran</th><th>Kelompok</th><th>Progres</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>'+state.visits.map(v=>{const p=profileFor(v);return '<tr><td data-label="Kode">'+esc(v.id)+'</td><td data-label="Sasaran">'+esc(p.name)+'</td><td data-label="Kelompok">'+esc(p.group)+'</td><td data-label="Progres">'+Math.min(v.step-1,5)+'/5 meja</td><td data-label="Status">'+tag(v)+'</td><td data-label="Tindakan"><button class="btn secondary small" data-open="'+v.id+'">'+(v.step===6?'Lihat ringkasan':'Buka meja '+v.step)+'</button></td></tr>'}).join('')+'</tbody></table></div>';
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const v=state.visits.find(x=>x.id===b.dataset.open);if(v.step===6)completedDialog(v);else setView(v.step,v.id)});
}
function renderList(){
 const q=search.trim().toLowerCase();const matches=(s)=>s.toLowerCase().includes(q);
 let rows=[];
 if(view===1)rows=PROFILES.filter(p=>matches([p.id,p.name,p.group,p.area,state.visits.find(v=>v.profileId===p.id)?.id??''].join(' '))).map(p=>{const v=state.visits.find(x=>x.profileId===p.id);return {p,v,id:p.id,sel:selectedProfile===p.id}});
 else rows=state.visits.filter(v=>v.step===view).map(v=>({v,p:profileFor(v),id:v.id,sel:selected===v.id})).filter(x=>matches([x.p.name,x.p.group,x.v.id,x.p.id].join(' ')));
 $('list').innerHTML=rows.length?rows.map(({p,v,id,sel})=>'<button class="person '+(sel?'selected':'')+'" data-pick="'+id+'"><div class="personhead"><div class="avatar">'+p.id.slice(-2)+'</div><div><strong>'+esc(p.name)+'</strong><p>'+esc(p.group)+' · '+esc(v?v.id:p.id)+'</p></div></div>'+(v?tag(v):'<span class="tag">Belum terdaftar</span>')+'</button>').join(''):'<div class="empty">'+(q?'Tidak ada hasil pencarian.':'Belum ada peserta. Data akan muncul setelah meja sebelumnya selesai.')+'</div>';
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>view===1?chooseProfile(b.dataset.pick):chooseVisit(b.dataset.pick));
}
function profileCard(p,v){return '<div class="profile-card"><div class="who"><div class="avatar">'+p.id.slice(-2)+'</div><div><strong>'+esc(p.name)+'</strong><p class="muted">'+esc(p.group)+' · '+esc(p.age)+' · '+esc(p.area)+'</p></div></div><div><b>'+esc(v?v.id:p.id)+'</b><p class="muted">'+esc(p.id)+'</p></div></div>'}
function progress(v){return '<div class="progress" aria-label="'+(v.step-1)+' dari 5 meja selesai">'+STATIONS.map(x=>'<div class="'+(x.n<v.step?'done':x.n===v.step?'current':'')+'" title="Meja '+x.n+'"></div>').join('')+'</div>'}
function readout(v){const p=profileFor(v);if(!v.data.measure)return '<p class="muted">Hasil pengukuran belum tercatat.</p>';
 const rows=fieldsFor(p.group).filter(f=>v.data.measure[f.key]!==undefined).map(f=>[f.label,fmt(v.data.measure[f.key])+' '+f.unit]);if(bmi(v))rows.push(['IMT (hasil hitung ilustratif)',bmi(v).replace('.',',')+' kg/m²']);return '<div class="readout">'+rows.map(([k,val])=>'<div class="readrow"><span>'+esc(k)+'</span><strong>'+esc(val)+'</strong></div>').join('')+'</div>'}
function historyBlock(v){return '<details class="history"><summary>Riwayat pencatatan ('+v.history.length+')</summary><ul>'+v.history.map(x=>'<li>Meja '+x.stage+' · '+esc(x.event)+' · '+new Date(x.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+'</li>').join('')+'</ul></details>'}
const optionList=(arr)=>'<option value="">Pilih…</option>'+arr.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
function nextLabel(n){return n===5?'Selesaikan kunjungan':'Simpan & lanjut ke Meja '+(n+1)}
function renderDetail(){
 const d=$('detail');if(!d)return;
 if(view===1){
  const p=PROFILES.find(x=>x.id===selectedProfile);
  if(!p){d.innerHTML='<div class="empty">Pilih peserta dari daftar.</div>';return;}
  const v=state.visits.find(x=>x.profileId===p.id);
  d.innerHTML='<h2>Konfirmasi identitas</h2><p class="muted">Periksa nama dan identitas peserta.</p><div style="height:13px"></div>'+profileCard(p,v)+(v?'<div class="notice">Peserta sudah terdaftar. Lanjutkan catatan yang ada.</div><button class="btn" id="existing">'+(v.step===6?'Lihat kunjungan selesai':'Buka meja '+v.step)+'</button>':'<form id="form"><label class="check"><input type="checkbox" name="confirmed" required><span>Identitas peserta sudah benar.</span></label><button class="btn" type="submit">Daftar & lanjut ke Meja 2</button><p id="err" class="error" role="alert"></p></form>');
  if(v){$('existing').onclick=()=>v.step===6?completedDialog(v):setView(v.step,v.id)}
  else bindForm(()=>({type:'register',profileId:p.id}),()=>{const newV=state.visits.find(v=>v.profileId===p.id);setView(2,newV.id)});
  return;
 }
 const v=state.visits.find(x=>x.id===selected&&x.step===view);
 if(!v){d.innerHTML='<div class="empty">Belum ada peserta di meja ini.</div>';return;}
 const p=profileFor(v), station=STATIONS[view-1];
 let content='';
 if(view===2){
   const inputs=fieldsFor(p.group).map(f=>'<div><label class="label" for="'+f.key+'">'+esc(f.label)+'</label><div class="control"><input type="number" id="'+f.key+'" name="'+f.key+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+esc(v.data.measure?.[f.key]??'')+'" '+(f.optional?'':'required')+' placeholder="—"><span class="unit">'+esc(f.unit)+'</span></div></div>').join('');
   content='<p class="muted">Isi hasil pengukuran. Meja 3 menerima data ini otomatis.</p><div class="fieldgrid">'+inputs+'</div><button id="fill" type="button" class="btn secondary small">Isi data contoh</button>';
 }else if(view===3){
   content='<div class="notice">Data dari Meja 2. Tidak perlu mengetik ulang.</div>'+readout(v)+'<p class="mini">Demo memeriksa catatan, bukan plotting KMS atau penilaian klinis. IMT hanya contoh hitung.</p><label class="check"><input type="checkbox" name="checked" required><span>Saya sudah memeriksa identitas dan hasil.</span></label>';
 }else if(view===4){
   content='<details><summary class="muted">Lihat hasil pengukuran</summary>'+readout(v)+'</details><div class="fieldgrid"><div class="wide"><label class="label" for="service">Status pelayanan kesehatan</label><select class="select" id="service" name="service" required>'+optionList(SERVICE)+'</select></div>'+(['Dewasa','Lansia','Anak & remaja'].includes(p.group)?'<div class="wide" id="sugar-wrap" hidden><label class="label" for="sugar">Gula darah (opsional, bila dilakukan)</label><div class="control"><input type="number" id="sugar" name="sugar" min="10" max="800" step="1" placeholder="Contoh 110"><span class="unit">mg/dL</span></div></div>':'')+'</div><p class="mini">Demo hanya mencatat contoh status. Keputusan klinis tetap oleh tenaga kesehatan.</p>';
 }else{
   content='<details><summary class="muted">Lihat hasil pengukuran</summary>'+readout(v)+'</details><div class="readout"><div class="readrow"><span>Pemeriksaan Meja 3</span><strong>Sudah diperiksa</strong></div><div class="readrow"><span>Pelayanan Meja 4</span><strong>'+esc(v.data.service?.service||'-')+'</strong></div>'+(v.data.service?.sugar!=null?'<div class="readrow"><span>Gula darah (contoh)</span><strong>'+fmt(v.data.service.sugar)+' mg/dL</strong></div>':'')+'</div><div class="fieldgrid"><div class="wide"><label class="label" for="education">Topik penyuluhan</label><select class="select" id="education" name="education" required>'+optionList(EDUCATION)+'</select></div><div class="wide"><label class="label" for="follow">Rencana tindak lanjut</label><select class="select" id="follow" name="follow" required>'+optionList(FOLLOWUP)+'</select></div></div><label class="check"><input type="checkbox" name="checked" required><span>Semua data sudah diperiksa.</span></label>';
 }
 d.innerHTML='<h2>'+esc(station.title)+'</h2><p class="muted">'+esc(station.desc)+'</p><div style="height:13px"></div>'+profileCard(p,v)+progress(v)+(v.hold?'<span class="tag amber">Tertunda · perlu diselesaikan</span>':'')+'<form id="form">'+content+'<div class="actions"><button class="btn primary" type="submit">'+nextLabel(view)+'</button><button type="button" id="hold" class="btn warn">Tandai tertunda</button>'+(view===3?'<button type="button" id="reopen" class="btn secondary">Kembalikan ke meja 2</button>':'')+'</div><p id="err" class="error" role="alert"></p></form>'+historyBlock(v);
 bindForm(form=>{const data=Object.fromEntries(new FormData(form));if(view===3||view===5)data.checked=form.elements.checked.checked;return {type:'advance',id:v.id,step:view,data}},()=>{const target=state.visits.find(x=>x.id===v.id);if(target.step===6){setView(0);completedDialog(target)}else{toast(v.id+' selesai di meja '+(target.step-1)+'. Tersedia di antrean meja '+target.step+'.');setView(target.step,target.id)}});
 $('hold').onclick=()=>{if(dirty&&!confirm('Tandai tertunda? Isian yang belum disimpan belum menjadi catatan.'))return;act({type:'hold',id:v.id,step:view},()=>{dirty=false;render();toast('Kunjungan ditandai tertunda.')})};
 if($('reopen'))$('reopen').onclick=()=>{if(confirm('Kembalikan pengukuran untuk diperiksa ulang?'))act({type:'reopen',id:v.id},()=>{setView(2,v.id);toast('Catatan dikembalikan ke meja 2.')})};
 if($('fill'))$('fill').onclick=()=>{for(const f of fieldsFor(p.group))$(f.key).value=f.sample;dirty=true;};
 if($('service')&&$('sugar-wrap'))$('service').onchange=()=>{$('sugar-wrap').hidden=$('service').value!==SERVICE[0];if($('sugar-wrap').hidden)$('sugar').value='';};
}
function bindForm(make,after){const form=$('form');form.addEventListener('input',()=>dirty=true);form.addEventListener('change',()=>dirty=true);form.onsubmit=e=>{e.preventDefault();if(busy)return;if(view===1&&!form.elements.confirmed.checked)return;act(make(form),after)}}
async function act(action,after){
 if(busy)return;busy=true;const err=$('err');if(err)err.textContent='';
 const submit=$('form')?.querySelector('button[type=submit]');if(submit)submit.disabled=true;
 try{
   if(room){const r=await api({room},{expectedVersion:state.version,action});state=r.state;}
   else {const current=getLocal();if(current.version!==state.version){state=current;throw new Error('Data berubah di tab lain. Muat ulang tampilan dan coba lagi.');}state=transition(state,action);storeLocal(state);}
   dirty=false;
   if(after)after();else render();
 }catch(e){if(err&&err.isConnected)err.textContent=e.message;else toast(e.message);if(e.conflict){dirty=false;await poll(true);toast('Catatan diperbarui oleh perangkat lain. Periksa kembali.');}}
 finally{busy=false;if(submit&&submit.isConnected)submit.disabled=false;}
}
function completedDialog(v){
 const p=profileFor(v);
 $('dialog-title').textContent='Ringkasan kunjungan '+v.id;
 $('dialog-body').innerHTML=profileCard(p,v)+tag(v)+progress(v)+readout(v)+'<div class="readout"><div class="readrow"><span>Pelayanan kesehatan</span><strong>'+esc(v.data.service?.service)+'</strong></div><div class="readrow"><span>Penyuluhan</span><strong>'+esc(v.data.education?.education)+'</strong></div><div class="readrow"><span>Tindak lanjut</span><strong>'+esc(v.data.education?.follow)+'</strong></div></div><p class="mini">Kunjungan latihan selesai. Belum dikirim ke sistem pelaporan resmi.</p>'+historyBlock(v);
 $('session-dialog').showModal();
}
function exportCsv(){
 const rows=[['Kode kunjungan','Sasaran fiktif','Kelompok','Meja selesai','Status','Tanggal sesi']];
 for(const v of state.visits)rows.push([v.id,profileFor(v).name,profileFor(v).group,v.step-1,statusOf(v),state.date]);
 const csv=rows.map(row=>row.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='rekap-simulasi-posyandu.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Rekap simulasi disiapkan.');
}
// Demonstration only: local receiving inbox, never calls an external health system.
const helpTopics={
 'Data tidak muncul':'Pastikan perangkat memakai sesi yang sama. Periksa status simpan dan muat ulang jika tidak ada isian yang belum tersimpan.',
 'Koneksi internet':'Periksa jaringan. Jangan mengisi ulang sebelum mengecek catatan yang sudah tersimpan. Pada pelayanan nyata, gunakan catatan cadangan yang disepakati.',
 'Identitas atau hasil salah':'Jangan menebak identitas. Pada Meja 3, kembalikan ke Meja 2 bila perlu. Koreksi di luar kewenangan harus dirujuk.',
 'Aplikasi sulit digunakan':'Minta pendamping membantu mengikuti petunjuk dan SOP. Catat kendala untuk evaluasi.',
 'Rekap atau pelaporan':'Periksa data lengkap dan tertunda. Konfirmasi format serta penerima kepada petugas berwenang.'
};
function helpDialog(){
 $('dialog-title').textContent='Pusat bantuan kader';
 $('dialog-body').innerHTML='<div class="notice"><strong>Simulasi pusat bantuan.</strong> Tidak terhubung ke petugas atau nomor layanan sungguhan.</div><p class="muted">Pilih kendala yang Ibu alami. Jangan memasukkan informasi warga.</p><form id="help-form"><label class="label" for="help-topic">Jenis kendala</label><select class="select" id="help-topic" required>'+optionList(Object.keys(helpTopics))+'</select><button class="btn" type="submit">Buat tiket contoh</button></form><div id="help-result" aria-live="polite"></div>';
 $('session-dialog').showModal();
 $('help-form').onsubmit=e=>{e.preventDefault();const topic=$('help-topic').value;if(!helpTopics[topic])return;const code='BNT-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(16).slice(0,6).toUpperCase();$('help-result').innerHTML='<div class="demo-feedback"><h3>Tiket contoh '+code+'</h3><p><strong>'+esc(topic)+'</strong></p><p>'+esc(helpTopics[topic])+'</p><p class="mini">Status: contoh dicatat pada layar ini, belum terkirim. Pada penerapan nyata, hubungi pendamping atau petugas yang ditetapkan dalam SOP.</p></div>';};
}
let inboxMemory={};
async function integrationScope(){
 let id=room;
 if(!id){try{id=localStorage.getItem('alur-posyandu-integration-id');if(!id){id=crypto.randomUUID();localStorage.setItem('alur-posyandu-integration-id',id)}}catch{id='local-browser-demo'}}
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('prototype-transfer:'+id));
 return Array.from(new Uint8Array(bytes)).map(n=>n.toString(16).padStart(2,'0')).join('').slice(0,24);
}
function integrationRows(scope){
 return state.visits.filter(v=>v.step===6&&!v.hold).map(v=>{const p=profileFor(v),m=v.data.measure||{},a=v.data.service||{},e=v.data.education||{};return {
  id:'DEMO-'+scope+'-'+state.date+'-'+p.id,visit:v.id,profile:p.id,group:p.group,date:state.date,
  bb:m.bb??'',tb:m.tb??'',lk:m.lk??'',lila:m.lila??'',sistol:m.sistol??'',diastol:m.diastol??'',lp:m.lp??'',service:a.service??'',sugar:a.sugar??'',education:e.education??'',follow:e.follow??''
 }});
}
function readInbox(k){try{const a=JSON.parse(localStorage.getItem(k));if(a&&typeof a==='object'&&!Array.isArray(a))return a}catch{}return inboxMemory[k]||{}}
function writeInbox(k,a){inboxMemory[k]=a;try{localStorage.setItem(k,JSON.stringify(a));return true}catch{return false}}
function mergeInbox(previous,rows){
 const out={...previous};let added=0,updated=0,same=0;
 for(const r of rows){if(!Object.hasOwn(out,r.id))added++;else if(JSON.stringify(out[r.id])===JSON.stringify(r))same++;else updated++;out[r.id]=r}
 return {out,added,updated,same};
}
function inboxCsv(rows){
 const cols=['id','visit','profile','group','date','bb','tb','lk','lila','sistol','diastol','lp','service','sugar','education','follow'];
 const labels=['ID pertukaran demo','Kode kunjungan','Kode sasaran fiktif','Kelompok','Tanggal','BB kg','TB cm','LK cm','LiLA cm','Sistol mmHg','Diastol mmHg','Lingkar perut cm','Status pelayanan','Gula darah mg/dL','Penyuluhan','Tindak lanjut'];
 const csv=[labels,...rows.map(r=>cols.map(c=>r[c]))].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const u=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='rekap-puskesmas-SIMULASI.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
async function integrationDialog(){
 if(remoteError){toast('Sesi belum tersambung. Coba lagi sebelum menyiapkan rekap.');return}
 $('dialog-title').textContent='Rekap Puskesmas (simulasi)';
 $('dialog-body').innerHTML='<p>Menyiapkan rekap…</p>';$('session-dialog').showModal();
 try{
 const scope=await integrationScope(),k='alur-posyandu-inbox-'+scope;
 if(!$('session-dialog').open)return;
 const show=(feedback='')=>{
  const src=integrationRows(scope),inbox=readInbox(k),received=Object.values(inbox);
  $('dialog-body').innerHTML='<div class="notice"><strong>Penerima simulasi di browser ini.</strong> Tidak mengirim ke Puskesmas, Google Sheets, SATUSEHAT, atau aplikasi resmi.</div><div class="integration-flow"><span>5 meja</span><span aria-hidden="true">→</span><span>Rekap lengkap</span><span aria-hidden="true">→</span><span>Kotak penerimaan</span></div><div class="readout"><div class="readrow"><span>Siap dikirim (5/5)</span><strong id="ready-count">'+src.length+'</strong></div><div class="readrow"><span>Belum lengkap / tertunda</span><strong>'+(state.visits.length-src.length)+'</strong></div><div class="readrow"><span>Catatan unik diterima</span><strong id="inbox-count">'+received.length+'</strong></div></div><div class="actions"><button class="btn" id="send-demo" '+(!src.length?'disabled':'')+'>Simulasikan kirim</button><button class="btn secondary" id="download-inbox" '+(!received.length?'disabled':'')+'>Unduh CSV penerima</button></div><div id="transfer-feedback" class="demo-feedback" aria-live="polite" '+(!feedback?'hidden':'')+'>'+esc(feedback)+'</div><h3>Daftar penerimaan</h3><div class="received-list">'+(received.length?received.map(r=>'<div><strong>'+esc(r.visit)+' · '+esc(r.profile)+'</strong><p>'+esc(r.group)+' · '+esc(r.date)+'</p><p>BB '+esc(r.bb)+' kg · TB '+esc(r.tb)+' cm</p></div>').join(''):'<p class="muted">Belum ada catatan diterima.</p>')+'</div><p class="mini">ID unik: sesi demo + tanggal + kode sasaran. Pengiriman ulang catatan sama tidak menambah baris; perubahan nilai memperbarui baris. Kotak penerimaan bukan sinkronisasi lintas perangkat. Implementasi nyata memerlukan pemetaan data, otorisasi, validasi, dan kesepakatan sistem.</p>';
  $('send-demo').onclick=()=>{if(remoteError){toast('Sesi terputus; sambungkan kembali sebelum menyiapkan rekap.');return;}const {out,added,updated,same}=mergeInbox(readInbox(k),integrationRows(scope));const saved=writeInbox(k,out);show(added+' catatan baru; '+updated+' diperbarui; '+same+' sudah ada (tidak digandakan).'+(saved?'':' Penyimpanan browser tidak tersedia; hasil sementara.'));};
  $('download-inbox').onclick=()=>inboxCsv(Object.values(readInbox(k)));
 };
 show();
 }catch(e){$('dialog-body').textContent='Rekap belum dapat disiapkan. Coba buka kembali pada koneksi HTTPS.';}
}
function sessionDialog(){
 $('dialog-title').textContent='Gunakan beberapa perangkat';
 $('dialog-body').innerHTML='<p class="muted">Buat satu sesi bersama, lalu bagikan tautan meja ke HP atau laptop kader lain. Semua membuka catatan yang sama.</p>'+(room?'<div class="notice" style="margin-top:12px">Bagikan tautan sesuai meja. Gunakan data contoh saja; pemegang tautan bisa mengubah data.</div><input class="dialog-copy" id="room-link" readonly value="'+esc(urlFor(0))+'"><div class="actions"><button class="btn small" id="copy-link">Salin tautan sesi</button></div><div class="session-links">'+STATIONS.map(x=>'<a href="'+esc(urlFor(x.n))+'" target="_blank" rel="noopener noreferrer">Meja '+x.n+' · '+x.short+'</a>').join('')+'</div><button id="leave-room" class="btn secondary">Kembali ke latihan sendiri</button>':'<p class="mini">Sesi baru berisi contoh peserta.</p><div class="actions"><button id="create-room" class="btn">Buat sesi bersama</button></div><p class="error" id="session-error" role="alert"></p>');
 $('session-dialog').showModal();
 if(room){$('copy-link').onclick=async()=>{try{await navigator.clipboard.writeText($('room-link').value);toast('Tautan sesi disalin.')}catch{$('room-link').select();toast('Salin tautan yang dipilih.')}};$('leave-room').onclick=()=>location.href=urlFor(0,null)}
 else $('create-room').onclick=async()=>{const b=$('create-room');b.disabled=true;try{const r=await api({check:'1'});if(!r.enabled)throw new Error('Database belum terhubung. Ikuti tutorial pengaturan Supabase di README.');const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');await api({room:id});location.href=urlFor(0,id)}catch(e){$('session-error').textContent=e.message;b.disabled=false}};
}
async function poll(force=false){
 if(!room||busy&&!force||dirty&&!force)return;
 try{const r=await api({room});if(r.state.version!==state.version||remoteError){state=r.state;remoteError='';render()}}
 catch(e){if(!remoteError){remoteError=e.message;render()}}
}
async function initialize(){
 if(room){try{const r=await api({room});state=r.state;remoteError=''}catch(e){remoteError=e.message}}
 else {state=getLocal();storeLocal(state);}
 render();
}
$('home').onclick=e=>{e.preventDefault();setView(0)};
$('overview').onclick=()=>setView(0);
$('share').onclick=sessionDialog;
$('help-center').onclick=helpDialog;
$('puskesmas').onclick=integrationDialog;
$('mobile-home').onclick=()=>setView(0);
$('mobile-meja').onclick=()=>{if(view!==0){setView(0);if(view!==0)return;} $('workflow').scrollIntoView({behavior:'smooth',block:'start'});};
document.querySelectorAll('[data-guide]').forEach(a=>a.addEventListener('click',e=>{if(dirty&&!confirm('Isian belum disimpan. Buka panduan dan buang isian?'))e.preventDefault()}));
$('dialog-close').onclick=()=>$('session-dialog').close();
window.addEventListener('storage',e=>{if(!room&&e.key===key&&!dirty&&!busy){state=getLocal();render()}});
setInterval(()=>{if(document.visibilityState==='visible')poll()},2500);
initialize();
