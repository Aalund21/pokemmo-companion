(function(){
'use strict';
const A=V5FarmCare,S=V5BerrySchedule,batches=()=>V().farmCareV5??=[],seedSamples=()=>V().farmSeedEvidenceV5??=[],draft=()=>V().drafts.farmRankV5??={candidates:[],run:false},schedule=()=>V().drafts.berryScheduleV5||{},settings=()=>{let f=schedule();return {week:f.week||Array(7).fill(''),duration:f.duration??10,durations:f.durations,buffer:f.buffer??30,horizon:f.horizon??7}},n=(k,l,v,min,max,step=1)=>field(k,l,v,'number','min="'+min+'" max="'+max+'" step="'+step+'" required'),formC=(k,body,label)=>'<form data-farm-care="'+k+'">'+body+'<button type="submit" class="primary">'+label+'</button></form>',action=(k,id,l)=>'<button type="button" data-farm-action="'+k+'" data-farm-id="'+esc(id)+'">'+l+'</button>';
function carePanel(){
 let body='<p>Log real planting separately from forecast plans. Enter the last actual soil inspection or watering and how long you judge it can wait before the next check. This is a reminder estimate, not a moisture sensor. Do not duplicate a batch already tracked in the legacy crop list.</p>'+formC('plant',grid(field('name','Berry / batch','','text','required maxlength="80"')+field('location','Plot location','','text','maxlength="120"')+n('plots','Plots',10,1,100000)+field('start','Actual planting time',dt(Date.now()),'datetime-local','required')+n('growth','Growth hours',20,1,168,.25)+n('wilt','Estimated post-maturity harvest limit (h)',8,.25,24,.25)),'Log actual planting');
 for(const b of batches().filter(x=>!x.done&&!x.patchKey)){let r;try{r=A.inspect(b,settings())}catch(e){body+='<p>'+esc(e.message)+'</p>';continue}let at=r.next!==null?timeText(r.next):'No safe scheduled visit';body+='<div class="card"><div class="spread"><b>'+esc(b.name)+' · '+b.plots+' plots</b>'+pill(r.state,/risk|overdue|Past|urgently/.test(r.state)?'waiting':'neutral')+'</div><p>'+esc(b.location||'Location not recorded')+' · planted '+esc(timeText(b.start))+'</p><p>'+esc(r.reason)+'</p><p>Maturity '+esc(timeText(r.mature))+' · modeled harvest limit '+esc(timeText(r.limit))+'</p><p>Next deadline '+esc(r.deadline?timeText(r.deadline):'Unknown')+' · '+esc(at)+'</p>'+(b.observation?'<p>Last check '+esc(timeText(b.observation.at))+' · '+esc(b.observation.note||'No notes')+'</p>':'')+formC('observe','<input type="hidden" name="id" value="'+esc(b.id)+'">'+grid(field('at','Actual check / watering time',dt(Date.now()),'datetime-local','required')+n('checkHours','Hours until next inspection',6,.25,48,.25)+select('action','Actual action',[['checked','Inspected only'],['watered','Watered']],'checked')+select('moisture','Moisture before action',[['unknown','Not checked / unknown'],['dry','Dry'],['moist','Moist'],['wet','Wet'],['mixed','Mixed across plots']],'unknown')+n('inspected','Plots inspected / watered',b.plots,1,b.plots)+field('note','Moisture / watering observation','','text','maxlength="200"')),'Log inspection')+details('Record harvest / yield',formC('harvest','<input type="hidden" name="id" value="'+esc(b.id)+'">'+grid(field('at','Actual harvest time',dt(Date.now()),'datetime-local','required')+n('actual','Total harvested berries',0,0,10000000)+n('harvestedPlots','Plots harvested',b.plots,0,b.plots)+field('lostPlots','Known lost plots (blank = unknown)','','number','min="0" max="'+b.plots+'" step="1"')+select('coverage','Coverage',[['complete','All plots accounted for'],['partial','Partial / incomplete record']],'complete'))+'<p>For yield comparison, record every planted plot and known losses. Closing a partial sample does not imply the remaining crop was lost.</p>','Save actual harvest'),'farm-harvest-'+b.id)+' '+action('close',b.id,'Close / lost crop')+'</div>'}
 return details('Actual crop care & risk monitor',body+'<p>Closed batches: '+batches().filter(x=>x.done).length+'. Records are local and do not change stock automatically.</p>','v5farmcare');
}
const packedBeds=()=>V5PlotReview.beds(V().drafts.plotReviewV5?.plots||[]);
const berryOptions=()=>[['','Choose a berry'],...BERRIES.map(b=>b.name)];
const berryNames=()=>BERRIES.map(b=>b.name);
const patchChoices=()=>V().drafts.farmPatchChoicesV5??={};
const patchLoadouts=()=>V().drafts.farmPatchLoadoutsV5??=[];
function patchLoadoutArea(section){
 return {region:section.querySelector('[data-farm-patch-filter="region"]').value,location:section.querySelector('[data-farm-patch-filter="location"]').value};
}
function patchLoadoutPanel(region,location){
 const rows=A.patchLoadoutsFor(patchLoadouts(),{region,location});
 return '<section class="patch-loadouts" data-patch-loadouts>'+ (rows.length?
  '<label>Berry loadout<select data-patch-loadout-select><option value="">Choose a saved loadout</option>'+
   rows.map(r=>'<option value="'+esc(r.name)+'">'+esc(r.name+' · '+r.crops.length+' patches')+'</option>').join('')+'</select></label>':'')+
  '<p class="muted" role="status" data-patch-loadout-status></p>'+
  '<details data-patch-loadout-manage><summary>'+(rows.length?'Save or manage loadouts':'Save a berry loadout')+'</summary>'+
   '<p>Save the crop choices on these patch cards. A loadout fills choices only; it never logs planting.</p>'+
   '<form data-patch-loadout-save><label>Loadout name<input name="name" maxlength="48" required placeholder="e.g. Leppa run"></label><button type="submit">Save choices</button></form>'+
   (rows.length?'<button type="button" data-patch-loadout-delete disabled>Delete selected loadout</button>':'')+'</details></section>';
}
function showPatchLoadoutStatus(tracker,text){
 tracker.querySelector('[data-patch-loadout-status]').textContent=text;
}
function refreshPatchLoadoutPanel(tracker,area,status,selected=''){
 tracker.querySelector('[data-patch-loadouts]').outerHTML=patchLoadoutPanel(area.region,area.location);
 showPatchLoadoutStatus(tracker,status);
 const picker=tracker.querySelector('[data-patch-loadout-select]');
 if(picker){picker.value=selected;tracker.querySelector('[data-patch-loadout-delete]').disabled=!picker.value;picker.focus();}
 else tracker.querySelector('[data-patch-loadout-manage]>summary').focus();
}
function updatePatchBerryPreview(form,berry,plots){
 form.querySelector('[data-patch-recipe]').textContent=patchRecipe(berry);
 form.querySelector('[data-patch-planting-details]').textContent=patchPlantingDetails(berry,plots);
 form.querySelector('[data-patch-forecast]').innerHTML=patchForecast(berry,plots);
}

const hidden=(name,value)=>'<input type="hidden" name="'+name+'" value="'+esc(value)+'">';
const dropTitle=code=>code==='mixed'?'Mixed':code==='flooded'?'Flooded / flashing':code+' / 5';
const dropIcon=(filled)=>'<svg aria-hidden="true" viewBox="0 0 16 20" width="14" height="17"><path d="M8 1.5C6.5 4.7 2.2 8.4 2.2 12.3a5.8 5.8 0 0 0 11.6 0C13.8 8.4 9.5 4.7 8 1.5Z" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.4"/></svg>';
function patchRecipe(name){
 const berry=BERRIES.find(b=>b.name===name);
 if(!berry)return '';
 const recipe=berry.seeds??berry.alternatives?.[0];
 if(!recipe?.length||recipe.some(i=>!SEEDS[i]))return 'Seed recipe not recorded';
 return 'Seeds per plot: '+[...new Set(recipe)].map(i=>recipe.filter(j=>i===j).length+' × '+SEEDS[i]).join(' · ');
}
const recipeLine=name=>'<p class="muted" data-patch-recipe aria-live="polite">'+esc(patchRecipe(name))+'</p>';
function patchPlantingDetails(name,plots,growthOverride){
 const berry=BERRIES.find(b=>b.name===name);
 if(!berry)return '';
 const evidence=V5Catalog.berryTooltipEvidence[name],growth=growthOverride??evidence?.growth??berry.hours;
 const recipe=berry.seeds??berry.alternatives?.[0];
 const totals=Number.isSafeInteger(plots)&&plots>0&&recipe?.length&&recipe.every(i=>SEEDS[i])
  ?'Patch seed total: '+[...new Set(recipe)].map(i=>(plots*recipe.filter(j=>i===j).length)+' × '+SEEDS[i]).join(' · '):'';
 return [Number.isFinite(growth)&&growth>0?'Growth: '+growth+' h':'',totals].filter(Boolean).join(' · ');
}
const plantingLine=(name,plots,growth)=>'<p class="muted" data-patch-planting-details aria-live="polite">'+esc(patchPlantingDetails(name,plots,growth))+'</p>';
const econPrefs=()=>V().drafts.farmPatchEconomicsV5||{};
function patchSaleInputs(name){
 const prices=V().drafts.fullBerryV5||{},cfg=econPrefs(),samples=A.evidenceSummary([],V().farmSeedEvidenceV5||[]).find(x=>x.name.toLowerCase()===name.toLowerCase());
 return {samples,options:{prices:prices.prices||[],sale:prices.sale?.[name],fee:prices.feeSaved===true||Number(prices.fee)>0?prices.fee:'',toolCost:cfg.tool??prices.seedSupply?.toolCost,recovery:samples?.seedPerBerry,minNet:cfg.target}};
}
function patchForecast(name,plots){
 const berry=BERRIES.find(b=>b.name===name);
 if(!berry)return '';
 const {samples,options}=patchSaleInputs(name);
 const q=V5Catalog.patchHarvestDecision(berry,{plots,...options});
 if(!q)return '';
 const m=v=>v===null?'Not priced':esc(money(v)),list=a=>esc(a.map((v,i)=>v?v+' × '+SEEDS[i]:'').filter(Boolean).join(' · '));
 const sale={berries:'Sell berries at these prices.',seeds:'Extract and sell seeds at these prices.',hold:'Hold for now. Neither option meets your minimum or returns a positive amount.',tie:'Both sales give about the same return.',unpriced:'Not enough data to compare sales. Hold off on deciding.'}[q.saleGuide];
 const next={buy:'Buy the seeds.',extract:'At the sampled rate, keep about '+(q.extract?.berries||0)+' berries to extract, then buy any missing seeds.',tie:'Buying or extracting costs about the same.',unpriced:'Not enough data to compare replanting costs.'}[q.replantGuide];
 const reserve=q.reserveEstimate;
 const reserveText=reserve
  ?'<p><b>Berry reserve:</b> '+(reserve.typical===null?'Not enough data for a practical estimate':'About '+reserve.typical+' berries')+
   (reserve.low!==null&&reserve.high!==null?' (~'+reserve.low+'–'+reserve.high+')':reserve.high===null?' · No reliable high end at lower recovery':'')+
   '. Limiting seed: '+esc(SEEDS[reserve.seed])+' ('+reserve.need+' needed; about '+Number((reserve.rate*100).toFixed(1))+' recovered per 100 berries).</p>'+
   (reserve.high===null||reserve.high>q.expected?'<p>Keep backup seeds or plan to buy the shortfall. The estimated harvest may not cover the cautious case.</p>':'<p>Set aside about '+reserve.high+' if you want a buffer.</p>')+
   '<small>Range tests 5 more or fewer seeds per 100 berries, not a guarantee. Actual drops can fall outside it.</small>'
  :q.hasRecovery?'<p>Your sample didn’t yield every required seed type. Plan to buy the missing types.</p>':'';
 const sampleText=!q.hasRecovery?'No reviewed extraction sample for this berry. Log one under More to estimate seed output.':'Seed recovery uses '+samples.crushed+' berries you recorded. Actual output may differ.';
 return '<p><b>Estimated harvest:</b> '+q.yieldRange[0]+'–'+q.yieldRange[1]+' berries · about '+q.expected+'</p>'
  +'<details><summary>Sell, hold or replant</summary>'
  +'<p><b>'+esc(sale)+'</b></p><p>Sell berries: '+m(q.saleBerries)+' · Sell extracted seeds: '+m(q.saleSeeds)+'</p>'
  +'<p>Planting seed replacement cost: '+m(q.buy)+'</p><p><b>Estimated cycle profit:</b> Sell berries '+m(q.profitBerries)+' · Extract and sell seeds '+m(q.profitSeeds)+'</p>'
  +'<p><b>Harvest scenarios:</b> '+q.profitScenarios.map(s=>s.quantity+' berries: berry profit '+m(s.berries)+' · seed profit '+m(s.seeds)).join('<br>')+'</p>'
  +'<small>Low/high harvest scenarios use the same saved prices and sampled seed recovery, not guaranteed profit bounds. Uses the displayed recipe at saved seed prices, not your actual historical cash spending. Excludes other unrecorded costs.</small>'
  +'<p>One Seed Extractor per berry: '+m(q.tool)+' each · '+m(q.extractorTotal)+' for the estimated harvest.</p>'
  +'<p><b>Next planting: '+esc(next)+'</b></p><p>'+list(q.need)+'</p><p>Buy all seeds: '+m(q.buy)+' · Extract and top up: '+m(q.extract?.total??null)+'</p>'
  +(q.extract?'<p>Extract '+q.extract.berries+' berries: '+m(q.extract.toolTotal)+' in extractors + '+m(q.extract.foregone)+' in forgone berry sales'+(q.extract.topup?' + '+m(q.extract.topup)+' to buy missing seeds':'')+'.'+(q.extract.short.some(Boolean)?' Missing seeds: '+list(q.extract.short)+'.':'')+'</p>':'')
  +reserveText
  +'<small>'+esc(sampleText)+' Uses saved seed prices for buying and estimated resale, net of the saved sale fee. Not live GTL prices or a price forecast.</small></details>';
}
function patchEconomicsSettings(){
 const cfg=econPrefs(),price=V().drafts.fullBerryV5?.seedSupply?.toolCost;
 return details('Harvest estimate settings','<p>Uses the prices and sale fee already saved in Farming. Leave blank for unknown. The minimum is optional.</p><form data-farm-patch="economics">'
  +field('tool','Seed Extractor cost per berry',cfg.tool??price??'','number','min="0" max="1000000000" step="0.01"')
  +field('target','Minimum net per berry before selling',cfg.target??'','number','min="0" max="1000000000" step="0.01"')
  +'<button type="submit">Save harvest settings</button></form>','berry-patch-economics');
}
function patchState(bed,now){
 const b=A.patchBatch(batches(),bed.key);
 if(!b){
  const last=Object.hasOwn(patchChoices(),bed.key)?patchChoices()[bed.key]:A.lastPatchBerry(batches(),bed.key);
  return '<form data-farm-patch="plant">'+hidden('key',bed.key)+select('berry','Berry planted in this patch',berryOptions(),last)+recipeLine(last)+plantingLine(last,bed.plots.length)+'<div data-patch-forecast>'+patchForecast(last,bed.plots.length)+'</div><button type="submit">Log planting now</button></form>';
 }
 let timing='';
 try{const info=A.inspect(b,settings(),now);timing='<p class="muted">'+(now>=info.mature?'Check if ready to harvest':'Estimated maturity: '+esc(timeText(info.mature)))+'</p>'}catch{}
 const observed=b.dropReading;
 const drops=Array.from({length:6},(_,i)=>'<button type="button" data-farm-drops="'+i+'" aria-label="'+i+' of 5 drops" aria-pressed="'+(observed?.level===String(i))+'">'+dropIcon(i>0)+'<span>'+i+'</span></button>').join('');
 const extra=['flooded','mixed'].map(code=>'<button type="button" data-farm-drops="'+code+'" aria-pressed="'+(observed?.level===code)+'">'+dropTitle(code)+'</button>').join('');
 return '<p><b>'+esc(b.name)+'</b> · '+b.plots+' planted</p>'+timing
  +'<div role="group" aria-label="Water drops for '+esc(bed.plots[0].patch)+'">'+drops+'</div><div class="patch-water-extra">'+extra+'</div>'
  +'<p role="status" data-patch-advice>'+esc(A.patchAdvice(b,now))+'</p>'
  +(observed?'<small data-patch-last>Last reading: '+esc(dropTitle(observed.level)+' · '+timeText(observed.at))+'</small>':'')
  +details('Log harvest',formC('patchHarvest',hidden('id',b.id)+n('actual','Total berries harvested from this patch',0,0,10000000),'Save harvest total'),'patch-harvest-'+b.id)
  +recipeLine(b.name)+plantingLine(b.name,b.plots,b.growth)+patchForecast(b.name,b.plots)
  +'<div class="patch-water-extra">'+action('close',b.id,'Clear crop')+'</div>';
}
function lastHarvestLine(key){
 const h=A.lastPatchHarvest(batches(),key);
 if(!h)return '';
 const {options}=patchSaleInputs(h.name);
 const q=V5Catalog.recordedHarvestSales(h.total,options);
 const berry=BERRIES.find(b=>b.name===h.name);
 const replant=V5Catalog.patchHarvestDecision(berry,{plots:h.plots,...options,availableHarvest:h.total});
 const m=v=>v===null?'Not priced':esc(money(v));
 const seedList=a=>esc(a.map((v,i)=>v?v+' × '+SEEDS[i]:'').filter(Boolean).join(' · '));
 const repeat=replant?'<div data-patch-recorded-replant><p><b>Repeat the same '+h.plots+'-plot recipe:</b></p><p>Buy all seeds: '+m(replant.buy)+' · Extract and top up: '+m(replant.extract?.total??null)+'</p>'
  +'<p>'+esc({buy:'Buy the seeds.',extract:'Reserve '+(replant.extract?.berries??0)+' of the recorded berries for extraction.',tie:'Buying or extracting costs about the same.',unpriced:'Not enough data to compare replanting costs.'}[replant.replantGuide])+'</p>'
  +(replant.extract&&replant.replantGuide!=='buy'?'<p>Estimated extractor expense: '+m(replant.extract.toolTotal)+' · Remaining berries: '+(h.total-replant.extract.berries)+(replant.extract.short.some(Boolean)?' · Buy missing seeds: '+seedList(replant.extract.short):'')+'</p>':'')
  +(replant.reserveEstimate?.high===null||replant.reserveEstimate?.high>h.total?'<p>The cautious seed reserve may exceed this recorded harvest. Plan backup seeds.</p>':'')+'</div>':'';
 const guidance={none:'No berries harvested.',berries:'Selling berries gives the higher modeled return.',seeds:'Extracting and selling seeds gives the higher modeled return.',hold:'Hold for now at these saved prices.',tie:'Both options give about the same return.',unpriced:'Not enough data to compare sales.'};
 return '<p class="muted" data-patch-last-harvest>Last harvest: '+esc(h.name)+' · '+h.total+' berries / '+h.plots+' planted ('+Number(h.perPlanted.toFixed(2))+' per planted plot) · '+esc(timeText(h.at))+'</p>'
  +(q?'<details data-patch-recorded-sales><summary>Last harvest selling options</summary><p>'+esc(h.name)+' · '+q.quantity+' recorded berries</p><p>'+esc(guidance[q.saleGuide])+'</p><p>Sell berries: '+m(q.saleBerries)+' · Extract and sell seeds: '+m(q.saleSeeds)+'</p><p>Extractor cost: '+m(q.extractorTotal)+'</p>'+repeat+'<small>Uses saved prices and sampled recovery; assumes the full recorded harvest is available. Selling everything and reserving berries are separate alternatives. Not current inventory, actual sales, or next planting profit.</small></details>':'');
}
function patchAttentionText(keys,rows,now){
 const c=A.patchAttention(keys,rows,now);
 return [c.maturity+' check maturity',c.low+' low at last check',c.check+' need reading',c.mixed+' mixed',c.flooded+' flooded',c.leave+' leave for now'].join(' · ');
}
const patchCareLabels={maturity:'Check maturity',check:'Needs reading',mixed:'Mixed',flooded:'Flooded',low:'Low at last check',leave:'Leave for now',untracked:'Untracked'};
function patchJumpLabel(name,key,rows,now){
 return name+' · '+patchCareLabels[A.patchCareState(A.patchBatch(rows,key),now)];
}
function patchAreaSummaryText(summary){
 return summary.patches+' patches · '+summary.plots+' plots · '+summary.active+' tracked · '+summary.empty+' untracked'+(summary.maturityChecks?' · '+summary.maturityChecks+' to check for maturity':'');
}

function patchPlanPanel(){
 return '<details data-patch-plan><summary>Plan this area’s berry run</summary><p>Uses saved crop choices, prices and weekly availability. Purchase all seeds, sell all harvest; no additional costs, travel or confirmed access included. Preview only.</p><form data-patch-plan-form>'+n('budget','Spending budget (Pokéyen)','',0,1000000000)+'<button type="submit">Preview berry run</button></form><div role="status" data-patch-plan-output></div></details>';
}
const patchPlanReason=code=>({
 'active-crop':'Already tracked as planted','no-saved-crop':'Choose a berry on this patch',
 'missing-or-unsupported-price':'Missing or unsupported saved prices or fee','missing-recipe':'Recipe unavailable',
 'missing-timing-model':'Timing model unavailable','candidate-limit':'Eight-patch preview limit',
 'unsupported-plot-or-yield':'Unsupported plot count or yield','invalid-patch':'Invalid patch registration',
 'no-fitting-schedule':'No fitting schedule','outside-availability':'Outside saved availability',
 'individual-resource-limit':'Over spending budget','nonpositive-objective':'No positive projected profit'
}[code]||code);
function patchPlanResult(prepared,out){
 const label=id=>prepared.labels.find(x=>x.id===id),name=id=>{const l=label(id);return l?l.label+' · '+l.berry:id};
 const cash=x=>money(Number(x));
 const skip=prepared.skipped.map(x=>({label:x.label,reason:x.reason})).concat((out?.skipped||[]).map(x=>({label:name(x.id),reason:x.reason})),(out?.result.excluded||[]).map(x=>({label:name(x.id),reason:x.reason})));
 const selected=new Set(out?.result.selectedIds||[]),excluded=new Set([...(out?.skipped||[]),...(out?.result.excluded||[])].map(x=>x.id));
 const unselected=prepared.labels.filter(x=>!selected.has(x.id)&&!excluded.has(x.id)),p=out?.result.portfolio;
 return '<p><b>'+selected.size+' patches selected</b> · '+prepared.input.crops.length+' eligible candidates</p>'
 +(p?'<p>Seed spending: '+esc(cash(p.cashReserved))+' · Budget left: '+esc(cash(p.cashRemaining))+'</p><p>Projected profit: '+esc(cash(p.estimatedEconomicProfit.expected))+' · Low: '+esc(cash(p.estimatedEconomicProfit.low))+' · High: '+esc(cash(p.estimatedEconomicProfit.high))+'</p>':'<p>No eligible patches to compare.</p>')
 +(selected.size?'<p><b>Selected patches</b></p><ul>'+[...selected].map(id=>'<li>'+esc(name(id))+'</li>').join('')+'</ul><p><b>Proposed visits</b></p><ul>'+out.visits.map(v=>'<li>'+esc(timeText(v.start)+' · '+({plant:'Plant',water:'Water',harvest:'Harvest'}[v.kind]||v.kind)+' · '+name(v.id))+'</li>').join('')+'</ul>':'')
 +(skip.length||unselected.length?'<details><summary>Skipped or not selected ('+(skip.length+unselected.length)+')</summary><ul>'+skip.map(x=>'<li>'+esc(x.label+' — '+patchPlanReason(x.reason))+'</li>').join('')+unselected.map(x=>'<li>'+esc(name(x.id)+' — Not selected within budget and schedule')+'</li>').join('')+'</ul></details>':'')
 +'<small>Estimate only. Bounded schedule search, modeled timing and saved prices; all seeds purchased and all berries sold. No travel, additional costs, stock or calendar changes. Confirm empty patches and access in game before planting.</small>';
}
let patchPlanRequest=0;
function invalidatePatchPlan(tracker){
 patchPlanRequest++;
 const out=tracker?.querySelector('[data-patch-plan-output]');
 if(out?.textContent)out.textContent='Choices or budget changed. Preview again.';
}
document.addEventListener('input',e=>{if(e.target.closest('[data-patch-plan-form]'))invalidatePatchPlan(e.target.closest('[data-patch-tracker]'));});
document.addEventListener('submit',async e=>{
 const form=e.target.closest('[data-patch-plan-form]');if(!form)return;
 e.preventDefault();const tracker=form.closest('[data-patch-tracker]'),out=tracker.querySelector('[data-patch-plan-output]'),request=++patchPlanRequest,profile=state.current,raw=form.elements.budget.value;
 if(raw.trim()===''||!Number.isSafeInteger(Number(raw))||Number(raw)<0||Number(raw)>1000000000){out.textContent='Enter a whole-number spending budget.';return;}
 out.textContent='Calculating preview…';
 try{
  const [{preparePatchFarmPreview},{runFarmPreview}]=await Promise.all([import('./farm-patch-preview-adapter.mjs'),import('./farm-planning-preview.mjs')]);
  if(request!==patchPlanRequest||!tracker.isConnected||state.current!==profile)return;
  const start=Math.ceil(Date.now()/60000)*60000,f=schedule(),week=f.week||Array(7).fill('');
  if(!week.some(x=>typeof x==='string'&&x.trim())){out.textContent='Set your weekly availability in Plan before previewing a run.';return;}
  const horizon=Number(f.horizon??7),hours=Number.isInteger(horizon)&&horizon>=1&&horizon<=7?horizon*24:168;
  const choices=Object.fromEntries([...tracker.querySelectorAll('form[data-farm-patch="plant"]')].map(f=>[f.elements.key.value,f.elements.berry.value]));
  const prepared=preparePatchFarmPreview({beds:packedBeds(),area:patchLoadoutArea(tracker),choices,batches:batches(),berries:BERRIES,prices:V().drafts.fullBerryV5||{},schedule:{...f,week},events:schedules41(start),start,hours,cashBudget:Number(raw)},V5Catalog,S);
  const result=prepared.input.crops.length?runFarmPreview(prepared.input,S):null;
  if(request===patchPlanRequest&&tracker.isConnected&&state.current===profile)out.innerHTML=patchPlanResult(prepared,result);
 }catch(err){if(request===patchPlanRequest&&tracker.isConnected&&state.current===profile)out.textContent='Preview unavailable: '+(err instanceof Error?err.message:'Unable to load planner');}
});

function patchTracker(){
 const beds=packedBeds(),prefs=V().ui.farmPatchV5||{};
 const regionsHere=[...new Set(beds.map(b=>b.plots[0].region))];
 const region=regionsHere.includes(prefs.region)?prefs.region:regionsHere[0];
 const areaBeds=beds.filter(b=>b.plots[0].region===region);
 const choices=[...new Set(areaBeds.map(b=>b.plots[0].location))].sort();
 const location=choices.includes(prefs.location)?prefs.location:choices[0];
 const now=Date.now();
 const selected=areaBeds.filter(b=>b.plots[0].location===location);
 const summary=A.patchAreaSummary(selected,batches(),now);
 const summaryLine='<p class="muted" data-patch-area-summary>'+esc(patchAreaSummaryText(summary))+'</p>';
 const jump='<label>Jump to patch<select data-patch-jump><option value="">Choose a patch</option>'+selected.map(b=>'<option value="'+esc(b.key)+'" data-patch-name="'+esc(b.plots[0].patch)+'">'+esc(patchJumpLabel(b.plots[0].patch,b.key,batches(),now))+'</option>').join('')+'</select></label>';
 const rows=selected.map(b=>'<article class="card" data-farm-patch-key="'+esc(b.key)+'"><h3 tabindex="-1" data-patch-heading>'+esc(b.plots[0].patch)+'</h3><p class="muted">'+b.plots.length+' plots · One berry per patch</p>'+lastHarvestLine(b.key)+patchState(b,now)+'</article>').join('');
 return '<section data-patch-tracker><style>[data-patch-tracker] h3{margin:0}[data-patch-loadouts]{min-width:0;margin:7px 0}[data-patch-loadouts] :is(select,input){width:100%;max-width:100%;min-width:0}[data-patch-loadouts] [data-patch-loadout-status]:empty{display:none}[data-patch-tracker] article p{margin:7px 0}[data-patch-tracker] article select{max-width:100%}[data-patch-tracker] [aria-label^="Water drops"]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:8px}[data-patch-tracker] [data-farm-drops]{min-height:42px;min-width:0;padding:3px 2px;display:inline-flex;align-items:center;justify-content:center;gap:2px;color:#81e2f1}[data-patch-tracker] [data-farm-drops][aria-pressed="true"]{background:#174958;box-shadow:inset 0 0 0 2px #81e2f1;color:#defaff}[data-patch-tracker] .patch-water-extra{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}</style>'
  +'<h2>Berry patches</h2>'+(beds.length?'<div class="patch-area-picker">'+grid('<label>Region<select data-farm-patch-filter="region">'+regionsHere.map(x=>'<option'+(x===region?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label><label>Area<select data-farm-patch-filter="location">'+choices.map(x=>'<option'+(x===location?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>')+'</div>'+summaryLine+'<p class="muted" data-patch-attention>'+esc(patchAttentionText(selected.map(b=>b.key),batches(),now))+'</p>'+patchLoadoutPanel(region,location)+patchPlanPanel()+jump+'<p>Tap the number of filled drops you see. Select Mixed if plants in the patch differ.</p>'+rows:'<p>Register the area and patch once in Plot setup. Mistralton City has a six-patch preset.</p>')+'</section>';
}
document.addEventListener('change',e=>{
 const load=e.target.closest('[data-patch-loadout-select]');
 if(load){
  const tracker=load.closest('[data-patch-tracker]'),area=patchLoadoutArea(tracker);
  tracker.querySelector('[data-patch-loadout-delete]').disabled=!load.value;
  if(!load.value)return;
  const row=A.patchLoadoutsFor(patchLoadouts(),area).find(r=>r.name===load.value);
  if(!row)return;
  const beds=packedBeds(),plan=A.resolvePatchLoadout(row,area,beds,batches(),berryNames());
  const forms=new Map([...tracker.querySelectorAll('form[data-farm-patch="plant"]')].map(f=>[f.elements.key.value,f]));
  const counts=new Map(beds.map(b=>[b.key,b.plots.length]));
  for(const {key,berry} of plan.choices){
   const form=forms.get(key);if(!form)continue;
   form.elements.berry.value=berry;patchChoices()[key]=berry;
   updatePatchBerryPreview(form,berry,counts.get(key));
  }
  if(plan.choices.length){save();invalidatePatchPlan(tracker);}
  showPatchLoadoutStatus(tracker,(plan.choices.length?'Filled '+plan.choices.length+' patch '+(plan.choices.length===1?'choice.':'choices.'):'No available patch choices to fill.')+
   (plan.active?' Skipped '+plan.active+' active.':'')+(plan.missing?' Skipped '+plan.missing+' unavailable.':''));
  return;
 }
 const jump=e.target.closest('[data-patch-jump]');
 if(jump){
  const key=jump.value; if(!key)return;
  const card=Array.from(jump.closest('[data-patch-tracker]').querySelectorAll('[data-farm-patch-key]')).find(c=>c.dataset.farmPatchKey===key);
  jump.value='';
  const heading=card?.querySelector('[data-patch-heading]');
  if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});}
  return;
 }
 const berry=e.target.closest('form[data-farm-patch="plant"] select[name="berry"]');
 if(berry){
  const key=berry.form.elements.key.value,bed=packedBeds().find(x=>x.key===key);
  if(bed&&!A.patchBatch(batches(),key)&&(!berry.value||berryNames().includes(berry.value))){
   patchChoices()[key]=berry.value;save();
   updatePatchBerryPreview(berry.form,berry.value,bed.plots.length);
   const tracker=berry.closest('[data-patch-tracker]'),load=tracker.querySelector('[data-patch-loadout-select]');
   invalidatePatchPlan(tracker);
   if(load){load.value='';tracker.querySelector('[data-patch-loadout-delete]').disabled=true;showPatchLoadoutStatus(tracker,'');}
  }
  return;
 }
 const el=e.target.closest('[data-farm-patch-filter]');
 if(!el)return;
 const prefs=V().ui.farmPatchV5??={};
 if(el.dataset.farmPatchFilter==='region'){prefs.region=el.value;prefs.location=''}
 else {prefs.region=el.closest('.patch-area-picker').querySelector('[data-farm-patch-filter="region"]').value;prefs.location=el.value}
 save();rerender();document.querySelector('[data-farm-patch-filter="'+el.dataset.farmPatchFilter+'"]')?.focus({preventScroll:true});
});
document.addEventListener('submit',e=>{
 if(e.target.matches('form[data-patch-loadout-save]')){
  e.preventDefault();
  const tracker=e.target.closest('[data-patch-tracker]'),area=patchLoadoutArea(tracker),name=A.patchLoadoutName(e.target.elements.name.value),beds=packedBeds();
  const crops=beds.map(b=>({key:b.key,berry:A.patchBatch(batches(),b.key)?.name??(Object.hasOwn(patchChoices(),b.key)?patchChoices()[b.key]:A.lastPatchBerry(batches(),b.key))}));
  const exists=A.patchLoadoutsFor(patchLoadouts(),area).some(r=>r.name.toLowerCase()===name.toLowerCase());
  try{
   if(exists&&!confirm('Replace the saved loadout "'+name+'"?'))return;
   V().drafts.farmPatchLoadoutsV5=A.savePatchLoadout(patchLoadouts(),area,name,crops,beds,berryNames(),{overwrite:exists});
   save();refreshPatchLoadoutPanel(tracker,area,'Saved '+name+'.',name);
  }catch(err){showPatchLoadoutStatus(tracker,err.message)}
  return;
 }
 if(e.target.dataset.farmPatch==='economics'){
  e.preventDefault();
  const f=formData(e.target),valid=x=>x===''||(Number.isFinite(+x)&&+x>=0&&+x<=1e9);
  if(!valid(f.tool)||!valid(f.target))return alert('Enter nonnegative values or leave them blank.');
  const cfg={target:f.target};
  if(f.tool!=='')cfg.tool=f.tool;
  V().drafts.farmPatchEconomicsV5=cfg;save();rerender();return;
 }
 if(e.target.dataset.farmPatch!=='plant')return;
 e.preventDefault();
 try{
  const f=formData(e.target),bed=packedBeds().find(x=>x.key===f.key),berry=BERRIES.find(x=>x.name===f.berry);
  if(!bed||!berry||A.patchBatch(batches(),bed.key))throw Error('Choose one berry for an untracked patch.');
  const plots=bed.plots,details=V5Catalog.berryTooltipEvidence[berry.name],at=Date.now();
  const b={id:uid(),patchKey:bed.key,name:berry.name,location:bed.label,plots:plots.length,start:at,growth:details?.growth??berry.hours,wilt:details?.wiltHours??8,observation:null,done:0};
  A.inspect(b,settings(),at);batches().push(b);delete patchChoices()[bed.key];save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const remove=e.target.closest('[data-patch-loadout-delete]');
 if(remove){
  const tracker=remove.closest('[data-patch-tracker]'),area=patchLoadoutArea(tracker),name=tracker.querySelector('[data-patch-loadout-select]').value;
  const row=A.patchLoadoutsFor(patchLoadouts(),area).find(r=>r.name===name);
  if(row&&confirm('Delete the saved loadout "'+name+'"?')){
   V().drafts.farmPatchLoadoutsV5=patchLoadouts().filter(r=>r!==row);
   save();refreshPatchLoadoutPanel(tracker,area,'Deleted '+name+'.');
  }
  return;
 }
 const el=e.target.closest('[data-farm-drops]');if(!el)return;
 const card=el.closest('[data-farm-patch-key]'),b=A.patchBatch(batches(),card.dataset.farmPatchKey);
 try{
  Object.assign(b,A.recordDrops(b,el.dataset.farmDrops));save();
  for(const button of card.querySelectorAll('[data-farm-drops]'))button.setAttribute('aria-pressed',String(button===el));
  const status=card.querySelector('[data-patch-advice]');
  status.textContent=A.patchAdvice(b);
  refreshPatchAdvice();
  let last=card.querySelector('[data-patch-last]');
  if(!last){last=document.createElement('small');last.dataset.patchLast='';status.after(last)}
  last.textContent='Last reading: '+dropTitle(b.dropReading.level)+' · '+timeText(b.dropReading.at);
 }catch(err){alert(err.message)}
});
// Refresh only visible patch advice; don't rerender forms, reset focus or save state.
function refreshPatchAdvice(){
 if(document.hidden)return;
 const cards=document.querySelectorAll('[data-patch-tracker] [data-farm-patch-key]');
 if(!cards.length)return;
 const rows=batches(),now=Date.now();
 for(const option of document.querySelectorAll('[data-patch-jump] option[data-patch-name]')){
  const next=patchJumpLabel(option.dataset.patchName,option.value,rows,now);
  if(option.textContent!==next)option.textContent=next;
 }
 const area=document.querySelector('[data-patch-area-summary]');
 if(area){
  const keys=new Set(Array.from(cards,c=>c.dataset.farmPatchKey));
  const next=patchAreaSummaryText(A.patchAreaSummary(packedBeds().filter(b=>keys.has(b.key)),rows,now));
  if(area.textContent!==next)area.textContent=next;
 }
 const attention=document.querySelector('[data-patch-attention]');
 if(attention){
  const next=patchAttentionText(Array.from(cards,c=>c.dataset.farmPatchKey),rows,now);
  if(attention.textContent!==next)attention.textContent=next;
 }
 for(const card of cards){
  const status=card.querySelector('[data-patch-advice]');
  if(!status)continue;
  const b=A.patchBatch(rows,card.dataset.farmPatchKey);
  const next=A.patchAdvice(b,now);
  if(next&&status.textContent!==next)status.textContent=next;
 }
}
document.addEventListener('visibilitychange',refreshPatchAdvice);
window.addEventListener('focus',refreshPatchAdvice);
setInterval(refreshPatchAdvice,15000);
let cache=null;
function rankPanel(){let f=draft(),out='';if(f.run&&f.candidates.length)try{const now=Date.now(),cfg=settings();cfg.blocked=S.calendarReservations(schedules41(now),{start:now,end:now+(Number(cfg.horizon)+8)*86400000}).map(x=>[x.start,x.end]);const sig=JSON.stringify([state.current,cfg,f.candidates,Math.floor(now/900000)]);if(cache?.sig!==sig)cache={sig,rows:A.rank(f.candidates,cfg,now)};out=cache.rows.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(x.best?'Plant '+timeText(x.best.plant)+' · harvest '+timeText(x.best.harvest):'No schedule fits')+'</small><small>Low yield profit '+money(x.lowNet)+' · expected '+money(x.expectedNet)+'</small></div><div>'+ (x.perDay===null?'Unavailable':money(x.perDay)+'/day')+'</div></div>').join('')}catch(e){out='<p>'+esc(e.message)+'</p>'}
 return details('Compare schedule-adjusted crop profits','<p>Compare one completed batch per candidate using your saved weekly availability. Profit/day includes time waiting to plant and harvest, not a guaranteed recurring income. Each candidate uses manual prices, yield and per-plot seed opportunity cost; no live GTL or multi-crop optimization.</p>'+formC('candidate',grid(field('name','Berry','','text','required maxlength="80"')+select('strategy','Timing strategy',Object.entries(S.presets).map(([k,p])=>[k,p.name]),'leppa')+n('plots','Available plots',10,1,100000)+n('low','Low berries / plot',4,0,100,.1)+n('expected','Expected berries / plot',6,0,100,.1)+n('price','Sell price / berry',0,0,1000000000)+n('seedCost','Seed value / plot',0,0,1000000000)+n('fee','Sales fee %',0,0,100,.1)+n('other','Other batch costs',0,0,1000000000)),'Add crop estimate')+f.candidates.map((x,i)=>'<div class="vrow"><span>'+esc(x.name)+' · '+x.plots+' plots</span>'+action('removeCandidate',String(i),'Remove')+'</div>').join('')+action('rank','','Compare estimated profits')+out,'v5farmrank');
}
function events(now){let out=[];for(const b of batches()){if(b.done)continue;try{const r=A.inspect(b,settings(),now);if(!r.deadline)continue;let at=r.next??r.deadline;out.push({id:'care:'+b.id+':'+(b.observation?.at||b.start)+':'+r.state,at,name:(now>=r.mature?'Harvest / inspect ':'Check crop ')+b.name+' · '+(b.location||b.plots+' plots'),minutes:S.visitDurations(settings().duration,settings().durations)[now>=r.mature||r.state.startsWith('Growing — harvest')?'harvest':'water'],cat:now>=r.mature||r.state.startsWith('Growing — harvest')?'Harvest':'Watering'});}catch{}}return out}
function calendarCare(now){
 const rows=[];
 for(const b of batches()){
  if(b.done)continue;
  try{
   const r=A.inspect(b,settings(),now),where=b.location||b.plots+' plots';
   if(r.deadline===null){
    // Planting starts the maturity estimate, not a predicted watering timer.
    rows.push({name:'Inspect maturity: '+b.name+' · '+where,at:r.mature,kind:'Crop maturity inspection',timerId:'crop-care:'+b.id+':maturity',timerCategory:'Estimated maturity · no watering deadline recorded'});
    continue;
   }
   const harvest=now>=r.mature||r.deadline>=r.mature&&b.observation;
   rows.push({
    name:(now>=r.mature?'Harvest / inspect ':'Check crop ')+b.name+' · '+where,at:r.next??r.deadline,kind:'Farm care',
    timerId:'crop-care:'+b.id+':'+(harvest?'harvest':'check'),
    timerCategory:harvest?'Estimated harvest plan · confirm in game':'Crop inspection · based on your logged check'
   });
  }catch{}
 }
 return rows;
}
const oldUpcoming=upcoming;upcoming=function(options){
 const now=Date.now(),care=options?.calendar?calendarCare(now):events(now).map(x=>({name:x.name,at:x.at,kind:'Farm care'}));
 return [...oldUpcoming(options),...care].sort((a,b)=>a.at-b.at);
};
const oldSchedules=schedules41;schedules41=function(now=Date.now()){return [...oldSchedules(now),...events(now)].sort((a,b)=>a.at-b.at)};
function evidencePanel(){
 const rows=A.evidenceSummary(batches(),seedSamples()),fmt=x=>x===null?'Not measured':x.toFixed(2);
 return details('Personal farming evidence & seed recovery','<p>Record real results from normal gameplay; these remain on this character. For crop yield use the actual crop care panel above. Record a single berry variety per seed sample; enter all ten output counts, including zero when none recovered. Do not mix batches or seed types.</p>'+formC('seed',grid(select('name','Berry crushed',BERRIES.map(b=>b.name),'Leppa')+field('at','Actual extraction time',dt(Date.now()),'datetime-local','required')+n('crushed','Berries crushed',1,1,100000)+SEEDS.map((s,i)=>n('seed'+i,s+' seeds recovered',0,0,1000000)).join('')),'Log seed extraction')+
 '<p>'+rows.length+' observed berry / batch names · '+seedSamples().length+' seed samples. Only fully accounted harvest batches enter average yield; old or incomplete data is not silently converted to a sample.</p>'+rows.map(r=>'<div class="vrow"><div><b>'+esc(r.name)+'</b><p>'+r.observations+' checks · '+r.waterings+' waterings · '+r.completeHarvests+' fully accounted harvests · '+r.partialHarvests+' incomplete harvests</p><p>'+r.planted+' planted plots in complete samples · '+r.lostKnown+' reported losses · '+esc(fmt(r.yieldPerPlanted))+' berries per planted plot</p><p>Full-batch observed watering gaps: '+(r.waterGapSamples?esc(fmt(r.minObservedWaterGapHours)+'–'+fmt(r.maxObservedWaterGapHours)+'h ('+r.waterGapSamples+' intervals)'):'Not measured')+'; not safe watering deadlines.</p><p>'+r.seedSamples+' extraction samples · '+r.crushed+' berries crushed</p>'+(r.seedPerBerry?'<small>'+r.seedPerBerry.map((v,i)=>esc(SEEDS[i]+': '+fmt(v))).join(' · ')+' recovered per berry</small>':'')+'</div></div>').join('')+details('Recent seed samples / corrections',seedSamples().slice(-20).reverse().map(s=>'<div class="vrow"><div><b>'+esc(s.name+' · '+s.crushed+' crushed')+'</b><small>'+esc(timeText(s.at))+' · '+s.seeds.map((v,i)=>v?esc(SEEDS[i]+': '+v):'').filter(Boolean).join(' · ')+'</small></div>'+action('removeSeed',s.id,'Remove incorrect sample')+'</div>').join('')||'<p>No samples yet.</p>','farm-seed-history')+'<small>Observed rates are sample descriptions, not predicted outcomes. No automatic stock changes or schedule overrides.</small>','farm-evidence-v5');
}
const old=renderers.Farming;renderers.Farming=()=>old()+(farmingPaneV5()==='crops'?patchTracker()+carePanel():farmingPaneV5()==='more'?patchEconomicsSettings()+rankPanel()+evidencePanel():'');
document.addEventListener('submit',e=>{let k=e.target.dataset.farmCare;if(!k)return;e.preventDefault();let f=formData(e.target),now=Date.now();try{if(k==='plant'){let start=Date.parse(f.start);if(!Number.isFinite(start)||start>now||!f.name.trim())throw Error('Enter actual past or current planting time and berry name');let b={id:uid(),name:f.name.trim(),location:f.location.trim(),plots:Number(f.plots),start,growth:Number(f.growth),wilt:Number(f.wilt),observation:null,done:0};A.inspect(b,settings(),now);batches().push(b)}else if(k==='observe'){let b=batches().find(x=>x.id===f.id&&!x.done);if(!b)return;let at=Date.parse(f.at);if(!Number.isFinite(at)||at<b.start||at>now||at<(b.observation?.at||b.start))throw Error('Inspection must be after planting and the previous recorded inspection');const next=A.observation(b,{...f,at},now);A.inspect(next,settings(),now);Object.assign(b,next);}else if(k==='patchHarvest'){const b=batches().find(x=>x.id===f.id&&!x.done);if(!b)return;Object.assign(b,A.harvestPatch(b,f.actual,now));}else if(k==='harvest'){const b=batches().find(x=>x.id===f.id&&!x.done);if(!b)return;Object.assign(b,A.harvest(b,{...f,at:Date.parse(f.at)},now));}else if(k==='seed'){if(seedSamples().length>=500)throw Error('Maximum 500 local seed samples');seedSamples().push(A.seedSample({id:uid(),name:f.name,at:Date.parse(f.at),crushed:f.crushed,seeds:Array.from({length:10},(_,i)=>f['seed'+i])},now));}else if(k==='candidate'){let d=draft();if(d.candidates.length>=20)throw Error('Maximum 20 candidates');let c={name:f.name.trim(),strategy:f.strategy};for(let k of ['plots','low','expected','price','seedCost','fee','other'])c[k]=Number(f[k]);if(c.low>c.expected||!c.name)throw Error('Check berry name and yield range');d.candidates.push(c);d.run=false;cache=null}rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{let el=e.target.closest('[data-farm-action]');if(!el)return;let k=el.dataset.farmAction,id=el.dataset.farmId;if(k==='removeSeed'){const i=seedSamples().findIndex(s=>s.id===id);if(i>=0&&confirm('Remove this incorrect seed extraction observation? No stock is changed.')){seedSamples().splice(i,1);save();rerender()}return}if(k==='rank'){draft().run=true;cache=null;rerender();return}if(k==='removeCandidate'){draft().candidates.splice(Number(id),1);cache=null;rerender();return}let b=batches().find(x=>x.id===id&&!x.done);if(!b)return;if(k==='harvest'){let raw=prompt('Actual harvested berries (whole number)','0');if(raw===null)return;if(raw.trim()===''||!Number.isInteger(+raw)||+raw<0)return alert('Enter a nonnegative whole number');b.actual=+raw;b.outcome='harvested';b.done=Date.now()}else if(k==='close'){if(!confirm('Close this batch without recording a harvest?'))return;b.outcome='closed / lost (user reported)';b.done=Date.now()}rerender()});rerender();
})();
