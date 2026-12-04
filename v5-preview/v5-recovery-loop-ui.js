(function(){
'use strict';
const tab='Recovery farming loops',T=V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key),by=new Map(T.nodes.map(n=>[n.id,n])),draft=()=>V().drafts.recoveryLoopV5??={region:'Kanto',sites:[],healers:[],mode:'none',origin:'',planned:false};
const modes=[['none','No healing'],['centers','Pokémon Centers only'],['field','Centers and verified field healers'],['items','Owned consumables only']];
const nf=(k,l,v,min,max,step=1)=>field(k,l,v??'','number','required min="'+min+'" max="'+max+'" step="'+step+'"'),num=(x,min,max)=>{if(x===''||x==null||!Number.isFinite(+x)||+x<min||+x>max)throw Error('Enter a valid numeric estimate');return +x};
const fmt=x=>Number(x.toFixed(2))+' min',name=id=>by.get(id)?.area||'Unknown area';
function context(){const r=V().drafts.atlasRegionalAccessV5||{},checks=p().checks||{},snap=V5TilePath.regionalAccess(r.records||[],checks,r.flyMaps||[]);return {checks,status:snap.status,zones:V().drafts.pathGraphV5?.zones||[],references:V5HMReference.entries,fieldAbilities:V5TilePath.fieldAbilities}}
function sources(f,c,now){
 const records=V().drafts.rockRevisitV5?.records||[],rows=V5RockRevisit.rockTimerRows({records,targetIndex:T,access:c.status,now});
 return rows.filter(x=>x.node?.region===f.region&&!x.reason).map(x=>{const raw=records.find(r=>JSON.stringify(['rock-revisit',r.id])===x.sourceId),r=V5RockRevisit.rockRecord(raw,T,now);return {id:r.id,areaId:r.areaId,label:x.label,ready:Math.max(0,(x.readyAt-now)/60000),cooldown:r.upperInclusive/60000,reviewed:true}});
}
function panel(){
 const f=draft(),c=context(),now=Date.now(),available=sources(f,c,now),opts=[['','Choose area'],...T.nodes.filter(n=>n.region===f.region).sort((a,b)=>a.area.localeCompare(b.area)).map(n=>[n.id,n.area])];
 let h='<p>Conditional Rock Smash farming loop using recorded rock revisit estimates, directed area routes and one manually reviewed PP pool (for example, Sweet Scent). No live game access. No healing policy restores HP, status or other PP pools in this model.</p>'+
 '<form data-recovery-loop="region">'+select('region','Region',regions,f.region)+'<button type="submit">Set region</button></form>'+
 '<form data-recovery-loop="site">'+grid(select('id','Recorded eligible rock',[['','Choose rock'],...available.map(s=>[s.id,name(s.areaId)+' · '+s.label])],'')+nf('duration','Minutes per visit','',.1,1440,.1)+nf('ppCost','PP used per visit (zero allowed)','',0,1000))+'<button type="submit">Add rock to loop</button></form>'+
 f.sites.map((s,i)=>'<div class="vrow"><span>'+esc(available.find(x=>x.id===s.id)?.label||'Source no longer eligible')+' · '+s.ppCost+' PP</span><button type="button" data-loop-remove-site="'+i+'">Remove</button></div>').join('')+
 btn('go','Review rock timers','Adventure|Rock revisit timers')+
 '<details><summary>Confirm recovery locations</summary><p>Use only an actually accessible repeatable recovery location that fully restores this PP pool without another battle. Field NPCs are not automatically certified by their reference listing. Reconfirm after story or patch changes.</p><form data-recovery-loop="healer">'+grid(select('areaId','Exact area',opts,'')+select('kind','Recovery type',[['center','Pokémon Center'],['field','Field healer']],'center')+field('label','Exact healer / room','','text','required maxlength="100"')+nf('duration','Recovery minutes','',.1,120,.1))+'<label class="check"><input type="checkbox" name="confirmed" required>Confirmed current access, repeatable full PP restoration and no battle needed now</label><button type="submit">Add recovery location</button></form>'+
 f.healers.map((x,i)=>'<div class="vrow"><span>'+esc(x.label+' · '+name(x.areaId))+'</span><button type="button" data-loop-remove-healer="'+i+'">Remove</button></div>').join('')+'</details>'+
 '<form data-recovery-loop="plan">'+grid(select('origin','Starting area',opts,f.origin)+select('mode','Recovery preference',modes,f.mode)+nf('maxPP','Maximum PP',f.maxPP,1,1000)+nf('currentPP','Current PP',f.currentPP,0,1000)+nf('minutesPerTransition','Estimated minutes per area transition',f.minutesPerTransition,.1,120,.1)+nf('horizon','Session length (minutes)',f.horizon,1,1440))+
 '<details><summary>Owned consumable allocation (items mode only)</summary>'+grid(nf('stock','Owned items allocated',f.stock??0,0,10000)+nf('restore','Confirmed PP per item',f.restore??1,1,1000)+nf('itemMinutes','Minutes per use',f.itemMinutes??.1,.1,120,.1))+'<label class="check"><input type="checkbox" name="effectConfirmed" '+(f.effectConfirmed?'checked':'')+'>I confirmed owned quantity and actual PP effect</label></details>'+
 '<label class="check"><input type="checkbox" name="healersConfirmed">Reconfirm saved healing access and effects for this run (Centers/field modes)</label><button type="submit">Simulate farming loop</button></form>';
 if(f.planned)try{
  const sites=f.sites.map(s=>{const row=available.find(x=>x.id===s.id);if(!row)throw Error('A selected rock source is no longer eligible; review it before planning');return {...row,duration:s.duration,ppCost:s.ppCost}});
  const engine=V5FlyAreaAdapter.buildFlyAreaPlanner({routes:V5Routes,graphApi:V5PathGraph,alternativesApi:V5RouteAlternatives,flyApi:V5FlyApproach,context:c});
  const policy={mode:f.mode,stock:f.stock,restore:f.restore,duration:f.itemMinutes,effectConfirmed:f.effectConfirmed};
  const q=V5RecoveryLoop.simulateRecoveryLoop({engine,originId:f.origin,sites,healers:f.healersConfirmed?f.healers:[],policy,pp:{max:f.maxPP,current:f.currentPP},minutesPerTransition:f.minutesPerTransition,horizon:f.horizon});
  h+='<h3>'+q.visits+' modeled rock visits · '+q.heals+' healing stops · '+q.itemUses+' items</h3><p>Finish '+fmt(q.finish)+' · PP remaining '+q.remainingPP+(q.remainingStock===null?'':' · owned allocation remaining '+q.remainingStock)+'</p><p>'+esc(q.notice)+'</p>'+
  q.steps.map((x,i)=>'<details><summary>'+esc((i+1)+'. '+(x.kind==='visit'?x.label:x.kind==='heal'?'Heal at '+x.label:'Use '+x.quantity+' allocated items')+' · '+name(x.areaId))+'</summary><p>'+esc('Start '+fmt(x.start)+' · finish '+fmt(x.finish)+' · PP after '+x.ppAfter+(x.wait?' · wait '+fmt(x.wait):''))+'</p>'+(x.leg?.steps||[]).map(e=>'<p>'+esc(name(e.from)+' → '+name(e.to))+'</p>').join('')+'</details>').join('')+q.excluded.map(x=>'<p>'+esc(available.find(s=>s.id===x.id)?.label+' · '+x.reason)+'</p>').join('')+(q.limitReached?'<p>Simulation visit limit reached (40).</p>':'');
 }catch(err){h+='<p role="alert">'+esc(err.message)+'</p>'}
 return section(tab,'Repeat farming visits with explicit PP recovery policies.')+card('Farming loop',h);
}
document.addEventListener('submit',e=>{
 const k=e.target.dataset.recoveryLoop;if(!k)return;e.preventDefault();
 try{const f=draft(),v=formData(e.target);
 if(k==='region'){if(!regions.includes(v.region))throw Error('Choose region');if(v.region!==f.region){if((f.sites.length||f.healers.length)&&!confirm('Clear this regional loop?'))return;Object.assign(f,{region:v.region,origin:'',sites:[],healers:[],planned:false})}}
 else if(k==='site'){if(f.sites.length>=8||f.sites.some(s=>s.id===v.id)||!sources(f,context(),Date.now()).some(s=>s.id===v.id))throw Error('Choose a unique eligible rock, maximum eight');f.sites.push({id:v.id,duration:num(v.duration,.1,1440),ppCost:num(v.ppCost,0,1000)});f.planned=false}
 else if(k==='healer'){if(f.healers.length>=12||by.get(v.areaId)?.region!==f.region||!['center','field'].includes(v.kind)||!v.label.trim()||v.confirmed!==true)throw Error('Confirm exact accessible recovery stop');f.healers.push({areaId:v.areaId,kind:v.kind,label:v.label.trim().slice(0,100),duration:num(v.duration,.1,120),currentAccess:true,repeatable:true,fullPP:true,requiresBattleNow:false});f.planned=false}
 else if(k==='plan'){if(by.get(v.origin)?.region!==f.region||!f.sites.length||!modes.some(x=>x[0]===v.mode))throw Error('Choose origin, rocks and recovery policy');const maxPP=num(v.maxPP,1,1000),currentPP=num(v.currentPP,0,maxPP);if(!Number.isInteger(maxPP)||!Number.isInteger(currentPP)||f.sites.some(s=>!Number.isInteger(s.ppCost)||s.ppCost>maxPP))throw Error('Use whole PP amounts within capacity');if(['centers','field'].includes(v.mode)&&v.healersConfirmed!==true)throw Error('Reconfirm current healer access for this run');if(v.mode==='items'&&v.effectConfirmed!==true)throw Error('Confirm allocated owned items and effect');Object.assign(f,{origin:v.origin,mode:v.mode,maxPP,currentPP,minutesPerTransition:num(v.minutesPerTransition,.1,120),horizon:num(v.horizon,1,1440),stock:num(v.stock,0,10000),restore:num(v.restore,1,1000),itemMinutes:num(v.itemMinutes,.1,120),effectConfirmed:v.effectConfirmed===true,healersConfirmed:v.healersConfirmed===true,planned:true})}
 save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-loop-remove-site],[data-loop-remove-healer]');if(!b)return;const f=draft(),rows=b.dataset.loopRemoveSite!==undefined?f.sites:f.healers,i=Number(b.dataset.loopRemoveSite??b.dataset.loopRemoveHealer);if(Number.isInteger(i)&&i>=0&&i<rows.length){rows.splice(i,1);f.planned=false;save();rerender()}});
const old=renderers['Rock revisit timers'];if(old)renderers['Rock revisit timers']=()=>card('Repeat farming loops',btn('go','Plan recovery-aware loop','Adventure|Recovery farming loops'))+old();
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
