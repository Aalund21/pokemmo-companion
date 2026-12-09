(function(){
'use strict';
const A=V5Evidence;let preview=null,previewOwner=null,request=0,observedProfile=null;
const owner=()=>p();
function clearPreview(){request++;preview=null;previewOwner=null;locationReview=null;}
const characterOwned=()=>v5Data('owned')?.records?.filter(r=>r.location==='pc'||r.location==='party'||r.locations?.some(k=>k==='pc'||k==='party'));
const ledger=()=>V().drafts.reviewedLogEventsV5??=[];
function dexPanel(){const rows=characterOwned();if(!rows?.length)return '';const r=A.ownedFlags(names,rows);return '<div class="card"><h3>Imported ownership evidence</h3><p>'+Object.keys(r.flags).length+' base species matched by exact name · '+r.unmatched.length+' unmatched names/forms. Apply positive evidence only: seen and explicitly true shiny/alpha flags. Original trainer and historical catches cannot be inferred. Existing flags are preserved, including after a Pokémon leaves your inventory.</p><button type="button" id="v5-dex-observed">Apply owned species evidence</button> '+btn('go','Official species details','Adventure|Official Dex')+' '+btn('go','Owned Pokémon','Workshop|Owned Pokémon')+(r.unmatched.length?'<details><summary>Unmatched names</summary><p>'+esc(r.unmatched.join(', '))+'</p></details>':'')+'</div>'}
const prev=render;render=function(){if(observedProfile!==owner()){clearPreview();observedProfile=owner()}prev();if(!startupPending&&sub==='Import center')content.insertAdjacentHTML('beforeend',dexPanel())};

let locationReview=null;
function logAreaPanel(r){
 const species=v5Data('species')||[],routes=typeof V5Routes==='undefined'?[]:V5Routes,personal=v5Data('encounters'),shape=A.encounterExportShape(personal),wild=(r?.rows||[]).map(A.logEncounter).filter(Boolean),arrivals=(r?.rows||[]).map(A.logLocation).filter(Boolean),q=locationReview?.owner===owner()&&locationReview?.preview===r?locationReview.result:null;
 const methods=[...new Set(species.flatMap(p=>(p.locations||[]).map(l=>l.type).filter(x=>typeof x==='string'&&x)))].sort();
 const result=q?'<p><b>'+esc(q.status)+'</b></p>'+(q.unmatched||[]).map(x=>'<p>'+esc(x.name+' · '+x.status)+'</p>').join('')+(q.uncertain||[]).map(x=>'<p>'+esc(x+' · no listed location under selected filters')+'</p>').join('')+(q.rows||[]).slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.area)+'</b><small>'+esc([...new Set(x.details.map(d=>d.name+' · '+(d.location||'')+' · '+(d.method||'Unknown method')+' · Lv '+(d.levels[0]??'?')+'–'+(d.levels[1]??'?')))].join(' | '))+'</small></div>'+(x.routeId?'<button type="button" data-log-area-open="'+esc(x.routeId)+'">Open area reference</button>':'')+'</div>').join('')+(q.partialRows?.length?'<p>Some reference matches exist, but unresolved observations prevent a complete inference.</p>':''):'';
 return card('Cross-check log events and encounter exports','<p>Uses the imported Pokédex location table and exact name matches. Select only reviewed encounters that occurred in the same area; never combine encounters across travel. This is a candidate lookup, not automatic location detection, and does not set player coordinates.</p>'+(!species.length?btn('go','Import Pokédex JSON','Settings|Game exports'):'<p>'+species.length+' species reference records available.</p>')+
 (wild.length?'<form data-log-area="1">'+grid(select('region','Known region (optional)',[['','All regions'],...regions],'')+select('method','Known encounter method (optional)',[['','Any listed method'],...methods],''))+wild.slice(0,100).map(x=>'<label class="check"><input type="checkbox" name="line'+x.line+'">'+esc('Line '+x.line+' · '+x.name+' · '+(x.printedTime||'time unknown'))+'</label>').join('')+'<label class="check"><input type="checkbox" name="confirmed" required>I reviewed these as my own wild encounters in the same area, with no travel between them.</label><button type="submit" '+(!species.length?'disabled':'')+'>Find matching areas</button></form>':'<p>No supported wild-encounter messages in this snapshot.</p>')+result+
 (arrivals.length?'<h3>Explicit arrival candidates</h3>'+arrivals.slice(0,100).map(x=>{const hits=A.explicitAreaCandidates(x,routes);return '<p>'+esc('Line '+x.line+' · '+x.name+' · '+(hits.length===1?'One exact area name':hits.length+' matching area names'))+'</p>'+hits.map(a=>'<button type="button" data-log-area-open="'+esc(a.id)+'">'+esc(a.region+' · '+a.name)+'</button>').join('')}).join(''):'')+
 '<h3>Personal encounter export schema</h3><p>Only the active character’s imported encounter counters are inspected. Counters are not proof of a specific location or timestamp. Field names are shown for format review; private values are not copied into this feature.</p>'+(shape.length?shape.map(x=>'<details><summary>'+esc(x.category+' · '+x.historyCount+' history entries · '+x.dataCount+' data entries')+'</summary><p>'+esc('History fields: '+(x.historyFields.join(', ')||'No object fields')+' | Data fields: '+(x.dataFields.join(', ')||'No object fields'))+'</p></details>').join(''):btn('go','Import encounter JSON','Settings|Game exports')));
}
document.addEventListener('submit',e=>{if(!e.target.dataset.logArea)return;e.preventDefault();try{
 if(previewOwner!==owner()||!preview)throw Error('Select a log for this character first');
 const f=formData(e.target),wild=preview.rows.map(A.logEncounter).filter(Boolean).filter(x=>f['line'+x.line]===true);
 if(f.confirmed!==true||!wild.length)throw Error('Confirm same-area personal encounters');
 const species=v5Data('species')||[],routes=V5Routes,assign=V5Locations.encounterAssignments(routes,species,V().drafts.areaEncounterLinksV5||[]);
 locationReview={owner:owner(),preview,result:A.locationCandidates(wild,species,routes,assign,{region:f.region,method:f.method})};rerender();
 }catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-log-area-open]');if(!b)return;if(previewOwner!==owner()||!preview)return;if(!window.v5OpenAreaReference?.(b.dataset.logAreaOpen))alert('Area reference unavailable');});


const trades=()=>V().drafts.reviewedGtlTransactionsV5??=[];
function gtlReviewPanel(r,q=A.batchTrades(r?.rows||[],trades(),v5Data('items')||[],v5Data('species')||[])){
 const items=v5Data('items')||[],species=v5Data('species')||[];
 return card('Import completed GTL transactions','<p>One confirmation imports complete transactions from this selected local log. Recognized wording is provisional; review the batch before saving. Printed dates are interpreted in this device’s local time zone. Unknown fees stay unknown. No live GTL access or upload.</p>'+
 (!items.length&&!species.length?btn('go','Import item and species references','Settings|Game exports'):'')+
 '<p role="status" data-gtl-batch-summary>'+q.added+' ready · '+q.duplicates+' already saved · '+q.pending.length+' incomplete or conflicting</p>'+
 (q.added?'<details><summary>Preview complete transactions</summary>'+q.rows.slice(trades().length).map(x=>'<p>'+esc(x.side+' · '+x.quantity+' × '+x.name+' · '+money(x.total)+' · '+timeText(x.at))+'</p>').join('')+'</details><button type="button" id="v5-gtl-batch">Import '+q.added+' complete transactions</button>':'')+
 (q.pending.length?'<details><summary>Skipped records — no manual entry required</summary>'+q.pending.map(x=>'<p>Line '+x.line+' · '+esc(x.reason)+'</p>').join('')+'</details>':'')+
 '<p>'+trades().length+' private reviewed transactions saved for this character.</p>'+btn('go','Open market observations','World|Market'));
}
document.addEventListener('click',e=>{
 if(e.target.id!=='v5-gtl-batch'||previewOwner!==owner()||!preview)return;
 try{const q=A.batchTrades(preview.rows,trades(),v5Data('items')||[],v5Data('species')||[]);
 if(!q.added||!confirm('Import '+q.added+' complete transactions for this character? Confirm they are actual completed trades and the printed dates use this device’s local time zone. Unknown fees remain unknown.'))return;
 V().drafts.reviewedGtlTransactionsV5=q.rows;save();rerender();
 }catch(err){alert(err.message)}
});

const policy=()=>V().ui.gtlPlanningV5??={enabled:false,days:30,mode:'weighted'};
function observedQuotes(side){const f=policy();return f.enabled?A.planningQuotes(trades(),v5Data('items')||[],{side,days:Number(f.days),mode:f.mode}):{}}
window.v5ObservedItemQuotes=observedQuotes;
function pricePolicyPanel(){
 const f=policy(),q=observedQuotes('buy'),sales=observedQuotes('sell'),stock=V().drafts.supplyV5?.stock||[],inv=A.inventoryEstimate(stock,sales);
 return details('Historical GTL prices for planning','<p>Opt in to recent private completed transactions as a fallback for missing manual purchase quotes. Purchase prices round up; sale estimates round down. No automatic overwrite of existing quotes, stock or financial records. No live listing or fee estimates.</p><form data-gtl-planning="1"><label class="check"><input type="checkbox" name="enabled" '+(f.enabled?'checked':'')+'>Use my observed prices in planners</label>'+grid(field('days','Maximum age in days',f.days,'number','min="1" max="365" step="1" required')+select('mode','Estimate method',[['weighted','Quantity-weighted average'],['latest','Latest completed transaction']],f.mode))+'<button type="submit">Save price policy</button></form><p>'+Object.keys(q).length+' purchase estimates · '+Object.keys(sales).length+' sale estimates. No cross-character pooling.</p><h3>Recorded item stock: historical gross sale value</h3><p>Known subtotal '+money(inv.known)+' · '+inv.unknown+' unpriced item types · total '+(inv.total===null?'Unknown':money(inv.total))+'</p>'+inv.rows.slice(0,100).map(x=>'<p>'+esc((v5Data('items')||[]).find(i=>i.id===x.id)?.name||'#'+x.id)+' × '+x.qty+' · '+(x.value===null?'Unknown':money(x.value)+' · '+x.quote.samples+' observed sale samples')+'</p>').join('')+'<small>Uses manually recorded shared supply quantities only. Not actual inventory synchronization, liquidation proceeds or net profit. Fees and availability are unknown.</small>','v5gtl-planning');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.gtlPlanning)return;e.preventDefault();try{const f=formData(e.target);A.planningQuotes([],[],{side:'buy',days:Number(f.days),mode:f.mode});V().ui.gtlPlanningV5={enabled:f.enabled===true,days:Number(f.days),mode:f.mode};save();rerender()}catch(err){alert(err.message)}});

function gtlMarketPanel(){
 const rows=trades(),prices=A.tradePrices(rows),f=V().ui.gtlObservedFilterV5??='',norm=x=>String(x||'').toLowerCase(),matching=prices.filter(x=>norm(x.name).includes(norm(f)));
 const unit=n=>money(Math.round(n*100)/100);
 return card('Private GTL completed-transaction observations','<p>Observed prices from your own completed transactions, not current listing prices. Buy and sell samples remain separate; averages are quantity weighted. No other character’s history, scraper feed or raw log is used. Pokémon transactions are retained without treating different IVs, natures, forms or abilities as comparable.</p>'+btn('go','Review a local log','Settings|Offline log review')+
 '<form data-gtl-observed-filter="1">'+field('query','Filter by item',f)+'<button type="submit">Filter</button></form>'+
 (matching.length?matching.slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · '+x.side)+'</b><small>'+x.count+' transactions · '+x.qty+' units · '+esc('Range '+unit(x.low)+'–'+unit(x.high))+'</small><small>'+esc('Latest '+unit(x.latest.unit)+' · '+timeText(x.latest.at))+'</small></div><b>'+esc(unit(x.weighted))+' / unit</b></div>').join(''):'<p>No matching item price observations.</p>')+
 '<h3>Recent completed transactions</h3>'+rows.slice().sort((a,b)=>b.at-a.at).slice(0,50).map(x=>'<div class="vrow"><div><b>'+esc(x.side+' · '+x.quantity+' × '+x.name)+'</b><small>'+esc(timeText(x.at)+' · '+(x.fee===null?'Fee unknown':'Fee '+money(x.fee))+(x.kind==='pokemon'?' · attributes unverified':''))+'</small></div><b>'+esc(money(x.total))+'</b></div>').join('')+'<p>These observations do not automatically modify inventory, manual market quotes, or the income ledger. Fees, listing costs and cost basis may be incomplete.</p>');
}
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.gtlObservedFilter)return;e.preventDefault();V().ui.gtlObservedFilterV5=String(formData(b).query||'').slice(0,100);save();rerender()});

function namedObservation(name,side){
 const ref=(v5Data('items')||[]).filter(i=>String(i.name).normalize('NFC').trim().toLowerCase()===name.normalize('NFC').trim().toLowerCase());
 return ref.length===1?observedQuotes(side)[ref[0].id]||null:null;
}
function plannerObservationRows(kind){
 if(kind==='Farming'){
 const f=V().drafts.farm||{},b=BERRIES.find(x=>x.name===f.berry);
 if(!b)return [];
 return [{field:'price',name:b.name+' Berry',side:'sell'},...seedCount(b).map(([name])=>({field:'seed'+SEEDS.indexOf(name),name:name+' Seed',side:'buy'})),{field:'tool',name:'Harvesting Tool',side:'buy'}];
 }
 return [{field:'stoneCost',name:'Everstone',side:'buy'},...['Power Weight','Power Bracer','Power Belt','Power Lens','Power Band','Power Anklet'].map(name=>({field:'braceCost',name,side:'buy'}))];
}
function observedPlannerPanel(kind){
 const f=kind==='Farming'?V().drafts.farm||{}:V().drafts.breed||{},rows=plannerObservationRows(kind);
 return details('Use private historical GTL prices','<p>Explicitly copy an observed price into the current calculator. Existing assumptions are not silently changed. '+(kind==='Farming'?'Sale estimates are gross; enter actual selling fees and seed/tool costs separately.':'Each Power item is shown separately; copying one to the generic brace cost uses that price as a planning assumption for all braces. No Pokémon parent price is inferred.')+'</p>'+rows.map(x=>{const q=namedObservation(x.name,x.side);return '<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(q?money(q.price)+' · '+q.samples+' '+x.side+' samples · '+timeText(q.latestAt):'No eligible historical observation')+'</small><small>Current estimate '+esc(String(f[x.field]??'Unknown'))+'</small></div>'+(q?'<button type="button" data-gtl-plan-copy="'+esc(JSON.stringify([kind,x.field,x.name]))+'">Use price</button>':'')+'</div>'}).join('')+btn('go','Review price policy','World|Market'),'v5gtl-planner-'+kind);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gtl-plan-copy]');if(!b)return;try{const [kind,key,name]=JSON.parse(b.dataset.gtlPlanCopy),x=plannerObservationRows(kind).find(x=>x.field===key&&x.name===name);if(!x||!['Farming','Breeding'].includes(kind))throw Error('Invalid calculator price target');const q=namedObservation(x.name,x.side);if(!q)throw Error('No current eligible historical price');if(!confirm('Use '+money(q.price)+' from historical '+x.name+' transactions as this calculator assumption?'))return;const f=kind==='Farming'?V().drafts.farm:V().drafts.breed;if(!f)throw Error('Open calculator first');f[key]=q.price;save();rerender()}catch(err){alert(err.message)}});
for(const k of ['Farming','Breeding']){const base=renderers[k];renderers[k]=()=>base()+(k==='Farming'&&farmingPaneV5()!=='more'?'':observedPlannerPanel(k))}


const tradeLinks=()=>V().drafts.gtlCostLinksV5??=[];

const productionLots=()=>V().drafts.gtlProductionLotsV5??=[];
function productionPanel(){
 const lots=productionLots(),items=v5Data('items')||[],q=A.tradeLots(trades(),tradeLinks(),Date.now(),lots);
 return details('Actual production batches — farm, craft and other','<p>Record a completed output batch with its actual allocated materials, tools, fees and other costs. Include all consumed inputs at their verified cost; do not also assign those same input purchases to a sale. Zero is explicit, not an estimate. Split multiple outputs into separately allocated batches. This creates a cost-basis record, not a GTL purchase, stock update or market quote.</p>'+(items.length?'<form data-gtl-production="1">'+grid(select('kind','Production type',[['farm','Farmed'],['craft','Crafted'],['other','Other verified acquisition']],'farm')+select('subjectId','Exact output item',items.map(x=>[String(x.id),x.name+' · #'+x.id]),String(items[0].id))+field('quantity','Actual output quantity','','number','min="1" max="1000000" required')+field('at','Completion time',dt(Date.now()),'datetime-local','required')+field('reference','Unique batch evidence reference','','text','maxlength="150" required')+['materials','tools','fees','other'].map(k=>field(k,k[0].toUpperCase()+k.slice(1)+' total cost','','number','min="0" max="1000000000" step="1" required')).join(''))+'<label class="check"><input type="checkbox" name="confirmed" required>Actual completed batch, complete allocated costs, no reused input cost or duplicate output.</label><button type="submit">Save production lot</button></form>':'<p>Import official item reference first.</p>')+
 lots.slice().reverse().slice(0,100).map(x=>{const b=q.buys.find(b=>b.trade.key===x.key);return '<div class="vrow"><div><b>'+esc(x.name+' · '+x.kind+' · '+x.quantity+' units')+'</b><small>'+esc(x.reference+' · '+timeText(x.at)+' · '+money(b.trade.total)+' batch cost · '+b.remaining+' unassigned')+'</small></div>'+(b.assigned===0&&!(x.inputs||[]).length?'<button type="button" data-gtl-production-remove="'+esc(x.key)+'">Remove</button>':'<small>Linked to sale</small>')+'</div>'}).join(''),'v5gtl-production');
}
function trendsPanel(){
 const f=V().ui.gtlTrendV5??={id:'',days:30},rows=trades().filter(r=>r.kind==='item'&&r.priceComparable===true),items=[...new Map(rows.map(r=>[r.subjectId,r.name])).entries()].sort((a,b)=>a[1].localeCompare(b[1])),id=Number(f.id||items[0]?.[0]),q=Number.isSafeInteger(id)?A.priceTrend(rows,id,Number(f.days)):[];
 return details('Personal historical price trends','<p>Daily UTC buckets of completed personal item purchases and sales. No interpolation, live listings or outside market feed. Empty days are omitted; few observations may not represent the market.</p>'+(items.length?'<form data-gtl-trend="1">'+grid(select('id','Observed item',items.map(([id,name])=>[String(id),name]),String(id))+field('days','Lookback days',f.days,'number','min="1" max="365" step="1" required'))+'<button type="submit">Show history</button></form>':'<p>No item transactions.</p>')+q.map(x=>'<div class="vrow"><div><b>'+esc(x.date+' · '+x.side)+'</b><small>'+esc(x.count+' transactions · '+x.quantity+' units · '+money(x.low)+'–'+money(x.high))+'</small></div><b>'+esc(money(x.weighted))+' / unit</b></div>').join(''),'v5gtl-trends');
}
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.gtlProduction&&!b.dataset.gtlTrend)return;e.preventDefault();try{const f=formData(b);
 if(b.dataset.gtlTrend){A.priceTrend(trades(),Number(f.id),Number(f.days));V().ui.gtlTrendV5={id:f.id,days:Number(f.days)}}
 else {const lot=A.productionLot({...f,id:uid()},v5Data('items')||[]),next=[...productionLots(),lot];A.tradeLots(trades(),tradeLinks(),Date.now(),next);V().drafts.gtlProductionLotsV5=next}
 save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gtl-production-remove]');if(!b||!confirm('Remove this unassigned production batch?'))return;try{const next=productionLots().filter(x=>x.key!==b.dataset.gtlProductionRemove);A.tradeLots(trades(),tradeLinks(),Date.now(),next);V().drafts.gtlProductionLotsV5=next;save();rerender()}catch(err){alert(err.message)}});

function tradeProfitPanel(){
 try{
 const q=A.tradeLots(trades(),tradeLinks(),Date.now(),productionLots()),stock=A.reconcileTradeStock(q,V().drafts.supplyV5?.stock||[]),fmt=n=>n===null?'Unknown':money(n);
 const saleRows=q.sales.slice().sort((a,b)=>b.sale.at-a.sale.at).slice(0,100).map(x=>{
 const z=x.sale,choices=q.buys.filter(b=>b.remaining>0&&b.trade.subjectId===z.subjectId&&b.trade.at<z.at&&!x.links.some(l=>l.buy===b.trade.key));
 return '<details><summary>'+esc(z.name+' · '+z.quantity+' sold · '+timeText(z.at)+' · profit '+fmt(x.profit))+'</summary><p>'+esc('Gross '+money(z.total)+' · sale fee '+fmt(z.fee)+' · net proceeds '+fmt(x.netProceeds))+'</p><p>'+x.matched+'/'+z.quantity+' units assigned · '+x.unmatched+' unmatched · known acquisition cost subtotal '+money(x.knownCost)+(x.costUnknown?' · purchase fees missing':'')+'</p>'+x.links.map(l=>{const b=q.buys.find(b=>b.trade.key===l.buy);return '<div class="vrow"><span>'+esc(l.qty+' units from '+timeText(b.trade.at)+' · cost '+fmt(l.cost))+'</span><button type="button" data-gtl-unlink="'+esc(JSON.stringify([l.buy,z.key]))+'">Remove assignment</button></div>'}).join('')+
 (x.unmatched>0&&choices.length?'<form data-gtl-cost-link="'+esc(z.key)+'">'+grid(select('buy','Actual purchase / production lot',[['','Choose earlier acquisition'],...choices.map(b=>[b.trade.key,(b.trade.productionKind||'purchase')+' · '+timeText(b.trade.at)+' · '+b.remaining+' unassigned of '+b.trade.quantity+' · '+money(b.trade.total)+' gross'])],'')+field('qty','Units from this lot',1,'number','min="1" max="'+x.unmatched+'" step="1" required'))+'<label class="check"><input type="checkbox" name="confirmed" required>These actual units were sold; sale amount is gross before fees, and acquisition costs do not reuse previously allocated inputs.</label><button type="submit">Assign acquisition cost</button></form>':x.unmatched?'<p>No earlier unassigned acquisition lot for this item. Record verified production costs or leave the sale unresolved.</p>':'')+'</details>';
 }).join('');
 return card('Trading profit and purchase-lot reconciliation','<p>Only explicitly matched acquired item units count toward realized trading profit. Partial lots are allocated proportionally with whole-Pokéyen rounding conserved. No FIFO assumption, no Pokémon identity guesses, no automatic inventory or income-ledger changes. Unknown fees or missing costs leave the sale profit unknown.</p><p><b>Known matched-sale profit: '+money(q.knownProfit)+'</b> · '+q.fullyMatched+' fully priced sales · '+q.unresolved+' unresolved sales</p>'+(q.unresolved?'<p>Total profit across all recorded item sales is unknown.</p>':'')+saleRows+
 '<h3>Unassigned acquired units versus manually recorded stock</h3><p>Unassigned acquisitions are not proof of ownership. Consumed, crafted, gifted or otherwise transferred items may be absent from transaction logs. Differences are review hints, not corrections.</p>'+stock.slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+x.unassigned+' unassigned acquired units · '+x.unmatchedSales+' unmatched sold units</small></div><small>'+esc(x.recordedStock===null?'Stock not recorded':'Manual stock '+x.recordedStock+' · difference '+x.difference)+'</small></div>').join('')+btn('go','Review recorded stock','Workshop|Supply list'));
 }catch(err){return card('Trading profit review','<p>'+esc(err.message)+'</p>')}
}
document.addEventListener('submit',e=>{if(!e.target.dataset.gtlCostLink)return;e.preventDefault();try{const f=formData(e.target);V().drafts.gtlCostLinksV5=A.addTradeLink(trades(),tradeLinks(),{...f,sell:e.target.dataset.gtlCostLink},Date.now(),productionLots());save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gtl-unlink]');if(!b)return;try{const [buy,sell]=JSON.parse(b.dataset.gtlUnlink);if(!tradeLinks().some(x=>x.buy===buy&&x.sell===sell)||!confirm('Remove this cost assignment? Original transactions remain unchanged.'))return;const next=tradeLinks().filter(x=>x.buy!==buy||x.sell!==sell);A.tradeLots(trades(),next,Date.now(),productionLots());V().drafts.gtlCostLinksV5=next;save();rerender()}catch(err){alert(err.message)}});


function transactionDetailsPanel(){
 const rows=trades().slice().sort((a,b)=>b.at-a.at),groups=A.pokemonTradeGroups(rows),f=V().ui.gtlDetailsFilterV5??='';
 const filtered=rows.filter(r=>r.name.toLowerCase().includes(f.toLowerCase()));
 const options=(values)=>[['','Choose verified value'],...values.map(v=>[v,v])];
 const fmt=a=>a?'Lv '+a.level+' · '+a.form+' · '+a.gender+' · '+a.nature+' · '+a.ability+' · '+a.variant+' · breeding '+a.breed+' · IV '+a.iv.join('/')+' · EV '+a.ev.join('/'):'Attributes unverified';
 return details('Transaction corrections and exact Pokémon price comparisons','<p>Correct fees from actual evidence. A blank fee is unknown, not zero. Pokémon attributes must describe the exact traded individual at the time of the transaction, not a similar Pokémon or a later inventory snapshot. Comparable groups require identical species, form, level, IVs, EVs, nature, ability, gender, variant and breeding eligibility. These prices are historical completed transactions, never current listings or available breeding parents.</p><form data-gtl-details-filter="1">'+field('query','Filter transactions by name',f)+'<button type="submit">Filter</button></form>'+
 filtered.slice(0,100).map(r=>{const a=r.attributes||{};return '<details><summary>'+esc(r.side+' · '+r.quantity+' × '+r.name+' · '+money(r.total)+' · '+timeText(r.at))+'</summary><form data-gtl-fee="'+esc(r.key)+'">'+field('fee','Actual fee (blank unknown)',r.fee??'','number','min="0" max="1000000000" step="1"')+'<label class="check"><input type="checkbox" name="confirmed" required>Verified gross amount and fee, with no double deduction.</label><button type="submit">Save fee correction</button></form>'+
 (r.kind==='pokemon'?'<p>'+esc(fmt(r.attributes))+'</p><form data-gtl-pokemon-attributes="'+esc(r.key)+'">'+grid(field('iv','IVs HP/Atk/Def/SpA/SpD/Spe',a.iv?.join('/')||'','text','required')+field('ev','EVs HP/Atk/Def/SpA/SpD/Spe',a.ev?.join('/')||'','text','required')+field('level','Level',a.level??'','number','min="1" max="100" step="1" required')+field('form','Exact form (including base form)',a.form||'','text','required maxlength="80"')+field('nature','Nature',a.nature||'','text','required maxlength="40"')+field('ability','Ability',a.ability||'','text','required maxlength="80"')+select('gender','Gender',options(['male','female','genderless']),a.gender||'')+select('variant','Variant',options(['ordinary','shiny','alpha','shiny-alpha']),a.variant||'')+select('breed','Breeding eligibility',options(['eligible','ineligible']),a.breed||''))+'<label class="check"><input type="checkbox" name="confirmed" required>Verified all attributes of the actual traded Pokémon at transaction time.</label><button type="submit">Save exact attributes</button></form>'+(r.attributes?'<button type="button" data-gtl-attributes-clear="'+esc(r.key)+'">Clear attribute verification</button>':''):'')+'</details>'}).join('')+
 '<h3>Comparable Pokémon groups</h3>'+groups.filter(x=>x.name.toLowerCase().includes(f.toLowerCase())).slice(0,100).map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · '+x.side)+'</b><small>'+esc(fmt(x.attributes))+'</small><small>'+esc(x.count+' samples · '+money(x.low)+'–'+money(x.high)+' · latest '+timeText(x.latest.at))+'</small></div><b>'+esc(money(x.average))+' avg</b></div>').join('')+(groups.length?'':'<p>No verified comparable Pokémon transactions yet.</p>'),'v5gtl-transaction-details');
}
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.gtlFee&&!b.dataset.gtlPokemonAttributes&&!b.dataset.gtlDetailsFilter)return;e.preventDefault();try{const f=formData(b);
 if(b.dataset.gtlDetailsFilter){V().ui.gtlDetailsFilterV5=String(f.query||'').slice(0,100)}
 else if(b.dataset.gtlFee){const next=A.correctTradeFee(trades(),b.dataset.gtlFee,f.fee,f.confirmed);A.tradeLots(next,tradeLinks(),Date.now(),productionLots());V().drafts.reviewedGtlTransactionsV5=next}
 else {const r=trades().find(r=>r.key===b.dataset.gtlPokemonAttributes);const a=A.pokemonTradeAttributes(r,f);V().drafts.reviewedGtlTransactionsV5=trades().map(x=>x.key===r.key?{...x,attributes:a}:x)}
 save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gtl-attributes-clear]');if(!b||!confirm('Remove the attribute verification from this Pokémon transaction?'))return;V().drafts.reviewedGtlTransactionsV5=trades().map(x=>{if(x.key!==b.dataset.gtlAttributesClear)return x;const {attributes,...rest}=x;return rest});save();rerender()});


const breedSaleLinks=()=>V().drafts.gtlBreedingSaleLinksV5??=[];
const breedProjects=()=>V().drafts.savedBreedingPlansV5||[];
function breedingSalePanel(){
 try{
 const projects=breedProjects(),links=breedSaleLinks(),q=A.breedingSaleReview(trades(),projects,links,V5Optimizer),used=new Set(links.map(x=>x.projectId)),bases=projects.flatMap(p=>{try{return [A.breedingSaleBasis(p,V5Optimizer)]}catch{return []}});
 return details('Completed breeding projects and Pokémon sale profit','<p>Connect the exact sold offspring to a completed project, not merely the same species or IVs. Recorded breeding and evolution cash is used; include additional verified costs of owned parents, consumed items or other expenses not already recorded. Do not count them twice. Editing the project invalidates its cost assignment until reviewed again.</p><p>Known assigned profit '+money(q.knownProfit)+' · '+q.unresolved+' unresolved assignments</p>'+q.rows.map(x=>'<div class="vrow"><div><b>'+esc(x.sale.name+' · '+money(x.sale.total))+'</b><small>'+esc(x.status+' · project '+x.link.projectId+' · profit '+(x.profit===null?'Unknown':money(x.profit)))+'</small></div><button type="button" data-gtl-breed-unlink="'+esc(x.link.sale)+'">Remove assignment</button></div>').join('')+
 trades().filter(t=>t.kind==='pokemon'&&t.side==='sell'&&!links.some(l=>l.sale===t.key)).slice(-100).reverse().map(t=>{const opts=bases.filter(b=>!used.has(b.projectId)&&!links.some(l=>l.objectId===b.objectId)&&b.speciesId===t.subjectId&&b.at<t.at);return '<details><summary>'+esc(t.name+' · '+money(t.total)+' · '+timeText(t.at))+'</summary>'+(opts.length?'<form data-gtl-breed-link="'+esc(t.key)+'">'+grid(select('projectId','Completed exact offspring project',[['','Choose project'],...opts.map(b=>[b.projectId,b.objectId+' · '+money(b.cash)+' recorded cash · '+timeText(b.at)])],'')+field('extraCost','Additional verified costs not in project cash','','number','min="0" max="1000000000" step="1" required'))+'<label class="check"><input type="checkbox" name="confirmed" required>I verified the exact sold individual, gross sale amount and complete acquisition costs, without double counting.</label><button type="submit">Assign breeding costs</button></form>':'<p>No unassigned completed matching project. Profit remains unknown.</p>')+'</details>'}).join('')+btn('go','Review breeding projects','Workshop|Breeding'),'v5gtl-breeding-sales');
 }catch(err){return card('Breeding sale review','<p>'+esc(err.message)+'</p>')}
}
function materialPanel(){
 try{const lots=productionLots(),q=A.tradeLots(trades(),tradeLinks(),Date.now(),lots);
 return details('Reserve actual purchased production materials','<p>Link actual consumed purchases to a completed batch. Their allocated costs must fit within its already-recorded material cost; they are not added a second time. A reserved unit cannot also fund another batch or sale. Nested produced inputs and unknown purchase fees are not supported. Rounding is recalculated after edits.</p>'+lots.slice(-100).reverse().map(x=>{const rows=q.materialRows.filter(r=>r.batch===x.key),choices=q.buys.filter(b=>b.trade.source==='reviewed-local-gtl-log'&&b.trade.at<x.at&&b.trade.fee!==null&&b.remaining>0&&!rows.some(r=>r.buy===b.trade.key));return '<details><summary>'+esc(x.name+' · '+x.reference)+'</summary><p>Linked material costs '+money(rows.reduce((n,r)=>n+r.cost,0))+' of '+money(x.costs.materials)+' recorded.</p>'+rows.map(r=>'<div class="vrow"><span>'+esc(q.buys.find(b=>b.trade.key===r.buy).trade.name+' × '+r.qty+' · '+money(r.cost))+'</span><button type="button" data-gtl-material-unlink="'+esc(JSON.stringify([x.key,r.buy]))+'">Remove assignment</button></div>').join('')+(choices.length?'<form data-gtl-material="'+esc(x.key)+'">'+grid(select('buy','Earlier purchased material',[['','Choose purchase'],...choices.map(b=>[b.trade.key,b.trade.name+' · '+b.remaining+' available to assign · '+timeText(b.trade.at)])],'')+field('qty','Actual consumed units','','number','min="1" step="1" required'))+'<label class="check"><input type="checkbox" name="confirmed" required>These units were consumed for this batch and are included in the recorded material cost.</label><button type="submit">Reserve materials</button></form>':'<p>No eligible unassigned purchases.</p>')+'</details>'}).join(''),'v5gtl-materials');
 }catch(err){return card('Production material review','<p>'+esc(err.message)+'</p>')}
}
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.gtlBreedLink&&!b.dataset.gtlMaterial)return;e.preventDefault();try{const f=formData(b);if(b.dataset.gtlBreedLink)V().drafts.gtlBreedingSaleLinksV5=A.linkBreedingSale(trades(),breedProjects(),breedSaleLinks(),{...f,sale:b.dataset.gtlBreedLink},V5Optimizer);else V().drafts.gtlProductionLotsV5=A.addMaterialLink(trades(),tradeLinks(),productionLots(),{...f,batch:b.dataset.gtlMaterial});save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gtl-breed-unlink],[data-gtl-material-unlink]');if(!b||!confirm('Remove this assignment only?'))return;try{if(b.dataset.gtlBreedUnlink)V().drafts.gtlBreedingSaleLinksV5=breedSaleLinks().filter(x=>x.sale!==b.dataset.gtlBreedUnlink);else{const [batch,buy]=JSON.parse(b.dataset.gtlMaterialUnlink),next=productionLots().map(x=>x.key===batch?{...x,inputs:(x.inputs||[]).filter(l=>l.buy!==buy)}:x);A.tradeLots(trades(),tradeLinks(),Date.now(),next);V().drafts.gtlProductionLotsV5=next}save();rerender()}catch(err){alert(err.message)}});

const baseMarket=renderers.Market;renderers.Market=()=>gtlMarketPanel()+pricePolicyPanel()+tradeProfitPanel()+productionPanel()+materialPanel()+breedingSalePanel()+trendsPanel()+transactionDetailsPanel()+baseMarket();


const appliedEvents=()=>V().drafts.appliedLogTrackerEventsV5??=[];
function trackerRefs(){
 return {species:v5Data('species')||[],items:v5Data('items')||[],activities:activities(),rematch:V5Rematch,completedRegions:V5Rematch.unlockFlags(V5Rematch.regionalUnlocks(regionData,p().checks||{},V().rematchRegions||{}))};
}
function trackerBatch(r,mode){
 return A.batchTrackerEvents(r?.rows||[],{events:appliedEvents(),dex:p().dex,records:V().activity},trackerRefs(),{mode,activeRun:!!V().drafts.rematchRunsV5?.active});
}
function trackerReviewPanel(r,ready={actions:trackerBatch(r,'actions'),rematches:trackerBatch(r,'rematches')}){
 const block=(mode,title)=>{
 const q=ready[mode];
 return '<h3>'+title+'</h3><p>'+q.added+' ready · '+q.duplicates+' already applied · '+q.pending.length+' unresolved</p>'+
 (q.added?'<details><summary>Preview ready actions</summary>'+q.accepted.map(x=>'<p>'+esc(x.name+' · '+x.kind+' · '+timeText(x.at)+' · '+x.status)+'</p>').join('')+'</details><button type="button" data-log-tracker-batch="'+mode+'">Apply '+q.added+' '+(mode==='rematches'?'rematch victories':'personal actions')+'</button>':'')+
 (q.pending.length?'<details><summary>Skipped actions — no manual entry required</summary>'+q.pending.map(x=>'<p>Line '+x.line+' · '+esc(x.reason)+'</p>').join('')+'</details>':'');
 };
 return card('Import gameplay actions','<p>Use one confirmation per batch for complete, uniquely matched actions from the selected local log. Wording is provisional. Printed dates use this device’s local time zone. Catches require personal original-trainer credit; item pickups and harvests are evidence only, not stock or bed changes. Confirm rematch victories separately; do not import initial story battles as rematches. No raw logs uploaded.</p>'+
 block('actions','Catches and item evidence')+block('rematches','Rematch victories')+
 '<h3>Recently applied events</h3>'+appliedEvents().slice(-30).reverse().map(x=>'<p>'+esc(x.name+' · '+timeText(x.at)+' · '+x.status)+'</p>').join('')+btn('go','Pokédex','Adventure|Pokédex')+' '+btn('go','Rematch routes','Dashboard|Routes'));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-log-tracker-batch]');if(!b||previewOwner!==owner()||!preview)return;
 try{const mode=b.dataset.logTrackerBatch,q=trackerBatch(preview,mode);
 if(!q.added||!confirm(mode==='rematches'?'Apply '+q.added+' victories? Confirm every ready victory is an actual eligible rematch, not a story battle, and printed times use this device’s local time zone.':'Apply '+q.added+' actions? Confirm these are your own completed actions, catches earned original-trainer credit, and printed times use this device’s local time zone.'))return;
 p().dex=q.dex;V().activity=q.records;V().drafts.appliedLogTrackerEventsV5=q.events;save();rerender();
 }catch(err){alert(err.message)}
});

const itemAssignments=()=>V().drafts.logItemAssignmentsV5??=[];
function itemBatch(){
 return A.batchItemCheckpoints(appliedEvents().filter(e=>e.kind==='item').slice(-50),V5Routes,V().routeChecksV5||{},itemAssignments(),V5RouteTools);
}
function itemCheckpointPanel(q=itemBatch()){
 const events=appliedEvents().filter(e=>e.kind==='item'),routes=V5Routes,checks=V().routeChecksV5||{},assigned=itemAssignments();
 const batch=q.added?'<details><summary>Review '+q.added+' unique-source suggestions together</summary><p>Only confirm if you actually collected every listed source. A purchase, trade or reward elsewhere does not count. If any suggestion is wrong, use individual review below instead.</p>'+q.accepted.map(x=>'<p>'+esc([x.name,x.region,x.area,x.floor,x.location,x.kind].filter(Boolean).join(' · '))+'</p>').join('')+'<button type="button" data-item-checkpoint-batch="true">Confirm all '+q.added+' collection sources</button></details>':'';
 return details('Reviewed item acquisitions — collection checkpoints',batch+'<p>'+q.pending.length+' unresolved or ineligible batch suggestions. Individual review is optional.</p><details><summary>Individual source review</summary><p>Match a previously reviewed item acquisition to the actual one-time item source. The item name alone does not prove location; verify region, area, floor and collection source. Repeatable rewards and ambiguous identities are not eligible. Purchased or traded items must not complete unrelated hidden-item checkpoints.</p>'+events.slice(-50).reverse().map(e=>{
 const old=assigned.find(x=>x.event===e.key),hits=A.itemCheckpointCandidates(e,routes,checks,V5RouteTools),opts=hits.filter(x=>!x.status.done&&!x.status.excluded&&!x.status.conflict);
 return '<details><summary>'+esc(e.name+' · '+timeText(e.at))+'</summary>'+(old?'<p>Assigned to '+esc(hits.find(x=>x.key===old.key)?.area||'previously reviewed checkpoint')+'</p><button type="button" data-log-checkpoint-open="'+esc(old.key)+'">Open checkpoint</button>':opts.length?'<form data-log-item-checkpoint="'+esc(e.key)+'">'+select('key','Actual collection source',[['','Choose verified source'],...opts.map(x=>[x.key,[x.region,x.area,x.floor,x.location,x.kind].filter(Boolean).join(' · ')])],'')+'<label class="check"><input type="checkbox" name="confirmed" required>I collected this exact one-time item at this source, not via purchase, trade or another location.</label><button type="submit">Mark collected</button></form>':'<p>No unfinished matching one-time checkpoint.</p>')+'</details>';
 }).join('')+(events.length?'':'<p>Review an item acquisition first.</p>')+'</details>','v5log-item-checkpoints');
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-item-checkpoint-batch]'))return;
 try{
 const q=itemBatch();
 if(!q.added||!confirm('Confirm all '+q.added+' listed one-time sources were actually collected there, not bought, traded or obtained elsewhere?'))return;
 V().routeChecksV5=q.checks;V().drafts.logItemAssignmentsV5=q.assignments;save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.logItemCheckpoint)return;e.preventDefault();try{const x=appliedEvents().find(x=>x.key===b.dataset.logItemCheckpoint),q=A.reviewItemCheckpoint(x,formData(b),V5Routes,V().routeChecksV5||{},itemAssignments(),V5RouteTools);V().routeChecksV5=q.checks;V().drafts.logItemAssignmentsV5=q.assignments;save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-log-checkpoint-open]');if(b&&!window.v5OpenAreaCheckpoint?.(b.dataset.logCheckpointOpen))alert('Checkpoint reference unavailable')});


const farmLogApplied=()=>V().drafts.farmLogAppliedV5??=[];
function farmBatch(r){
 return A.batchFarmLog(r?.rows||[],V().farmCareV5||[],V().drafts.personalEventsV5?.farm||[],farmLogApplied(),BERRIES,V5PersonalEvents);
}
function farmLogPanel(r,q=farmBatch(r)){
 const batches=V().farmCareV5||[],rows=(r?.rows||[]).map(A.logTrackerEvent).filter(x=>x&&['water','harvest'].includes(x.kind));
 const batch=q.added?'<details><summary>Review '+q.added+' whole-bed actions together</summary><p>Confirm every action covered the entire listed bed. Watering reuses your previously chosen inspection interval; confirm it still applies. Partial actions do not belong here.</p>'+q.accepted.map(x=>'<p>'+esc(x.name+' · '+x.location+' · '+x.plots+' plots · '+timeText(x.at)+' · '+(x.kind==='water'?'Watered; inspect in '+x.checkHours+' h':'Harvested '+x.quantity))+'</p>').join('')+'<button type="button" data-farm-log-batch="true">Confirm '+q.added+' whole-bed actions</button></details>':'';
 return details('Reviewed log actions — berry bed care',batch+'<p>'+q.pending.length+' unresolved · '+q.duplicates+' duplicate actions.</p><details><summary>Optional individual bed review</summary><p>Choose the actual existing crop care bed, including its location and plot count. Only confirm when the action covers the whole bed. Single-plot watering and partial harvests must stay in the individual plot tracker. The log does not establish moisture, a safe watering interval, or yield predictions. Enter your next inspection interval explicitly. Harvest closes only the selected bed; no inventory changes.</p>'+rows.slice(0,100).map(x=>{
 const hits=A.logFarmCandidates(x,batches,BERRIES);
 return '<details><summary>'+esc('Line '+x.line+' · '+x.kind+' · '+x.name+(x.qty===null?'':' × '+x.qty))+'</summary><p>'+esc(x.printedTime||'Time not recorded')+'</p>'+(hits.length?'<form data-log-farm="'+x.line+'">'+grid(select('batchId','Actual whole crop bed',[['','Choose exact bed'],...hits.map(b=>[b.id,b.location+' · '+b.name+' · '+b.plots+' plots · planted '+timeText(b.start)])],'')+field('at','Actual local action time','','datetime-local','step="1" required')+(x.kind==='water'?field('checkHours','Hours until next inspection','','number','min=".25" max="48" step=".25" required'):field('quantity','Actual total harvested',x.qty??'','number','min="1" step="1" required')))+'<label class="check"><input type="checkbox" name="confirmed" required>My own completed action for the entire exact bed, timestamp and quantity or inspection deadline verified.</label><button type="submit">Apply crop action</button></form>':'<p>No exact active whole-bed match. Review existing crop care records or the individual plot tracker.</p>')+'</details>';
 }).join('')+(rows.length?'':'<p>No recognized watering or harvest messages in this snapshot.</p>')+'</details><p>'+farmLogApplied().length+' applied log-based bed actions.</p>'+btn('go','Review crop care batches','Dashboard|Reviewed events')+' '+btn('go','Open farming','Workshop|Farming'),'v5log-farm');
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-farm-log-batch]')||previewOwner!==owner()||!preview)return;
 try{
 const q=farmBatch(preview);
 if(!q.added||!confirm('Confirm all '+q.added+' listed actions covered the entire exact bed, printed dates use this device’s local time zone, and reused inspection intervals remain appropriate?'))return;
 const d=V().drafts.personalEventsV5??={dex:[],farm:[]};
 V().farmCareV5=q.batches;d.farm=q.history;V().drafts.farmLogAppliedV5=q.appliedEvents;save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.logFarm)return;e.preventDefault();try{
 if(previewOwner!==owner()||!preview)throw Error('Select a log belonging to this character first');
 const x=preview.rows.map(A.logTrackerEvent).find(x=>x&&String(x.line)===b.dataset.logFarm),d=V().drafts.personalEventsV5??={dex:[],farm:[]};
 const q=A.reviewFarmLog(x,formData(b),V().farmCareV5||[],d.farm||[],farmLogApplied(),BERRIES,V5PersonalEvents);
 V().farmCareV5=q.batches;d.farm=q.history;V().drafts.farmLogAppliedV5=q.appliedEvents;save();rerender();
 }catch(err){alert(err.message)}});


const runPayouts=()=>V().drafts.reviewedRunPayoutsV5??=[];
function runLogExisting(){
 return {events:appliedEvents(),dex:p().dex,records:V().activity,run:V().drafts.rematchRunsV5?.active,payouts:runPayouts()};
}
function logRunPanel(r){
 const active=V().drafts.rematchRunsV5?.active,refs=trackerRefs(),rows=r?.rows||[],wins=rows.map(A.logTrackerEvent).filter(x=>x?.kind==='victory');
 return details('Reviewed log actions — rematch payouts','<p>Match an actual victory to a nearby battle-specific payout line from the same snapshot. Proximity is not proof; confirm the exact opponent, victory time, payout time, amount and actual battle duration. No guessed bonuses or extra income-ledger entries. The existing earnings run and cooldown update together.</p>'+(active?'<p>Active run: '+esc(active.name)+' · '+active.battles.length+' recorded victories</p>'+wins.slice(0,100).map(x=>{
 const suggestion=A.runPayoutSuggestion(x,rows,runLogExisting(),refs);
 if(suggestion)return '<details><summary>'+esc(suggestion.name+' · '+suggestion.region+' · '+money(suggestion.gross))+'</summary><p>'+esc('Victory: '+timeText(Date.parse(suggestion.at))+' · payout: '+timeText(Date.parse(suggestion.paidAt))+(suggestion.location?' · '+suggestion.location:''))+'</p><form data-log-run-quick="'+x.line+'">'+field('minutes','Actual battle minutes','','number','min=".1" step=".1" required')+'<label class="check"><input type="checkbox" name="confirmed" required>These are my actual eligible rematch, opponent, payout and local timestamps.</label><button type="submit">Record victory and payout</button></form></details>';
 const hits=A.trackerTargets(x,refs),ps=A.payoutCandidates(x,rows),regions=[...new Set(hits.map(h=>h.region).filter(Boolean))];
 return '<details><summary>'+esc('Line '+x.line+' · '+x.name)+'</summary>'+(hits.length&&ps.length?'<form data-log-run="'+x.line+'">'+grid(select('target','Exact opponent',[['','Choose opponent'],...hits.map(h=>[h.id,[h.name,h.region,h.location].filter(Boolean).join(' · ')])],hits.length===1?hits[0].id:'')+select('region','Actual region',[['','Choose region'],...regions],regions.length===1?regions[0]:'')+select('payoutLine','Actual payout line',[['','Choose payout'],...ps.map(p=>[String(p.line),'Line '+p.line+' · '+money(p.amount)+' · '+(p.printedTime||'time unknown')])],ps.length===1?String(ps[0].line):'')+field('at','Actual victory time','','datetime-local','step="1" required')+field('paidAt','Actual payout time','','datetime-local','step="1" required')+field('gross','Actual gross payout including bonuses',ps.length===1?ps[0].amount:'','number','min="0" step="1" required')+field('minutes','Actual battle minutes','','number','min=".1" step=".1" required'))+'<label class="check"><input type="checkbox" name="confirmed" required>I verified my own actual rematch, exact opponent, matching payout and both timestamps.</label><button type="submit">Record victory and payout</button></form>':'<p>No exact opponent or nearby battle-specific payout; use manual earnings review.</p>')+'</details>';
 }).join(''):'<p>Start an actual earnings run before linking battle payouts.</p>')+'<p>'+runPayouts().length+' previously linked payout records.</p>'+btn('go','Open rematch earnings runs','Dashboard|Routes'),'v5log-run');
}
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.logRunQuick)return;e.preventDefault();try{
 if(previewOwner!==owner()||!preview)throw Error('Select a log belonging to this character first');
 const f=formData(b),d=V().drafts.rematchRunsV5,refs=trackerRefs(),existing=runLogExisting(),x=preview.rows.map(A.logTrackerEvent).find(x=>x?.kind==='victory'&&String(x.line)===b.dataset.logRunQuick),suggestion=A.runPayoutSuggestion(x,preview.rows,existing,refs);
 if(!suggestion)throw Error('Payout suggestion changed; review again');
 const payout=A.payoutCandidates(x,preview.rows).find(p=>p.line===suggestion.payoutLine),q=A.reviewRunPayout(x,payout,{...suggestion,minutes:f.minutes,confirmed:f.confirmed},existing,refs);
 d.active=q.run;V().activity=q.records;V().drafts.appliedLogTrackerEventsV5=q.events;V().drafts.reviewedRunPayoutsV5=q.payouts;save();rerender();
 }catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{const b=e.target;if(!b.dataset.logRun)return;e.preventDefault();try{
 if(previewOwner!==owner()||!preview)throw Error('Select a log belonging to this character first');
 const f=formData(b),d=V().drafts.rematchRunsV5;if(!d?.active||!f.region)throw Error('Choose an active earnings run and actual region');
 const x=preview.rows.map(A.logTrackerEvent).find(x=>x?.kind==='victory'&&String(x.line)===b.dataset.logRun),payout=A.payoutCandidates(x,preview.rows).find(x=>String(x.line)===f.payoutLine),q=A.reviewRunPayout(x,payout,f,{events:appliedEvents(),dex:p().dex,records:V().activity,run:d.active,payouts:runPayouts()},trackerRefs());
 d.active=q.run;V().activity=q.records;V().drafts.appliedLogTrackerEventsV5=q.events;V().drafts.reviewedRunPayoutsV5=q.payouts;save();rerender();
 }catch(err){alert(err.message)}});


const arrivalsHistory=()=>V().drafts.reviewedLogArrivalsV5??=[];
const evolutionHistory=()=>V().drafts.reviewedLogEvolutionsV5??=[];
function contextBatch(r,kind){
 if(kind==='arrivals')return A.batchArrivals(r?.rows||[],V5Routes,arrivalsHistory());
 return A.batchEvolutions(r?.rows||[],v5Data('species')||[],names,{dex:p().dex,history:V().drafts.personalEventsV5?.dex||[],events:evolutionHistory()},V5PersonalEvents);
}
function contextBatchControls(q,kind,format){
 return '<p>'+q.added+' ready · '+q.duplicates+' already recorded · '+q.pending.length+' unresolved</p>'+
 (q.added?'<details><summary>Preview ready records</summary>'+q.accepted.map(x=>'<p>'+esc(format(x))+'</p>').join('')+'</details><button type="button" data-log-context-batch="'+kind+'">Import '+q.added+' '+kind+'</button>':'')+
 (q.pending.length?'<details><summary>Skipped records — no manual entry required</summary>'+q.pending.map(x=>'<p>Line '+x.line+' · '+esc(x.reason)+'</p>').join('')+'</details>':'');
}
function reviewedArrivalPanel(r,q=contextBatch(r,'arrivals')){
 const history=arrivalsHistory(),latest=A.latestArrival(history,V5Routes);
 return details('Reviewed arrivals — resume area reference','<p>Import complete uniquely matched historical arrivals together. Printed dates use this device’s local time zone. This is not a live position, route trace, coordinate or travel unlock.</p>'+
 (latest?'<p><b>Latest reviewed arrival: '+esc(latest.region+' · '+latest.name)+'</b> · '+esc(timeText(latest.at))+'</p>'+(latest.available?'<button type="button" data-reviewed-area-open="'+esc(latest.routeId)+'">Resume last reviewed area</button>':'<p>Reference has changed; review again.</p>'):'<p>No reviewed arrivals yet.</p>')+
 contextBatchControls(q,'arrivals',x=>x.region+' · '+x.name+' · '+timeText(x.at))+
 '<h3>Recent reviewed arrivals</h3>'+history.slice(-15).reverse().map(x=>'<div class="vrow"><span>'+esc(x.region+' · '+x.name+' · '+timeText(x.at))+'</span>'+(A.latestArrival([x],V5Routes)?.available?'<button type="button" data-reviewed-area-open="'+esc(x.routeId)+'">Open</button>':'')+'</div>').join(''),'v5log-arrivals');
}
function evolutionLogPanel(r,q=contextBatch(r,'evolutions')){
 return details('Reviewed evolutions — Pokédex progress','<p>Batch exact direct evolutions from imported species references. No inferred original-trainer credit, shiny, Alpha, ownership or breeding completion. Existing positive Pokédex flags remain unchanged.</p>'+contextBatchControls(q,'evolutions',x=>x.fromName+' → '+x.toName+' · '+timeText(x.at))+
 '<p>'+evolutionHistory().length+' reviewed evolutions.</p>'+evolutionHistory().slice(-15).reverse().map(x=>'<p>'+esc(x.fromName+' → '+x.toName+' · '+timeText(x.at))+'</p>').join('')+btn('go','Pokédex','Adventure|Pokédex'),'v5log-evolutions');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-log-context-batch]');if(!b||previewOwner!==owner()||!preview)return;
 try{const kind=b.dataset.logContextBatch;if(!['arrivals','evolutions'].includes(kind))return;
 const q=contextBatch(preview,kind);
 if(!q.added||!confirm('Import '+q.added+' '+kind+'? Confirm these are your own actual events and printed dates use this device’s local time zone. No live position or original-trainer credit is inferred.'))return;
 if(kind==='arrivals')V().drafts.reviewedLogArrivalsV5=q.history;
 else{const d=V().drafts.personalEventsV5??={dex:[],farm:[]};p().dex=q.dex;d.dex=q.history;V().drafts.reviewedLogEvolutionsV5=q.events}
 save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-reviewed-area-open]');if(b&&arrivalsHistory().some(x=>x.routeId===b.dataset.reviewedAreaOpen&&A.latestArrival([x],V5Routes)?.available)&&!window.v5OpenAreaReference?.(b.dataset.reviewedAreaOpen))alert('Area reference unavailable')});


const challengesHistory=()=>V().drafts.reviewedLogChallengesV5??=[];
function gameplayContext(){
 return A.gameplayReference(arrivalsHistory(),challengesHistory(),V5Routes,V().routeChecksV5||{},V5RouteTools);
}
function gameplayPanel(){
 const q=gameplayContext(),route=q.route;
 return card('Gameplay reference — resume reviewed context','<p>Historical confirmed evidence only, not a live location or battle. Opening a trainer does not mark victory or establish a rematch stage.</p>'+
 (route?'<p><b>'+esc(route.region+' · '+route.name)+'</b> · '+esc(q.status)+' · '+esc(timeText(q.trainer?q.battle.at:q.arrival.at))+'</p><button type="button" data-gameplay-area="'+esc(route.id)+'">Open complete area reference</button>':'<p>'+esc(q.status)+'</p>')+
 (q.trainer?'<div class="vrow"><div><b>'+esc(q.trainer.name)+'</b><small>'+esc(q.trainer.stageUnresolved?'Battle stage unresolved; review roster':'Select actual battle stage and starter variant')+'</small></div><button type="button" data-gameplay-checkpoint="'+esc(q.trainer.key)+'">Battle preparation</button></div>':'')+
 (route?'<h3>Unfinished listed objectives</h3><p>'+q.trainers.length+' trainers · '+q.items.length+' one-time item sources. This is not proof of complete area coverage or current accessibility.</p>'+q.trainers.slice(0,5).map(t=>'<div class="vrow"><span>'+esc(t.name+(t.floor?' · '+t.floor:''))+'</span><button type="button" data-gameplay-checkpoint="'+esc(t.key)+'">Review battle</button></div>').join('')+q.items.slice(0,5).map(t=>'<div class="vrow"><span>'+esc([t.name,t.kind,t.floor,t.location].filter(Boolean).join(' · '))+'</span><button type="button" data-gameplay-checkpoint="'+esc(t.key)+'">Review item</button></div>').join(''):'')+
 '<p>'+btn('go','Review local log','Settings|Offline log review')+' '+btn('go','Route library','Adventure|Route library')+'</p>');
}
function challengeLogPanel(r,q=A.batchChallenges(r?.rows||[],V5Routes,challengesHistory())){
 return details('Reviewed trainer challenges — battle preparation','<p>Batch exact globally unique trainer challenges with complete printed local timestamps. Ambiguous identities are skipped, not inferred from prior arrivals. No victory, live location or battle stage is inferred.</p>'+
 contextBatchControls(q,'challenges',x=>x.region+' · '+x.area+' · '+x.name+' · '+timeText(x.at))+
 '<p>'+challengesHistory().length+' reviewed challenge records.</p>','v5log-challenges');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-log-context-batch="challenges"]');if(!b||previewOwner!==owner()||!preview)return;
 try{
 const q=A.batchChallenges(preview.rows,V5Routes,challengesHistory());
 if(!q.added||!confirm('Import '+q.added+' challenges? Confirm these are your own actual trainer challenges and the printed dates use this device’s local time zone. No victory or battle stage is inferred.'))return;
 V().drafts.reviewedLogChallengesV5=q.history;save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-gameplay-area],[data-gameplay-checkpoint]');if(!b)return;
 const q=gameplayContext();
 if(b.dataset.gameplayArea&&q.route?.id===b.dataset.gameplayArea){if(!window.v5OpenAreaReference?.(q.route.id))alert('Area reference unavailable')}
 else if(b.dataset.gameplayCheckpoint&&[q.trainer,...q.trainers,...q.items].some(x=>x?.key===b.dataset.gameplayCheckpoint)){if(!window.v5OpenAreaCheckpoint?.(b.dataset.gameplayCheckpoint))alert('Checkpoint reference unavailable')}
});

function reviewQueue(r){
 return {
 actions:trackerBatch(r,'actions'),rematches:trackerBatch(r,'rematches'),
 arrivals:contextBatch(r,'arrivals'),evolutions:contextBatch(r,'evolutions'),
 challenges:A.batchChallenges(r?.rows||[],V5Routes,challengesHistory()),
 items:itemBatch(),farm:farmBatch(r),trades:A.batchTrades(r?.rows||[],trades(),v5Data('items')||[],v5Data('species')||[])
 };
}
const reviewLinks=[
 ['actions','Catches and item evidence','actions'],['rematches','Rematch victories','actions'],
 ['arrivals','Area arrivals','arrivals'],['evolutions','Evolutions','evolutions'],
 ['challenges','Trainer challenges','challenges'],['items','Item sources','items'],
 ['farm','Berry care','farm'],['trades','Market transactions','trades']
];
function reviewHub(r,q){
 const button=(id,label)=>'<button type="button" data-log-review-jump="'+esc(id)+'">'+esc(label)+'</button>';
 return card('Review imported actions','<p>'+(r?'Review ready suggestions below. Confirm each applicable group only; counts refresh after saving.':'Choose a local log above to discover actions. Previously reviewed item evidence and history remain available.')+'</p>'+
 '<p>Counts are per group, not a sum of distinct actions. Item evidence can feed collection sources; rematch payouts are handled separately while an earnings run is active.</p>'+
 '<div class="vgrid" data-log-review-hub="true">'+reviewLinks.map(([key,label,id])=>'<div><b>'+esc(label)+'</b><p data-log-review-count="'+key+'">'+q[key].added+' ready · '+q[key].pending.length+' unresolved</p>'+button(id,'Review '+label.toLowerCase())+'</div>').join('')+'</div>'+
 '<p>'+button('payouts','Review earnings payouts')+' '+button('resume','Resume reviewed gameplay')+' '+button('reference','Encounter reference')+'</p>');
}
const logReviewSection=(id,html)=>'<div id="v5-log-review-'+id+'">'+html+'</div>';
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-log-review-jump]');if(!b||sub!=='Offline log review')return;
 const id=b.dataset.logReviewJump;
 if(!reviewLinks.some(x=>x[2]===id)&&!['payouts','resume','reference'].includes(id))return;
 const target=document.getElementById('v5-log-review-'+id);if(!target)return;
 const detail=target.firstElementChild;if(detail?.tagName==='DETAILS')detail.open=true;
 target.scrollIntoView({block:'start'});
});
function panel(){const r=previewOwner===owner()?preview:null,q=reviewQueue(r);return section('Offline log review','Manually selected local text snapshots; experimental channel recognition, not verified PokeMMO log grammar.')+card('Select a redacted log','<p>Only select a redacted copy of a .txt or .log belonging to the currently selected character. Confirm ownership before any file content is opened. This does not search other account directories. The strict preview accepts complete lines in provisional Battle/System envelopes and drops unknown channels. This is not a privacy guarantee or verified PokeMMO format. Raw lines remain temporarily in memory; no upload, client access, game input, or automatic tracker updates. Live file polling is not enabled pending staff confirmation.</p><input type="file" id="v5-log-file" accept=".log,.txt,text/plain"><p id="v5-log-status" role="status">'+(r?esc(r.lines+' complete lines · '+r.rows.length+' channel candidates'+(r.partial?' · unfinished final line ignored':'')+(r.dropped?' · '+r.dropped+' additional candidates omitted':'')):'No selected log')+'</p><button type="button" id="v5-log-clear">Clear temporary preview</button>'+(r?'<details><summary>Raw recognized lines — optional format review</summary>'+r.rows.map(x=>'<details><summary>Line '+x.line+' · '+esc(x.channel+' · '+(x.printedTime||'time unknown')+' · '+x.kinds.join(', '))+'</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.text)+'</p></details>').join('')+'</details>':''))+reviewHub(r,q)+logReviewSection('actions',trackerReviewPanel(r,q))+logReviewSection('trades',gtlReviewPanel(r,q.trades))+logReviewSection('arrivals',reviewedArrivalPanel(r,q.arrivals))+logReviewSection('evolutions',evolutionLogPanel(r,q.evolutions))+logReviewSection('challenges',challengeLogPanel(r,q.challenges))+logReviewSection('items',itemCheckpointPanel(q.items))+logReviewSection('farm',farmLogPanel(r,q.farm))+logReviewSection('payouts',logRunPanel(r))+logReviewSection('resume',gameplayPanel())+logReviewSection('reference',logAreaPanel(r))+card('Reviewed event ledger','<form id="v5-log-event">'+grid(select('kind','Category',A.kinds,A.kinds[0])+field('label','Non-private event label','','text','maxlength="120" required')+field('at','Observed local time','','datetime-local','required'))+'<button type="submit">Save reviewed event</button></form><p>'+ledger().length+' reviewed events. Duplicate category, label and timestamp are ignored. Generic ledger entries do not change trackers. Use the separate Reviewed log actions form for supported exact events.</p>'+ledger().slice(-30).reverse().map(e=>'<p>'+esc(e.kind+' · '+e.label+' · '+e.at)+'</p>').join('')+'<button type="button" id="v5-log-export">Export reviewed events JSON</button>')}
document.addEventListener('click',e=>{if(e.target.id==='v5-dex-observed'){const r=characterOwned();if(!r?.length||!confirm('Apply positive evidence from the current owned snapshot? Existing flags will remain.'))return;p().dex=A.mergeFlags(p().dex,A.ownedFlags(names,r).flags);save();rerender()}else if(e.target.id==='v5-log-clear'){clearPreview();rerender()}else if(e.target.id==='v5-log-export'&&confirm('Export only reviewed event labels and timestamps? Review for private information before sharing.'))downloadText('pokemmo-reviewed-events.json',JSON.stringify({format:'pokemmo-reviewed-events-v1',events:ledger()},null,2),'application/json')});
document.addEventListener('change',async e=>{if(e.target.id!=='v5-log-file'||!e.target.files[0])return;const file=e.target.files[0],profileRef=owner(),account=state.current;clearPreview();const id=request;try{if(!/\.(txt|log)$/i.test(file.name))throw Error('Select a .txt or .log file');if(!confirm('Confirm this redacted file belongs only to '+account+' and contains no other account’s messages.')){rerender();return}if(file.size>12*1024*1024)throw Error('Choose a smaller log (12 MB maximum)');const bytes=new Uint8Array(await file.arrayBuffer());if(id!==request||owner()!==profileRef||state.current!==account||sub!=='Offline log review')return;const decoded=A.snapshotText(bytes);if(decoded.error)throw Error(decoded.error);const r=A.structuredScan(decoded.text);if(id!==request||owner()!==profileRef||state.current!==account||sub!=='Offline log review')return;preview=r;previewOwner=profileRef;rerender()}catch(err){if(id===request&&owner()===profileRef&&state.current===account&&sub==='Offline log review'){rerender();document.getElementById('v5-log-status').textContent=err.message}}});
document.addEventListener('submit',e=>{if(e.target.id!=='v5-log-event')return;e.preventDefault();try{const r=A.append(ledger(),formData(e.target));V().drafts.reviewedLogEventsV5=r.rows;save();rerender();if(r.duplicate)alert('Already recorded')}catch(err){alert(err.message)}});
document.addEventListener('change',e=>{if(e.target.id==='profile')clearPreview()});
moduleTabs.Settings.push('Offline log review');renderers['Offline log review']=panel;
})();
