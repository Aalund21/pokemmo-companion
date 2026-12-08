/* v5 local planners; no bundled game records. */
const V5Planner=(function planner(){
'use strict';
const S=['hp','attack','defense','sp_attack','sp_defense','speed'];
const integer=(v,lo,hi)=>{if(v===''||v===null||v===undefined||!Number.isInteger(Number(v))||Number(v)<lo||Number(v)>hi)throw Error('Expected integer '+lo+'–'+hi);return Number(v)};
const nonneg=v=>{if(v===''||v==null||!Number.isFinite(+v)||+v<0)throw Error('Enter a nonnegative number');return +v};
const six=(a,max)=>{if(!Array.isArray(a)||a.length!==6)throw Error('Six stats required');return a.map(x=>integer(x,0,max))};
function familyIndex(ref){const by=new Map(ref.map(x=>[x.id,x])),parents=new Map();for(const x of ref)for(const e of x.evolutions||[]){if(!by.has(e.id))continue;const a=parents.get(e.id)||[];a.push(x.id);parents.set(e.id,a)}function roots(id,seen=new Set()){if(seen.has(id))return [];const p=parents.get(id);return p?.length?[...new Set(p.flatMap(x=>roots(x,new Set([...seen,id]))))]:[id]}return {by,roots}}
function parentGenderMatches(p,s){
 if(![-1,0,1].includes(p.gender))return false;
 if(s.egg_groups?.includes('ditto'))return p.gender===-1;
 if(s.gender_ratio===255)return p.gender===-1;
 if(s.gender_ratio===0)return p.gender===0;
 if(s.gender_ratio===254)return p.gender===1;
 if(Number.isInteger(s.gender_ratio)&&s.gender_ratio>0&&s.gender_ratio<254)return p.gender===0||p.gender===1;
 return true; // Older reference snapshots may omit the ratio; do not infer a fixed ratio.
}
function compatible(a,b,idx){const x=idx.by.get(a.species_id),y=idx.by.get(b.species_id);if(!x||!y||typeof a.object_id!=='string'||!a.object_id.trim()||typeof b.object_id!=='string'||!b.object_id.trim()||a.object_id===b.object_id||a.form_id!==0||b.form_id!==0||!parentGenderMatches(a,x)||!parentGenderMatches(b,y))return null;const g=x.egg_groups||[],h=y.egg_groups||[];if(!g.length||!h.length||g.includes('cannot breed')||h.includes('cannot breed'))return null;let mother;if(g.includes('ditto')||h.includes('ditto')){if(g.includes('ditto')&&h.includes('ditto'))return null;mother=g.includes('ditto')?b:a;}else if(a.gender===-1||b.gender===-1){if(a.gender!==-1||b.gender!==-1||x.gender_ratio!==255||y.gender_ratio!==255)return null;const xr=idx.roots(a.species_id),yr=idx.roots(b.species_id);if(xr.length!==1||yr.length!==1||xr[0]!==yr[0])return null;mother=a;}else{if(![0,1].includes(a.gender)||![0,1].includes(b.gender)||a.gender===b.gender||!g.some(k=>h.includes(k)))return null;mother=a.gender===1?a:b;}const r=idx.roots(mother.species_id);return r.length===1?r[0]:null}
const incenseRules=[
 {baby:298,normal:183,item:'Sea Incense',parents:[183,184]},
 {baby:360,normal:202,item:'Lax Incense',parents:[202]},
 {baby:446,normal:143,item:'Full Incense',parents:[143]},
 {baby:439,normal:122,item:'Odd Incense',parents:[122]},
 {baby:438,normal:185,item:'Rock Incense',parents:[185]},
 {baby:406,normal:315,item:'Rose Incense',parents:[315,407]},
 {baby:433,normal:358,item:'Pure Incense',parents:[358]},
 {baby:440,normal:113,item:'Luck Incense',parents:[113,242]},
 {baby:458,normal:226,item:'Wave Incense',parents:[226],note:'Wiki also lists Remoraid in party; confirm this condition in daycare.'}
];
// Evolutionary root and default egg species differ for incense families.
function defaultHatchRoot(root,idx){
 if(!idx.by.has(root))return null;
 const rule=incenseRules.find(r=>r.baby===root);
 if(!rule)return root;
 const roots=idx.roots(rule.normal);
 return idx.by.has(rule.normal)&&roots.length===1&&roots[0]===root?rule.normal:null;
}
function breedingTarget(id,idx){
 if(!idx.by.has(id))return null;
 const roots=idx.roots(id);if(roots.length!==1)return null;
 const hatch=defaultHatchRoot(roots[0],idx);
 // Explicit baby target must use the special item calculator, never silently hatch the adult.
 if(hatch!==roots[0]&&id===roots[0])return null;
 return hatch;
}
function compatibleHatch(a,b,idx){const root=compatible(a,b,idx);return root===null?null:defaultHatchRoot(root,idx);}
function protectedMon(p,ids=[]){return ids.includes(p.object_id)||p.location==='party'||p.locations?.includes('party')||p.shiny||p.secret_shiny||p.alpha||p.hidden_ability||p.capture_data?.fateful_encounter||p.ribbons?.length>0||p.particles?.length>0||![-1,0,1].includes(p.gender)}
function breeding(records,ref,targetId,wanted,nature,prices,protectedIds=[]){const idx=familyIndex(ref),r=idx.roots(targetId);if(!idx.by.has(targetId)||r.length!==1)throw Error('Target family is ambiguous or unavailable');const target=breedingTarget(targetId,idx);if(!idx.by.get(target)?.egg_groups?.some(g=>g!=='cannot breed'&&g!=='ditto'))throw Error('Target not supported for breeding');const desired=[...new Set(wanted.map(i=>integer(i,0,5)))];if(!desired.length&& !nature)throw Error('Choose target IVs or a nature');const brace=nonneg(prices.brace),stone=nonneg(prices.stone),gender=nonneg(prices.gender),pool=records.filter(x=>x&&typeof x.object_id==='string'&&x.object_id.trim()&&x.form_id===0&&!protectedMon(x,protectedIds)&&Array.isArray(x.iv)&&x.iv.length===6&&x.iv.every(v=>Number.isInteger(v)&&v>=0&&v<=31)&&idx.by.has(x.species_id)&&parentGenderMatches(x,idx.by.get(x.species_id)));const identities=records.filter(x=>x&&typeof x.object_id==='string'&&x.object_id.trim()).map(x=>x.object_id);if(new Set(identities).size!==identities.length)throw Error('Deduplicate owned records first');if(pool.length>500)throw Error('Narrow inventory to 500 eligible Pokémon or fewer');const results=[];let pairs=0,completeCount=0;for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){let a=pool[i],b=pool[j];if(compatibleHatch(a,b,idx)!==target)continue;pairs++;let best=null;const opts=p=>[-1,...desired.filter(k=>p.iv[k]===31),...(nature&&p.nature_name===nature?[-2]:[])];for(const x of opts(a))for(const y of opts(b)){if(x>=0&&x===y)continue;const guaranteed=desired.filter(k=>a.iv[k]===31&&b.iv[k]===31||x===k||y===k),nat=!nature||x===-2||y===-2,complete=guaranteed.length===desired.length&&nat,cost=(x>=0?brace:x===-2?stone:0)+(y>=0?brace:y===-2?stone:0)+gender,score=guaranteed.length+(nature&&nat?1:0);let v={a,b,items:[x,y],guaranteed,natureGuaranteed:nat,complete,cost,score};if(!best||v.score>best.score||v.score===best.score&&v.cost<best.cost)best=v;}if(best){if(best.complete)completeCount++;results.push(best)}}results.sort((a,b)=>b.score-a.score||a.cost-b.cost);return {target:idx.by.get(target).name,pairs,completeCount,protectedCount:records.length-pool.length,rows:results.slice(0,30)}}
function evPlan(current,target,perBattle,mult=1){current=six(current,252);target=six(target,252);if(current.reduce((a,b)=>a+b,0)>510||target.reduce((a,b)=>a+b,0)>510)throw Error('EV budget exceeds 510');mult=integer(mult,1,2);perBattle=six(perBattle,15);return S.map((stat,i)=>{let remove=Math.max(0,current[i]-target[i]),berries=Math.ceil(remove/10),afterReduction=Math.max(0,current[i]-berries*10),add=Math.max(0,target[i]-afterReduction),yieldEV=perBattle[i]*mult;return {stat,remove,berries,afterReduction,add,yieldEV,battles:yieldEV?Math.ceil(add/yieldEV):null,lastBattleLimit:yieldEV&&add?add%yieldEV||yieldEV:0}})}
function evBudget(values){
 const a=six(values,252),total=a.reduce((s,v)=>s+v,0);
 if(total>510)throw Error('EV budget exceeds 510');
 const effective=a.reduce((s,v)=>s+Math.floor(v/4)*4,0);
 return {total,effective,remaining:510-total,remainder:total-effective,statUnits:effective/4,maxUseful:508};
}
function exactEncounters(needed,options,mult=1){
 needed=integer(needed,0,252);mult=integer(mult,1,2);
 if(!Array.isArray(options)||options.length>100000)throw Error('Invalid encounter options');
 const groups=new Map();
 for(const x of options){
  if(!x||!Number.isInteger(x.total)||x.total<1||x.total>15)continue;
  const yieldEV=x.total*mult;
  let g=groups.get(yieldEV);
  if(!g){g={yieldEV,examples:[],count:0,seen:new Set()};groups.set(yieldEV,g)}
  const key=JSON.stringify([x.species,x.region,x.place,x.method,x.season,x.size,x.levels,x.rarity]);
  if(g.seen.has(key))continue;g.seen.add(key);g.count++;
  if(g.examples.length<3)g.examples.push(x);
 }
 const choices=[...groups.values()].sort((a,b)=>b.yieldEV-a.yieldEV),dp=Array(needed+1).fill(null);dp[0]={battles:0,prev:null,group:null};
 for(let n=1;n<=needed;n++)for(const g of choices){let prior=dp[n-g.yieldEV];if(prior&&(!dp[n]||prior.battles+1<dp[n].battles))dp[n]={battles:prior.battles+1,prev:n-g.yieldEV,group:g}}
 let best=needed;while(best>0&&!dp[best])best--;
 const use=new Map();for(let n=best;n>0;){const x=dp[n];use.set(x.group,(use.get(x.group)||0)+1);n=x.prev}
 return {needed,achieved:best,remaining:needed-best,exact:best===needed,battles:dp[best].battles,steps:[...use].sort((a,b)=>b[0].yieldEV-a[0].yieldEV).map(([g,count])=>({yieldEV:g.yieldEV,count,examples:g.examples,optionCount:g.count}))};
}
function build(spec,moves,role='Auto'){
 if(!spec?.stats||!Array.isArray(spec.moves)||!Array.isArray(spec.types))throw Error('Import species reference');
 const roles=['Auto','Physical attacker','Special attacker','Bulky support','Physical wall','Special wall','Mixed attacker'];
 if(!roles.includes(role))throw Error('Unknown build role');
 const physical=role==='Physical attacker'||(role==='Auto'&&spec.stats.attack>=spec.stats.sp_attack),mixed=role==='Mixed attacker',bulky=['Bulky support','Physical wall','Special wall'].includes(role),defense=role==='Physical wall'||(role==='Bulky support'&&spec.stats.defense<=spec.stats.sp_defense);
 const nature=bulky?(defense?'Bold':'Calm'):mixed?'Naive':physical?'Jolly':'Timid';
 const ev=bulky?[252,0,defense?252:0,0,defense?0:252,4]:mixed?[0,128,0,128,0,252]:[4,physical?252:0,0,physical?0:252,0,252];
 const iv=bulky?[31,0,31,31,31,31]:mixed?[31,31,31,31,31,31]:[31,physical?31:0,31,physical?0:31,31,31];
 const by=new Map(moves.map(m=>[m.id,m])),learned=new Map();
 for(const l of spec.moves){let m=by.get(l.id);if(!m)continue;let entry=learned.get(m.id);if(!entry){entry={...m,method:l.type,level:l.level,methods:[]};learned.set(m.id,entry)}if(!entry.methods.some(x=>x.type===l.type&&x.level===l.level))entry.methods.push({type:l.type,level:l.level})}
 const legal=[...learned.values()],categories=mixed?['Physical','Special']:[bulky?'Special':physical?'Physical':'Special'];
 const rank=legal.filter(m=>categories.includes(m.skill_damage_type)&&Number.isFinite(m.base_power)&&m.base_power>0).map(m=>({...m,score:m.base_power*(spec.types.includes(m.type)?1.5:1)*(Number.isFinite(m.base_accuracy)&&m.base_accuracy>0?Math.min(100,m.base_accuracy)/100:0.75)})).sort((a,b)=>b.score-a.score||a.id-b.id);
 const selected=[],types=new Set();function add(m){if(!m||selected.some(x=>x.id===m.id)||selected.length>=4)return;selected.push(m);types.add(m.type)}
 if(mixed){add(rank.find(m=>m.skill_damage_type==='Physical'));add(rank.find(m=>m.skill_damage_type==='Special'))}
 for(const m of rank)if(!types.has(m.type))add(m);
 for(const m of rank)add(m);
 return {role,nature,ev,physical,bulky,mixed,iv,moves:selected,alternatives:rank.filter(m=>!selected.some(x=>x.id===m.id)).slice(0,20),support:legal.filter(m=>m.skill_damage_type==='Status').slice(0,12),abilities:[...new Set((spec.abilities||[]).map(a=>a.name))]};
}
function compareOwnedBuild(mon,speciesId,build){
 if(!mon||mon.species_id!==speciesId||mon.form_id!==0)throw Error('Choose a matching base-form owned Pokémon');
 const valid=(a,max)=>Array.isArray(a)&&a.length===6&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=max);
 if(!valid(mon.iv,31)||!valid(mon.ev,252)||!valid(build.iv,31)||!valid(build.ev,252))throw Error('Invalid IV or EV data');
 return {id:mon.object_id,natureMatches:mon.nature_name===build.nature,iv:build.iv.map((target,i)=>({target,current:mon.iv[i],matches:target===mon.iv[i]})),ev:build.ev.map((target,i)=>({target,current:mon.ev[i],change:target-mon.ev[i]}))};
}
function farm({plots,recipe,stock,seedYield,berryYield,price,seedPrices,tool,fee,hours,harvestForSeed=0}){plots=integer(plots,1,100000);const n=recipe.length;if(!n||![stock,seedYield,seedPrices].every(a=>Array.isArray(a)&&a.length===n))throw Error('Seed vectors must match');recipe=recipe.map(x=>integer(x,0,3));if(![2,3].includes(recipe.reduce((a,b)=>a+b,0)))throw Error('Recipe needs two or three seeds');stock=stock.map(x=>integer(x,0,100000000));seedYield=seedYield.map(nonneg);seedPrices=seedPrices.map(nonneg);berryYield=nonneg(berryYield);price=nonneg(price);tool=nonneg(tool);fee=nonneg(fee);hours=nonneg(hours);if(!hours||fee>100)throw Error('Invalid duration or fee');const harvest=Math.floor(plots*berryYield);harvestForSeed=integer(harvestForSeed,0,Math.floor(harvest));const needs=recipe.map(x=>x*plots),produced=seedYield.map(x=>Math.floor(x*harvestForSeed)),startBuy=needs.map((x,i)=>Math.max(0,x-stock[i])),repeatBuy=needs.map((x,i)=>Math.max(0,x-produced[i])),sumCost=a=>a.reduce((s,x,i)=>s+x*seedPrices[i],0),sales=(harvest-harvestForSeed)*price*(1-fee/100),net=sales-sumCost(needs)-harvestForSeed*tool+produced.reduce((s,x,i)=>s+Math.min(x,needs[i])*seedPrices[i],0);return {needs,produced,startBuy,repeatBuy,harvest,sales,startCash:sales-sumCost(startBuy)-harvestForSeed*tool,repeatCash:sales-sumCost(repeatBuy)-harvestForSeed*tool,net,perDay:net*24/hours,sustainable:repeatBuy.every(x=>x===0)}}
function extractionOptions(input){
 const base=farm({...input,harvestForSeed:0}),n=base.needs.length,harvest=base.harvest;
 if(harvest>100000)throw Error('Exact extraction search supports up to 100,000 harvested berries; reduce batch size');
 const yields=input.seedYield.map(nonneg),prices=input.seedPrices.map(nonneg),sale=nonneg(input.price)*(1-nonneg(input.fee)/100),tool=nonneg(input.tool);
 let best=null,sustainable=null;
 for(let count=0;count<=harvest;count++){
  let missing=0,purchase=0;
  for(let i=0;i<n;i++){const deficit=Math.max(0,base.needs[i]-Math.floor(yields[i]*count));missing+=deficit;purchase+=deficit*prices[i]}
  const cash=(harvest-count)*sale-count*tool-purchase;
  if(best===null||cash>best.cash+1e-8)best={count,cash};
  if(!missing&&sustainable===null)sustainable={count,cash};
 }
 function summary(x){if(!x)return null;const r=farm({...input,harvestForSeed:x.count});return {extract:x.count,sell:harvest-x.count,repeatCash:r.repeatCash,startCash:r.startCash,produced:r.produced,repeatBuy:r.repeatBuy,sustainable:r.sustainable}}
 const sellAll=summary({count:0}),optimal=summary(best),selfSufficient=summary(sustainable);
 return {harvest,sellAll,optimal,selfSufficient,improvement:optimal.repeatCash-sellAll.repeatCash,sustainabilityCost:selfSufficient?optimal.repeatCash-selfSufficient.repeatCash:null};
}
function eventSeries({start,intervalDays,count,repeatUnit,repeatEvery},from,to,limit=4096){
 start=Number(start);
 if(!Number.isFinite(start)||start<=0||!Number.isFinite(from)||!Number.isFinite(to)||to<from)throw Error('Invalid date');
 limit=integer(limit,1,4096);
 // Keep exact elapsed-day semantics for existing stored series.
 if(repeatUnit===undefined){
  intervalDays=integer(intervalDays,0,365);count=integer(count,1,366);
  if(!intervalDays)count=1;
  return Array.from({length:count},(_,i)=>start+i*intervalDays*86400000).filter(t=>t>=from&&t<=to).slice(0,limit);
 }
 if(!['hour','day','week','month'].includes(repeatUnit))throw Error('Invalid recurrence unit');
 const positive=v=>{if(typeof v!=='number'&&!(typeof v==='string'&&/^\d+$/.test(v)))throw Error('Expected positive recurrence integer');return integer(v,1,Number.MAX_SAFE_INTEGER)};
 repeatEvery=positive(repeatEvery);
 count=count==null||count===''?Number.MAX_SAFE_INTEGER:positive(count);
 if(!Number.isFinite(new Date(start).getTime()))throw Error('Invalid date');
 const origin=new Date(start),year=origin.getFullYear(),month=origin.getMonth(),day=origin.getDate();
 const localTime=[origin.getHours(),origin.getMinutes(),origin.getSeconds(),origin.getMilliseconds()];
 function occurrence(i){
  if(!i)return start;
  const offset=i*repeatEvery;
  if(repeatUnit==='hour'){const at=start+offset*3600000;return at<=8640000000000000?at:Infinity;}
  let d=new Date(start);
  if(repeatUnit==='month'){
   const target=year*12+month+offset,y=Math.floor(target/12),m=target-y*12;
   const leap=y%4===0&&(y%100!==0||y%400===0);
   const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m];
   d.setFullYear(y,m,Math.min(day,days));
  }else d.setDate(day+offset*(repeatUnit==='week'?7:1));
  d.setHours(...localTime);
  return Number.isFinite(+d)?+d:Infinity;
 }
 // Exponential search then binary lower bound. Cost is logarithmic even if the
 // series predates the requested range by many years; only project bounded rows.
 let lo=0,hi=1;
 if(start<from){
  while(hi<count&&occurrence(hi)<from){lo=hi;hi=Math.min(count,hi*2)}
  while(lo+1<hi){const mid=lo+Math.floor((hi-lo)/2);if(occurrence(mid)<from)lo=mid;else hi=mid}
  lo=hi;
 }
 const result=[];
 for(let i=lo;i<count&&i-lo<limit;i++){
  const at=occurrence(i);
  if(at>to)break;
  if(at>=from&&at!==result[result.length-1])result.push(at);
 }
 return result;
}
function timedEncounters(needed,options,{mult=1,singleSeconds=20,horde3Seconds=30,horde5Seconds=35,travelMinutes=5,region='',season=''}={}){
 needed=integer(needed,0,252);mult=integer(mult,1,2);const timings={1:integer(singleSeconds,1,3600),3:integer(horde3Seconds,1,3600),5:integer(horde5Seconds,1,3600)},travel=integer(travelMinutes,0,240)*60;
 if(!Array.isArray(options)||options.length>100000)throw Error('Invalid encounter options');const groups=new Map();
 for(const x of options){if(!x.region||!x.place||region&&x.region!==region||season&&x.season&&x.season!==season||!timings[x.size]||!Number.isInteger(x.total)||x.total<1||x.total>15)continue;const key=JSON.stringify([x.region,x.place]),g=groups.get(key)||{region:x.region,place:x.place,opts:new Map()};const ev=x.total*mult,seconds=timings[x.size],old=g.opts.get(ev);if(!old||seconds<old.seconds)g.opts.set(ev,{ev,seconds,example:x});groups.set(key,g)}
 if(groups.size>2000)throw Error('Filter to a region before optimizing');
 const rows=[];for(const g of groups.values()){const dp=Array(needed+1).fill(null);dp[0]={seconds:0,battles:0};for(let v=1;v<=needed;v++)for(const x of g.opts.values()){const prev=dp[v-x.ev];if(!prev)continue;const seconds=prev.seconds+x.seconds,battles=prev.battles+1;if(!dp[v]||seconds<dp[v].seconds||seconds===dp[v].seconds&&battles<dp[v].battles)dp[v]={seconds,battles,prev:v-x.ev,option:x}}
 let reached=needed;while(reached&&!dp[reached])reached--;if(!reached&&needed)continue;const counts=new Map();for(let i=reached;i>0;){const z=dp[i];counts.set(z.option,(counts.get(z.option)||0)+1);i=z.prev}rows.push({region:g.region,place:g.place,achieved:reached,remaining:needed-reached,exact:needed===reached,battles:dp[reached].battles,battleSeconds:dp[reached].seconds,travelSeconds:travel,totalSeconds:dp[reached].seconds+travel,steps:[...counts].map(([x,count])=>({...x,count}))})}
 rows.sort((a,b)=>b.achieved-a.achieved||a.totalSeconds-b.totalSeconds||a.battles-b.battles||a.place.localeCompare(b.place));
 return {needed,locations:groups.size,rows:rows.slice(0,5),best:rows[0]||null};
}
const natureGrid=[["Hardy","Lonely","Brave","Adamant","Naughty"],["Bold","Docile","Relaxed","Impish","Lax"],["Timid","Hasty","Serious","Jolly","Naive"],["Modest","Mild","Quiet","Bashful","Rash"],["Calm","Gentle","Sassy","Careful","Quirky"]];
function natureFactors(nature){const order=[1,2,5,3,4],row=natureGrid.findIndex(r=>r.includes(nature));if(row<0)throw Error('Choose a recognized nature');const col=natureGrid[row].indexOf(nature),f=Array(6).fill(100);if(row!==col){f[order[row]]=110;f[order[col]]=90}return f}
function calculatedStats(spec,{level=50,iv,ev,nature='Hardy'}){
 level=integer(level,1,100);iv=six(iv,31);ev=six(ev,252);evBudget(ev);
 const factors=natureFactors(nature),base=S.map(k=>integer(spec?.stats?.[k],1,255));
 const stats=base.map((b,i)=>{const n=Math.floor((2*b+iv[i]+Math.floor(ev[i]/4))*level/100);return i===0?(spec.id===292?1:n+level+10):Math.floor((n+5)*factors[i]/100)});
 return {level,iv,ev,nature,stats};
}
function damagePreview({level,power,attack,defense,hp,stab=1,type=1,modifier=1}){
 level=integer(level,1,100);power=integer(power,1,1000);attack=integer(attack,1,100000);defense=integer(defense,1,100000);hp=integer(hp,1,100000);stab=Number(stab);type=Number(type);modifier=Number(modifier);
 if(![1,1.5,2].includes(stab)||![0,.25,.5,1,2,4].includes(type)||!Number.isFinite(modifier)||modifier<=0||modifier>20)throw Error('Invalid damage modifiers');
 const base=Math.floor(Math.floor((Math.floor(2*level/5)+2)*power*attack/defense)/50)+2;
 const rolls=Array.from({length:16},(_,i)=>type===0?0:Math.max(1,Math.floor(Math.floor(base*(85+i)/100)*stab*type*modifier)));
 return {base,rolls,min:rolls[0],max:rolls[15],minPercent:rolls[0]*100/hp,maxPercent:rolls[15]*100/hp,oneHit:rolls.filter(v=>v>=hp).length/16,minHits:rolls[15]?Math.ceil(hp/rolls[15]):null,maxHits:rolls[0]?Math.ceil(hp/rolls[0]):null};
}
function trainingItinerary(requirements,options={}){
 if(!Array.isArray(requirements)||requirements.length>6||new Set(requirements.map(r=>r.stat)).size!==requirements.length||requirements.some(r=>!S.includes(r.stat)))throw Error('Choose distinct EV stats');
 const travel=integer(options.travelMinutes??5,0,240)*60,choices=[],unavailable=[];
 for(const r of requirements){const needed=integer(r.needed,0,252);if(!needed)continue;
 const eligible=trainingOptions(r.options,{region:options.region||'',season:options.season||'',seasonPolicy:options.seasonPolicy||'known'}).rows;
 const z=timedEncounters(needed,eligible,{...options,season:options.seasonPolicy==='all'?'':options.season,travelMinutes:0});if(!z.rows.length){unavailable.push({stat:r.stat,needed});continue}choices.push({stat:r.stat,needed,rows:z.rows})}
 let best=null,evaluated=0;function visit(i,selected,groups,achieved,seconds,battles){if(i===choices.length){evaluated++;const totalSeconds=seconds+groups.size*travel;if(!best||achieved>best.achieved||achieved===best.achieved&&(totalSeconds<best.totalSeconds||totalSeconds===best.totalSeconds&&battles<best.battles))best={selected:selected.slice(),achieved,battleSeconds:seconds,travelSeconds:groups.size*travel,totalSeconds,battles};return}
 const c=choices[i];for(const row of c.rows){const key=JSON.stringify([row.region,row.place]),fresh=!groups.has(key);if(fresh)groups.add(key);selected.push({stat:c.stat,needed:c.needed,...row});visit(i+1,selected,groups,achieved+row.achieved,seconds+row.battleSeconds,battles+row.battles);selected.pop();if(fresh)groups.delete(key)}}
 visit(0,[],new Set(),0,0,0);const grouped=new Map();for(const r of best.selected){const key=JSON.stringify([r.region,r.place]),g=grouped.get(key)||{region:r.region,place:r.place,battles:0,battleSeconds:0,travelSeconds:travel,training:[]};g.battles+=r.battles;g.battleSeconds+=r.battleSeconds;g.training.push(r);grouped.set(key,g)}
 const needed=requirements.reduce((n,r)=>n+Number(r.needed),0);return {...best,needed,remaining:needed-best.achieved,complete:needed===best.achieved,areas:[...grouped.values()],unavailable,evaluated};
}
function gearSuggestions(spec,build,items,stock=[]){
 const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase(),index=new Map();for(const i of items){const k=norm(i.name),a=index.get(k)||[];a.push(i);index.set(k,a)}
 const role=build.bulky?'defensive':build.mixed?'mixed':build.physical?'physical':'special';
 const suggestions={physical:[['Choice Band','Physical damage; move-lock tradeoff'],['Life Orb','Offensive damage; HP cost tradeoff'],['Choice Scarf','Speed; move-lock tradeoff'],['Expert Belt','Super-effective coverage'],['Focus Sash','Potential full-HP survival']],special:[['Choice Specs','Special damage; move-lock tradeoff'],['Life Orb','Offensive damage; HP cost tradeoff'],['Choice Scarf','Speed; move-lock tradeoff'],['Expert Belt','Super-effective coverage'],['Focus Sash','Potential full-HP survival']],mixed:[['Life Orb','Mixed damage; HP cost tradeoff'],['Expert Belt','Super-effective coverage'],['Focus Sash','Potential full-HP survival'],['Leftovers','Sustained recovery']],defensive:[['Leftovers','Sustained recovery'],['Sitrus Berry','Consumable recovery'],['Rocky Helmet','Contact punishment'],['Chesto Berry','Sleep recovery if appropriate'],['Eviolite','Only if eligible to benefit from it']]};
 const rows=suggestions[role].filter(([name])=>name!=='Eviolite'||(spec.evolutions||[]).length>0).flatMap(([name,reason])=>{const match=index.get(norm(name))||[];if(match.length!==1)return [];const x=match[0],s=stock.find(y=>y.id===x.id);return [{id:x.id,name:x.name,reason,owned:s?.qty??null,price:s?.price??null}]});
 const hints={'Intimidate':'Physical defensive pressure','Levitate':'Potential Ground immunity; check exceptions','Guts':'Physical offense when statused','Technician':'Low-power attacking moves','Adaptability':'Same-type offense','Huge Power':'Physical offense','Pure Power':'Physical offense','Sheer Force':'Moves with eligible secondary effects','Flash Fire':'Fire matchup and offense','Water Absorb':'Water matchup and recovery','Volt Absorb':'Electric matchup and recovery','Regenerator':'Switching and recovery','Natural Cure':'Status management','Sturdy':'Potential full-HP survival','Prankster':'Status move priority; check restrictions','Swift Swim':'Rain-dependent speed','Chlorophyll':'Sun-dependent speed','Sand Rush':'Sand-dependent speed','Moxie':'Physical offense after knockouts','Poison Heal':'Poison-dependent recovery','Magic Guard':'Indirect damage protection','Magic Bounce':'Eligible status move reflection','Unaware':'Matchups involving stat changes'};
 const abilities=(spec.abilities||[]).map(x=>({id:x.id,name:x.name,reason:hints[x.name]||'Review ability effects and acquisition in game'}));return {role,rows,abilities};
}
// Saved EV goals compare exact individual identities, not names or species alone.
function evObservation(mon,importedAt){
 if(!mon||typeof mon.object_id!=='string'||!mon.object_id||!Number.isInteger(mon.species_id)||!Number.isInteger(mon.form_id)||!Number.isFinite(Date.parse(importedAt)))throw Error('Import a valid owned Pokémon snapshot');
 const ev=six(mon.ev,252);evBudget(ev);
 return {objectId:mon.object_id,speciesId:mon.species_id,formId:mon.form_id,ev,importedAt:new Date(Date.parse(importedAt)).toISOString()};
}
function saveEVGoal(mon,target,{id,importedAt,at=Date.now(),settings={}}){
 if(typeof id!=='string'||!id||!Number.isFinite(at)||at<=0)throw Error('Invalid training goal identity');
 const baseline=evObservation(mon,importedAt),desired=six(target,252);evBudget(desired);
 const perBattle=six(settings.perBattle??Array(6).fill(1),15),mult=integer(settings.mult??1,1,2);
 return {id,at,name:mon.species_name||'#'+mon.species_id,objectId:baseline.objectId,target:desired,baseline,observations:[],settings:{perBattle,mult}};
}
function reviewEVGoal(goal,records,importedAt){
 const target=six(goal.target,252);evBudget(target);
 const mon=records?.find(x=>x.object_id===goal.objectId);
 if(!mon)return {status:records==null?'Inventory not imported':'Pokémon missing from snapshot',complete:false,rows:[]};
 const observation=evObservation(mon,importedAt);
 if(Date.parse(observation.importedAt)<Date.parse(goal.baseline.importedAt))return {status:'Snapshot predates goal baseline',complete:false,rows:[]};
 const baseline=six(goal.baseline.ev,252),plan=evPlan(observation.ev,target,goal.settings.perBattle,goal.settings.mult);
 const rows=plan.map((x,i)=>({...x,current:observation.ev[i],target:target[i],baseline:baseline[i],delta:observation.ev[i]-baseline[i],distance:Math.abs(observation.ev[i]-target[i]),met:observation.ev[i]===target[i]}));
 const originalDistance=baseline.reduce((n,x,i)=>n+Math.abs(x-target[i]),0),remainingDistance=rows.reduce((n,x)=>n+x.distance,0),complete=rows.every(x=>x.met);
 return {status:complete?'Exact EV targets met in snapshot':'Training remaining',complete,rows,observation,originalDistance,remainingDistance,netProgress:originalDistance-remainingDistance,speciesChanged:observation.speciesId!==goal.baseline.speciesId||observation.formId!==goal.baseline.formId};
}
function captureEVGoal(goal,records,importedAt){
 const r=reviewEVGoal(goal,records,importedAt);
 if(!r.observation)throw Error(r.status);
 const observations=goal.observations||[],last=observations.at(-1)||goal.baseline;
 if(Date.parse(r.observation.importedAt)<=Date.parse(last.importedAt))throw Error('Import a newer inventory snapshot before recording another observation');
 if(observations.length>=200)throw Error('Maximum 200 saved observations per goal');
 return {...goal,observations:[...observations,r.observation]};
}
function saveBuildGoal(mon,spec,build,{id,importedAt,at=Date.now(),moveIds=[],ability='',heldItem='',items=[]}){
 const baseline=evObservation(mon,importedAt);
 if(typeof id!=='string'||!id||!Number.isFinite(at)||at<=0)throw Error('Invalid build goal identity');
 compareOwnedBuild(mon,spec.id,build);evBudget(build.ev);natureFactors(build.nature);
 if(!Array.isArray(moveIds)||moveIds.length>4||new Set(moveIds).size!==moveIds.length||moveIds.some(x=>!Number.isInteger(x)||!spec.moves.some(m=>m.id===x)))throw Error('Choose distinct moves from the imported learnset');
 if(ability&&!spec.abilities?.some(a=>a.name===ability))throw Error('Ability not in species reference');
 if(heldItem&&items.filter(x=>x.name===heldItem).length!==1)throw Error('Held item must match an exact catalog name');
 return {id,at,objectId:baseline.objectId,speciesId:spec.id,name:spec.name,role:build.role,iv:six(build.iv,31),ev:six(build.ev,252),nature:build.nature,moveIds:moveIds.slice(),ability,heldItem,baseline};
}
function reviewBuildGoal(goal,records,importedAt){
 const mon=records?.find(p=>p.object_id===goal.objectId);
 if(!mon)return {status:records==null?'Inventory not imported':'Pokémon missing from snapshot',complete:false,checks:[]};
 const obs=evObservation(mon,importedAt);
 if(Date.parse(obs.importedAt)<Date.parse(goal.baseline.importedAt))return {status:'Snapshot predates build baseline',complete:false,checks:[]};
 if(mon.species_id!==goal.speciesId||mon.form_id!==0)return {status:'Species or form changed — review build target',complete:false,checks:[]};
 const c=compareOwnedBuild(mon,goal.speciesId,goal),currentMoves=Array.isArray(mon.moves)&&mon.moves.every(m=>Number.isInteger(m.move_id))?mon.moves.map(m=>m.move_id):null;
 const checks=[{key:'nature',met:c.natureMatches,current:mon.nature_name,target:goal.nature},{key:'IVs',met:c.iv.every(x=>x.matches),current:mon.iv.join('/'),target:goal.iv.join('/')},{key:'EVs',met:c.ev.every(x=>x.change===0),current:mon.ev.join('/'),target:goal.ev.join('/')}];
 if(goal.moveIds.length)checks.push({key:'moves',met:currentMoves===null?null:goal.moveIds.every(id=>currentMoves.includes(id)),current:currentMoves,target:goal.moveIds});
 for(const [key,field,target] of [['ability','ability_name',goal.ability],['held item','held_item_name',goal.heldItem]])if(target)checks.push({key,met:typeof mon[field]!=='string'?null:mon[field]===target,current:mon[field]??null,target});
 const complete=checks.every(x=>x.met===true);
 return {status:complete?'All selected build targets met':'Build requirements remaining',complete,checks,observation:obs,iv:c.iv,ev:c.ev};
}
function buildMoveOptions(spec,moves){
 const catalog=new Map(moves.map(m=>[m.id,m])),by=new Map();
 for(const l of spec?.moves||[]){if(!Number.isInteger(l.id))continue;let x=by.get(l.id);if(!x){const m=catalog.get(l.id);x={id:l.id,name:m?.name||l.name||'#'+l.id,category:m?.skill_damage_type??null,methods:[],referenceMissing:!m};by.set(l.id,x)}const method={type:l.type||'Unknown',level:l.level??null};if(!x.methods.some(m=>m.type===method.type&&m.level===method.level))x.methods.push(method)}
 return [...by.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id-b.id);
}
function missingBuildMoves(goal,spec,mon,moves,items){
 if(!spec||spec.id!==goal.speciesId||!mon||mon.object_id!==goal.objectId||mon.species_id!==goal.speciesId||mon.form_id!==0)return {status:'Individual or reference unavailable',rows:[]};
 if(!Array.isArray(mon.moves)||mon.moves.some(m=>!Number.isInteger(m.move_id)))return {status:'Current moves not fully known',rows:[]};
 const current=new Set(mon.moves.map(m=>m.move_id)),options=new Map(buildMoveOptions(spec,moves).map(x=>[x.id,x])),norm=s=>String(s).trim().toLowerCase().replace(/\s+/g,' ');
 const rows=goal.moveIds.filter(id=>!current.has(id)).map(id=>{
  const x=options.get(id);if(!x)return {id,name:moves.find(m=>m.id===id)?.name||'#'+id,methods:[],status:'No longer in current learnset',machines:[]};
  const machines=x.methods.some(m=>m.type==='TM??')&&!x.referenceMissing?items.filter(i=>{const m=/^(TM|HM)\s*-\s*(.+)$/i.exec(i.name);return m&&norm(m[2])===norm(x.name)}).map(i=>({id:i.id,name:i.name})):[];
  return {...x,machines,status:x.referenceMissing?'Move metadata missing':'Listed learning methods — verify access'};
 });
 return {status:rows.length?'Selected moves remaining':'All selected moves present',rows};
}
function customBuild(template,{nature=template.nature,iv=template.iv,ev=template.ev}={}){
 natureFactors(nature);const targets=six(iv,31),training=six(ev,252);evBudget(training);
 return {...template,nature,iv:targets,ev:training};
}
function selectBuildMachine(goal,moveId,itemId,spec,moves,items){
 const x=buildMoveOptions(spec,moves).find(x=>x.id===moveId),item=items.find(x=>x.id===itemId),norm=s=>String(s).trim().toLowerCase().replace(/\s+/g,' ');
 const match=item&&/^TM\s*-\s*(.+)$/i.exec(item.name);
 if(spec?.id!==goal.speciesId||!goal.moveIds.includes(moveId)||!x||x.referenceMissing||!x.methods.some(m=>m.type==='TM??')||!match||norm(match[1])!==norm(x.name))throw Error('Choose an exact listed TM candidate for the selected move');
 return {...goal,machineChoices:{...goal.machineChoices,[moveId]:itemId}};
}
function buildItemNeeds(goal,mon,spec,moves,items){
 if(!mon||mon.object_id!==goal.objectId||mon.species_id!==goal.speciesId||mon.form_id!==0||spec?.id!==goal.speciesId)throw Error('Matching individual and reference required');
 const needs=[],warnings=[];
 if(goal.heldItem&&mon.held_item_name!==goal.heldItem){
  if(typeof mon.held_item_name!=='string')warnings.push('Current held item unknown; review before purchase');
  else{const matches=items.filter(x=>x.name===goal.heldItem);if(matches.length===1)needs.push({id:matches[0].id,qty:1});else warnings.push('Held item reference missing or ambiguous')}
 }
 const r=missingBuildMoves(goal,spec,mon,moves,items);
 if(r.status==='Current moves not fully known')warnings.push(r.status);
 for(const x of r.rows){const id=goal.machineChoices?.[x.id];if(id==null){warnings.push(x.name+': no TM method selected');continue}try{selectBuildMachine(goal,x.id,id,spec,moves,items);needs.push({id,qty:1})}catch(e){warnings.push(x.name+': selected TM no longer matches')}}
 return {needs,warnings};
}

function trainingOptions(rows,{region='',season='',seasonPolicy='known',method='',size='all',hordesOnly=false,maxLevel=null}={}){
 if(!Array.isArray(rows)||rows.length>100000||!['known','all'].includes(seasonPolicy)||!['all','1','3','5','hordes'].includes(String(size)))throw Error('Invalid encounter filters');
 const cap=maxLevel==null||maxLevel===''?null:integer(maxLevel,1,100);
 const excluded={region:0,season:0,method:0,size:0,level:0,invalid:0},eligible=[];
 for(const x of rows){let reason=null;
  if(!x||!x.region||!x.place||![1,3,5].includes(x.size)||!Number.isInteger(x.total)||x.total<1||x.total>15)reason='invalid';
  else if(region&&x.region!==region)reason='region';
  else if(seasonPolicy==='known'&&x.season&&x.season!==season)reason='season';
  else if(method&&x.method!==method)reason='method';
  else if((hordesOnly||size==='hordes')&&x.size===1||['1','3','5'].includes(String(size))&&x.size!==Number(size))reason='size';
  else if(cap!==null&&(!Array.isArray(x.levels)||!Number.isInteger(x.levels[1])||x.levels[1]<1||x.levels[1]>cap))reason='level';
  if(reason)excluded[reason]++;else eligible.push(x);
 }
 return {rows:eligible,excluded,total:rows.length,seasonPolicy,season,notice:'Listed pure-yield encounters only; horde composition, field access and actual spawn rates require review.'};
}
// Review the imported party against a manually confirmed regional obedience cap.
function partyReadiness(records,reference,moves,{cap=null,region='',consumedIds=[],protectedIds=[]}={}){
 if(!Array.isArray(records)||!Array.isArray(reference)||!Array.isArray(moves))throw Error('Import current Pokémon and reference data');
 const level=cap==null||cap===''?null:integer(cap,1,100),by=new Map(reference.map(p=>[p.id,p])),catalog=new Map(moves.map(m=>[m.id,m])),consumed=new Set(consumedIds),protectedSet=new Set(protectedIds),seen=new Set(),rows=[];
 for(const mon of records){if(mon.location!=='party'&&!mon.locations?.includes('party'))continue;
  if(typeof mon.object_id!=='string'||seen.has(mon.object_id))continue;seen.add(mon.object_id);
  const spec=by.get(mon.species_id),row={id:mon.object_id,name:mon.species_name,level:mon.level,form:mon.form_id,protected:protectedSet.has(mon.object_id),consumed:consumed.has(mon.object_id),types:spec?.types||[],status:'',knownMoves:[],evAdd:null,evReduce:null,role:null,targetEV:null,issues:[]};
  row.knownMoves=Array.isArray(mon.moves)?mon.moves.map(x=>({id:x.move_id,name:catalog.get(x.move_id)?.name||'Unknown move #'+x.move_id,category:catalog.get(x.move_id)?.skill_damage_type??null})):[];
  if(row.consumed)row.status='Recorded as consumed — refresh snapshot';
  else if(!spec)row.status='Missing species reference';
  else if(!Number.isInteger(mon.level)||mon.level<1||mon.level>100)row.status='Invalid imported level';
  else if(level===null)row.status='Confirm current obedience cap';
  else if(mon.level>level)row.status='Above entered cap';
  else if(mon.form_id!==0)row.status='Form-specific review required';
  else {
   row.status='Within entered cap';
   try{const z=storylineBuild(spec,moves,{mon,level,role:'Auto'});row.role=z.base.physical?'Physical attacker':z.base.mixed?'Mixed attacker':'Special attacker';if(z.base.mixed)row.role='Mixed attacker';row.targetEV=z.base.ev.slice();const ev=six(mon.ev,252);evBudget(ev);row.evAdd=row.targetEV.reduce((n,t,i)=>n+Math.max(0,t-ev[i]),0);row.evReduce=row.targetEV.reduce((n,t,i)=>n+Math.max(0,ev[i]-t),0);row.moveCandidates=z.selected.map(x=>({id:x.id,name:x.name,status:x.status}));}
   catch(e){row.issues.push(String(e.message))}
  }
  if(!Array.isArray(mon.moves))row.issues.push('Current moves not recorded');else if(row.knownMoves.some(x=>x.category===null))row.issues.push('Some move references missing');
  rows.push(row);
 }
 return {region,cap:level,rows,within:rows.filter(x=>x.status==='Within entered cap').length,above:rows.filter(x=>x.status==='Above entered cap').length,notice:'Imported party only, not live roster. Cap is manually entered, not inferred from badges. EV targets are role-based suggestions, not required for story completion or proof of battle readiness.'};
}
function storylineBuild(spec,moves,{mon=null,level=50,role='Auto',allowConditional=false}={}){
 const cap=integer(level,1,100),base=build(spec,moves,role);
 if(mon&&(mon.species_id!==spec.id||mon.form_id!==0))throw Error('Choose an owned Pokémon matching the base species');
 const currentLevel=mon?integer(mon.level,1,100):null;
 if(currentLevel!==null&&currentLevel>cap)throw Error('Target level is below the imported Pokémon level');
 const known=mon&&Array.isArray(mon.moves)&&mon.moves.every(m=>Number.isInteger(m.move_id))?new Set(mon.moves.map(m=>m.move_id)):null;
 const catalog=new Map(moves.map(m=>[m.id,m])),options=new Map(buildMoveOptions(spec,moves).map(x=>[x.id,x]));
 for(const id of known||[])if(!options.has(id))options.set(id,{id,name:catalog.get(id)?.name||'#'+id,category:catalog.get(id)?.skill_damage_type??null,methods:[],referenceMissing:!catalog.has(id)});
 const rows=[...options.values()].map(x=>{
  const m=catalog.get(x.id),levelMethods=x.methods.filter(y=>y.type==='level'&&Number.isInteger(y.level)&&y.level>=1&&y.level<=100).map(y=>y.level).sort((a,b)=>a-b);
  const future=levelMethods.find(l=>l<=cap&&(currentLevel===null||l>currentLevel)),past=levelMethods.find(l=>l<=cap),later=levelMethods.find(l=>l>cap);
  const status=known?.has(x.id)?'Already known in snapshot':future!==undefined?'Listed level-up by target':past!==undefined?'Earlier level-up — verify relearning':x.methods.some(y=>y.type!=='level')?'Other listed method — verify access/cost':later!==undefined?'Above target level':'Learning method unresolved';
  const immediate=status==='Already known in snapshot'||status==='Listed level-up by target',conditional=['Earlier level-up — verify relearning','Other listed method — verify access/cost'].includes(status);
  const category=m?.skill_damage_type,eligibleCategory=base.mixed?['Physical','Special'].includes(category):category===(base.physical?'Physical':'Special');
  const power=m?.base_power,accuracy=m?.base_accuracy,score=eligibleCategory&&Number.isFinite(power)&&power>0?power*(spec.types.includes(m.type)?1.5:1)*(Number.isFinite(accuracy)&&accuracy>0?Math.min(100,accuracy)/100:.75):null;
  return {...x,type:m?.type??null,power:power??null,accuracy:accuracy??null,status,level:future??past??later??null,immediate,conditional,score};
 }).sort((a,b)=>Number(b.immediate)-Number(a.immediate)||Number(b.status==='Already known in snapshot')-Number(a.status==='Already known in snapshot')||Number(b.conditional)-Number(a.conditional)||(b.score??-1)-(a.score??-1)||a.name.localeCompare(b.name));
 const pool=rows.filter(x=>x.score!==null&&(x.immediate||allowConditional&&x.conditional)),selected=[],usedTypes=new Set();
 const add=x=>{if(x&&selected.length<4&&!selected.some(y=>y.id===x.id)){selected.push(x);usedTypes.add(x.type)}};
 for(const tier of [pool.filter(x=>x.immediate),pool.filter(x=>!x.immediate)]){
  for(const x of tier)if(!usedTypes.has(x.type))add(x);
  for(const x of tier)add(x);
 }
 let stats=null;if(mon){const now=calculatedStats(spec,{level:currentLevel,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}),natural=calculatedStats(spec,{level:cap,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}),trained=calculatedStats(spec,{level:cap,iv:mon.iv,ev:base.ev,nature:mon.nature_name});stats={current:now.stats,levelOnly:natural.stats,trained:trained.stats,evChanges:base.ev.map((v,i)=>v-mon.ev[i])};}
 return {cap,currentLevel,knownMovesAvailable:known!==null,base,selected,rows,stats,notice:'Low-investment storyline preview, not an optimal or verified battle set. Listed level-up timing is not proof of access; evolution, relearning and fees require in-game review. No purchases or breeding are assumed.'};
}


function investmentPaths(reference,from,target,cap){
 const by=new Map(reference.map(p=>[p.id,p]));
 if(!by.has(from)||!by.has(target))throw Error('Species reference unavailable');
 const queue=[{id:from,seen:[from],steps:[]}],paths=[];let examined=0;
 while(queue.length&&examined++<2000&&paths.length<20){
  const x=queue.shift();if(x.id===target){paths.push(x.steps);continue}if(x.steps.length>=8)continue;
  for(const e of by.get(x.id).evolutions||[]){
   if(!by.has(e.id)||x.seen.includes(e.id))continue;
   const threshold=['LEVEL','LEVEL_MALE','LEVEL_FEMALE'].includes(e.type)&&Number.isInteger(e.val)&&e.val>=1&&e.val<=100?e.val:null;
   queue.push({id:e.id,seen:[...x.seen,e.id],steps:[...x.steps,{from:x.id,to:e.id,type:e.type??'Unknown',value:e.val??null,minimumLevel:threshold,aboveCap:threshold!==null&&threshold>cap,conditional:e.type!=='LEVEL'||threshold===null}]});
  }
 }
 return {paths,limited:queue.length>0,known:paths.length>0,possible:paths.filter(p=>!p.some(s=>s.aboveCap))};
}
function investmentCompare(reference,targetId,level,role,candidates){
 const cap=integer(level,1,100),spec=reference.find(x=>x.id===targetId);
 if(!spec||!Array.isArray(candidates)||!candidates.length||candidates.length>12||new Set(candidates.map(x=>x.id)).size!==candidates.length)throw Error('Choose target and distinct candidates');
 const base=build(spec,[],role),keys=['purchase','leveling','training','evolution','moves','other'];
 const rows=candidates.map(x=>{
  if(typeof x.id!=='string'||!x.id||!['owned','market'].includes(x.kind))throw Error('Invalid candidate identity');
  const current=integer(x.level,1,100),routes=investmentPaths(reference,x.speciesId,targetId,cap),iv=six(x.iv,31),ev=six(x.ev,252);evBudget(ev);natureFactors(x.nature);
  const costs=Object.fromEntries(keys.map(k=>{const v=x.costs?.[k];return [k,k==='purchase'&&x.kind==='owned'?0:v==null||v===''?null:integer(v,0,1e9)]}));
  const missingCosts=keys.filter(k=>costs[k]===null),knownCost=keys.reduce((s,k)=>s+(costs[k]??0),0),total=missingCosts.length?null:knownCost;
  const gender=x.gender,paths=routes.possible.filter(p=>p.every(s=>!['LEVEL_MALE','ITEM_MALE'].includes(s.type)||gender===0)&&p.every(s=>!['LEVEL_FEMALE','ITEM_FEMALE'].includes(s.type)||gender===1));
  const state=current>cap?'Above cap':!routes.known?'No listed evolution route':!paths.length?'No listed compatible route within cap':paths.some(p=>p.length===0)?'Exact target within cap':x.routeConfirmed===true?'Player-reviewed evolution route':'Evolution route needs review';
  const eligible=['Exact target within cap','Player-reviewed evolution route'].includes(state);
  const stats=eligible?calculatedStats(spec,{level:cap,iv,ev:base.ev,nature:x.nature}).stats:null;
  const levelOnly=eligible?calculatedStats(spec,{level:cap,iv,ev,nature:x.nature}).stats:null;
  return {id:x.id,kind:x.kind,speciesId:x.speciesId,name:reference.find(p=>p.id===x.speciesId)?.name||String(x.speciesId),level:current,nature:x.nature,iv,ev,paths:routes.paths,limited:routes.limited,state,eligible,stats,levelOnly,evChanges:base.ev.map((v,i)=>v-ev[i]),costs,missingCosts,knownCost,total};
 });
 const ranked=rows.filter(r=>r.eligible&&r.total!==null).sort((a,b)=>a.total-b.total||a.id.localeCompare(b.id));
 return {target:spec.name,cap,role,ev:base.ev,rows,lowestEnteredCost:ranked[0]?.id??null,notice:'Compare entered remaining costs and projected stats at a shared target level. A cheaper candidate is not necessarily a better build. Evolution access, abilities, moves, IV/nature changes and market availability require player review; no live prices or automatic purchases.'};
}

return {partyReadiness,investmentPaths,investmentCompare,trainingOptions,storylineBuild,selectBuildMachine,buildItemNeeds,customBuild,buildMoveOptions,missingBuildMoves,saveBuildGoal,reviewBuildGoal,saveEVGoal,reviewEVGoal,captureEVGoal,gearSuggestions,trainingItinerary,natureGrid,natureFactors,calculatedStats,damagePreview,timedEncounters,S,familyIndex,compatible,defaultHatchRoot,breedingTarget,compatibleHatch,incenseRules,protectedMon,breeding,evPlan,evBudget,exactEncounters,build,compareOwnedBuild,farm,extractionOptions,eventSeries};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Planner;
