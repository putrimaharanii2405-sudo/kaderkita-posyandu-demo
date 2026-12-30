const from=new URLSearchParams(location.search);
for(const a of document.querySelectorAll('.return-link')){
 const u=new URL('./',location.href);
 if(/^[a-f0-9]{32}$/.test(from.get('room')||''))u.searchParams.set('room',from.get('room'));
 if(/^[1-5]$/.test(from.get('meja')||''))u.searchParams.set('meja',from.get('meja'));
 a.href=u.toString();
}
const ids=['workflow','sop','petunjuk'];
function showSection(scroll=false){
 let selected=location.hash.slice(1);if(!ids.includes(selected))selected='workflow';
 for(const id of ids)document.getElementById(id).hidden=id!==selected;
 for(const a of document.querySelectorAll('[data-section]')){
  const on=a.dataset.section===selected;a.classList.toggle('active',on);
  if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(scroll)window.scrollTo({top:0,behavior:'auto'});
}
showSection(true);
window.addEventListener('hashchange',()=>showSection(true));
document.getElementById('print').onclick=()=>window.print();
