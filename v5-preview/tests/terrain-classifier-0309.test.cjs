const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-recognition.js'),T=require('../v5-tile-path.js');
const crop=[0,0,1,1],sig=v=>Array(432).fill(v),ex=(id,mapId,label,v)=>({id,mapId,label,crop,signature:sig(v)});
test('compiled classifier preserves exact previous scores, tie ordering and abstention',()=>{
 const templates=[ex('a','a','walk',20),ex('b','a','walk',30),ex('c','b','grass',100),ex('d','b','blocked',105)],c=R.terrainClassifier(templates,crop);
 for(const v of [20,21,30,70,100,105,230,20,100])assert.deepEqual(c.classifyTile(sig(v)),R.classify(sig(v),templates,crop,.06,.025));
 assert.equal(c.stats.queries,9);assert.equal(c.stats.reused,2);assert.equal(c.stats.comparisons,28);
});
test('400 repeated unknown tile descriptors reuse comparisons without changing cells',()=>{
 const g=T.create(20,20),templates=[ex('a','a','walk',20),ex('b','a','grass',100)],before=JSON.stringify(g);
 const r=R.scanRegionalTerrain(g,()=>sig(20),{left:0,top:0,right:19,bottom:19},templates);
 assert.equal(r.counts.candidate,400);assert.equal(r.classificationStats.comparisons,2);assert.equal(r.classificationStats.reused,399);assert.equal(JSON.stringify(g),before);
});
test('conflicting near-identical classes are flagged and pooled evidence vetoes independent votes',()=>{
 const templates=[ex('a','a','walk',20),ex('b','a','grass',100),ex('c','b','walk',20),ex('d','b','grass',100),ex('e','c','blocked',20)],g=T.create(1,1),rect={left:0,top:0,right:0,bottom:0};
 assert.equal(R.terrainExampleConflicts(templates).length,2);
 assert.equal(R.scanIndependentTerrain(g,()=>sig(20),rect,templates.slice(0,4),{targetMapId:'target'}).counts.candidate,1);
 const r=R.scanIndependentTerrain(g,()=>sig(20),rect,templates,{targetMapId:'target'});assert.equal(r.counts.ambiguous,1);assert.equal(r.candidates.length,0);
});
