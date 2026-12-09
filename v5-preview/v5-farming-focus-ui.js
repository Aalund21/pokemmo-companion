/* Focus one task at a time without changing any farming data or calculations. */
(function(){
'use strict';
const views=[
 ['crops','Crops','Water, harvest, and check your current batches.'],
 ['plan','Plan','Find planting and watering visits that fit your schedule.'],
 ['berries','Berries','Look up recipes, growth times, and yields.'],
 ['more','More','Optional calculator, plot setup, evidence, and reference tools.']
];
const base=renderers.Farming;
renderers.Farming=()=>{
 const pane=farmingPaneV5(),view=views.find(x=>x[0]===pane);
 const controls=views.map(([id,label])=>'<button type="button" data-farming-pane="'+id+'" aria-pressed="'+(pane===id)+'" class="'+(pane===id?'primary':'quiet')+'">'+label+'</button>').join('');
 const setup=pane==='crops'?'<p class="muted">Need to set up a bed? <button type="button" class="quiet" data-farming-pane="more">Plot setup &amp; tools</button></p>':'';
 return '<div data-farming-workshop="'+pane+'">'+section('Berry workshop',view[2])+'<div role="group" aria-label="Farming views" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:0 0 12px"><style>[data-farming-workshop] [aria-label="Farming views"] button{min-width:0;min-height:40px;padding:6px 2px;white-space:nowrap;font-size:.9rem}</style>'+controls+'</div>'+base()+setup+'</div>';
};
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-farming-pane]');
 if(!target||sub!=='Farming'||!target.closest('[data-farming-workshop]'))return;
 const pane=target.dataset.farmingPane;
 if(!views.some(v=>v[0]===pane)||pane===farmingPaneV5())return;
 V().ui.farmingPaneV5=pane;
 if(!target.closest('[aria-label="Farming views"]'))V().ui['detail:farming-plot-tools-v5']=true;
 save();rerender();
 document.querySelector('[aria-label="Farming views"] [aria-pressed="true"]')?.focus({preventScroll:true});
});
})();
