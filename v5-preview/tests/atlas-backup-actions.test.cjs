const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),Actions=require('../v5-atlas-backup-actions.js');
function fixture(){
 let state={current:'a',profiles:{a:{v4:{drafts:{ev:['old'],atlasRegionalAccessV5:{enabled:true,region:'Unova',records:[1]}},ui:{atlasPlayV5:{},serviceV5:{}}}},b:{v4:{drafts:{ev:['other']}}}}},busy=false,owner=true,count=0,confirm=true,failCommit=false,onSeal=()=>{},onInsert=()=>{};
 const messages=[],downloads=[],inserted=[],removed=[],applied=[],prompts=['long passphrase','long passphrase'],records=[{id:'new',owner:'a'}],r={links:[{from:'new'}],flyMaps:['new'],skipped:0,skippedRecorded:0};
 const backup={evidenceKeys:['ev'],remapProfileEvidence:drafts=>({drafts:{...drafts,ev:['remapped']},counts:{remapped:1,missingMap:0,staleGrid:0,missingSource:0,unversioned:0},unresolved:0})};
 const seal=kind=>async(rows,links,fly,phrase)=>{assert.equal(phrase,'long passphrase');assert.deepEqual(fly,['old']);onSeal();return {kind}};
 const api=Actions({A:{},getBackup:()=>backup,getState:()=>state,isOwner:()=>owner,isBusy:()=>busy,setBusy:x=>{busy=x},readRows:async n=>{assert.equal(n,'a');return []},countRows:async()=>count,cross:()=>({links:[]}),regionAccessPrefs:()=>({flyMaps:['old']}),getRegions:()=>['Kanto'],sealSmallAtlas:seal('small'),sealLargeAtlas:seal('large'),inspectAtlasBackup:async()=>false,prepareAtlasRestore:async()=>({r,records}),insertEmptyAtlas:async rows=>{inserted.push(...rows);onInsert()},deleteInsertedAtlas:async ids=>{removed.push(...ids)},promptText:()=>prompts.shift(),confirmChange:()=>confirm,notify:x=>messages.push(x),downloadText:(n,b)=>downloads.push([n,JSON.parse(b)]),downloadLarge:x=>downloads.push(x),commitState:x=>{if(failCommit)throw Error('quota');state=x},applyRestoredMaps:rows=>applied.push(...rows)});
 return {api,state:()=>state,busy:()=>busy,messages,downloads,inserted,removed,applied,prompts,count:x=>{count=x},confirm:x=>{confirm=x},fail:()=>{failCommit=true},owner:x=>{owner=x},sealHook:f=>{onSeal=f},insertHook:f=>{onInsert=f}};
}
test('both encrypted exports retain the format, confirmation and busy guard',async()=>{
 const x=fixture();await x.api.exportAtlas();assert.deepEqual(x.downloads[0],['pokemmo-v5-encrypted-atlas.json',{kind:'small'}]);x.prompts.push('long passphrase','long passphrase');await x.api.exportLargeAtlas();assert.deepEqual(x.downloads[1],{kind:'large'});x.prompts.push('long passphrase','different');await x.api.exportAtlas();assert.match(x.messages.at(-1),/Passphrases/);x.prompts.push(null);await x.api.exportAtlas();x.owner(false);await x.api.exportAtlas();assert.equal(x.downloads.length,2);assert.equal(x.busy(),false);
});
test('profile switch during either encryption prevents download',async()=>{
 for(const method of ['exportAtlas','exportLargeAtlas']){const x=fixture();x.sealHook(()=>{x.state().current='b'});await x.api[method]();assert.deepEqual(x.downloads,[]);assert.match(x.messages.at(-1),/Profile changed/);assert.equal(x.busy(),false)}
});
test('restore replaces only selected atlas preferences and remaps evidence',async()=>{
 const x=fixture();await x.api.restoreAtlas({});const v=x.state().profiles.a.v4;assert.deepEqual(v.drafts.ev,['remapped']);assert.deepEqual(v.drafts.atlasRegionalAccessV5,{enabled:true,region:'Unova',records:[1],flyMaps:['new']});assert.equal(v.ui.atlasV5.selected,'new');assert.equal(v.ui.atlasPlayV5,undefined);assert.equal(v.ui.serviceV5,undefined);assert.deepEqual(x.state().profiles.b.v4.drafts.ev,['other']);assert.equal(x.applied.length,1);assert.deepEqual(x.removed,[]);assert.equal(x.busy(),false);
});
test('restore rejects nonempty atlas or missing confirmation without writing',async()=>{
 const x=fixture();x.count(1);await x.api.restoreAtlas({});assert.match(x.messages.at(-1),/empty trainer atlas/);x.count(0);x.confirm(false);await x.api.restoreAtlas({});assert.deepEqual(x.inserted,[]);assert.equal(x.busy(),false);
});
test('restore rolls back inserted records on profile switch, evidence change or failed commit',async()=>{
 for(const kind of ['profile','evidence','quota']){const x=fixture();if(kind==='quota')x.fail();else x.insertHook(()=>{if(kind==='profile')x.state().current='b';else x.state().profiles.a.v4.drafts.ev.push('changed')});await x.api.restoreAtlas({});assert.deepEqual(x.removed,['new']);assert.deepEqual(x.applied,[]);assert.match(x.messages.at(-1),/Profile changed|evidence changed|quota/);assert.equal(x.busy(),false)}
});
test('backup module is loaded before controller',()=>{const html=fs.readFileSync(__dirname+'/../index.html','utf8');assert.ok(html.indexOf('src="v5-atlas-backup-actions.js"')>=0&&html.indexOf('src="v5-atlas-backup-actions.js"')<html.indexOf('src="v5-atlas-ui.js"'))});
