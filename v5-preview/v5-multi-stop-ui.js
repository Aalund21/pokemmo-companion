(function(){
'use strict';
const tab='Multi-stop trips',T=V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key),by=new Map(T.nodes.map(n=>[n.id,n])),draft=()=>V().drafts.multiStopV5??={region:'Kanto',origin:'',stops:[],planned:false};
let cache=null;
const tri=x=>x==='yes'?true:x==='no'?false:undefined;
function context(){
 const rules=V().drafts.atlasRegionalAccessV5||{},checks=p().checks||{},snap=V5TilePath.regionalAccess(rules.records||[],checks,rules.flyMaps||[]);
 return {checks,character:typeof state==='undefined'?undefined:state.current,storyReview:V().drafts.storyGateReviewV5,status:snap.status,zones:V().drafts.pathGraphV5?.zones||[],references:V5HMReference.entries,fieldAbilities:V5TilePath.fieldAbilities};
}
function add(areaId,label){
 const n=by.get(areaId),f=draft();if(!n||n.region!==f.region)throw Error('Choose an area in this trip region');
 if(typeof label!=='string'||!label.trim()||label.trim().length>120)throw Error('Enter an activity label');
 const stops=f.stops||[];if(stops.some(x=>x.areaId===areaId&&x.label===label.trim()))return;
 if(stops.length>=40||new Set([...stops.map(s=>s.areaId),areaId]).size>8)throw Error('Trip limit: eight areas and 40 activities');
 f.stops=[...stops,{areaId,label:label.trim()}];f.planned=false;
}
function options(f){return [['','Choose area'],...T.nodes.filter(n=>n.region===f.region).sort((a,b)=>a.area.localeCompare(b.area)).map(n=>[n.id,n.area])]}
function calculate(f){
 const c=context(),fly=V().drafts.flyApproachV5||{},landings=(fly.landings||[]).filter(l=>by.get(l.areaId)?.region===f.region&&l.state==='yes').slice(0,12).map(l=>({areaId:l.areaId,unlocked:true}));
 const departureAccess=fly.region===f.region&&fly.from===f.origin?tri(fly.departure):undefined;
 const sig=JSON.stringify([f.region,f.origin,f.stops,c.checks,c.status,c.zones,c.character,c.storyReview,landings,departureAccess]);
 if(cache?.owner===V()&&cache.sig===sig)return cache.result;
 const engine=V5FlyAreaAdapter.buildFlyAreaPlanner({routes:V5Routes,graphApi:V5PathGraph,alternativesApi:V5RouteAlternatives,flyApi:V5FlyApproach,context:c});
 const result=V5MultiStop.planMultiStop({engine,originId:f.origin,stops:f.stops,departureAccess,landings});cache={owner:V(),sig,result};return result;
}
function panel(){
 const f=draft(),opts=options(f),names=id=>by.get(id)?.area||'Unknown area';
 let body='<p>Combine up to eight exact areas with multiple activities per area. Visits are plans, not completed objectives. Only confirmed initial Fly departure and saved landings can be used; subsequent legs use walking. Story progress is held fixed for the trip.</p>'+
 '<form data-multi-stop="region">'+select('region','Trip region',regions,f.region)+'<button type="submit">Set region</button></form>'+
 '<form data-multi-stop="add">'+grid(select('area','Stop area',opts,'')+field('label','Activity (berry run, item, trainer, hunt, etc.)','','text','required maxlength="120"'))+'<button type="submit">Add activity</button></form>'+
 (f.stops||[]).map((s,i)=>'<div class="vrow"><div><b>'+esc(names(s.areaId))+'</b><small>'+esc(s.label)+'</small></div><button type="button" data-multi-remove="'+i+'">Remove</button></div>').join('')+
 '<form data-multi-stop="plan">'+select('origin','Starting area',opts,f.origin)+'<button type="submit">Compare stop orders</button></form>'+
 '<p>Use Walking &amp; Fly to confirm initial departure and destinations. No future Fly access or story completion assumed.</p>'+btn('go','Review Walking & Fly','Adventure|Walking & Fly');
 if(f.planned)try{
  const q=calculate(f);body+='<h3>'+q.visits.length+' confirmed stop areas · '+q.skipped.length+' not included</h3><p>'+q.walkingTransitions+' recorded walking area transitions. '+esc(q.notice)+'</p>'+
  q.visits.map((v,i)=>'<details '+(i===0?'open':'')+'><summary>'+esc((i+1)+'. '+v.node.area+(v.leg?.method==='fly'?' · Fly to '+v.leg.start.area:''))+'</summary>'+v.activities.map(a=>'<p>'+esc(a)+'</p>').join('')+(v.leg?.steps||[]).map(s=>'<p>'+esc(names(s.from)+' → '+names(s.to)+' · '+s.direction)+'</p>').join('')+'<small>Confirm activity and exact in-area access in game.</small></details>').join('')+
  (q.skipped.length?'<h3>Not included in confirmed trip</h3>'+q.skipped.map(v=>'<div class="vrow"><div><b>'+esc(v.node.area)+'</b><small>'+esc(v.activities.join(' · '))+'</small>'+v.reasons.map(r=>'<small>'+esc(r)+'</small>').join('')+'</div></div>').join(''):'');
 }catch(err){body+='<p role="alert">'+esc(err.message)+'</p>'}
 return section(tab,'Plan a shared itinerary for several activities.')+card('Trip builder',body);
}
document.addEventListener('submit',e=>{
 const k=e.target.dataset.multiStop;if(!k)return;e.preventDefault();
 try{const v=formData(e.target),f=draft();
 if(k==='region'){if(!regions.includes(v.region))throw Error('Choose a region');if(v.region!==f.region){if(f.stops.length&&!confirm('Change region and clear this trip?'))return;Object.assign(f,{region:v.region,origin:'',stops:[],planned:false})}}
 else if(k==='add')add(v.area,v.label);
 else if(k==='plan'){if(by.get(v.origin)?.region!==f.region||!f.stops.length)throw Error('Select a starting area and add at least one activity');f.origin=v.origin;f.planned=true}
 save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-multi-remove],[data-multi-target]');if(!b)return;
 try{const f=draft();if(b.dataset.multiRemove!==undefined){const i=Number(b.dataset.multiRemove);if(Number.isInteger(i)&&i>=0&&i<f.stops.length){f.stops.splice(i,1);f.planned=false;save();rerender()}return}
 const n=by.get(b.dataset.multiTarget);if(!n)return;if(f.region!==n.region){if(f.stops.length)throw Error('Current trip is in '+f.region+'; finish or change it first');Object.assign(f,{region:n.region,origin:'',planned:false})}add(n.id,'Visit '+n.area);save();go('Adventure',tab);
 }catch(err){alert(err.message)}
});
const prior=renderers['Walking & Fly'];if(typeof prior==='function')renderers['Walking & Fly']=function(){const html=prior(),f=V().drafts.flyApproachV5,n=by.get(f?.to);return n?card('Combine this destination with other activities','<button type="button" data-multi-target="'+esc(n.id)+'">Add '+esc(n.area)+' to multi-stop trip</button>')+html:html};
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
