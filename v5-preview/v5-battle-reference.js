/* Optional observational reference dataset; never enters strict story replay. */
const V5BattleReference=(function(){
'use strict';
const activities=['story','wild','pvp','repeat'],norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' '):'';
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function capture(input,species,moves,T){
 const activity=input.activity,gameVersion=norm(input.gameVersion),evidence=norm(input.evidence),note=norm(input.note);
 if(input.confirmed!==true||!activities.includes(activity)||!gameVersion||gameVersion.length>160||!evidence||evidence.length>200||!note||note.length>500)throw Error('Confirm activity, exact game version, unique private evidence reference and note');
 const a=species.filter(x=>x.id===input.attackerSpecies),d=species.filter(x=>x.id===input.defenderSpecies),m=moves.filter(x=>x.id===input.moveId);
 if(a.length!==1||d.length!==1||m.length!==1||!['Physical','Special'].includes(m[0].skill_damage_type)||!integer(input.attackerLevel,1,100)||!integer(input.defenderLevel,1,100))throw Error('Choose unique imported species and damaging move, with observed levels');
 const v=input.measurement,q=T.battleHPObservation(v);
 if(v.isolated!==true||v.beforeFull!==true||v.afterFainted===true||v.after>=v.before||!q.damagePercent||q.damagePercent.min<=0)throw Error('Use an isolated measurable HP loss from full HP, without fainting or other HP changes');
 if(!['singles','doubles','unknown'].includes(input.format)||!['yes','no','unknown'].includes(input.critical))throw Error('Select observed battle format and critical state');
 const build=norm(input.buildRef);
 if(build.length>120)throw Error('Build reference too long');
 const attackStat=input.attackStat??null;
 if(attackStat!==null&&!integer(attackStat,1,9999))throw Error('Enter independently known attacking stat or leave blank');
 return {schema:1,activity,gameVersion,evidence,note,attackerSpecies:a[0].id,attackerName:a[0].name,attackerLevel:input.attackerLevel,defenderSpecies:d[0].id,defenderName:d[0].name,defenderLevel:input.defenderLevel,moveId:m[0].id,moveName:m[0].name,category:m[0].skill_damage_type,type:m[0].type,format:input.format,critical:input.critical,buildRef:build||null,attackStat,measurement:{...v},observed:q.damagePercent,method:'Manually reviewed optional HP reference'};
}
function key(r){return JSON.stringify([r.gameVersion,r.activity,r.attackerSpecies,r.attackerLevel,r.defenderSpecies,r.defenderLevel,r.moveId,r.category,r.type,r.format,r.critical,r.buildRef,r.attackStat])}
function summarize(rows,species,moves,T){
 if(!Array.isArray(rows)||rows.length>300)throw Error('Maximum 300 optional reference observations');
 const locators=new Map(),excluded=[],groups=new Map(),duplicates=[];
 for(let i=0;i<rows.length;i++){const raw=rows[i];try{
 const r=capture({...raw,confirmed:raw.method==='Manually reviewed optional HP reference'},species,moves,T);
 if(JSON.stringify(r)!==JSON.stringify(raw))throw Error('Reference or recorded measurement changed');
 const id=JSON.stringify([r.gameVersion,r.evidence]),list=locators.get(id)||[];list.push({i,r});locators.set(id,list);
 }catch(e){excluded.push({index:i,reason:e.message})}}
 for(const list of locators.values()){
 if(new Set(list.map(x=>JSON.stringify(x.r))).size>1){for(const x of list)excluded.push({index:x.i,reason:'Conflicting observations share an evidence reference'});continue}
 duplicates.push(...list.slice(1).map(x=>x.i));const {r}=list[0],k=key(r),g=groups.get(k)||{key:k,activity:r.activity,gameVersion:r.gameVersion,attackerName:r.attackerName,attackerSpecies:r.attackerSpecies,attackerLevel:r.attackerLevel,defenderName:r.defenderName,defenderSpecies:r.defenderSpecies,defenderLevel:r.defenderLevel,moveId:r.moveId,moveName:r.moveName,format:r.format,critical:r.critical,buildRef:r.buildRef,attackStat:r.attackStat,count:0,min:100,max:0};
 g.count++;g.min=Math.min(g.min,r.observed.min);g.max=Math.max(g.max,r.observed.max);groups.set(k,g);
 }
 return {groups:[...groups.values()].map(g=>({...g,referenceReady:g.count>=3&&g.format==='singles'&&g.critical==='no'&&g.attackStat!==null&&g.buildRef!==null})),excluded,duplicates,notice:'Observed sample envelopes, not expected damage or statistical confidence intervals. Activity, game version, species, levels, move, format, critical state and entered build/stat are kept separate. Hidden defender stats and unrecorded effects can vary. Three samples only enable a rough reference, not calibration or a guarantee.'};
}
function related(report,query){
 if(!query||!integer(query.attackerSpecies,1,1000000)||!integer(query.defenderSpecies,1,1000000)||!integer(query.attackerLevel,1,100)||!integer(query.defenderLevel,1,100)||!integer(query.moveId,1,1000000)||!norm(query.gameVersion))throw Error('Choose exact reference matchup and game version');
 return report.groups.filter(g=>g.gameVersion===norm(query.gameVersion)&&g.attackerSpecies===query.attackerSpecies&&g.defenderSpecies===query.defenderSpecies&&g.attackerLevel===query.attackerLevel&&g.defenderLevel===query.defenderLevel&&g.moveId===query.moveId).map(g=>({...g,buildMatch:g.buildRef!==null&&g.buildRef===norm(query.buildRef)&&g.attackStat!==null&&g.attackStat===query.attackStat,notice:g.activity==='story'?'Story observations only; individual conditions may vary':'Non-story reference only; not evidence of storyline opponent stats'}));
}
return {activities,capture,summarize,related};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleReference;
