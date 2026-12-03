import { planBerryRun } from './berry-run-reference.mjs';
import { compileBerryWorkflow } from './berry-run-workflow.mjs';
import { mountBerryRunPanel } from './berry-run-panel.mjs';
const scope='demo-only',runId='berry-demo-v1',key='companion:isolated-demo:berry-run:v1',start=Date.parse('2026-01-01T00:00:00Z');
const nodes=[{id:'demo-town',region:'Unova',name:'Example town'},{id:'demo-farm',region:'Unova',name:'Example farm'}];
const route=planBerryRun({scope,profileScope:scope,start,startNode:'demo-town',maxMinutes:10,nodes,edges:[{id:'demo-fly',from:'demo-town',to:'demo-farm',method:'fly',minutes:1,gates:['fly','fly:demo-farm'],steps:['Example only: Fly to the fictional destination.','Example only: Walk to the demonstration plot.'],reviewed:true,accessReviewed:true}],stops:[{id:'bed',node:'demo-farm',action:'harvest',targetIds:['plot-1','plot-2'],minutes:3,readyAt:start,deadline:null,accessReviewed:true,available:true,readinessReviewed:true}],enabledStopIds:['bed'],confirmedGates:['fly','fly:demo-farm']});
const actions=['plot-1','plot-2'].flatMap(plotId=>[{id:plotId+'-harvest',plotId,cycleId:'old',action:'harvest',seconds:15,requires:[],labels:[]},{id:plotId+'-plant',plotId,cycleId:'new',action:'plant',seconds:15,requires:[plotId+'-harvest'],labels:[]},{id:plotId+'-water',plotId,cycleId:'new',action:'water',seconds:15,requires:[plotId+'-plant'],labels:[]}]);
const plan=compileBerryWorkflow(route,[{stopId:'bed',reviewed:true,actions}],runId);
const assertScope=(s,id)=>{if(s!==scope||id!==runId)throw Error('Invalid demo scope')};
const panel=document.getElementById('run-panel'),notice=document.getElementById('notice');
function mount(){mountBerryRunPanel(panel,{plan,evidence:V5Evidence,load(s,id){assertScope(s,id);const data=localStorage.getItem(key);return data?JSON.parse(data):null},save(s,id,state){assertScope(s,id);localStorage.setItem(key,JSON.stringify(state))}})}
mount();
document.getElementById('reset').addEventListener('click',()=>{try{localStorage.removeItem(key);notice.textContent='Demo reset.';mount()}catch{notice.textContent='Could not reset saved demo.'}});
