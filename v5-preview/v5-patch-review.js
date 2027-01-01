/* Manual patch review and private official-reference comparison. No network or game access. */
const V5PatchReview=(function(){
'use strict';
const areas={
 combat:{label:'Moves, abilities, items and battle mechanics',files:['v5-team-tools.js','v5-planner.js','v5-dex-detail.js'],checks:['Damage and ability scenarios','Setup and resource calculations','Old battle evidence']},
 species:{label:'Species, learnsets, evolutions and forms',files:['v5-reference.js','v5-planner.js','v5-optimizer.js','v5-team-tools.js'],checks:['Pokédex and learnsets','Builds and breeding','Team preparation']},
 encounters:{label:'Encounters, hordes and locations',files:['v5-hunt-resources.js','v5-locations.js','v5-atlas.js'],checks:['Encounter and EV spots','Map access','Alpha and swarm locations']},
 economy:{label:'Item acquisition, prices and rewards',files:['v5-supply.js','v5-craft.js','v5-rematch.js'],checks:['Supply and recipe costs','Reward assumptions','Market references']},
 farming:{label:'Berry and farming mechanics',files:['v5-berry-schedule.js','v5-farm-care.js','v5-harvest-review.js'],checks:['Growth, watering and yield','Planting schedule']},
 story:{label:'Story, routes, NPCs and trainer rosters',files:['v5-route-data.js','v5-route-tools.js','v5-path-graph.js','v5-team-tools.js'],checks:['Progress prerequisites','Travel alternatives','Trainer and league rosters']},
 timers:{label:'Events, raids, cooldowns and rotations',files:['v5-activity-plan.js','v5-rotation.js','v5-raid-reference.js','v5-events.js'],checks:['Reset times','Raid and event eligibility','Notifications']},
 recognition:{label:'UI, exports and recognition changes',files:['v5-recognition.js','v5-recording-context.js','v5-import-center.js'],checks:['Import compatibility','Desktop/mobile frame recognition']},
 unknown:{label:'Unclassified or broad changes',files:[],checks:['Review full release notes and all affected systems']}
};
const clean=(v,max=160)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Enter valid patch text');return v.trim()};
const official=url=>/^https:\/\/forums\.pokemmo\.com\/(?:[^\s]*)$/i.test(url);
function addPatch(state,input){
 const version=clean(input.version),source=clean(input.source,500),summary=clean(input.summary,2000),date=clean(input.date,10),category=input.category;
 if(!official(source)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Object.hasOwn(areas,category))throw Error('Use an official forum URL, valid date and impact category');
 const patches=state?.patches||[];if(patches.length>=200)throw Error('Maximum 200 review entries');
 if(patches.some(x=>x.version===version&&x.source===source&&x.summary===summary&&x.category===category))throw Error('Duplicate patch entry');
 return {...state,currentVersion:state?.currentVersion??null,patches:[...patches,{id:Math.max(0,...patches.map(x=>x.id))+1,version,source,summary,date,category,status:'pending',commit:null,verification:null}]};
}
function reviewPatch(state,id,status,commit,verification){
 if(!['pending','implemented','verified'].includes(status))throw Error('Unknown review status');
 const p=state.patches.find(x=>x.id===id);if(!p)throw Error('Unknown review entry');
 if(status!=='pending'&&!/^[a-f0-9]{7,40}$/i.test(commit||''))throw Error('Record the implementation commit SHA');
 if(status==='verified')verification=clean(verification,1000);else verification=null;
 return {...state,patches:state.patches.map(x=>x.id===id?{...x,status,commit:status==='pending'?null:commit,verification}:x)};
}
function versionReview(state,version){const active=state?.currentVersion??null,pending=(state?.patches||[]).filter(x=>x.status!=='verified');return {active,status:!active||!version?'unknown':active===version?'current':'historical',pending:pending.length,combatPending:pending.some(x=>['combat','species','unknown'].includes(x.category))};}
function setVersion(state,version){return {...state,currentVersion:clean(version)}}
const fields={species:['name','stats','types','abilities','moves','evolutions','forms','locations','held_items','obtainable','tiers','yields','egg_groups','gender_ratio'],moves:['name','type','base_power','base_pp','base_accuracy','skill_damage_type','priority','desc'],items:['name','desc','region_id','icon_id']};
function canonical(x){if(x===undefined)return null;if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x}
function snapshot(version,data){
 const records={};for(const [kind,keys] of Object.entries(fields)){const input=data[kind];if(!Array.isArray(input)||input.length===0||input.length>50000)throw Error('Import complete species, moves and items reference tables first');
  const seen=new Set();records[kind]=input.map(x=>{if(!Number.isInteger(x.id)||x.id<0||seen.has(x.id))throw Error('Duplicate or invalid reference ID');seen.add(x.id);return {id:x.id,fields:Object.fromEntries(keys.filter(k=>Object.hasOwn(x,k)).map(k=>[k,canonical(x[k])]))}}).sort((a,b)=>a.id-b.id)}
 return {schema:1,version:clean(version),records};
}
function diff(old,next){
 if(old?.schema!==1||next?.schema!==1||typeof old.version!=='string'||typeof next.version!=='string')throw Error('Invalid reference baseline');
 const changes=[];for(const [kind,keys] of Object.entries(fields)){const index=s=>{const rows=s.records?.[kind];if(!Array.isArray(rows)||rows.length===0||rows.length>50000)throw Error('Invalid reference table');const m=new Map();for(const r of rows){if(!Number.isInteger(r.id)||r.id<0||m.has(r.id)||!r.fields||typeof r.fields!=='object')throw Error('Invalid baseline record');m.set(r.id,r.fields)}return m};
  const before=index(old),after=index(next);for(const id of new Set([...before.keys(),...after.keys()])){const a=before.get(id),b=after.get(id);if(!a||!b){changes.push({kind,id,name:(a||b).name??null,change:a?'removed':'added',fields:[]});continue}const changed=keys.filter(k=>JSON.stringify(canonical(a[k]))!==JSON.stringify(canonical(b[k]))||Object.hasOwn(a,k)!==Object.hasOwn(b,k));if(changed.length)changes.push({kind,id,name:b.name??a.name??null,change:'modified',fields:changed})}}
 return {before:old.version,after:next.version,changes,notice:'Selected official export fields only; absence of differences does not prove game mechanics unchanged. Array reordering may be reported. No reference or player data automatically overwritten.'};
}
// Conservative impact routing for official reference changes; review suggestions, never rule overrides.
function referenceImpact(report){
 if(!Array.isArray(report?.changes)||report.changes.length>150000)throw Error('Invalid comparison report');
 const groups=new Map(),include=(area,row)=>{const g=groups.get(area)||[];g.push(row);groups.set(area,g)};
 for(const row of report.changes){
  if(!Object.hasOwn(fields,row.kind)||!Number.isInteger(row.id)||!['added','removed','modified'].includes(row.change)||!Array.isArray(row.fields))throw Error('Invalid reference change');
  const changed=row.change==='modified'?row.fields:fields[row.kind],hit=new Set(),has=(...keys)=>keys.some(k=>changed.includes(k));
  if(row.kind==='moves'){hit.add('combat');if(has('name','type','skill_damage_type'))hit.add('species')}
  if(row.kind==='species'){
   hit.add('species');
   if(has('stats','types','abilities','moves','forms','name'))hit.add('combat');
   if(has('locations','obtainable','forms','yields'))hit.add('encounters');
   if(has('held_items','evolutions'))hit.add('economy');
  }
  if(row.kind==='items'){hit.add('economy');if(has('name','desc')){hit.add('combat');hit.add('farming');hit.add('story');hit.add('timers')}}
  for(const area of hit)include(area,row);
 }
 return [...groups.entries()].map(([category,rows])=>({category,count:rows.length,examples:rows.slice(0,5).map(x=>x.kind+' #'+x.id+' '+(x.name||'')+' '+x.change+(x.fields.length?' ('+x.fields.join(', ')+')':''))}));
}
function queueReferenceImpact(state,report,{source,date}={}){
 const version=clean(report?.after),before=clean(report?.before),impacts=referenceImpact(report);let next=state,added=0;
 for(const g of impacts){const summary=('Reference export comparison '+before+' → '+version+' · '+g.count+' potentially affected records in '+areas[g.category].label+'; '+g.examples.join('; ')+'. Review full private diff before changing rules.').slice(0,2000);
  if((next?.patches||[]).some(x=>x.version===version&&x.source===source&&x.category===g.category&&x.summary===summary))continue;
  next=addPatch(next,{version,source,date,category:g.category,summary});added++;
 }
 return {state:next,added,impacts};
}
// Reviewed public changelog text snapshots. No polling, network requests, or executable content.
function postIdentity(source){
 if(!official(source))throw Error('Use an official forum topic or post URL');
 let decoded;try{decoded=decodeURIComponent(source)}catch{throw Error('Invalid topic URL')}
 const topic=/\/topic\/(\d+)(?:[-/]|$)/i.exec(decoded),comment=/(?:#comment-|[?&]comment=)(\d+)(?:[&#/]|$)/i.exec(decoded);
 if(!topic)throw Error('Use a specific official changelog topic, not a forum index');
 return 'topic:'+topic[1]+(comment?':comment:'+comment[1]:'');
}
function revisionLines(text){
 if(typeof text!=='string'||text.length>12000)throw Error('Enter up to 12000 characters of reviewed changelog text');
 const lines=text.split(/\r?\n/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
 if(!lines.length||lines.length>300)throw Error('Enter 1–300 reviewed lines');
 return lines;
}
function compareRevisions(before,after){
 const subtract=(a,b)=>{const counts=new Map();for(const x of b)counts.set(x,(counts.get(x)||0)+1);return a.filter(x=>{const n=counts.get(x)||0;if(n){counts.set(x,n-1);return false}return true})};
 const added=subtract(after,before),removed=subtract(before,after),changed=JSON.stringify(before)!==JSON.stringify(after);
 return {changed,added,removed,reordered:changed&&!added.length&&!removed.length};
}
function captureRevision(state,input){
 const source=clean(input.source,500),identity=postIdentity(source),date=clean(input.date,10),version=clean(input.version),lines=revisionLines(input.text),category=input.category||'unknown';
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!Object.hasOwn(areas,category))throw Error('Enter valid date and review category');
 const revisions=state?.revisions||[],prior=revisions.find(x=>x.identity===identity);
 if(prior&&prior.latest.date>date)throw Error('Revision date predates the saved capture');
 const delta=compareRevisions(prior?.latest.lines||[],lines);
 if(!delta.changed)return {state,changed:false,identity,delta,reason:'Reviewed text unchanged; no duplicate review created'};
 if(!prior&&revisions.length>=20)throw Error('Maximum 20 watched post identities; export review archive before adding more');
 if(prior&&prior.latest.version===version)throw Error('Assign a distinct revision identifier to changed text; do not reuse the earlier revision label');
 const seq=(prior?.latest.sequence||0)+1,summary=(prior?'Edited changelog capture':'New changelog capture')+' · '+identity+' · revision '+seq+' · '+delta.added.length+' added / '+delta.removed.length+' removed lines'+(delta.reordered?' · order changed':'')+'. Review the saved text differences before implementing.';
 const next=addPatch(state,{source,version,date,category,summary}),patchId=next.patches.at(-1).id;
 const entry={identity,source,latest:{date,version,sequence:seq,lines,patchId},history:[...(prior?.history||[]),{date,version,sequence:seq,patchId,added:delta.added,removed:delta.removed,reordered:delta.reordered}]};
 const updated=[...revisions.filter(x=>x.identity!==identity),entry];
 if(JSON.stringify(updated).length>350000)throw Error('Revision archive exceeds local storage budget; export before collecting additional text');
 return {state:{...next,revisions:updated},changed:true,identity,delta,patchId};
}
// Static require-based hints only; global browser dependencies and dynamic imports may be missed.
function regressionCandidates(plan,sources){
 if(!Array.isArray(plan?.files)||!sources||typeof sources!=='object'||Array.isArray(sources))throw Error('Invalid regression inputs');
 const entries=Object.entries(sources),tests=entries.filter(([p])=>/^tests\/[a-z0-9-]+\.test\.cjs$/i.test(p)),modules=new Map(entries.filter(([p])=>/^[a-z0-9-]+\.js$/i.test(p)));
 const references=text=>{if(typeof text!=='string')throw Error('Invalid source text');return [...new Set([...text.matchAll(/require\s*\(\s*['"](?:\.\.\/|\.\/)([a-z0-9-]+\.js)['"]\s*\)/gi)].map(m=>m[1]))]};
 const by=new Map();for(const [file,text] of modules)by.set(file,references(text));
 const reaches=(seeds,target)=>{const pending=[...seeds],seen=new Set();while(pending.length){const f=pending.pop();if(f===target)return true;if(seen.has(f))continue;seen.add(f);pending.push(...(by.get(f)||[]))}return false};
 const targets=plan.files.map(f=>{if(typeof f!=='string'||!/^[a-z0-9-]+\.js$/i.test(f))throw Error('Invalid candidate filename');return f});
 const matches=targets.map(file=>({file,tests:tests.filter(([p,text])=>reaches(references(text),file)||p==='tests/'+file.replace(/^v5-/,'').replace(/\.js$/,'.test.cjs')).map(([p])=>p).sort()}));
 const selected=[...new Set(['tests/patch-review.test.cjs',...matches.flatMap(x=>x.tests)])].filter(p=>tests.some(([name])=>name===p)).sort();
 return {selected,unmatched:matches.filter(x=>!x.tests.length).map(x=>x.file),matches,fullSuiteRequired:true,notice:'Static candidate tests only. Dynamic/browser dependencies are not inferred; run the complete unit and browser suite before release.'};
}
// Versioned release review manifests are local attestations, not deployment or runtime rule replacement.
function releasePlan(state,version){
 const target=clean(version),patches=state?.patches||[],pending=patches.filter(p=>p.status!=='verified'),affected=new Set(patches.map(p=>p.category)),all=affected.has('unknown'),categories=all?Object.keys(areas):[...affected].sort();
 const files=[...new Set(categories.flatMap(k=>areas[k].files))].sort(),checks=[...new Set(categories.flatMap(k=>areas[k].checks))].sort();
 return {version:target,pending:pending.map(p=>p.id),categories,files,checks,fullSuiteRequired:true,readyForAttestation:patches.length>0&&pending.length===0,notice:'Candidate file/check routing is not exhaustive. Full regression suite and actual gameplay/browser verification are still required.'};
}
function recordRelease(state,input){
 const plan=releasePlan(state,input.version),commit=clean(input.commit,40),verification=clean(input.verification,2000),date=clean(input.date,10);
 if(!plan.readyForAttestation||state.currentVersion!==plan.version||input.confirmed!==true||!/^([a-f0-9]{40})$/i.test(commit)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Require exact current game version, all queued changes verified, full commit SHA and explicit full-suite and gameplay review');
 const history=state.releases||[];if(history.length>=50)throw Error('Export release archive before adding more');
 if(history.some(x=>x.version===plan.version&&x.commit===commit))throw Error('Release already recorded');
 const record={id:Math.max(0,...history.map(x=>x.id))+1,version:plan.version,commit,date,verification,patches:state.patches.map(p=>({id:p.id,version:p.version,category:p.category,commit:p.commit,verification:p.verification})),files:plan.files,checks:plan.checks};
 return {...state,releases:[...history,record],reviewedReleaseId:record.id};
}
function selectReviewedRelease(state,id){
 const record=(state.releases||[]).find(x=>x.id===id);if(!record)throw Error('Unknown reviewed release');
 return {...state,reviewedReleaseId:id};
}
function releaseStatus(state){
 const record=(state?.releases||[]).find(x=>x.id===state.reviewedReleaseId)||null,version=state?.currentVersion??null,patches=state?.patches||[];
 const unchanged=!!record&&JSON.stringify(record.patches)===JSON.stringify(patches.map(p=>({id:p.id,version:p.version,category:p.category,commit:p.commit,verification:p.verification})))&&patches.every(p=>p.status==='verified');
 return {record,version,compatible:!!record&&record.version===version&&unchanged,notice:'A selected record is an historical local attestation only; selecting it never changes app code, game version, player data or deployed rules.'};
}
const initialChanges=[
  {
    "version": "changelog 2026-11-19",
    "date": "2026-11-19",
    "source": "https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706",
    "category": "story",
    "summary": "Defog item-ball acquisition added in Kanto, Hoenn, Johto and Unova. HM acquisition reference updated; badge gates, map tile and route access still need verification."
  },
  {
    "version": "changelog 2026-11-19",
    "date": "2026-11-19",
    "source": "https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706",
    "category": "economy",
    "summary": "GTL seller-only pending interval and listing cancellation/price editing workflow; review market guide without assuming exact delay."
  },
  {
    "version": "changelog 2026-11-19",
    "date": "2026-11-19",
    "source": "https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706",
    "category": "combat",
    "summary": "Lavaridge Gym unintended accuracy reduction and low-water Lake Verity unintended fog fixed. Review old battle observations and location-specific assumptions."
  },
  {
    "version": "changelog 2026-11-19",
    "date": "2026-11-19",
    "source": "https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706",
    "category": "recognition",
    "summary": "Mobile audio, UI and client fixes; review recognition compatibility and evolution animation."
  },
  {
    "version": "changelog 2026-11-13",
    "date": "2026-11-13",
    "source": "https://forums.pokemmo.com/index.php?%2Fleaderboard%2F=",
    "category": "recognition",
    "summary": "Mobile battle hotbar, field-move sprite placement and terrain render fixes; retest frame and map recognition."
  },
  {
    "version": "changelog 2026-11-13",
    "date": "2026-11-13",
    "source": "https://forums.pokemmo.com/index.php?%2Fleaderboard%2F=",
    "category": "story",
    "summary": "Dowsing MCHN no longer points to hidden items on adjacent maps; review historical radar evidence."
  },
  {
    "version": "changelog 2026-11-05",
    "date": "2026-11-05",
    "source": "https://forums.pokemmo.com/index.php?%2Ftopic%2F201571-changelog-november-5th-2026%2F=&comment=2250239&do=findComment",
    "category": "combat",
    "summary": "Reaper's Wrath now +1 priority; review move data and priority scenarios."
  },
  {
    "version": "changelog 2026-11-05",
    "date": "2026-11-05",
    "source": "https://forums.pokemmo.com/index.php?%2Ftopic%2F201571-changelog-november-5th-2026%2F=&comment=2250239&do=findComment",
    "category": "recognition",
    "summary": "Mobile battle interface and buff bar moved to upper left; review previous recognition templates."
  },
  {
    "version": "changelog 2026-11-05",
    "date": "2026-11-05",
    "source": "https://forums.pokemmo.com/index.php?%2Ftopic%2F201571-changelog-november-5th-2026%2F=&comment=2250239&do=findComment",
    "category": "timers",
    "summary": "Charm timer rounding reverted; verify displayed countdown interpretation."
  },
  {
    "version": "changelog 2026-10-30",
    "date": "2026-10-30",
    "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/#comment-2248710",
    "category": "encounters",
    "summary": "The October 30 patch temporarily removed some Altering Cave species. Recheck each regional cave against a current encounter export. Archived rotations do not establish present availability or a return date."
  },
  {
    "version": "changelog 2026-10-30",
    "date": "2026-10-30",
    "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/#comment-2248710",
    "category": "encounters",
    "summary": "The October 30 patch restored the Trial Chamber dust cloud encounter. Confirm its exact area identity, species and spawn conditions separately; do not assume current access or a reliable timer."
  },
  {
    "version": "changelog 2026-10-30",
    "date": "2026-10-30",
    "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/#comment-2248710",
    "category": "economy",
    "summary": "The October 30 patch corrected wild Blue-Striped Basculin’s held item to Deep Sea Scale, not Deep Sea Tooth. This is form-specific held-item evidence, not a defeat drop or a published hold rate."
  },
  {
    "version": "changelog 2026-10-30",
    "date": "2026-10-30",
    "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/#comment-2248710",
    "category": "combat",
    "summary": "The October 30 patch removed the Dusk Ball cave bonus in Twist Mountain Center. Review the open center separately from indoor sections; this note does not establish a nighttime bonus or a catch-rate multiplier."
  },
{
  "version": "source review 2026-07-29",
  "date": "2026-07-29",
  "source": "https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/",
  "category": "encounters",
  "summary": "Recheck all five regional encounter tables after the overhaul. Store exact subarea, species/form, method, time, season and source version. Track Sweet Scent-only, Honey Trees and daily pools separately; do not infer odds or unavailable species from missing local data."
},
{
  "version": "source review 2026-07-29",
  "date": "2026-07-29",
  "source": "https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/",
  "category": "story",
  "summary": "Review badge-specific gym shortcuts as alternate routes only, preserving first-visit paths; Fortree ledges clear with Feather Badge. Sky Pillar 2F and 4F gained encounters; floor identity does not establish traversal or access."
},
{
  "version": "source review 2026-10-30",
  "date": "2026-10-30",
  "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/",
  "category": "combat",
  "summary": "Separate Hail from Snowscape, keep TM07 mapped to Hail, and recheck Snowscape shop and Snover/Abomasnow ability references. Snow Cloak weather coverage must not be inherited from an older assumption."
},
{
  "version": "source review 2026-10-30",
  "date": "2026-10-30",
  "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/",
  "category": "economy",
  "summary": "Review changed Sinnoh exchange prices and Lickitung catch assumptions; do not treat catch parameter 75 as 75%."
},
{
  "version": "source review 2026-10-30",
  "date": "2026-10-30",
  "source": "https://forums.pokemmo.com/index.php?/topic/201356-changelog-30102026/",
  "category": "recognition",
  "summary": "Unova and Distortion World camera changes, plus moving traffic on Skyarrow Bridge, Route 4 and Desert Resort, can invalidate screen anchors. The newly added Black/White trainer battle dialogue excludes rematches; absence does not identify a battle stage."
},
{
  "version": "source review 2026-11-07",
  "date": "2026-11-07",
  "source": "https://forums.pokemmo.com/index.php?/topic/201616-mysterious-balls-will-not-count-towards-scores-in-future-shiny-wars/",
  "category": "timers",
  "summary": "Staff announced Mysterious Balls will not score in future official Shiny Wars. Keep the rule scoped to the contest and await each edition's final rules; do not erase event rewards or change private challenge credit."
},
{
  "version": "source review 2026-02-18",
  "date": "2026-02-18",
  "source": "https://forums.pokemmo.com/index.php?/topic/196308-changelog-lunar-new-year-2026/",
  "category": "species",
  "summary": "Review the updated move data and learnsets using dated, authorized local species/moves exports before enabling predictions. Do not copy mainline Gen 9 rules into PokeMMO or publish raw exports."
},
{
  "version": "source review 2025-12-24",
  "date": "2025-12-24",
  "source": "https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/",
  "category": "economy",
  "summary": "Review PC trade workflow and revised eligible stackable-item listing cap. Keep player-to-player trades, sellers' pending listings and actual completed GTL transactions distinct."
},
{
  "version": "source review 2026-12-31",
  "date": "2026-12-31",
  "source": "https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/",
  "category": "combat",
  "summary": "Status changes: 12.5% full paralysis; freeze thaws on 25% of attempts and necessarily by the third; sleep duration probabilities are 1/3 for one turn and 2/3 for two turns. Current offensive move and ability display metadata is separate from prior recorded observations; review any calculator assumptions before using these probabilities."
},
{
  "version": "source review 2026-12-31",
  "date": "2026-12-31",
  "source": "https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/",
  "category": "combat",
  "summary": "Review switching sequence with Eject Button, Eject Pack and Red Card before the U-turn/Volt Switch attacker switch. Red Card switches the attacker only once. Fake Out only selectable on the first turn in play except contests. Do not infer item activation, switch order or a turn from missing battle text."
},
{
  "version": "source review 2026-12-31",
  "date": "2026-12-31",
  "source": "https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/",
  "category": "story",
  "summary": "Unova Flash and Rock Smash HM acquisition recovery and Iron Island trainers after Mine Badge were fixed. Recheck Lass Crissy first battle on Route 4 and bank landing after Surf; no new tile routes or badge eligibility inferred without evidence."
},
{
  "version": "source review 2026-12-31",
  "date": "2026-12-31",
  "source": "https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/",
  "category": "economy",
  "summary": "The Temporary Egg Incubator is now untradable. The new swarm turn-in picker supports party and PC; keep eligible event catches and costumed catches distinct, and do not infer quantity, ownership or completed reward."
}
];
function seed(state){let d=state||{currentVersion:null,patches:[]};for(const row of initialChanges){if(!d.patches.some(x=>x.version===row.version&&x.source===row.source&&x.category===row.category&&x.summary===row.summary))d=addPatch(d,row)}return d}
return {areas,regressionCandidates,releasePlan,recordRelease,selectReviewedRelease,releaseStatus,referenceImpact,queueReferenceImpact,postIdentity,revisionLines,compareRevisions,captureRevision,initialChanges,seed,addPatch,reviewPatch,versionReview,setVersion,snapshot,diff};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5PatchReview;
