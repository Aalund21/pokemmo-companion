(function(){
'use strict';
const A=V5Rotations,draft=()=>V().drafts.rotationsObservedV5??={rows:[],calc:{base:'',bonus:30,encounters:1000}},fP=(k,body,label)=>'<form data-rotation-evidence="'+k+'">'+body+'<button type="submit">'+label+'</button></form>',n=(k,l,v,min,max,step)=>field(k,l,v,'number','min="'+min+'" max="'+max+'" step="'+step+'"'),fmt=t=>t===null?'Unknown':esc(timeText(t));
const siteLabel=id=>{const s=A.siteInfo(id);return s.region?s.name+' · '+s.region:s.name};
function observationForm(compact=false,pref=null){
 const opts=select('slot','Slot (Great Marsh only, if verified)',[['unknown','Unknown'],['1','Slot 1'],['2','Slot 2']],'unknown')+
  field('resetAt','Verified next reset (optional)','','datetime-local');
 return fP('observe',grid(select('site','Location',A.sites.map(x=>[x.id,siteLabel(x.id)]),pref?.site||'great-marsh')+
  field('area','Exact area / floor',pref?.area||'','text','required maxlength="120"')+field('label','Species / encounter type / item','','text','required maxlength="120"')+
  field('at','Observed time',dt(Date.now()),'datetime-local','required')+(compact?'':opts))+
  (compact?'<details><summary>Slot and reset (optional)</summary>'+grid(opts)+'</details>':'')+
  '<label class="check"><input type="checkbox" name="confirmed" required>Confirmed this observation and any reset</label>','Save observation');
}
window.v5LocalRotationForm=(pref=null)=>observationForm(true,pref);
function safariHistoryPanel(rows){
 const history=A.safariHistory(rows),mechanics=Object.entries(A.safariMechanics).map(([site,m])=>'<p><b>'+esc(siteLabel(site))+'</b> — '+esc(m.description)+' '+L(m.source,'Source')+'</p>').join('');
 const areas=history.slice(0,30).map(a=>'<details><summary>'+esc(siteLabel(a.site)+' · '+a.area+' — '+a.candidates.length+' historical candidates')+'</summary>'+a.candidates.slice(0,50).map(g=>'<div class="vrow"><div><b>'+esc(g.label)+'</b><small>'+esc(g.reports+' distinct slot reports · '+g.observedTimes+' observation times · slots '+g.slots.join(', '))+'</small><small>'+esc('First '+timeText(g.firstAt)+' · last '+timeText(g.lastAt))+'</small></div></div>').join('')+(a.candidates.length>50?'<p>Most recent 50 labels shown; full history is available in the observation export.</p>':'')+'</details>').join('');
 return details('Safari historical candidates','<p>Previously observed labels, including replaced slots, grouped by exact site and area. No shorthand area aliases, spawn predictions, complete pools or encounter odds are inferred. Report counts are not encounter samples.</p>'+mechanics+(areas||'<p>No historical Safari observations yet.</p>')+(history.length>30?'<p>Most recent 30 sections shown; full history is available in the observation export.</p>':''),'world-safari-history');
}
function reportArtwork(label){
 const icon=typeof V5ArtUI==='undefined'?'':V5ArtUI.knownSpeciesReference(label);
 return icon?'<span data-rotation-label-art aria-hidden="true">'+icon+'</span>':'';
}
function rotationDetails(){const d=draft(),c=d.calc;let result=null;try{result=A.chance(c)}catch{}
 return details('Rotation history & reference',
  '<p>'+d.rows.length+' historical observations</p>'+A.latest(d.rows).slice(0,60).map(r=>'<div class="vrow"><div><b>'+esc(siteLabel(r.site)+' · '+r.area)+'</b><small>'+reportArtwork(r.label)+esc(r.label+' · slot '+r.slot)+'</small><small>'+esc(A.status(r))+(A.siteInfo(r.site).historicalOnly?'':' · '+fmt(r.resetAt))+'</small></div><span>'+fmt(r.at)+'</span></div>').join('')+
  (d.rows.length?'<button id="v5-rotation-export" type="button">Export observed rotations</button>':'')+
  '<p>The official encounter update added semi-random daily spawns in Trophy Garden and Great Marsh, updated random encounters in the Johto Safari Zone, and made Altering Cave’s elemental encounters and Pickup contents change by day. It also enabled wild encounters on Sky Pillar '+esc(A.patchReference.skyPillarFloors.join(' and '))+'. Sweet Scent can have its own encounter table.</p>'+
  '<p>'+L(A.patchReference.source,'Official Shiny Wars 2026 encounter update')+'</p>'+safariHistoryPanel(d.rows)+
  details('Legendary Lure calculator','<p>Enter a baseline yourself. The 30% relative bonus is a community-reported example, not a guaranteed mechanic.</p>'+fP('calc',grid(n('base','Base chance per eligible encounter (%)',c.base,0,100,'any')+n('bonus','Relative chance bonus (%)',c.bonus,0,1000,'any')+n('encounters','Eligible encounters',c.encounters,1,1000000,1)),'Calculate')+(result?'<p>Adjusted chance: '+(result.perEncounter*100).toPrecision(5)+'% · at least one: '+(result.atLeastOne*100).toFixed(3)+'% · mean encounters: '+(result.mean===null?'Not finite':result.mean.toFixed(1))+'</p>':'<p>Unknown until a base chance is entered.</p>'),'world-lure-calc'),
  'world-rotation-reference');
}
window.v5LocalRotationDetails=rotationDetails;
document.addEventListener('submit',e=>{const k=e.target.dataset.rotationEvidence;if(!k)return;e.preventDefault();try{const f=formData(e.target),d=draft();if(k==='observe')d.rows=A.add(d.rows,f);else if(k==='calc'){A.chance(f);d.calc={base:f.base,bonus:f.bonus,encounters:f.encounters}}save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{if(e.target.id==='v5-rotation-export'&&confirm('Export local observations? Review before sharing.'))downloadText('pokemmo-observed-rotations.json',JSON.stringify({format:'pokemmo-observed-rotations-v1',observations:draft().rows},null,2),'application/json')});
const prev=schedules41;schedules41=function(now=Date.now()){return [...prev(now),...A.reminders(draft().rows,now)].sort((a,b)=>a.at-b.at)};
// Rotation controls are rendered by the Dashboard's Rotations group.
})();
