// Model demonstrasi. Tidak menggunakan atau mengambil data warga asli.
export const STATIONS = [
  {n:1,short:'Pendaftaran',title:'Pendaftaran sasaran',desc:'Konfirmasi identitas dan buat satu catatan kunjungan.'},
  {n:2,short:'Pengukuran',title:'Penimbangan dan pengukuran',desc:'Catat hasil pengukuran pada kunjungan yang sudah dibuat.'},
  {n:3,short:'Pencatatan',title:'Pencatatan dan verifikasi',desc:'Tinjau hasil dari meja 2, tanpa mengetik ulang hasil pengukuran.'},
  {n:4,short:'Pelayanan',title:'Pelayanan kesehatan',desc:'Catat status layanan tambahan yang dilakukan petugas.'},
  {n:5,short:'Penyuluhan',title:'Penyuluhan kesehatan',desc:'Catat edukasi dan tindak lanjut sebelum menyelesaikan kunjungan.'}
];
export const GROUPS = ['Ibu hamil/menyusui','Bayi & balita','Anak & remaja','Dewasa','Lansia'];
export const PROFILES = [
  {id:'DEMO-01',name:'Sasaran Demo 01',group:'Dewasa',age:'35 tahun',area:'RT Demo 01',gender:'Perempuan'},
  {id:'DEMO-02',name:'Sasaran Demo 02',group:'Bayi & balita',age:'24 bulan',area:'RT Demo 01',gender:'Laki-laki'},
  {id:'DEMO-03',name:'Sasaran Demo 03',group:'Lansia',age:'65 tahun',area:'RT Demo 02',gender:'Perempuan'},
  {id:'DEMO-04',name:'Sasaran Demo 04',group:'Anak & remaja',age:'15 tahun',area:'RT Demo 02',gender:'Laki-laki'},
  {id:'DEMO-05',name:'Sasaran Demo 05',group:'Ibu hamil/menyusui',age:'28 tahun',area:'RT Demo 03',gender:'Perempuan'},
  {id:'DEMO-06',name:'Sasaran Demo 06',group:'Dewasa',age:'40 tahun',area:'RT Demo 03',gender:'Laki-laki'},
  {id:'DEMO-07',name:'Sasaran Demo 07',group:'Bayi & balita',age:'18 bulan',area:'RT Demo 04',gender:'Perempuan'},
  {id:'DEMO-08',name:'Sasaran Demo 08',group:'Lansia',age:'70 tahun',area:'RT Demo 04',gender:'Laki-laki'}
];
export const EDUCATION = ['Edukasi pola makan','Edukasi aktivitas fisik','Edukasi pemantauan pertumbuhan','Edukasi kesehatan ibu','Edukasi hasil pelayanan'];
export const SERVICE = ['Pelayanan dicatat (simulasi)','Tidak ada layanan tambahan','Diarahkan ke petugas kesehatan'];
export const FOLLOWUP = ['Tidak ada tindak lanjut tambahan','Tindak lanjut oleh petugas','Kunjungan berikutnya'];
export function fieldsFor(group){
  const child=group==='Bayi & balita';
  const base=[{key:'bb',label:'Berat badan',unit:'kg',min:0.1,max:400,step:'0.1',sample:child?11.2:56.4},{key:'tb',label:child?'Panjang/tinggi badan':'Tinggi badan',unit:'cm',min:20,max:250,step:'0.1',sample:child?85:159}];
  if(child)base.push({key:'lk',label:'Lingkar kepala',unit:'cm',min:10,max:80,step:'0.1',sample:47.5});
  if(group==='Ibu hamil/menyusui'||child)base.push({key:'lila',label:'Lingkar lengan atas (bila dilakukan)',unit:'cm',min:3,max:80,step:'0.1',sample:child?15:26,optional:true});
  if(['Dewasa','Lansia','Anak & remaja'].includes(group))base.push({key:'sistol',label:'Tekanan darah sistolik (bila dilakukan)',unit:'mmHg',min:30,max:350,step:'1',sample:120,optional:true},{key:'diastol',label:'Tekanan darah diastolik (bila dilakukan)',unit:'mmHg',min:20,max:250,step:'1',sample:80,optional:true},{key:'lp',label:'Lingkar perut (bila dilakukan)',unit:'cm',min:20,max:260,step:'0.1',sample:78,optional:true});
  return base;
}
export function bmi(visit) {
  const p=PROFILES.find(x=>x.id===visit.profileId),m=visit.data.measure;
  if(!m||!p||!['Dewasa','Lansia','Anak & remaja'].includes(p.group))return null;
  return (m.bb/((m.tb/100)**2)).toFixed(1);
}
export function currentDate(){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
export function blankState(){return {version:0,date:currentDate(),next:1,visits:[]};}
function entry(stage,event){return {stage,event,at:new Date().toISOString()}}
function valid(condition, msg){if(!condition)throw new Error(msg);}
export function profileFor(v){return PROFILES.find(p=>p.id===v.profileId)}
export function transition(old,action) {
  valid(old&&Array.isArray(old.visits),'Sesi tidak valid.');
  const s=structuredClone(old);
  valid(action&&typeof action.type==='string','Tindakan tidak valid.');
  if(action.type==='reset'){
    return {...blankState(),version:s.version+1};
  }
  if(action.type==='register'){
    const p=PROFILES.find(x=>x.id===action.profileId);
    valid(p,'Pilih sasaran demo.');
    valid(!s.visits.some(v=>v.profileId===p.id),'Sasaran ini sudah memiliki kunjungan pada sesi ini. Buka catatan yang ada.');
    valid(s.visits.length<PROFILES.length,'Sesi penuh.');
    const id='PG-'+String(s.next++).padStart(3,'0');
    s.visits.push({id,profileId:p.id,step:2,hold:false,data:{registration:{confirmed:true}},history:[entry(1,'Identitas dikonfirmasi, kunjungan dibuat')]});
  } else {
    const v=s.visits.find(x=>x.id===action.id);
    valid(v,'Kunjungan tidak ditemukan.');
    valid(v.step!==6,'Kunjungan sudah selesai. Catatan akhir hanya dapat ditinjau.');
    if(action.type==='hold'){
      valid(action.step===v.step,'Meja sudah berubah. Muat ulang.');
      v.hold=true;v.history.push(entry(v.step,'Ditandai tertunda'));
    } else if(action.type==='reopen'){
      valid(v.step===3,'Koreksi pengukuran hanya dapat diajukan saat verifikasi meja 3.');
      v.step=2;v.hold=true;delete v.data.review;v.history.push(entry(3,'Dikembalikan ke meja 2 untuk koreksi'));
    } else if(action.type==='advance'){
      valid(v.step===action.step,'Catatan sudah berpindah meja. Buka antrean terbaru.');
      const data=action.data??{};
      const p=profileFor(v);
      if(v.step===2) {
        const out={};
        for(const f of fieldsFor(p.group)){
          const raw=data[f.key];
          if(f.optional&&(raw===''||raw===undefined||raw===null))continue;
          valid(raw!==''&&raw!==null&&raw!==undefined,'Lengkapi '+f.label+'.');
          const n=Number(raw);valid(Number.isFinite(n)&&n>=f.min&&n<=f.max,'Nilai contoh '+f.label+' tidak valid.');
          out[f.key]=n;
        }
        valid((out.sistol===undefined)===(out.diastol===undefined),'Isi kedua nilai tekanan darah, atau kosongkan keduanya.');
        v.data.measure=out;
      } else if(v.step===3) {
        valid(data.checked===true,'Konfirmasi bahwa identitas dan hasil telah diperiksa.');
        valid(v.data.measure,'Pengukuran belum tercatat.');
        v.data.review={checked:true};
      } else if(v.step===4) {
        valid(SERVICE.includes(data.service),'Pilih status pelayanan.');
        let sugar=null;
        if(data.sugar!==''&&data.sugar!==undefined&&data.sugar!==null){
          valid(['Dewasa','Lansia','Anak & remaja'].includes(p.group),'Gula darah tidak ditampilkan untuk kelompok contoh ini.');
          valid(data.service===SERVICE[0],'Nilai pemeriksaan hanya diisi apabila pelayanan dicatat.');
          sugar=Number(data.sugar);valid(Number.isFinite(sugar)&&sugar>=10&&sugar<=800,'Nilai contoh gula darah tidak valid.');
        }
        v.data.service={service:data.service,sugar};
      } else if(v.step===5) {
        valid(EDUCATION.includes(data.education),'Pilih topik penyuluhan.');
        valid(FOLLOWUP.includes(data.follow),'Pilih tindak lanjut.');
        valid(data.checked===true,'Periksa kelengkapan sebelum menyelesaikan.');
        valid(v.data.measure&&v.data.review&&v.data.service,'Tahap sebelumnya belum lengkap.');
        v.data.education={education:data.education,follow:data.follow,checked:true};
      } else throw new Error('Tahap pendaftaran hanya melalui meja 1.');
      v.history.push(entry(v.step,'Data tersimpan dan tahap selesai'));
      v.step++;v.hold=false;
    } else throw new Error('Tindakan tidak dikenal.');
    if(v.history.length>40)v.history=v.history.slice(-40);
  }
  s.version++;return s;
}
export function demoState(){
  let s=blankState();
  const a=(profileId)=>{s=transition(s,{type:'register',profileId});return s.visits.at(-1).id};
  const measure=id=>{const v=s.visits.find(x=>x.id===id);const data=Object.fromEntries(fieldsFor(profileFor(v).group).map(f=>[f.key,f.sample]));s=transition(s,{type:'advance',id,step:2,data});};
  a('DEMO-01');const b=a('DEMO-02');measure(b);
  const c=a('DEMO-03');measure(c);s=transition(s,{type:'advance',id:c,step:3,data:{checked:true}});
  const d=a('DEMO-04');measure(d);s=transition(s,{type:'advance',id:d,step:3,data:{checked:true}});s=transition(s,{type:'advance',id:d,step:4,data:{service:SERVICE[1]}});s=transition(s,{type:'advance',id:d,step:5,data:{education:EDUCATION[1],follow:FOLLOWUP[2],checked:true}});
  return s;
}
