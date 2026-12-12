(function(){
'use strict';
const tab='Rock revisit timers',T=V5FlyTargets.sharedTargetIndex(V5Routes,V5PathGraph.key),by=new Map(T.nodes.map(n=>[n.id,n]));
const draft=()=>V().drafts.rockRevisitV5??={records:[],region:'Kanto'};
function localTime(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19)}
function access(){const rules=V().drafts.atlasRegionalAccessV5||{};return V5TilePath.regionalAccess(rules.records||[],p().checks||{},rules.flyMaps||[]).status}
function panel(){
 const f=draft(),choices=[['','Choose exact area'],...T.nodes.filter(n=>n.region===f.region).sort((a,b)=>a.area.localeCompare(b.area)).map(n=>[n.id,n.area])],now=Date.now(),rows=V5RockRevisit.rockTimerRows({records:f.records,targetIndex:T,access:access(),now});
 const tf=(name,label)=>field(name,label,'','datetime-local','required step="1"');
 const body='<p>Record an individual rock and floor, an actual break, an absent check, the first observed restoration and a later actual break of that same rock. The interval between checks bounds an observation, not a universal cooldown. Revisit estimates assume unchanged conditions and require confirmed regional Rock Smash access.</p>'+
 '<form data-rock-revisit="region">'+select('region','Region',regions,f.region)+'<button type="submit">Set region</button></form>'+
 '<form data-rock-revisit="add">'+grid(select('areaId','Exact area',choices,'')+field('rockId','Individual rock / room / floor','','text','required maxlength="100"')+field('patch','Game version / patch','','text','required maxlength="80"')+field('conditions','Conditions (e.g. channel, room, revisit)','','text','required maxlength="160"')+tf('brokenAt','Earlier actual break')+tf('absentAt','Last checked absent')+tf('readyAt','First observed restored')+tf('latestBreakAt','Latest actual break of same rock'))+'<label class="check"><input type="checkbox" name="sameConditions" required>Confirmed same rock and conditions across both break events</label><button type="submit">Save observed revisit timer</button></form>'+
 rows.filter(x=>x.node?.region===f.region).map(x=>{const r=f.records.find(z=>z&&JSON.stringify(['rock-revisit',z.id])===x.sourceId);if(!r)return '';const bounds=Number.isFinite(r.lowerExclusive)&&Number.isFinite(r.upperInclusive)?'Observed interval: greater than '+(r.lowerExclusive/60000).toFixed(1)+' min, at most '+(r.upperInclusive/60000).toFixed(1)+' min.':'Observed interval needs review.';return '<div class="card"><b>'+esc(x.label+' · '+x.node.area)+'</b><p>'+esc(r.patch+' · '+r.conditions)+'</p><p>'+esc(bounds)+'</p><p>'+esc(x.reason||('Estimated revisit no earlier than '+timeText(x.readyAt)))+'</p><p>Verify in game; no automatic respawn confirmation.</p><form data-rock-revisit="break"><input type="hidden" name="id" value="'+esc(r.id)+'">'+field('latestBreakAt','New actual break (same conditions)',localTime(),'datetime-local','required step="1"')+'<label class="check"><input type="checkbox" name="sameConditions" required>Same rock, patch and conditions</label><button type="submit">Record actual break</button></form><button type="button" data-rock-revisit-remove="'+esc(r.id)+'">Remove timer</button></div>'}).join('')+
 '<p>Eligible estimates appear in Timed trips → Add from existing activity timers. Planning does not log a break or spend supplies.</p>'+btn('go','Open timed trips','Adventure|Timed trips')+btn('go','Review field access','Adventure|Map atlas');
 return section(tab,'Observed Rock Smash revisit estimates.')+card('Private rock observations',body);
}
document.addEventListener('submit',e=>{
 const k=e.target.dataset.rockRevisit;if(!k)return;e.preventDefault();
 try{const f=draft(),v=formData(e.target),now=Date.now();
 if(k==='region'){if(!regions.includes(v.region))throw Error('Choose a region');f.region=v.region}
 else if(k==='add'){
  if(f.records.length>=200||by.get(v.areaId)?.region!==f.region)throw Error('Choose exact regional area; record limit 200');
  const identity=[v.areaId,String(v.rockId).trim(),String(v.patch).trim(),String(v.conditions).trim()],id=JSON.stringify(identity);
  // Use a stable local record ID without relying on labels alone.
  const existing=f.records.find(r=>r&&r.areaId===v.areaId&&String(r.rockId).toLowerCase()===String(v.rockId).trim().toLowerCase());
  if(existing)throw Error('Physical rock already recorded; update actual break or remove before replacing evidence');
  const r=V5RockRevisit.rockRecord({...v,id:uid(),brokenAt:Date.parse(v.brokenAt),absentAt:Date.parse(v.absentAt),readyAt:Date.parse(v.readyAt),latestBreakAt:Date.parse(v.latestBreakAt)},T,now);f.records.push(r)
 }else if(k==='break'){
  const i=f.records.findIndex(r=>r&&r.id===v.id),old=f.records[i],at=Date.parse(v.latestBreakAt);
  if(f.records.filter(r=>r&&r.id===v.id).length!==1||!old||v.sameConditions!==true||!Number.isFinite(at)||at<=old.latestBreakAt)throw Error('Confirm a newer actual break under the same conditions');
  f.records[i]=V5RockRevisit.rockRecord({...old,latestBreakAt:at,sameConditions:true},T,now)
 }
 save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rock-revisit-remove]');if(!b)return;const f=draft();f.records=f.records.filter(x=>!x||x.id!==b.dataset.rockRevisitRemove);save();rerender()});
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
