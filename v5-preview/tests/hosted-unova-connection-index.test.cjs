'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../unova-local-review.html'),'utf8');
const start=html.indexOf('function createHostedMapIndex('),end=html.indexOf('function renderHostedCatalog(',start);
assert.ok(start>=0&&end>start);
const createIndex=new Function(html.slice(start,end)+';return createHostedMapIndex;')();
const catalog=areas=>({version:'v122',areas});
const view=(zone,matrix,label)=>({zone,matrix,label});
const marker=(name,zone,matrix,type='warp',walkable=true)=>({type,walkable,destination:{name,zone,matrix}});
function original(c,m){
 const d=m?.destination;
 if(!d||!['warp','adjacent'].includes(m.type)||(m.type==='adjacent'&&m.walkable!==true)||typeof d.name!=='string'||!d.name.trim()||!Number.isInteger(d.zone))return null;
 const matches=[];for(const a of c.areas){if(a.name!==d.name)continue;for(const [index,v] of a.views.entries()){if(v.zone===d.zone&&(d.matrix==null||v.matrix===d.matrix))matches.push({area:a,index})}}
 return matches.length===1?matches[0]:null;
}
test('mounted Unova connections preserve previous exact identity and ambiguity rules',()=>{
 const a={name:'Town',views:[view(1,'0','summer'),view(1,'1','winter'),view(2,null,'inside'),view(3,null,'ambiguous A'),view(3,null,'ambiguous B')]};
 const b={name:'Town',views:[view(4,'0','separate row'),view(1,'2','autumn')]};
 const c=catalog([a,b,{name:'Cave',views:[view(1,'0','Cave one')]},{name:'__proto__',views:[view(9,null,'not a prototype')]}]),index=createIndex(c);
 const queries=[undefined,null,{},marker('Town',1),marker('Town',1,'0'),marker('Town',1,'1'),marker('Town',1,'2'),marker('Town',1,0),marker('Town',2),marker('Town',3),marker('Town',4),marker('Cave',1),marker('__proto__',9),marker('town',1),marker('Town ',1),marker('Town','1'),marker('Town',1,'0','boundary'),marker('Town',1,'0','adjacent',false),marker('Town',1,'0','adjacent',true),marker('',1),marker('Town',NaN)];
 for(const m of queries)assert.deepEqual(index.connection(m),original(c,m),JSON.stringify(m));
 assert.deepEqual(index.connection(marker('Town',1,'0')),{area:a,index:0});
 assert.equal(index.connection(marker('Town',1)),null,'matrix omitted is ambiguous');
 assert.equal(index.connection(marker('Town',3)),null,'duplicate same named section rejected');
 assert.deepEqual(index.connection(marker('Town',4)),{area:b,index:0});
 const mut=index.connection(marker('Cave',1));mut.index=99;
 assert.equal(index.connection(marker('Cave',1)).index,0,'returned object cannot corrupt index');
});
test('refresh restoration matches exact matrix, searches all duplicate area rows, and never reuses old release indices',()=>{
 const first={name:'Town',views:[view(7,'0','outdoor'),view(7,null,'same zone indoor')]};
 const snapshot={name:'Town',zone:7,matrix:null};
 const prior=createIndex(catalog([first]));
 assert.equal(prior.connection(marker('Town',7)),null,'ordinary connection is wildcard');
 assert.deepEqual(prior.restore(snapshot),{area:first,index:1});
 const next={name:'Town',views:[view(7,null,'inside moved to index zero'),view(7,'0','outside')]};
 const current=createIndex(catalog([next]));
 assert.deepEqual(current.restore(snapshot),{area:next,index:0});
 assert.deepEqual(prior.restore(snapshot),{area:first,index:1});
 assert.deepEqual(current.restore({name:'Town',zone:7,matrix:'0'}),{area:next,index:1});
 assert.equal(current.restore({name:'Town',zone:7,matrix:0}),null);
 const competing=createIndex(catalog([next,{name:'Town',views:[view(7,null,'duplicate arrival')]}]));
 assert.equal(competing.restore(snapshot),null,'refresh cannot silently choose first area row');
 assert.equal(competing.connection(marker('Town',7)),null);
 assert.equal(createIndex(catalog([{name:'Town',views:[view(7,'0','only outdoor')]}])).restore(snapshot),null);
 assert.equal(current.restore({name:'Town',zone:8,matrix:null}),null);
 for(const s of [null,{}, {name:'Town',zone:'7',matrix:null}])assert.equal(current.restore(s),null);
});
test('large synthetic catalog is indexed once, not rescanned for repeated doorway lookups',()=>{
 let reads=0;
 const areas=Array.from({length:500},(_,i)=>({get name(){reads++;return 'Area '+i},views:Array.from({length:12},(_,j)=>view(j,j%2?'winter':'standard','Section '+j))}));
 const c=catalog(areas);
 const queries=Array.from({length:3000},(_,i)=>marker('Area '+(i%500),i%12,i%2?'winter':'standard'));
 reads=0;const before=queries.map(m=>original(c,m));const oldReads=reads;
 reads=0;const index=createIndex(c),after=queries.map(m=>index.connection(m));const newReads=reads;
 assert.deepEqual(after,before);assert.ok(before.every(Boolean));
 assert.equal(oldReads,500*3000);
 assert.equal(newReads,500,'area names are touched only during initial indexing');
 assert.equal(html.includes('const mapIndex=createHostedMapIndex(catalog),resolveConnection=mapIndex.connection;'),true);
 assert.equal(html.includes('const target=mapIndex.restore(restore.area);'),true);
});
