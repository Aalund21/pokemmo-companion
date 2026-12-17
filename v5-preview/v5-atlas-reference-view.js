'use strict';
/* Atlas presentation only; controller owns navigation state and event handlers. */
const V5AtlasReferenceView=function({esc,L,details,getHMReference}){
function externalAreaMapReference(r){
 if(r?.map?.status!=='external-reference-only'||typeof r.map.url!=='string')return '';
 try{const u=new URL(r.map.url);if(u.protocol!=='https:'||u.username||u.password)return '';return '<p class="muted">External area reference (opens a new tab; image and tile coverage not verified): '+L(u.href,'Open source reference')+'</p>';}catch{return '';}
}

function referenceMapLandmarks(r){
 if(!r)return '';
 const list=(entries,format)=>Array.isArray(entries)?entries.filter(x=>x&&typeof x.name==='string'&&x.name.trim()).map(x=>'<li>'+esc(format(x))+'</li>'):[];
 const loc=x=>[x.floor,x.location].filter(v=>typeof v==='string'&&v.trim()).join(' · ')||'Location not specified';
 const groups=[
 ['Connections',list(r.connections,x=>x.name+' · '+(typeof x.direction==='string'&&x.direction.trim()?x.direction:'Direction not specified')+' · '+(Array.isArray(x.requires)&&x.requires.length?'Listed requirements: '+x.requires.join(', '):'Check story/access requirements separately'))],
 ['Items and gifts',list(r.items,x=>x.name+(x.kind==='hidden'?' (hidden)':'')+' · '+loc(x))],
 ['Trainers',list(r.trainers,x=>x.name+' · '+loc(x))],
 ['NPCs',list(r.npcs,x=>x.name+' · '+loc(x))]
 ];
 const available=groups.filter(([,rows])=>rows.length);
 if(!available.length)return '';
 return '<section data-map-reference-landmarks><h3>Reference landmarks</h3><p>Source-listed landmarks for planning before tile maps are verified. Not map pins, exact walking directions or proof of current access.</p>'+available.map(([title,rows])=>'<details><summary>'+esc(title)+' ('+rows.length+')</summary><ul>'+rows.join('')+'</ul></details>').join('')+'</section>';
}

function referenceMapStory(r,plan){
 if(!r||!Array.isArray(plan))return '';
 const local=plan.filter(x=>x.areaId===r.id);
 if(!local.length)return '';
 const names=new Map(plan.map(x=>[x.id,x])),label=id=>{const x=names.get(id);return id.replace(/-/g,' ')+(x?' ('+x.area+')':'');};
 const jump=id=>{const x=names.get(id);return x?.available&&x.areaId!==r.id?'<button type="button" data-atlas-story-area="'+esc(x.areaId)+'" data-atlas-story-step="'+esc(id)+'">Open map: '+esc(x.area)+' — '+esc(id.replace(/-/g,' '))+'</button>':'';};
 const classification=x=>x.kind==='gym'?'Badge reference':x.classification==='mandatory'?'Sourced story objective':x.classification==='optional'?'Optional objective':'Requirement needs review';
 const item=x=>{
  const next=plan.filter(y=>y.previous.some(p=>p.id===x.id));
  return '<li><b>'+esc(x.id.replace(/-/g,' '))+'</b> · '+esc(classification(x))+'<p>'+esc(x.note)+'</p>'+
   (x.visitStage?'<small>'+esc('Later visit: '+x.visitStage.label)+'</small>':'')+
   (x.previous.length?'<p><small>'+esc('Earlier guide steps: '+x.previous.map(p=>label(p.id)).join(' · '))+'</small></p>'+x.previous.map(p=>jump(p.id)).join(' '):'')+
   (next.length?'<p><small>'+esc('Following guide steps: '+next.map(y=>label(y.id)).join(' · '))+'</small></p>'+next.map(y=>jump(y.id)).join(' '):'')+'</li>';
 };
 return '<details data-map-reference-story><summary>Story walkthrough ('+local.length+')</summary><p>Reference-backed guide order, not verified tile directions or proof of completion. Earlier and following steps are advisory; optional or unresolved actions may not be required.</p><ul>'+local.map(item).join('')+'</ul></details>';
}

function hmReferencePanel(region){const H=getHMReference();return details('Community HM acquisition references','<p>Candidate locations and badge claims; not verified game rules. Conflicts and unknowns remain unresolved. Load a draft only after reviewing it; nothing is automatically acquired or usable.</p>'+H.list(region).map(x=>'<div class="vrow"><div><b>'+esc(x.ability+' · '+(x.location||'Location unknown'))+'</b><small>'+esc((x.badgeName||'Badge unknown')+' · '+x.status)+'</small><small>'+esc(x.note)+'</small><small>'+x.sources.map(k=>'<a href="'+esc(H.sources[k])+'" target="_blank" rel="noopener noreferrer">'+esc(k)+'</a>').join(' · ')+'</small></div><button type="button" data-hm-draft="'+esc(x.ability)+'">Load draft</button></div>').join(''),'v5hmrefs')}
return {externalAreaMapReference,referenceMapLandmarks,referenceMapStory,hmReferencePanel};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasReferenceView;
