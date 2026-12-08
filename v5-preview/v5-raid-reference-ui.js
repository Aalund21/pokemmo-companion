(function(){
'use strict';
const A=V5RaidReference,draft=()=>V().drafts.raidReferencesV5??={},ck=(k,label,on)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(on?'checked':'')+'>'+label+'</label>';
let focusBoss=null;
const expected=key=>A.rows.find(r=>r.id===key);
const bossMatch=boss=>typeof boss==='string'?A.rows.find(r=>r.boss.toLowerCase()===boss.trim().toLowerCase()):null;
window.v5RaidWikiLink=function(boss){
 const row=bossMatch(boss);
 return row?'<button type="button" data-raid-wiki="'+esc(row.id)+'">Raid guide in Wiki</button>':btn('go','Raid guide in Wiki','Adventure|Raid reference');
};
function panel(){
 const d=draft(),active=focusBoss?.owner===state.current?focusBoss.id:null;
 return section('Raid reference','Permanent boss guides and historical strategies. No live raid rotation or assumed eligibility.')+
  '<div class="flex">'+btn('go','Raid timers','Dashboard|Raids')+btn('go','Record raid outcome','Settings|Reviewed events')+'</div>'+
  details('Unlock review','<form data-raid-reference="mt">'+ck('mtSilver','I personally unlocked Mt. Silver',d.mtSilver)+'<button>Save unlock</button></form><p>Record actual outcomes and verified intervals in Reviewed events. Unknown reset dates stay unknown.</p>','raid-unlock-wiki')+
  A.rows.map(r=>{
   const z=A.readiness(r,d),x=d[r.id]||{},prep=RAID41.find(entry=>entry[0]===r.boss);
   return '<details class="card" data-raid-guide="'+esc(r.id)+'" data-vdetails="wiki-raid-'+esc(r.id)+'" '+(active===r.id||V().ui['detail:wiki-raid-'+r.id]?'open':'')+'><summary>'+esc(r.boss+' · '+r.region)+'</summary><div class="detailbody">'+
    '<p>'+esc(r.area)+' · '+esc(z.location)+'</p><p>'+esc(z.access)+' · '+esc(z.reward)+' · '+esc(z.capture)+'</p><p>'+esc(r.notes)+'</p>'+
    (prep?'<p><b>Preparation:</b> '+esc(prep[4])+'</p>'+btn('raidTask41','Add preparation tasks',r.boss):'')+
    '<p>'+L(r.source,'Community reference')+(r.extra?' · '+L(r.extra,'Official patch notes'):'')+
    ' · '+L('https://www.pikammo.fr/Pokemmo/en/guide/raids','Community raid strategies')+'</p>'+
    '<form data-raid-reference="'+esc(r.id)+'">'+ck('location','Verified location',x.location)+ck('access','Personally verified access',x.access)+ck('reward','Verified reward rule',x.reward)+ck('capture','Verified recapture rule',x.capture)+'<button>Save review</button></form></div></details>';
  }).join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-raid-wiki]'),r=b&&expected(b.dataset.raidWiki);if(!r)return;
 b.closest('dialog')?.close();focusBoss={owner:state.current,id:r.id};
 go('Adventure','Raid reference');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(focusBoss?.owner!==state.current||sub!=='Raid reference')return;
  const el=[...content.querySelectorAll('[data-raid-guide]')].find(x=>x.dataset.raidGuide===r.id);
  const summary=el?.querySelector('summary');summary?.focus({preventScroll:true});summary?.scrollIntoView({block:'start'});
  focusBoss=null;
 }));
});
document.addEventListener('submit',e=>{const id=e.target.dataset.raidReference;if(!id)return;e.preventDefault();const f=formData(e.target),d=draft();if(id==='mt')d.mtSilver=f.mtSilver===true;else if(expected(id))d[id]=Object.fromEntries(['location','access','reward','capture'].map(k=>[k,f[k]===true]));save();rerender()});
moduleTabs.Adventure.push('Raid reference');renderers['Raid reference']=panel;
})();
