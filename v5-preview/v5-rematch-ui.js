/* Integrate official per-opponent rules into the isolated v5 preview. */
(function(){
'use strict';
const oldActivities=activities,oldStatus=status,oldRemaining=remainingWins,oldNext=nextAt;
activities=function(){return oldActivities().flatMap(a=>a.id==='gym:Unova:0'?['Cilan','Chili','Cress'].map(name=>({...a,id:'gym:Unova:striaton-'+name.toLowerCase(),name:name+' — Striaton'})):[a]);};
const confirmed=()=>V().rematchRegions??={};
const individual=a=>!!V5Rematch.kind(a.id);
function eligibility(a,now=Date.now()){return V5Rematch.evaluate(a,V().activity,activities().filter(individual).map(x=>x.id),confirmed(),now);}
status=function(a,s,now=Date.now()){return individual(a)?eligibility(a,now):oldStatus(a,s,now);};
remainingWins=function(a,s){return individual(a)?(eligibility(a).gate??5):oldRemaining(a,s);};
nextAt=function(a,s){if(!individual(a))return oldNext(a,s);const z=eligibility(a);return !z.locked&&s.last>0&&s.last<=Date.now()?Math.max(s.last+(V5Rematch.kind(a.id)==='gym'?18:6)*3600000,Number(s.override)||0):0;};
function panel(){return card('Individual rematch rules',`<p>Confirm the Elite Four separately for each region. A normal trainer has a six-hour cooldown; a gym leader has an eighteen-hour cooldown. Both also require five other eligible wins. Log individual opponents, not route completions or anonymous wins. Unlogged opponents remain unverified. The old combined Striaton record is retained but not counted as three victories.</p><form data-v5rematch="regions">${regions.map(r=>`<label class="check"><input type="checkbox" name="${esc(r)}" ${confirmed()[r]===true?'checked':''}>${esc(r)} Elite Four defeated</label>`).join('')}<button type="submit">Save regional unlocks</button></form>${L(V4_LINKS.rematch,'Official rules')}`)+details('Add an individual eligible trainer',`<p>Add only a confirmed rematchable NPC that is not already listed. Use a distinguishing location.</p><form data-v5rematch="trainer">${grid(field('name','Trainer name','','text','required maxlength="100"')+field('location','Location','','text','required maxlength="100"')+select('region','Region',regions,'Unova'))}<button type="submit">Add trainer</button></form>`,'v5rematch-add');}
for(const k of ['Timers','Routes']){const old=renderers[k];renderers[k]=()=>panel()+old();}
document.addEventListener('submit',e=>{const kind=e.target.dataset.v5rematch;if(!kind)return;e.preventDefault();const f=formData(e.target);if(kind==='regions'){for(const r of regions)confirmed()[r]=f[r]===true;}else if(kind==='trainer'){const name=String(f.name||'').trim(),location=String(f.location||'').trim();if(!name||!location||!regions.includes(f.region))return;if(activities().some(a=>individual(a)&&a.region===f.region&&a.name.toLowerCase()===name.toLowerCase()&&String(a.location||'').toLowerCase()===location.toLowerCase())){alert('That trainer is already listed.');return;}V().customActivity.push({id:'npc:custom:'+uid(),name,location,region:f.region,frequency:'6h',mode:'rolling',hours:6,eligible:true,note:f.region+' · '+location+' · User-confirmed rematchable trainer',url:V4_LINKS.rematch});}rerender();});
rerender();
})();
