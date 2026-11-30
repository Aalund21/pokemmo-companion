/* Local beta verification checklist. No access to game data or personal profile identifiers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5Beta=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const build='0.150';
const checks=Object.freeze([
 ['startup','Startup and navigation','Open each main tab, reload and confirm navigation is restored.'],
 ['imports','Official game exports','Import reference, owned Pokémon and encounter exports; check counts and duplicate handling.'],
 ['profiles','Trainer separation','Create a disposable test trainer; switch between trainers and verify private records do not leak.'],
 ['backup','Backup and recovery','Export a backup and restore as a new test trainer; verify progress, official data and separate atlas backup.'],
 ['dex','Pokédex and items','Search Pokémon, moves, items and encounter locations; compare with the game.'],
 ['breeding','Breeding and costs','Plan a breeding chain, compare parents, gender, IVs and costs; never consume real parents for a test.'],
 ['builds','Builds and EV training','Create a build and EV goal; compare moves, abilities, EV spots and item requirements.'],
 ['farming','Berry farming','Plan around online hours; check plot layout, watering, harvest and withering warnings.'],
 ['activities','Activities and calendar','Record a battle or task and verify timers, calendar and planned routes.'],
 ['atlas','Maps and field access','Compare directions, terrain, HM access and entrance links; mark unknown details rather than guessing.'],
 ['recognition','Video and recognition','Review a short recording locally; verify uncertain results require correction.'],
 ['mobile','Mobile usability','Check scrolling, controls, safe areas and storage on an actual mobile device.']
].map(x=>Object.freeze(x)));
const statuses=Object.freeze(['untested','pass','issue','blocked']);
function clean(value){const input=value&&typeof value==='object'?value:{};const rows=Object.create(null);for(const [id] of checks){const x=Object.hasOwn(input,id)?input[id]:null;if(x&&statuses.includes(x.status)){rows[id]={status:x.status,note:typeof x.note==='string'?x.note.slice(0,1000):''}}}return rows}
function change(value,id,status,note){if(!checks.some(x=>x[0]===id)||!statuses.includes(status))throw Error('Invalid test result');const rows=clean(value);rows[id]={status,note:typeof note==='string'?note.slice(0,1000):''};return rows}
function summary(value){const rows=clean(value),counts={untested:0,pass:0,issue:0,blocked:0};for(const [id] of checks)counts[rows[id]?.status||'untested']++;return counts}
function report(value,at=new Date().toISOString()){return {format:'pokemmo-v5-beta-feedback-v1',build,at,results:checks.map(([id,label])=>({id,label,status:clean(value)[id]?.status||'untested',note:clean(value)[id]?.note||''}))}}
return {build,checks,statuses,clean,change,summary,report};
});
