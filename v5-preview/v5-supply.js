/* Shared, manual item inventory and shopping requirements. */
const V5Supply=(function(){
'use strict';
const whole=(x,min,max)=>{if(x===''||x==null||!Number.isSafeInteger(Number(x))||Number(x)<min||Number(x)>max)throw Error('Invalid quantity or item ID');return Number(x)};
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
function resolve(needs,items){
 if(!Array.isArray(needs)||needs.length>1000||!Array.isArray(items))throw Error('Invalid supply requirements');
 const by=new Map(),names=new Map();for(const x of items){by.set(x.id,x);const k=norm(x.name),a=names.get(k)||[];a.push(x);names.set(k,a)}
 const totals=new Map();for(const x of needs){const qty=whole(x.qty,0,1e9);if(!qty)continue;const choices=x.id==null?names.get(norm(x.name))||[]:[by.get(whole(x.id,0,1e9))].filter(Boolean);if(choices.length!==1)throw Error('Item is missing or ambiguous: '+String(x.name??x.id)+'; use exact official item ID in the supply list');const id=choices[0].id;totals.set(id,whole((totals.get(id)||0)+qty,0,1e9))}
 return [...totals].map(([id,qty])=>({id,qty}));
}
function snapshot(source,label,needs,items,at=Date.now()){
 if(typeof source!=='string'||!source.trim()||source.length>100||typeof label!=='string'||!label.trim()||label.length>160||!Number.isFinite(at)||at<=0)throw Error('Invalid request identity');
 return {source,label,at,needs:resolve(needs,items)};
}
function setStock(input,items,at=Date.now()){
 const id=whole(input.id,0,1e9);if(!items.some(x=>x.id===id))throw Error('Unknown official item');return {id,qty:whole(input.qty,0,1e9),price:input.price===''||input.price==null?null:whole(input.price,0,1e9),at};
}
function shopping(stock,requests,items,observed={}){
 if(!Array.isArray(stock)||stock.length>10000||!Array.isArray(requests)||requests.length>100)throw Error('Invalid supply list');
 const known=new Map(items.map(x=>[x.id,x.name])),have=new Map(),total=new Map(),sources=new Set();
 for(const s of stock){const id=whole(s.id,0,1e9);if(have.has(id))throw Error('Duplicate stock item');have.set(id,{qty:whole(s.qty,0,1e9),price:s.price==null?null:whole(s.price,0,1e9)})}
 for(const s of requests){if(sources.has(s.source)||!Array.isArray(s.needs)||s.needs.length>1000)throw Error('Duplicate or invalid supply request');sources.add(s.source);for(const x of s.needs){const id=whole(x.id,0,1e9),q=whole(x.qty,0,1e9),v=total.get(id)||{id,required:0,requests:[]};v.required=whole(v.required+q,0,1e9);v.requests.push({source:s.source,label:s.label,qty:q});total.set(id,v)}}
 let knownCost=0,unpriced=0;const rows=[...total.values()].map(v=>{const h=have.get(v.id),owned=h?.qty??0,quote=observed[v.id],price=h?.price??(Number.isSafeInteger(quote?.price)&&quote.price>0&&quote.price<=1e9?quote.price:null),priceSource=h?.price!=null?{source:'manual quote',price:h.price}:price!==null?quote:null,buy=Math.max(0,v.required-owned),cost=buy===0?0:price===null?null:whole(buy*price,0,Number.MAX_SAFE_INTEGER);if(cost===null)unpriced++;else knownCost=whole(knownCost+cost,0,Number.MAX_SAFE_INTEGER);return {...v,name:known.get(v.id)||'#'+v.id,owned,stockKnown:!!h,price,priceSource,buy,cost}});
 return {rows:rows.sort((a,b)=>a.name.localeCompare(b.name)),knownCost,unpriced,total:unpriced?null:knownCost};
}
function incenseNeed(t){const allowed=['Sea Incense','Lax Incense','Full Incense','Odd Incense','Rock Incense','Rose Incense','Pure Incense','Luck Incense','Wave Incense'];if(!allowed.includes(t.incenseItem)||t.items.filter(i=>i===-3).length!==1)throw Error('Invalid incense requirement');return t.incenseItem}
function breedingNeeds(tree){
 const names=['Power Weight','Power Bracer','Power Belt','Power Lens','Power Band','Power Anklet'],out=[];let count=0;function walk(t){if(++count>63||!t)throw Error('Invalid breeding tree');if(t.kind==='owned'||t.kind==='market')return;if(t.kind!=='breed'||!Array.isArray(t.parents)||t.parents.length!==2||!Array.isArray(t.items)||t.items.length!==2)throw Error('Invalid breeding step');for(const i of t.items){if(i===-4){if(t.lightBallMoveId!==344||t.items.filter(x=>x===-4).length!==1)throw Error('Invalid Light Ball requirement');out.push({name:'Light Ball',qty:1})}else if(i===-3)out.push({name:incenseNeed(t),qty:1});else if(i===-2)out.push({name:'Everstone',qty:1});else if(i>=0&&i<6&&Number.isInteger(i))out.push({name:names[i],qty:1});else if(i!==-1)throw Error('Unknown breeding item')}t.parents.forEach(walk)}walk(tree);return out;
}
function availableStock(stock,requests,excludeSource){
 if(!Array.isArray(stock)||!Array.isArray(requests))throw Error('Invalid shared inventory');
 const reserved=new Map();for(const r of requests){if(r.source===excludeSource)continue;for(const n of r.needs){const k=whole(n.id,0,1e9),q=whole(n.qty,0,1e9);reserved.set(k,whole((reserved.get(k)||0)+q,0,1e9))}}
 const quantities={},prices={};for(const row of stock){const k=whole(row.id,0,1e9);if(Object.hasOwn(quantities,k))throw Error('Duplicate stock item');quantities[k]=Math.max(0,whole(row.qty,0,1e9)-(reserved.get(k)||0));if(row.price!=null)prices[k]=whole(row.price,0,1e9)}
 return {stock:quantities,prices};
}
function projectSource(project){if(typeof project?.id!=='string'||!project.id||project.id.length>80)throw Error('Invalid breeding project ID');return 'breeding-project:'+project.id}
function remainingBreedingNeeds(project){
 if(project.closedForRecoveryV5)return [];
 const completed=new Set((project.completedSteps||[]).map(x=>x.stepId)),names=['Power Weight','Power Bracer','Power Belt','Power Lens','Power Band','Power Anklet'],out=[];let count=0;const steps=new Set();
 function walk(t,id){
  if(++count>63||!t)throw Error('Invalid breeding tree');
  if(t.kind==='owned'||t.kind==='market')return;
  if(t.kind!=='breed'||!Array.isArray(t.parents)||t.parents.length!==2||!Array.isArray(t.items)||t.items.length!==2)throw Error('Invalid breeding step');
  steps.add(id);
  for(const i of t.items){if(i===-4){if(t.lightBallMoveId!==344||t.items.filter(x=>x===-4).length!==1)throw Error('Invalid Light Ball requirement');if(!completed.has(id))out.push({name:'Light Ball',qty:1});continue}if(i===-3){const name=incenseNeed(t);if(!completed.has(id))out.push({name,qty:1});continue}if(i!==-2&&i!==-1&&(!Number.isInteger(i)||i<0||i>5))throw Error('Unknown breeding item');if(!completed.has(id)&&i!==-1)out.push({name:i===-2?'Everstone':names[i],qty:1})}
  t.parents.forEach((p,i)=>walk(p,id+'.'+i));
 }
 walk(project.tree,'root');
 if(steps.size!==project.steps||completed.size!==(project.completedSteps||[]).length||[...completed].some(id=>!steps.has(id)))throw Error('Invalid breeding project progress');
 return out;
}
function remainingEvolutionNeeds(project){
 if(project.closedForRecoveryV5||!project.evolutionPath||project.evolutionCompletion)return [];
 const steps=project.evolutionPath.steps;
 if(!Array.isArray(steps)||steps.length>12)throw Error('Invalid evolution route');
 return steps.filter(s=>['ITEM','ITEM_MALE','ITEM_FEMALE','TRADE_WITH_ITEM'].includes(s.record?.type)).map(s=>{
  const id=s.record.val;if(!Number.isSafeInteger(id)||id<=0)throw Error('Evolution item ID unresolved; review the export');
  return {id,qty:1};
 });
}
function syncBreedingRequest(requests,project,items,{enable=false,at=Date.now()}={}){
 const source=projectSource(project),existing=requests.find(x=>x.source===source);if(project.closedForRecoveryV5)return requests.filter(x=>x.source!==source);
 if(!enable&&!existing)return requests;
 const next=snapshot(source,'Remaining breeding: '+project.targetName,[...remainingBreedingNeeds(project),...remainingEvolutionNeeds(project)],items,at);
 const rows=requests.filter(x=>x.source!==source);
 if(rows.length>=100)throw Error('Maximum 100 requests');
 return [...rows,next];
}
function evGoalSource(goal){if(typeof goal?.id!=='string'||!goal.id||goal.id.length>80)throw Error('Invalid training goal ID');return 'ev-goal:'+goal.id}
function evGoalNeeds(review){
 if(!review?.observation||!Array.isArray(review.rows)||review.rows.length!==6)throw Error('Current EV snapshot unavailable; refresh inventory');
 return review.rows.map((r,i)=>({name:['Pomeg Berry','Kelpsy Berry','Qualot Berry','Hondew Berry','Grepa Berry','Tamato Berry'][i],qty:whole(r.berries,0,26)}));
}
// Resolve linked goals on demand, so a fresh inventory import changes shopping requirements without rewriting actual stock.
function liveEVRequests(requests,goals,review,items,consumed=new Set()){
 const by=new Map(goals.map(g=>[evGoalSource(g),g])),linked=new Set(),warnings=[],rows=[];
 for(const r of requests){
  if(!r.source.startsWith('ev-goal:')){rows.push(r);continue}
  const g=by.get(r.source);
  if(!g){warnings.push(r.label+': saved goal missing; excluded');continue}
  if(consumed.has(g.objectId)){warnings.push(r.label+': Pokémon consumed; excluded');continue}
  if(linked.has(g.objectId)){warnings.push(r.label+': alternate goal for same Pokémon; excluded');continue}
  linked.add(g.objectId);
  try{const result=review(g);rows.push(snapshot(r.source,r.label,evGoalNeeds(result),items,Date.parse(result.observation.importedAt)))}catch(e){warnings.push(r.label+': '+e.message+'; excluded')}
 }
 return {requests:rows,warnings};
}
function buildGoalSource(g){if(typeof g?.id!=='string'||!g.id||g.id.length>80)throw Error('Invalid build goal ID');return 'build-goal:'+g.id}
function liveBuildRequests(requests,goals,review,items,consumed=new Set()){
 const by=new Map(goals.map(g=>[buildGoalSource(g),g])),linked=new Set(),rows=[],warnings=[];
 for(const r of requests){if(!r.source.startsWith('build-goal:')){rows.push(r);continue}const g=by.get(r.source);
 if(!g||consumed.has(g.objectId)||linked.has(g.objectId)){warnings.push(r.label+': missing, consumed or alternate build; excluded');continue}
 linked.add(g.objectId);try{const x=review(g);rows.push(snapshot(r.source,r.label,x.needs,items));warnings.push(...x.warnings.map(w=>r.label+': '+w))}catch(e){warnings.push(r.label+': '+e.message+'; excluded')}
 }
 return {requests:rows,warnings};
}

function liveBreedingRequests(requests,projects,items,review){
 const by=new Map(projects.map(p=>[projectSource(p),p])),warnings=[],claimed=new Set(),resolved=new Map();
 const links=requests.filter(r=>r.source.startsWith('breeding-project:')).map((r,i)=>({r,i,p:by.get(r.source)})).sort((a,b)=>Number(b.p?.reservationV5===true)-Number(a.p?.reservationV5===true)||Number(!!b.p?.completedSteps?.length)-Number(!!a.p?.completedSteps?.length)||a.i-b.i);
 for(const {r,p} of links){
  if(!p){warnings.push(r.label+': saved breeding project missing; excluded');continue}
  try{
   const q=review(p),keys=q.rows.map(x=>JSON.stringify([x.kind,x.id]));
   if(q.conflicts||keys.some(k=>claimed.has(k))){warnings.push(r.label+': overlapping or consumed parent; alternate request excluded');continue}
   const s=snapshot(r.source,r.label,[...remainingBreedingNeeds(p),...remainingEvolutionNeeds(p)],items,r.at);
   keys.forEach(k=>claimed.add(k));resolved.set(r.source,s);
  }catch(e){warnings.push(r.label+': '+e.message+'; excluded pending review')}
 }
 return {requests:requests.flatMap(r=>r.source.startsWith('breeding-project:')?(resolved.has(r.source)?[resolved.get(r.source)]:[]):[r]),warnings};
}

// League shopping targets are total quantities, not deficits. Shared stock is deducted only in shopping().
function leagueSupplySource(key){
 if(typeof key!=='string'||!/^(Kanto|Johto|Hoenn|Sinnoh|Unova):(league|castle)$/.test(key))throw Error('Invalid league supply segment');
 return 'league-prep:'+key;
}
function leagueSupplyPreview(rows,items,stock,requests,source){
 if(!Array.isArray(rows)||rows.length>20)throw Error('Invalid league item targets');
 const names=new Map();for(const x of items){const key=norm(x.name);names.set(key,[...(names.get(key)||[]),x])}
 const seen=new Set(),ids=new Set(),warnings=[],out=[];
 const available=availableStock(stock,requests,source);
 for(const x of rows){
  if(typeof x.name!=='string'||!x.name.trim()||x.name.length>80||seen.has(norm(x.name)))throw Error('Invalid or duplicate league item name');
  seen.add(norm(x.name));const choices=names.get(norm(x.name))||[],ref=choices.length===1?choices[0]:null;
  const target=x.target==null||x.target===''?null:whole(x.target,0,9999),modeled=x.modeled==null?null:whole(x.modeled,0,9999),local=x.stock==null?null:whole(x.stock,0,9999);
  if(ref&&ids.has(ref.id))throw Error('Duplicate league item ID');if(ref)ids.add(ref.id);
  const known=ref&&Object.hasOwn(available.stock,ref.id),free=known?available.stock[ref.id]:null,shared=ref?stock.find(s=>s.id===ref.id)?.qty??null:null;
  const status=!ref?(choices.length?'Ambiguous official item name':'Not found in imported items'):target===null?'Target not confirmed':!known?'Shared stock unknown':'Ready';
  if(target>0&&!ref)warnings.push(x.name+': '+status);
  if(ref&&local!==null&&shared!==null&&local!==shared)warnings.push(x.name+': league count differs from shared stock; review before shopping');
  out.push({name:x.name,id:ref?.id??null,target,modeled,local,shared,free,buy:target===null||free===null?null:Math.max(0,target-free),status});
 }
 return {rows:out,warnings,needs:out.filter(x=>x.target>0&&x.id!==null).map(x=>({id:x.id,qty:x.target})),unresolved:out.filter(x=>x.target>0&&x.id===null).length};
}
function leagueSupplySnapshot(key,attempt,lock,preview,items,at=Date.now()){
 if(!attempt||typeof attempt.signature!=='string'||!Number.isInteger(attempt.restarts)||attempt.restarts<0||!Array.isArray(attempt.won)||attempt.complete||!lock||lock.signature!==attempt.signature||lock.restarts!==attempt.restarts||!Array.isArray(lock.ids)||!lock.ids.length||lock.ids.length>6||new Set(lock.ids).size!==lock.ids.length)throw Error('Review a locked unfinished league attempt');
 if(preview.unresolved||!preview.needs.length)throw Error('Confirm positive targets with unique official item names');
 return {...snapshot(leagueSupplySource(key),'League preparation: '+key+' · attempt '+(attempt.restarts+1)+' · after '+attempt.won.length+' wins',preview.needs,items,at),league:{key,signature:attempt.signature,restarts:attempt.restarts,won:[...attempt.won],ids:[...lock.ids]}};
}
function liveLeagueRequests(requests,draft){
 const rows=[],warnings=[];
 for(const r of requests){
  if(!r.source.startsWith('league-prep:')){rows.push(r);continue}
  const m=r.league,a=draft?.attempts?.[m?.key],l=draft?.locks?.[m?.key];
  let valid=false;try{valid=!!m&&r.source===leagueSupplySource(m.key)&&l?.signature===m.signature&&l.restarts===m.restarts&&JSON.stringify(l.ids)===JSON.stringify(m.ids)&&(!a?m.restarts===0&&m.won.length===0:a.signature===m.signature&&a.restarts===m.restarts&&JSON.stringify(a.won)===JSON.stringify(m.won))}catch{}
  if(valid)rows.push(r);else warnings.push(r.label+': attempt or stage changed; excluded until a new shopping target is saved');
 }
 return {requests:rows,warnings};
}
return {leagueSupplySource,leagueSupplyPreview,leagueSupplySnapshot,liveLeagueRequests,liveBreedingRequests,resolve,snapshot,setStock,shopping,breedingNeeds,availableStock,projectSource,remainingBreedingNeeds,remainingEvolutionNeeds,syncBreedingRequest,evGoalSource,evGoalNeeds,liveEVRequests,buildGoalSource,liveBuildRequests};
})();if(typeof module!=='undefined'&&module.exports)module.exports=V5Supply;
