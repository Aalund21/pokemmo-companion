(function(){
'use strict';
const tab='Field healer review',draft=()=>V().drafts.healerReviewV5??={reviews:[]};
function inputs(){
 const maps=globalThis.V5AtlasHealerContext?.(),scope=state.current,patch=V().drafts.patchReviewV5?.currentVersion||'';
 return {catalog:V5FieldHealers,routes:V5Routes,graphKey:V5PathGraph.key,tileApi:V5TilePath,maps:maps||[],loaded:Array.isArray(maps),scope,patch,reviews:draft().reviews};
}
function rows(){return V5HealerReview.reviewedHealerRows(inputs())}
function panel(){
 const x=inputs(),list=V5HealerReview.reviewedHealerRows(x),eligible=list.filter(z=>z.stop),opts=[['','Choose healer'],...list.filter(z=>z.route&&z.reference.gate!=='story-window'&&z.reference.kind!=='escort').map(z=>[z.reference.id,z.route.region+' · '+z.reference.label])],maps=[['','Choose reviewed linked map'],...new Map(list.flatMap(z=>z.maps.map(m=>[m.id,[m.id,(z.route?.region||'')+' · '+m.title+' · '+m.floor]]))).values()];
 const n=(k,l)=>field(k,l,'','number','required min="1" step="1"');
 return section(tab,'Source-listed healers and private per-character review.')+card('Current review context','<p>Game patch: '+esc(x.patch||'Not recorded')+' · '+(x.loaded?'Current character atlas loaded':'Atlas not loaded; open Map atlas first')+' · '+eligible.length+' eligible reviewed field stops.</p>'+btn('go','Open Map atlas','Adventure|Map atlas')+btn('go','Review game patch','Settings|Game update review')+'<p>Catalog entries are leads, not automatic recovery locations. A review requires a linked current map, confirmed interaction tile, actual full-party PP restoration, repeat use, current access, and any specific gate. No HP or status effect is inferred. A changed map, patch or profile invalidates the handoff.</p>')+
 card('Confirm a repeatable recovery stop','<form data-healer-review="save">'+grid(select('healerId','Catalog healer',opts,'')+select('mapId','Exact linked map',maps,'')+n('col','Interaction column (1-based)')+n('row','Interaction row (1-based)')+field('duration','Recovery minutes, including local approach','','number','required min=".1" max="120" step=".1"'))+'<label class="check"><input type="checkbox" name="trainerVictory">Confirmed required specific healer battle already won (if applicable)</label><label class="check"><input type="checkbox" name="cardKey">Confirmed Card Key (if applicable)</label><label class="check"><input type="checkbox" name="confirmed" required>Personally verified exact map/floor and interaction tile, current access, repeatable full-party PP restoration, no battle needed now; include in my field-healer farming routes</label><button type="submit">Save reviewed healer</button></form>')+
 list.map(z=>card(esc(z.reference.label+' · '+(z.route?.region||z.reference.region)), '<p>'+esc(z.reference.location)+'</p><p>'+esc(z.status==='eligible'?'Eligible for field-healer mode':z.status==='story-only'?'Story-only; excluded from repeat farming':z.status==='locked'?'Specific gate unconfirmed':'Review required')+' · '+z.maps.length+' linked map(s)</p>'+z.reference.sources.map(s=>'<p>'+L(s.url,'Source')+' · '+esc(s.note)+'</p>').join('')+(z.check?'<p>Saved review: '+esc(z.check.patch+' · '+z.check.floor+' · C'+(z.check.col+1)+' R'+(z.check.row+1))+'</p><button type="button" data-healer-review-remove="'+esc(z.reference.id)+'">Remove review</button>':'')+(z.route?'<button type="button" data-fly-route-target="'+esc(V5PathGraph.key(z.route.region,z.route.name))+'">Compare area approaches</button>':''))).join('');
}
function stops(region,manual){
 const list=rows(),valid=list.filter(z=>z.stop&&z.route.region===region).map(z=>z.stop);
 // Legacy manual field labels are not current map-verified catalog stops.
 const centers=(manual||[]).filter(z=>z.kind==='center');
 if(centers.length+valid.length>12)throw Error('At most twelve recovery stops; remove unused reviewed field stops or Centers');
 return [...centers,...valid];
}
function notice(region,manual){
 const eligible=rows().filter(z=>z.stop&&z.route.region===region).length,legacy=(manual||[]).filter(z=>z.kind==='field').length;
 return '<p>'+eligible+' current reviewed catalog field stops available for field-healer mode.'+(legacy?' '+legacy+' legacy manual field entries excluded until catalog review.':'')+'</p>'+btn('go','Review field healers','Adventure|Field healer review');
}
document.addEventListener('submit',e=>{
 if(e.target.dataset.healerReview!=='save')return;e.preventDefault();
 try{const v=formData(e.target),x=inputs(),row=V5HealerReview.reviewedHealerRows(x).find(z=>z.reference.id===v.healerId),map=x.maps.find(m=>m.id===v.mapId);
 const review=V5HealerReview.makeHealerReview({row,map,scope:x.scope,patch:x.patch,col:Number(v.col)-1,rowIndex:Number(v.row)-1,duration:Number(v.duration),confirmed:v.confirmed===true,trainerVictory:v.trainerVictory===true,cardKey:v.cardKey===true,tileApi:V5TilePath});
 const d=draft();d.reviews=d.reviews.filter(z=>z.healerId!==review.healerId).concat(review);save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-healer-review-remove]');if(!b)return;const d=draft();d.reviews=d.reviews.filter(z=>z.healerId!==b.dataset.healerReviewRemove);save();rerender()});
globalThis.V5HealerReviewUI={stops,notice};
const old=renderers['Map atlas'];if(old)renderers['Map atlas']=()=>card('Recovery locations',btn('go','Review field healers','Adventure|Field healer review'))+old();
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
