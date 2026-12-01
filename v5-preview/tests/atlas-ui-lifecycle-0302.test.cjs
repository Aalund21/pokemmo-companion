const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../v5-atlas-ui.js'),'utf8'),fragment=source.slice(source.indexOf('async function load(name)'),source.indexOf('function dims(file)'));
function harness(){
 const calls=[],events=[],state={current:'A'};let n=0;
 const api=new Function('state','calls','events','URL','db','rerender', 'let owner="",maps=[],loading="",loadEpoch=0,imageURL="",imageBlob=null,imageOwner="",imageMap="",videoURL="",crossResult=null,focusedMarker=null,playResult=null,error="",sub="Map atlas";'+fragment+';return {load,mapImageSource,revoke,read:()=>({owner,maps,loading,error})}')(state,calls,events,{createObjectURL:()=>{const u='blob:'+(++n);events.push(['create',u]);return u},revokeObjectURL:u=>events.push(['revoke',u])},(mode,fn)=>{const name=fn({index:()=>({getAll:name=>name})});return new Promise((resolve,reject)=>calls.push({name,resolve,reject}))},()=>{});
 return {api,state,calls,events};
}
test('same image and owner reuse URL; map, blob, or trainer change revokes it',()=>{
 const {api,events}=harness(),blob={},m={id:'map',blob};assert.equal(api.mapImageSource(m,'A'),'blob:1');assert.equal(api.mapImageSource({...m},'A'),'blob:1');assert.equal(api.mapImageSource(m,'B'),'blob:2');assert.equal(api.mapImageSource({...m,id:'other'},'B'),'blob:3');api.revoke('image');assert.deepEqual(events,[['create','blob:1'],['revoke','blob:1'],['create','blob:2'],['revoke','blob:2'],['create','blob:3'],['revoke','blob:3']]);
});
test('stale async atlas loads cannot replace newer same-profile data',async()=>{
 const {api,state,calls}=harness();const a=api.load('A');state.current='B';const b=api.load('B');state.current='A';const newest=api.load('A');assert.deepEqual(calls.map(x=>x.name),['A','B','A']);
 calls[2].resolve([{id:'new'}]);await newest;calls[0].resolve([{id:'old'}]);await a;calls[1].reject(Error('old failure'));await b;assert.equal(api.read().owner,'A');assert.deepEqual(api.read().maps,[{id:'new'}]);assert.equal(api.read().error,'');assert.equal(api.read().loading,'');
});
