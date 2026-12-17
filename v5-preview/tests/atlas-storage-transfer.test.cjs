const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('../v5-atlas.js'),T=require('../v5-tile-path.js'),B=require('../v5-atlas-backup.js'),P=require('../v5-portable.js');
const storageFactory=require('../v5-atlas-local-storage.js'),transferFactory=require('../v5-atlas-transfer.js');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const map=(id,owner='trainer',value=7)=>({id,owner,title:'Synthetic cave',region:'Hoenn',floor:'1F',source:'Synthetic',width:2,height:2,markers:[],path:[],blob:new Blob([Uint8Array.of(value,value+1)],{type:'image/png'})});
function fakeDatabase(){
 let rows=new Map(),beforeRead=null,opens=0,closes=0;
 const database={
  close(){closes++},
  transaction(store,mode){
   a.equal(store,'maps');const next=new Map(rows);let aborted=false,completed=false;
   const tx={error:null,abort(){if(aborted||completed)return;aborted=true;queueMicrotask(()=>tx.onabort?.())}};
   function finish(){queueMicrotask(()=>{if(aborted||completed)return;completed=true;if(mode==='readwrite')rows=next;tx.oncomplete?.()})}
   function request(value){const r={};queueMicrotask(()=>{if(aborted)return;beforeRead?.();r.result=value;r.onsuccess?.();finish()});return r}
   const storeApi={index(name){a.equal(name,'owner');return {getAll:owner=>request([...next.values()].filter(x=>x.owner===owner)),count:owner=>request([...next.values()].filter(x=>x.owner===owner).length)}},add(row){if(next.has(row.id)){tx.error=Error('Duplicate');tx.abort()}else next.set(row.id,row);finish();return {}},put(row){next.set(row.id,row);finish();return {}},delete(id){next.delete(id);finish();return {}}};
   tx.objectStore=()=>storeApi;return tx;
  }
 };
 const db={open(name,version){a.equal(name,'mmo-atlas-v5-preview');a.equal(version,1);opens++;const r={result:database};queueMicrotask(()=>r.onsuccess());return r}};
 return {db,get rows(){return [...rows.values()]},setBeforeRead:f=>beforeRead=f,counts:()=>[opens,closes]};
}
test('local storage adapter writes byte-backed rows atomically and rejects outdated owner/duplicate edits',async()=>{
 const fake=fakeDatabase();let current='trainer';
 const s=storageFactory({A,getIndexedDB:()=>fake.db,isCurrent:name=>current===name});
 const original=map('a');
 const rows=await s.writeAtlasMaps([original],'trainer');a.equal(rows.length,1);a.ok(s.hasPreparedImage(original.blob));a.ok(!('blob' in fake.rows[0]));
 const loaded=await s.db('readonly',x=>x.index('owner').getAll('trainer'));a.deepEqual(new Uint8Array(await loaded[0].blob.arrayBuffer()),Uint8Array.of(7,8));
 await a.rejects(s.writeAtlasMaps([original],'trainer'),/duplicate identity/);
 await a.rejects(s.writeAtlasMaps([map('missing')],'trainer',true),/duplicate identity/);
 fake.setBeforeRead(()=>{current='other'});
 await a.rejects(s.writeAtlasMaps([map('b')],'trainer'),/Profile changed/);
 a.deepEqual(fake.rows.map(x=>x.id),['a']);
 fake.setBeforeRead(null);current='trainer';
 const edited={...original,title:'Edited'};await s.writeAtlasMaps([edited],'trainer',true);a.equal(fake.rows[0].title,'Edited');
 await a.rejects(s.insertEmptyAtlas([edited],'trainer'),/restore aborted/);
 await s.deleteInsertedAtlas(['a']);a.equal(fake.rows.length,0);
 await s.insertEmptyAtlas([edited],'trainer');a.equal(fake.rows.length,1);
 a.equal(fake.counts()[0],fake.counts()[1]);
});
test('both encrypted atlas formats roundtrip through extracted transfer module with owner remap and exact image bytes',async()=>{
 const s=storageFactory({A,getIndexedDB:()=>{throw Error('No database needed')},isCurrent:()=>true});
 let n=0;const deps={A,T,getBackup:()=>B,getPortable:()=>P,uid:()=>String(++n),dims:async()=>[2,2],prepareAtlasBlob:s.prepareAtlasBlob,details:(t,b)=>t+b,getMaps:()=>[],getProfile:()=>'trainer'};
 const x=transferFactory(deps),phrase='private atlas phrase',rows=[map('a'),map('b','trainer',9)];
 const small=new Blob([JSON.stringify(await x.sealSmallAtlas(rows,[],['b'],phrase))],{type:'application/json'}),large=await x.sealLargeAtlas(rows,[],['b'],phrase);
 for(const [file,expected] of [[small,false],[large,true]]){
  a.equal(await x.inspectAtlasBackup(file),expected);
  const {r,records}=await x.prepareAtlasRestore(file,expected,phrase,'restored');
  a.equal(records.length,2);a.equal(r.flyMaps[0],records[1].id);
  for(const [i,m] of records.entries()){a.equal(m.owner,'restored');a.ok(s.hasPreparedImage(m.blob));a.deepEqual([...new Uint8Array(await m.blob.arrayBuffer())],[7+2*i,8+2*i])}
  await a.rejects(x.prepareAtlasRestore(file,expected,'wrong passphrase','restored'));
 }
 await a.rejects(transferFactory({...deps,dims:async()=>[1,1]}).prepareAtlasRestore(small,false,phrase,'restored'),/Image dimensions do not match backup/);
 a.match(x.backupPanel(),/Restore the profile FIRST/i);
});
test('browser storage and transfer factories are loaded before the controller',()=>{
 const html=read('index.html'),at=html.indexOf('src="v5-atlas-ui.js"'),ctx=vm.createContext({});
 for(const [file,name,factory,deps] of [['v5-atlas-local-storage.js','V5AtlasLocalStorage',storageFactory,{A,getIndexedDB:()=>{},isCurrent:()=>true}],['v5-atlas-transfer.js','V5AtlasTransfer',transferFactory,{A,T}]]){
  const pos=html.indexOf('src="'+file+'"');a.ok(pos>=0&&pos<at,file);
  const b=vm.runInContext(read(file)+'\n'+name+';',ctx)(deps);
  a.deepEqual(Array.from(Object.keys(b)),Object.keys(factory(deps)));
 }
});
