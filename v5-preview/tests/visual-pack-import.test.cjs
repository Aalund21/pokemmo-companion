const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js');
const routes=[{id:'kanto:cave',region:'Kanto',name:'Cave',visualMapEvidence:{file:'Cave.pdf',panelDetails:[{label:'1F',pdfPage:1,imageObject:4,width:32,height:16},{label:'1F variant',pdfPage:1,imageObject:5,width:32,height:16}]}}];
const panel=(object,image,label='1F')=>({region:'Kanto',area:'Cave',file:'Cave.pdf',page:1,object,label,width:32,height:16,image,sha256:'a'.repeat(64)});
const pack={schemaVersion:1,panels:[panel(4,'Kanto/Cave/4.png'),panel(5,'Kanto/Cave/5.png','variant'),panel(9,'Kanto/Cave/9.png')]};
test('batch matches exact source objects, preserves canonical labels and reports missing panels',()=>{const r=A.visualPackPlan(routes,[],pack,'trainer');assert.deepEqual(r.map(x=>x.status),['Ready','Ready','No exact reviewed reference']);let n=0;const records=A.visualPackRecords(routes,[],pack,'trainer',r.slice(0,2).map(x=>x.ref.key),()=>String(++n),true);assert.equal(records[1].map.floor,'1F variant');assert.equal(records[0].map.tileGrid,undefined);assert.equal(A.visualPackPlan(routes,records.map(x=>x.map),pack,'trainer')[0].status,'Already imported');assert.throws(()=>A.visualPackRecords(routes,records.map(x=>x.map),pack,'trainer',[r[0].ref.key],()=> 'new',true));assert.throws(()=>A.visualPackRecords(routes,[],pack,'trainer',[r[0].ref.key],()=> 'new',false))});
test('unsafe paths, duplicate objects or image paths and invalid dimensions rejected',()=>{for(const p of [{...pack.panels[0],image:'../bad.png'},{...pack.panels[0],image:'/bad.png'},{...pack.panels[0],sha256:'bad'},{...pack.panels[0],width:0}])assert.throws(()=>A.visualPackManifest({schemaVersion:1,panels:[p]}));assert.throws(()=>A.visualPackManifest({schemaVersion:1,panels:[pack.panels[0],{...pack.panels[0],image:'other.png'}]}));assert.throws(()=>A.visualPackManifest({schemaVersion:1,panels:[pack.panels[0],{...pack.panels[1],image:pack.panels[0].image}]}))});
test('capacity is enforced without mutating existing maps',()=>{const m=Array.from({length:A.atlasLimits.maps-1},(_,i)=>({id:'m'+i,owner:'trainer'})),before=JSON.stringify(m),r=A.visualPackPlan(routes,m,pack,'trainer');assert.throws(()=>A.visualPackRecords(routes,m,pack,'trainer',r.slice(0,2).map(x=>x.ref.key),()=>Math.random().toString(),true));assert.equal(JSON.stringify(m),before)});

const {createHash}=require('node:crypto'),{deflateRawSync}=require('node:zlib');
const sha=b=>createHash('sha256').update(b).digest('hex');
const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c&1)?(c>>>1)^0xedb88320:c>>>1}return (c^0xffffffff)>>>0};
function archive(entries,compressed=false){
 const chunks=[],directory=[];let offset=0;
 for(const [name,value] of entries){
  const n=Buffer.from(name),raw=Buffer.from(value),data=compressed?deflateRawSync(raw):raw,method=compressed?8:0,check=crc(raw),h=Buffer.alloc(30),c=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(method,8);h.writeUInt32LE(check,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26);
  c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(method,10);c.writeUInt32LE(check,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);
  chunks.push(h,n,data);directory.push(c,n);offset+=h.length+n.length+data.length;
 }
 const cd=Buffer.concat(directory),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...chunks,cd,end]);
}
function archiveFixture(){
 // Header-only synthetic PNG: tests archive validation, not browser image decoding.
 const img=Buffer.alloc(33);img.writeUInt32BE(0x89504e47,0);img.writeUInt32BE(0x0d0a1a0a,4);img.writeUInt32BE(13,8);img.writeUInt32BE(0x49484452,12);img.writeUInt32BE(32,16);img.writeUInt32BE(16,20);
 const p={...pack.panels[0],sha256:sha(img)},manifest={schemaVersion:1,panels:[p]};
 return {img,p,manifest,entries:[['manifest.json',Buffer.from(JSON.stringify(manifest))],[p.image,img],['README.txt','Private fixture']]};
}
test('stored ZIP reader verifies CRC, SHA-256, manifest and PNG dimensions',async()=>{const f=archiveFixture(),result=await A.readVisualPack(archive(f.entries),sha);assert.equal(result.manifest.panels.length,1);assert.equal(sha(result.images.get(f.p.image)),f.p.sha256);assert.equal(result.images.size,1)});
test('archive rejects changed hash, wrong dimensions, duplicate names, unexpected and unsafe paths',async()=>{const f=archiveFixture(),bad={...f.manifest,panels:[{...f.p,sha256:'b'.repeat(64)}]},wrong={...f.manifest,panels:[{...f.p,width:31}]};for(const m of [bad,wrong])await assert.rejects(A.readVisualPack(archive([['manifest.json',JSON.stringify(m)],[f.p.image,f.img]]),sha));for(const entries of [[...f.entries,[f.p.image,f.img]],[...f.entries,['extra.png',f.img]],[...f.entries,['../bad.png',f.img]],f.entries.slice(0,1)])await assert.rejects(A.readVisualPack(archive(entries),sha));const corrupt=archive(f.entries);corrupt[30+'manifest.json'.length]^=1;await assert.rejects(A.readVisualPack(corrupt,sha),/integrity/i)});
test('deflated ZIP reader handles compressed entries when raw deflate is supported',async t=>{try{new DecompressionStream('deflate-raw')}catch{return t.skip('Runtime lacks raw deflate stream support')}const f=archiveFixture(),r=await A.readVisualPack(archive(f.entries,true),sha);assert.equal(sha(r.images.get(f.p.image)),f.p.sha256)});
