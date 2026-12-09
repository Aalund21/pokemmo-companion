/* Import-free, historical EV/EXP reference. Keep the existing imported search. */
(()=>{
'use strict';
const Q=V5EVQuick,original=renderers['EV locations'],short=['HP','Atk','Def','SpA','SpD','Spe','EXP'];
function panel(){
 const u=v5UI(),region=regions.includes(u.evQuickRegion)?u.evQuickRegion:regions.includes(u.evRegion)?u.evRegion:'Kanto',rows=Q.allRows(region),f=u.evQuickCorrection||{};
 let result=null;try{if(f.current&&f.target)result=Q.correction(f.current,f.target)}catch{}
 const spot=r=>{
  const hits=V5Routes.filter(a=>a.region===region&&a.name===r.area),id=hits.length===1?hits[0].id:null;
  return '<div class="v5-ev-spot"><div><b>'+esc(r.size+'× '+r.species)+'</b><small>'+esc(r.area+' · '+r.method)+'</small><small>'+esc(r.stat==='EXP'?'EXP lead':r.ev+' EV · reference lead')+'</small></div>'+(id?'<button type="button" data-dex-area-map="'+esc(id)+'" aria-label="Open map for '+esc(r.area)+'">Map</button>':'<small>Map pending</small>')+'</div>';
 };
 const groups=[...Q.stats,'EXP'].map((stat,i)=>{
  const entries=rows.filter(r=>r.stat===stat);
  return '<div class="v5-ev-stat-group" data-ev-stat="'+esc(stat)+'"><div class="v5-ev-berry"><b>'+short[i]+'</b>'+(i<6?'<span>'+esc(Q.berries[i])+' Berry</span><small>Up to −10 EV</small>':'')+'</div><div class="v5-ev-spots">'+spot(entries[0])+(entries.length>1?'<details><summary>More locations ('+(entries.length-1)+')</summary>'+entries.slice(1).map(spot).join('')+'</details>':'')+'</div></div>';
 }).join('');
 const spread=(v,fallback)=>Array.isArray(v)&&v.length===6?v.join(','):fallback;
 return card('EV / EXP quick reference','<label class="vfield">Region<select data-ev-quick-region aria-label="EV reference region">'+regions.map(x=>'<option '+(x===region?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><div class="v5-ev-quick" data-ev-quick><div class="v5-ev-quick-head">Reduce EVs</div><div class="v5-ev-quick-head">Horde / location</div>'+groups+'</div><small>Historical reference leads, not live availability or access. Check season, time, encounter mix and story requirements. '+L(Q.source,'EV source (CC BY 4.0)')+' · '+L(Q.expSource,'EXP source')+'</small><div class="flex">'+btn('go','Grow berries','Workshop|Farming')+btn('go','Market / price records','World|Market')+'</div>'+details('Calculate berries needed','<form data-ev-quick-correct><p>Enter actual and desired EV spreads in HP / Atk / Def / SpA / SpD / Spe order.</p>'+field('current','Current EVs',spread(f.current,'0,0,0,0,0,0'))+field('target','Target EVs',spread(f.target,'0,252,0,0,0,252'))+'<button type="submit">Calculate</button><p role="alert" data-ev-quick-error></p></form>'+(result?'<p data-ev-quick-total><b>'+result.reduce((s,x)=>s+x.count,0)+' berries needed</b></p>'+result.filter(x=>x.count||x.retrain).map(x=>'<div class="vrow"><div><b>'+esc(x.berry)+' Berry × '+x.count+'</b><small>'+esc(x.stat+': '+x.current+' → '+x.after+(x.retrain?' · train '+x.retrain+' EV':'') )+'</small></div></div>').join('')+'<small>Each use removes up to 10 EVs. A nonzero target may require training EVs back after reduction. Verify actual values before using items.</small>':''),'v5-ev-quick-correction'));
}
renderers['EV locations']=()=>section('EV training locations','Quick reference works without imports.')+panel()+(v5Data('species')?details('Expanded imported encounter search',original(),'v5-ev-expanded-import'):details('Optional expanded encounter search',btn('go','Import data','Settings|Game exports','primary'),'v5-ev-expanded-import'));
document.addEventListener('change',e=>{if(e.target.matches('[data-ev-quick-region]')&&regions.includes(e.target.value)){v5UI().evQuickRegion=e.target.value;save();rerender()}});
document.addEventListener('submit',e=>{if(!e.target.matches('[data-ev-quick-correct]'))return;e.preventDefault();const error=e.target.querySelector('[data-ev-quick-error]');try{const f=formData(e.target),parse=s=>String(s).split(',').map(x=>x.trim()===''?NaN:Number(x)),current=parse(f.current),target=parse(f.target);Q.correction(current,target);v5UI().evQuickCorrection={current,target};V().ui['detail:v5-ev-quick-correction']=true;save();rerender()}catch(err){error.textContent=err.message}});
})();
