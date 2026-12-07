/* Independent comparison from imported PokeMMO base catch ratings.
   The estimates are not the official Pokédex percentage or server capture odds. */
const V5CatchRateCards=(()=>{
 'use strict';
 const synergy='https://synergymmo.com/catching-calculator/';
 const formulaSource='https://synergymmo.com/pokemon/seedot/';
 const balls=[['Poké Ball',1],['Great Ball',1.5],['Ultra Ball',2]];
 const validRate=x=>Number.isInteger(x)&&x>=1&&x<=255;
 function compare(base,{encounter,hp,status}={}){
  if(!validRate(base))return {state:'missing-rate'};
  if(encounter!=='wild')return {state:encounter==='special'?'unsupported':'choose'};
  const n=Number(hp);
  if(hp===null||hp===undefined||String(hp).trim()===''||!Number.isFinite(n)||n<=0||n>100||!['none','sleep'].includes(status))return {state:'bad-input'};
  const factor=1-(2*n/300),statusMod=status==='sleep'?2:1;
  return {state:'estimate',rows:balls.map(([name,ball])=>{
   const score=Math.floor(factor*base*ball+1e-9)*statusMod;
   return {name,score,ceiling:score>=255,chance:Math.min(1,score/255)};
  })};
 }
 const score=x=>validRate(x)?x+' / 255':'Not listed in this export';
 const baseLabel=x=>'<p data-v5-catch-base><b>Base catch rate:</b> '+score(x)+'<br><small>A species rating, not a percentage per throw.</small></p>';
 function panel(x){
  const base=x?.catch_rate;
  const link='<p><a href="'+synergy+'" target="_blank" rel="noopener noreferrer">Open Team Synergy’s catching calculator</a></p>';
  return '<details data-v5-catch-rate><summary>Catch rates · '+score(base)+'</summary>'+baseLabel(base)+
   (!validRate(base)?'<p>No estimate without a valid species rating.</p>':('<p>Community estimates for standard balls. In-game rounding and special encounter rules can differ.</p>'+
   '<form data-v5-catch-calc data-base="'+base+'"><label>Encounter rules<select name="encounter"><option value="">Choose encounter</option><option value="wild">Ordinary wild encounter</option><option value="special">Alpha, roamer, Safari, scripted, event or unknown</option></select></label>'+
   '<label>Remaining HP (%)<input name="hp" type="number" min="0.1" max="100" step="0.1" value="100" inputmode="decimal" required></label>'+
   '<label>Status<select name="status"><option value="none">None</option><option value="sleep">Asleep</option></select></label>'+
   '<button type="submit">Compare basic balls</button><div role="status" data-v5-catch-results>Choose the encounter rules to calculate.</div></form>'))+link+'</details>';
 }
 function result(x){
  if(x.state==='choose')return '<p>Choose whether this is an ordinary wild encounter first.</p>';
  if(x.state==='unsupported')return '<p>No percentage here. Special or unknown encounters are not modeled.</p>';
  if(x.state!=='estimate')return '<p>Enter remaining HP between 0.1% and 100%, with a listed status.</p>';
  return '<p><b>Estimated chance per throw</b></p>'+x.rows.map(r=>'<div class="vrow"><span>'+r.name+'</span><b>'+(r.ceiling?'Model ceiling · not guaranteed':(r.chance*100).toFixed(1)+'%')+'</b></div>').join('');
 }
 return {compare,panel,baseLabel,result,formulaSource};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5CatchRateCards;
else{
 function formFor(e){return e.target.closest('[data-v5-catch-calc]')}
 function clear(e){const f=formFor(e);if(f)f.querySelector('[data-v5-catch-results]').textContent='Settings changed. Compare again for updated estimates.'}
 document.addEventListener('change',clear);
 document.addEventListener('input',clear);
 document.addEventListener('submit',e=>{
  const form=formFor(e);if(!form)return;e.preventDefault();
  const input=Object.fromEntries(new FormData(form));
  form.querySelector('[data-v5-catch-results]').innerHTML=V5CatchRateCards.result(V5CatchRateCards.compare(Number(form.dataset.base),input));
 });
}
