/* Offline estimates for eligible encounters; separate from Shiny Wars tiers. */
const V5ShinyOdds=(()=>{
 'use strict';
 const support='https://support.pokemmo.com/knowledgebase/article/shiny-rate';
 const lock='https://support.pokemmo.com/knowledgebase/article/shiny-lock';
 const eggSource='https://forums.pokemmo.com/index.php?/topic/116747-what-is-the-probability-of-getting-a-shiny-pokemon-by-breeding/&do=findComment&comment=1692992';
 const secretSource='https://forums.pokemmo.com/index.php?/topic/146660-the-probability-of-secret-shiny-particles-pokemons-and-srif-for-secret-pokemons/page/2/';
 const boosts=new Map([['none',['No boost',30000]],['donator',['Donator Status',27000]],['charm',['Personal Shiny Charm',27000]],['both',['Donator + personal charm',24000]],['other',['Linked charm / event / other',null]]]);
 const methods=new Map([['single','Natural single encounter'],['natural','Natural horde'],['sweet','Sweet Scent horde'],['other','Egg / swarm / lure / Alpha / legendary / other']]);
 function rate({method,boost,variant}){
  if(!methods.has(method)||!boosts.has(boost)||!['any','secret'].includes(variant))throw Error('Select a hunt method, boost and shiny type.');
  if(variant==='secret'&&method==='sweet')return {status:'ineligible-method',why:'Sweet Scent cannot newly roll a Secret Shiny.'};
  if(method==='other')return {status:'unknown-method',why:'This planner has no verified rate for that method or event.'};
  const d=boosts.get(boost)[1];
  if(d===null)return {status:'unknown-boost',why:'Linked or event modifiers are not modeled here. Check current staff guidance.'};
  return {status:'modeled',denominator:variant==='secret'?d*16:d,approximate:boost!=='none'};
 }
 const int=(value,min,max,label)=>{
  if(value===null||value===undefined||String(value).trim()==='')throw Error('Enter '+label+'.');
  const n=Number(value);
  if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Enter '+label+' between '+min.toLocaleString('en-US')+' and '+max.toLocaleString('en-US')+'.');
  return n;
 };
 function estimate(input){
  const r=rate(input);if(r.status!=='modeled')return r;
  const count=input.method==='single'?1:int(input.targets,1,5,'targets per qualifying battle');
  const battles=int(input.battles,0,10000000,'qualifying battles');
  const seconds=input.seconds==null||String(input.seconds).trim()===''?null:int(input.seconds,1,86400,'seconds per qualifying battle');
  const log=Math.log1p(-1/r.denominator),battleChance=-Math.expm1(count*log);
  const milestones=[.5,.9,.95].map(goal=>{
   const battles=Math.ceil(Math.log1p(-goal)/(count*log));
   return {goal,battles,hours:seconds===null?null:battles*seconds/3600};
  });
  return {...r,checks:count*battles,battleChance,chance:battles?-Math.expm1(count*battles*log):0,milestones};
 }
 // Each attempt takes an average full-cycle duration, including misses and non-target battles.
 // Manually observed attempt counts; no journal totals or rarity labels are interpreted as target counts.
 function observedSample(input){
  const attempts=int(input.attempts,1,10000000,'observed attempts'),qualifying=int(input.qualifying,0,attempts,'qualifying attempts');
  if(input.elapsedSeconds==null||String(input.elapsedSeconds).trim()==='')throw Error('Enter elapsed sample seconds.');
  const elapsed=Number(input.elapsedSeconds),seconds=elapsed/attempts;
  if(!Number.isFinite(elapsed)||elapsed<=0||seconds<0.1||seconds>86400)throw Error('Sample average must be 0.1–86,400 seconds per attempt.');
  return {attempts,qualifying,elapsedSeconds:elapsed,seconds,qualifyingPercent:100*(qualifying/attempts)};
 }
 function spotEfficiency(input){
  const read=(v,min,max,label)=>{if(v==null||String(v).trim()==='')throw Error('Enter '+label+'.');const n=Number(v);if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid '+label+'.');return n;};
  const seconds=read(input.seconds,0.1,86400,'seconds per attempt'),qualifying=read(input.qualifyingPercent,0,100,'qualifying attempts %')/100;
  if(!methods.has(input.method))throw Error('Select hunt method.');
  const targets=input.method==='single'?1:int(input.targets,1,5,'targets per qualifying attempt');
  const attemptsPerHour=3600/seconds,expectedTargetsPerHour=attemptsPerHour*qualifying*targets,r=rate(input);
  const base={seconds,qualifying,targets,attemptsPerHour,expectedTargetsPerHour,...r};
  if(r.status!=='modeled')return {...base,hourChance:null,medianHours:null,attemptChance:null};
  const attemptChance=qualifying*-Math.expm1(targets*Math.log1p(-1/r.denominator)),n=Math.floor(attemptsPerHour);
  const log=Math.log1p(-attemptChance),hourChance=n===0||attemptChance===0?0:-Math.expm1(n*log);
  return {...base,attemptChance,hourChance,medianHours:attemptChance===0?null:Math.ceil(Math.log(.5)/log)*seconds/3600};
 }
 // An empirical distribution of eligible target counts per complete attempt (including zero).
 function mixedSpotEfficiency(input){
  if(!Array.isArray(input.counts)||input.counts.length!==6)throw Error('Enter six target-count buckets, from zero to five.');
  const counts=input.counts.map((v,k)=>int(v,0,10000000,'attempts with '+k+' targets'));
  const attempts=counts.reduce((a,b)=>a+b,0);
  if(input.method==='single'&&counts.slice(2).some(Boolean))throw Error('Single encounters cannot contain multiple targets.');
  const sample=observedSample({attempts,qualifying:attempts-counts[0],elapsedSeconds:input.elapsedSeconds});
  const r=rate(input),seconds=sample.seconds,attemptsPerHour=3600/seconds;
  const expectedTargets=counts.reduce((n,c,k)=>n+c*k,0)/attempts,expectedTargetsPerHour=attemptsPerHour*expectedTargets;
  const base={...r,seconds,attempts,counts,expectedTargets,expectedTargetsPerHour,attemptsPerHour,qualifying:sample.qualifyingPercent/100,mixed:true};
  if(r.status!=='modeled')return {...base,hourChance:null,medianHours:null,attemptChance:null};
  const roll=Math.log1p(-1/r.denominator),attemptChance=counts.reduce((sum,c,k)=>sum+c/attempts*(-Math.expm1(k*roll)),0);
  const log=Math.log1p(-attemptChance),n=Math.floor(attemptsPerHour);
  return {...base,attemptChance,hourChance:n===0||attemptChance===0?0:-Math.expm1(n*log),medianHours:attemptChance===0?null:Math.ceil(Math.log(.5)/log)*seconds/3600};
 }
 function compareSpots(input){
  if(!Array.isArray(input)||input.length!==2)throw Error('Enter two scenarios.');
  const rows=input.map(x=>Array.isArray(x.counts)?mixedSpotEfficiency(x):spotEfficiency(x));
  const comparable=rows.every(x=>x.status==='modeled')&&input.every(x=>x.variant===input[0].variant);
  const delta=rows[0].hourChance-rows[1].hourChance;
  return {rows,comparable,higherHourChance:comparable?(delta===0?null:delta>0?0:1):null};
 }
 const num=n=>Number(n).toLocaleString('en-US');
 const pct=n=>(n*100).toFixed(n<.001?6:2)+'%';
 const badge=({showSource=true,encounterLabel=false}={})=>'<small data-v5-odds-reference>'+(encounterLabel?'<b>Shiny encounter odds:</b>':'Base shiny odds:')+' 1 in 30,000 per eligible Pokémon. Not a species availability check.'+(showSource?' <a href="'+support+'">Rate reference</a>':'')+'</small>';
 const option=(k,label)=>'<option value="'+k+'">'+label+'</option>';
 function panel({compact=false}={}){
  const body=(compact?'':badge())+'<p>Donator or personal Shiny Charm: about 1 in 27,000. Both: about 1 in 24,000. An eligible Secret Shiny is a separate 1-in-16 roll after the shiny roll (1 in 480,000 unboosted). These are not shiny tiers or a guarantee that a species, area or character is eligible.</p><form data-v5-shiny-odds>'+grid(
   '<label>Encounter method<select name="method">'+[...methods].map(([k,v])=>option(k,v)).join('')+'</select></label>'+
   '<label>Boost<select name="boost">'+[...boosts].map(([k,v])=>option(k,v[0])).join('')+'</select></label>'+
   '<label>Shiny type<select name="variant">'+option('any','Any shiny')+option('secret','Secret Shiny')+'</select></label>'+
   '<label>Target Pokémon per qualifying battle<input name="targets" type="number" min="1" max="5" step="1" value="1" disabled></label>'+
   '<label>Qualifying battles<input name="battles" type="number" min="0" max="10000000" step="1" value="1000" required></label>'+
   '<label>Measured seconds per qualifying battle (optional)<input name="seconds" type="number" min="1" max="86400" step="1"></label>'
  )+'<button type="submit">Calculate shiny odds</button><div data-v5-shiny-estimate role="status"></div></form><p>Count only battles where that many target Pokémon appear. To include travel and non-target encounters in time estimates, measure the full time between qualifying battles. The model assumes independent eligible checks and a constant rate.</p><p><a href="'+secretSource+'">Secret Shiny mechanics</a> · <a href="'+lock+'">Official eligibility guidance</a></p>';
  return compact?'<details data-dex-shiny-planning><summary>Shiny hunt odds &amp; planning</summary>'+body+'</details>':card('Shiny odds for your hunt',body);
 }
 function render(r){
  if(r.status!=='modeled')return '<p>'+r.why+'</p>';
  return '<p><b>'+(r.approximate?'About ':'')+'1 in '+num(r.denominator)+' per eligible target</b> · '+pct(r.battleChance)+' per qualifying battle.</p><p><b>'+pct(r.chance)+'</b> chance of at least one after '+num(r.checks)+' target checks.</p><ul>'+r.milestones.map(x=>'<li>'+Math.round(100*x.goal)+'% chance: '+num(x.battles)+' qualifying battles'+(x.hours===null?'':' · about '+num(Number(x.hours.toFixed(1)))+' hours at that pace')+'</li>').join('')+'</ul>';
 }
 // Staff confirms the standard unboosted rate for eligible eggs from non-Shiny parents.
 const eggOdds=()=>({denominator:boosts.get('none')[1],source:eggSource});
 return {rate,estimate,observedSample,spotEfficiency,mixedSpotEfficiency,compareSpots,badge,panel,render,eggOdds,source:support};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5ShinyOdds;
else{
 document.addEventListener('change',e=>{
  const f=e.target.closest('[data-v5-shiny-odds]');if(!f)return;
  f.elements.targets.disabled=f.elements.method.value==='single'||f.elements.method.value==='other';
  f.querySelector('[data-v5-shiny-estimate]').textContent='';
 });
 document.addEventListener('input',e=>{
  const f=e.target.closest('[data-v5-shiny-odds]');if(f)f.querySelector('[data-v5-shiny-estimate]').textContent='';
 });
 document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-v5-shiny-odds]');if(!f)return;e.preventDefault();
  const out=f.querySelector('[data-v5-shiny-estimate]');
  try{out.innerHTML=V5ShinyOdds.render(V5ShinyOdds.estimate(Object.fromEntries(new FormData(f))))}
  catch(err){out.textContent=err.message}
 });
}
