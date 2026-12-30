const from=new URLSearchParams(location.search);
for(const a of document.querySelectorAll('.return-link')){
 const u=new URL('./',location.href);
 if(/^[a-f0-9]{32}$/.test(from.get('room')||''))u.searchParams.set('room',from.get('room'));
 if(/^[1-5]$/.test(from.get('meja')||''))u.searchParams.set('meja',from.get('meja'));
 a.href=u.toString();
}
document.getElementById('print').onclick=()=>window.print();
