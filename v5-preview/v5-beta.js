/* Local beta verification checklist. No access to game data or personal profile identifiers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5Beta=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const build='0.292';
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
 ['mobile','Mobile usability','Check scrolling, controls, safe areas and storage on an actual mobile device.'],
["resource-zip","Private asset ZIP","Import original story XML and sprite ZIP in Private assets; verify resource counts."],
["resource-image","Sprite preview","Open a battle, trainer and overworld sprite; preview should appear near the top."],
["resource-xml","Story XML preview","Open a string archive and search for an exact known phrase or ID."],
["reload","Hard refresh","Reload the same origin; verify reference, owned and resource counts persist."],
["restart","Browser restart","Close and reopen browser; verify imported resources remain accessible."],
["dex-owned","Owned species history","Review current owned species and compare personal completion flags; do not infer original trainer."],
["dex-search","Official Dex search","Search by name and exact ID; compare types, stats, abilities and learnsets."],
["dex-encounter","Encounter counters","Compare each category to the actual in-game tracker; zero is not proof of import failure."],
["berry-belue","Belue growth","In-game item description should show 42h growth and 8h wilt."],
["berry-rowap","Rowap growth","In-game item description should show 44h growth and 8h wilt."],
["berry-water","Berry watering","Record actual planting and watering times and displayed moisture; do not assume maximum yield."],
["berry-harvest","Harvest and salvage","Compare actual yield and seed recovery to estimates."],
["berry-bed","12-plot bed","Verify both rows of six and exterior interaction positions."],
["battle-log","Battle log sample","Manually select a redacted generated log and review candidate events; no continuous monitoring."],
["map-weather","Weather and maps","Compare same location under different weather or seasons without changing zoom."],
["map-hm","Field obstacles","Capture before and after a field move and verify passability and reset."],
["map-portals","Area transitions","Record both sides of each entrance or exit."],
["raid","Raid prerequisites","Verify reward cooldown and recapture eligibility separately."],
["safari","Rotating encounters","Record exact area, observed species, timestamp and reset evidence."],
["swarm","Swarm report","Record observed location and time; do not assume report time equals spawn time."],
["alpha","Alpha report","Verify species, region and remaining duration against game."],
["lure","Legendary Lure","Compare current item description with referenced modifiers."],
["dowsing","Hidden item radar","Record the visible radar and item collection notification."],
["recognition-pc","PC recording","Check stable crop and resolution for frame matching."],
["recognition-mobile","Mobile recording","Test a separate crop/layout from desktop footage."]
].map(x=>Object.freeze(x)));
const statuses=Object.freeze(['untested','pass','issue','blocked']);
function clean(value){const input=value&&typeof value==='object'?value:{};const rows=Object.create(null);for(const [id] of checks){const x=Object.hasOwn(input,id)?input[id]:null;if(x&&statuses.includes(x.status)){rows[id]={status:x.status,note:typeof x.note==='string'?x.note.slice(0,1000):''}}}return rows}
function change(value,id,status,note){if(!checks.some(x=>x[0]===id)||!statuses.includes(status))throw Error('Invalid test result');const rows=clean(value);rows[id]={status,note:typeof note==='string'?note.slice(0,1000):''};return rows}
function summary(value){const rows=clean(value),counts={untested:0,pass:0,issue:0,blocked:0};for(const [id] of checks)counts[rows[id]?.status||'untested']++;return counts}
function report(value,at=new Date().toISOString()){return {format:'pokemmo-v5-beta-feedback-v1',build,at,results:checks.map(([id,label])=>({id,label,status:clean(value)[id]?.status||'untested',note:clean(value)[id]?.note||''}))}}

const groups=Object.freeze({
 'PC startup and data':['startup','imports','profiles','backup','resource-zip','resource-image','resource-xml','reload','restart','dex-owned','dex-search','dex-encounter','recognition-pc'],
 'Companion tools':['dex','breeding','builds','farming','activities','atlas','recognition'],
 'Mobile and gameplay evidence':['mobile','berry-belue','berry-rowap','berry-water','berry-harvest','berry-bed','battle-log','map-weather','map-hm','map-portals','raid','safari','swarm','alpha','lure','dowsing','recognition-mobile']
});
function current(value){return clean(value&&Object.hasOwn(value,build)?value[build]:null)}
function update(value,id,status,note){return {...(value&&typeof value==='object'&&!Array.isArray(value)?value:{}),[build]:change(current(value),id,status,note)}}
function filtered(value,{group='all',status='all',query=''}={}){
 if(group!=='all'&&!Object.hasOwn(groups,group)||status!=='all'&&!statuses.includes(status))throw Error('Invalid beta filter');
 const d=clean(value),q=String(query).trim().toLowerCase();
 return checks.filter(([id,label,description])=>(group==='all'||groups[group].includes(id))&&(status==='all'||(d[id]?.status||'untested')===status)&&(!q||[label,description].join(' ').toLowerCase().includes(q)));
}
function groupSummary(value){return Object.entries(groups).map(([group,ids])=>{const d=clean(value),counts={untested:0,pass:0,issue:0,blocked:0};for(const id of ids)counts[d[id]?.status||'untested']++;return {group,total:ids.length,...counts}})}

return {build,checks,statuses,clean,change,summary,report,groups,current,update,filtered,groupSummary};
});
