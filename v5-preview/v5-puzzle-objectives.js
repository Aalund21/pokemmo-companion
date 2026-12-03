/* Objective-specific reference selection, never a confirmed tile route. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-references.js'):root.V5PuzzleReferences);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleObjectives=a})(globalThis,function(R){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Only explicit target bindings; no inference from fuzzy names or arbitrary floor labels.
// Checkpoint indices refer to the existing source-listed sequence, not game commands.
const bindings={
 'hoenn:abandoned-ship':{
  'item:b1f-locked-rooms-room-1-key-2':[0,1,2],
  'item:b1f-locked-rooms-room-4-key-4':[0,1,2,3],
  'item:b1f-locked-rooms-room-6-key-5':[0,1,2,3,4],
  'item:b1f-locked-rooms-room-2-key-3':[0,1,2,3,4,5],
  'item:b1f-locked-rooms-scanner-6':[0,1,2,3,4,5,6]
 },
 'kanto:pokemon-mansion':{'item:secret-key-14':[0,1,2]},
 'kanto:silph-co':{
  'item:5f-card-key':[0],'item:7f-lapras':[1],
  'trainer:npc:kanto:silph-co:7f-rival-gary':[1],
  'trainer:npc:kanto:silph-co:11f-boss-giovanni':[3],
  'item:11f-master-ball':[3]
 },
 'hoenn:mirage-tower':{'item:4f-claw-fossil':[0,1,2],'item:4f-root-fossil':[0,1,2]},
 'sinnoh:solaceon-ruins':{'item:hm-defog':[0,1,2,3,4,5,6],'item:mind-plate':[0,1,2,3,4,5,6],'item:nugget':[0,1,2,3,4,5,6],'item:potion':[0,1,2,3,4,5,6]},
 'johto:ilex-forest':{'item:cut':[0,1]},
 'johto:ice-path':{'item:waterfall':[0,1]}
};
function choices(route){
 if(!R.reference(route?.id))return [];
 const rows=[];
 for(const [kind,items] of [['item',route.items],['trainer',route.trainers]]){
  if(!Array.isArray(items))continue;
  const counts=new Map();for(const x of items)counts.set(x?.id,(counts.get(x?.id)||0)+1);
  for(const x of items)if(typeof x?.id==='string'&&counts.get(x.id)===1&&typeof x.name==='string')rows.push({id:kind+':'+x.id,kind,name:x.name,floor:x.floor||null,location:x.location||null,requires:Array.isArray(x.requires)?x.requires.slice():null,choiceGroup:x.choiceGroup||null});
 }
 // A connection is a reference target, not necessarily an accessible exit.
 const cs=Array.isArray(route.connections)?route.connections:[];
 for(let n=0;n<cs.length;n++){const x=cs[n];if(typeof x?.name==='string')rows.push({id:'connection:'+n,kind:'connection',name:x.name,floor:null,location:x.direction||null,requires:Array.isArray(x.requires)?x.requires.slice():null,choiceGroup:null});}
 return rows;
}
// A checkpoint is a previously recorded acquisition, not proof that the key
// is still in the bag, a door is open, or the character is in that room.
const acquisitionSteps={
 'hoenn:abandoned-ship':{2:'b1f-locked-rooms-room-1-key-2',3:'b1f-locked-rooms-room-4-key-4',4:'b1f-locked-rooms-room-6-key-5',5:'b1f-locked-rooms-room-2-key-3',6:'b1f-locked-rooms-scanner-6'},
 'kanto:silph-co':{0:'5f-card-key'},
 'kanto:pokemon-mansion':{2:'secret-key-14'},
 'johto:ice-path':{1:'waterfall'},
 'johto:ilex-forest':{1:'cut'}
};
function progress(route,target,checks){
 if(target.kind==='connection')return 'not-tracked';
 const kind=target.kind==='item'?'items':'trainers',id=target.id.slice(target.kind.length+1);
 const entries=(route[kind]||[]).filter(x=>x.id===id);
 if(entries.length!==1)return 'unknown';
 const entry=entries[0],read=x=>checks?.[JSON.stringify([route.id,kind,x.id])]===true;
 if(kind==='items'&&entry.choiceGroup){
  const chosen=route.items.filter(x=>x.choiceGroup===entry.choiceGroup&&read(x));
  if(chosen.length>1)return 'conflicting-choice';
  if(chosen.length===1&&chosen[0].id!==id)return 'alternative-recorded';
 }
 if(read(entry))return kind==='items'&&entry.repeat?'previously-collected-repeatable':'recorded-complete';
 return 'not-recorded';
}
function plan(route,id,checks={}){
 const ref=R.reference(route?.id),target=choices(route).find(x=>x.id===id);
 if(!ref||!target)return null;
 const indices=bindings[route.id]?.[id],cp=ref.checkpoint;
 const valid=Array.isArray(indices)&&cp&&indices.every(n=>Number.isInteger(n)&&n>=0&&n<cp.steps.length);
 const steps=valid?indices.map(n=>cp.steps[n]):[];
 const targetStatus=progress(route,target,checks);
 const details=valid?indices.map(n=>{
  const itemId=acquisitionSteps[route.id]?.[n],entries=itemId?(route.items||[]).filter(x=>x.id===itemId):[];
  const recorded=entries.length===1&&checks?.[JSON.stringify([route.id,'items',itemId])]===true;
  return {instruction:cp.steps[n],acquisitionId:entries.length===1?itemId:null,recordedAcquisition:recorded,requiresRecheck:recorded};
 }):[];
 return {target,steps,details,targetStatus,recordedAcquisitions:details.filter(x=>x.recordedAcquisition).length,status:steps.length?'source-checkpoints':'target-location-only',source:steps.length?cp.source:route.source?.url||null,limit:steps.length?cp.limit:'No target-specific puzzle path established. Use the area reference and confirm access in game.',exactPathVerified:false,routable:false,automatic:false};
}
function render(route,selected='',checks={}){
 const rows=choices(route);if(!rows.length)return '';
 const q=plan(route,selected,checks);
 return '<details '+(q?'open':'')+'><summary>Choose puzzle objective</summary><p>Choose an item, battle or connection. This selects reference guidance only, not a live route or completion.</p><form data-puzzle-objective="1"><input type="hidden" name="area" value="'+esc(route.id)+'"><label>Target<select name="objective"><option value="">General area reference</option>'+['item','trainer','connection'].map(k=>'<optgroup label="'+esc(k==='item'?'Items':k==='trainer'?'Battles':'Connections')+'">'+rows.filter(x=>x.kind===k).map(x=>'<option value="'+esc(x.id)+'" '+(q?.target.id===x.id?'selected':'')+'>'+esc(x.name+(x.floor?' · '+x.floor:''))+'</option>').join('')+'</optgroup>').join('')+'</select></label><button type="submit">Show objective</button></form>'+(q?'<h4>'+esc(q.target.name)+'</h4><p>'+esc([q.target.floor,q.target.location,q.target.requires===null?'Requirements unknown':q.target.requires.length?'Listed requirements: '+q.target.requires.join(', '):'No requirements listed'].filter(Boolean).join(' · '))+'</p>'+(q.target.choiceGroup?'<p>Alternative reward; check your previous choice. Do not assume both rewards are obtainable.</p>':'')+(q.targetStatus==='recorded-complete'?'<p>Objective already marked complete in this character’s records. Reference retained for revisits.</p>':q.targetStatus==='previously-collected-repeatable'?'<p>Previously collected; current repeat availability is unknown.</p>':q.targetStatus==='alternative-recorded'?'<p>Another reward in this choice group is already recorded. Review the choice before attempting this target.</p>':q.targetStatus==='conflicting-choice'?'<p>Conflicting reward choices recorded. Resolve the existing collection records before planning.</p>':'')+(q.details.length?'<ol>'+q.details.map(s=>'<li>'+esc(s.instruction)+(s.recordedAcquisition?'<small> · Acquisition recorded; confirm current possession or access. Walking and door access are not inferred.</small>':'')+'</li>').join('')+'</ol>':'')+'<p>'+esc(q.limit)+'</p><small>Exact tile path not verified.</small>':'')+'</details>';
}
return {choices,plan,render,progress};
});
