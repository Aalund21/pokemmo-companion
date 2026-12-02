const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-hits.js'),T=require('../v5-team-tools.js');
const row={recording:{recordingRef:'clip',gameVersion:'build',before:1,after:5},context:{battleActivity:'story',gameVersion:'build',field:{format:'singles'},action:{id:1,name:'Hit',hits:3,result:'hit'}},values:{width:100,before:100,after:40,tolerance:2,beforeFull:true,isolated:true,maxHP:200}};
const input={confirmed:true,note:'Reviewed every hit',points:[{seconds:2,fill:80,tolerance:2},{seconds:3,fill:60,tolerance:2}]};
test('multi-hit endpoints share uncertainty; total is not a sum of independent ranges',()=>{
 const q=A.reconstruct(row,input,T);assert.equal(q.hits.length,3);assert.deepEqual(q.hits[0].lossPercent,{min:18,max:22});assert.deepEqual(q.hits[1].lossPercent,{min:16,max:24});assert.deepEqual(q.total.lossPercent,{min:58,max:62});assert.deepEqual(q.total.approxHP,{min:116,max:124});assert.equal(q.total.faintCensored,false);assert.equal(row.values.after,40);
 const faint=A.reconstruct({...row,values:{...row.values,after:0,afterFainted:true}},input,T);assert.equal(faint.hits[2].faintCensored,true);assert.equal(faint.total.faintCensored,true);
 const unknown=A.reconstruct({...row,values:{...row.values,maxHP:null}},input,T);assert.equal(unknown.total.approxHP,null);
});
test('rejects impossible increases, wrong hit counts, intermediate faint and unordered frames',()=>{
 const run=points=>A.reconstruct(row,{...input,points},T);
 assert.throws(()=>run([{seconds:2,fill:40,tolerance:1},{seconds:3,fill:60,tolerance:1}]));assert.throws(()=>run([{seconds:2,fill:80,tolerance:2}]));assert.throws(()=>run([{seconds:2,fill:80,tolerance:2},{seconds:2,fill:60,tolerance:2}]));assert.throws(()=>run([{seconds:2,fill:0,tolerance:2},{seconds:3,fill:60,tolerance:2}]));
 assert.throws(()=>A.reconstruct(row,{...input,confirmed:false},T));assert.throws(()=>A.reconstruct({...row,values:{...row.values,isolated:false}},input,T));
 const q=run([{seconds:2,fill:60,tolerance:3},{seconds:3,fill:62,tolerance:3}]);assert.equal(q.hits[1].unresolved,true);assert.equal(q.hits[1].lossPercent.min,0);
});

test('multi-hit review excludes non-story and unclassified activities',()=>{for(const activity of ['wild','pvp','repeat',undefined])assert.throws(()=>A.reconstruct({...row,context:{...row.context,battleActivity:activity}},input,T))});
