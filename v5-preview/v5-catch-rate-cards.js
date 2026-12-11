/* Independent comparison from imported PokeMMO base catch ratings.
   The estimates are not the official Pokédex percentage or server capture odds. */
const V5CatchRateCards=(()=>{
 'use strict';
 const synergy='https://synergymmo.com/catching-calculator/';
 const formulaSource='https://synergymmo.com/pokemon/seedot/';
 const timerSource='https://forums.pokemmo.com/index.php?/topic/150908-edit-the-patch-notes-for-timer-ball/#comment-1948009';
 const balls=[['Poké Ball',1],['Great Ball',1.5],['Ultra Ball',2]];
 const validRate=x=>Number.isInteger(x)&&x>=1&&x<=255;
 // Turn 1 is the opening action: zero completed turns. Kyu corrected the original tooltip/patch wording.
 const timerBonus=turn=>(10+3*Math.min(turn-1,10))/10;
 function compare(base,{encounter,hp,status,turn}={}){
  if(!validRate(base))return {state:'missing-rate'};
  if(encounter!=='wild')return {state:encounter==='special'?'unsupported':'choose'};
  const n=Number(hp),t=Number(turn);
  if(hp===null||hp===undefined||String(hp).trim()===''||!Number.isFinite(n)||n<0.1||n>100||!Number.isSafeInteger(t)||t<1||!['none','sleep'].includes(status))return {state:'bad-input'};
  const factor=1-(2*n/300),statusMod=status==='sleep'?2:1;
  const rank=battleTurn=>[...balls,['Timer Ball',timerBonus(battleTurn)]].map(([name,multiplier])=>{
   const score=Math.floor(factor*base*multiplier+1e-9)*statusMod;
   return {name,multiplier,score,ceiling:score>=255,chance:Math.min(1,score/255)};
  }).sort((a,b)=>b.chance-a.chance);
  const milestones=[1,5,11].map(turn=>{const rows=rank(turn);return {turn,best:rows.filter(r=>r.chance===rows[0].chance)}});
  return {state:'estimate',turn:t,rows:rank(t),milestones};
 }
 const score=x=>validRate(x)?x+' / 255':'Not listed in this export';
 const baseLabel=x=>'<p data-v5-catch-base><b>Base catch rate:</b> '+score(x)+'<br><small>A species rating, not a percentage per throw.</small></p>';
 function ballAdvice(x){
  const types=Array.isArray(x?.types)?x.types.map(t=>String(t).trim().toLowerCase()):[];
  const net=types.some(t=>t==='water'||t==='bug');
  return {opening:'Quick Ball on the opening throw',followUp:net?'Try a Net Ball on a Water- or Bug-type target':'Ultra Ball is a fallback',special:'Dusk Ball in a cave or at night; other balls depend on the encounter.',verifyTypes:net&&x?.referenceTypes===true};
 }
 function guidance(x){
  const types=Array.isArray(x?.types)?x.types.filter(y=>typeof y==='string').map(y=>y.trim().toLowerCase()):[];
  const net=types.some(y=>y==='water'||y==='bug')?'Net Ball applies to this Water- or Bug-type reference; confirm the actual target form.':types.length?'Net Ball requires a Water- or Bug-type target; the listed types do not match.':'Net Ball requires a Water- or Bug-type target; target type is not loaded.';
  return '<details data-v5-catch-guidance><summary>Situational balls and safe catching</summary><p><small>Qualitative advice only; these balls are not ranked by an unverified multiplier.</small></p>'+
   '<p><b>Quick Ball:</b> opening throw, before any other action. <b>Dusk Ball:</b> cave or in-game nighttime.</p>'+
   '<p><b>Dive Ball:</b> encounter started while surfing, diving or fishing. <b>Net Ball:</b> '+net+'</p>'+
   '<p><b>Timer Ball:</b> its documented bonus exceeds Ultra Ball on turn 5 and caps on turn 11. Do not delay a risky capture merely to wait for the bonus.</p>'+
   '<p><b>Repeat Ball:</b> prior catches of the exact species build its bonus; a single Dex check is not proof of a strong bonus.</p>'+
   '<p><b>Alpha or roaming legendary:</b> bring backups; do not stall a target that can flee, faint itself or end the battle. <b>Safari or catching contest:</b> use the supplied balls and follow the encounter rules. Raid, scripted and event captures may have separate restrictions.</p>'+
   '<p>When safe, lower HP and use a status the target can receive. <a href="https://forums.pokemmo.com/index.php?/topic/111967-pokemmo-item-dex-2nd-edition/" target="_blank" rel="noopener noreferrer">Ball reference</a> · <a href="https://forums.pokemmo.com/index.php?/topic/159797-pokemmo-heartgoldsoulsilver-12082023/" target="_blank" rel="noopener noreferrer">Repeat Ball update</a></p></details>';
 }
 function panel(x,{ratingShown=false}={}){
  const base=x?.catch_rate;
  const link='<p><a href="'+synergy+'" target="_blank" rel="noopener noreferrer">Open Team Synergy’s catching calculator</a></p>';
  return '<details data-v5-catch-rate><summary>'+(ratingShown?'Compare balls and throw odds':'Catch rates · '+score(base))+'</summary>'+(ratingShown?'':baseLabel(base))+link+
   (!validRate(base)?'<p>No estimate without a valid species rating.</p>':('<p>Planning estimates for ordinary wild catches. Actual in-game odds can differ.</p>'+
   '<form data-v5-catch-calc data-base="'+base+'"><label class="vfield">Encounter rules<select name="encounter"><option value="">Choose encounter</option><option value="wild">Ordinary wild encounter</option><option value="special">Alpha, roamer, Safari, scripted, event or unknown</option></select></label>'+
   '<label class="vfield">Remaining HP (%)<input name="hp" type="number" min="0.1" max="100" step="0.1" value="100" inputmode="decimal" required></label>'+
   '<label class="vfield">Status<select name="status"><option value="none">None</option><option value="sleep">Asleep</option></select></label>'+
   '<label class="vfield">Throw on turn <input name="turn" type="number" min="1" step="1" value="1" inputmode="numeric" required></label><p><small>Turn 1 is the opening action, before any turns have finished. <a href="'+timerSource+'" target="_blank" rel="noopener noreferrer">PokeMMO Timer Ball clarification</a></small></p>'+
   '<button class="primary" type="submit">Compare balls</button></form><div role="status" data-v5-catch-results>Choose the encounter rules to calculate.</div>'))+guidance(x)+'</details>';
 }
 const displayChance=r=>r.ceiling?'Model ceiling · not guaranteed':(r.chance*100).toFixed(1)+'%';
 function result(x){
  if(x.state==='choose')return '<p>Choose whether this is an ordinary wild encounter first.</p>';
  if(x.state==='unsupported')return '<p>No percentage here. Special or unknown encounters are not modeled.</p>';
  if(x.state!=='estimate')return '<p>Enter remaining HP between 0.1% and 100%, a listed status, and a whole throw turn of 1 or higher.</p>';
  const quick=x.turn===1?'Quick Ball has an opening-turn bonus, but its current multiplier is not verified here. It is not ranked.':'Quick Ball’s opening-turn bonus does not apply on this turn. It is not ranked.';
  return '<p><b>Estimated chance per throw · turn '+x.turn+'</b><br><small>Highest estimate first. Ties have the same estimate.</small></p>'+x.rows.map(r=>'<div class="vrow" data-v5-catch-ball><span>'+r.name+' <small>×'+r.multiplier+'</small></span><b>' +displayChance(r)+'</b></div>').join('')+'<p><small>'+quick+'</small></p>'+
   '<details data-v5-catch-milestones><summary>Compare turns</summary><p><small>Same HP and status on each turn, for comparison only. Turn 5 is when Timer Ball’s multiplier exceeds Ultra Ball’s; turn 11 is its cap.</small></p>'+
   x.milestones.map(({turn,best})=>'<p><b>Turn '+turn+'</b> · '+best.map(r=>r.name).join(' / ')+'<br>'+displayChance(best[0])+'</p>').join('')+'</details>';
 }
 return {compare,panel,baseLabel,ballAdvice,guidance,result,formulaSource};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5CatchRateCards;
else{
 function formFor(e){return e.target.closest('[data-v5-catch-calc]')}
 function output(form){return form.nextElementSibling}
 function clear(e){const f=formFor(e);if(f)output(f).textContent='Settings changed. Compare again for updated estimates.'}
 document.addEventListener('change',clear);
 document.addEventListener('input',clear);
 document.addEventListener('submit',e=>{
  const form=formFor(e);if(!form)return;e.preventDefault();
  const input=Object.fromEntries(new FormData(form));
  output(form).innerHTML=V5CatchRateCards.result(V5CatchRateCards.compare(Number(form.dataset.base),input));
 });
}
