const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),L=require('../v5-locations.js');
const loc={region_name:'Unova',location_name:'Route 3',type:'Grass',min_level:5,max_level:6},species=[{id:1,name:'A',obtainable:true,locations:[loc,{...loc,season:'Winter'}]},{id:2,name:'B',obtainable:true,locations:[loc]},{id:3,name:'C',obtainable:false,locations:[loc]}],idx=A.encounterIndex(species),key=[...idx.keys()][0],zone={key,label:'Grass',left:1,top:1,right:2,bottom:2,accessCol:0,accessRow:1,revision:'r1'},map={id:'m',region:'Unova',tileGrid:{cols:4,rows:4,revision:'r1'},encounterZones:[zone,{...zone,label:'Second',left:2,top:2,right:3,bottom:3}]};
test('zone progress deduplicates species and separates unavailable entries from missing obtainable catches',()=>{
 const q=A.zoneDexProgress(map,0,idx,{1:{ot:true}});assert.equal(q.species.length,3);assert.equal(q.caught,1);assert.equal(q.missing,1);assert.equal(q.review,1);assert.equal(q.status,'remaining');assert.equal(q.species.find(x=>x.id===1).rows.length,2);assert.equal(q.species.find(x=>x.id===1).seen,true);
 const d={1:{ot:true},2:{ot:true}};assert.equal(A.zoneDexProgress(map,0,idx,d).status,'review');assert.equal(A.zoneDexVisible(A.zoneDexProgress(map,0,idx,d),'missing'),true);
 const all={...d,3:{ot:true}};assert.equal(A.zoneDexProgress(map,0,idx,all).status,'complete');assert.equal(A.zoneDexVisible(A.zoneDexProgress(map,0,idx,all),'missing'),false);
});
test('zone hit tests retain overlapping zones and access tiles and reject stale or invalid geometry',()=>{
 assert.deepEqual(A.zoneDexAtPoint(map,{x:.6,y:.6},idx).map(x=>x.index),[0,1]);
 assert.deepEqual(A.zoneDexAtPoint(map,{x:.1,y:.4},idx).map(x=>x.index),[0,1]);
 assert.deepEqual(A.zoneDexAtPoint(map,{x:.1,y:.1},idx),[]);
 assert.equal(A.zoneDexProgress({...map,tileGrid:{...map.tileGrid,revision:'r2'}},0,idx),null);
 assert.equal(A.zoneDexProgress({...map,region:'Kanto'},0,idx),null);
 assert.equal(A.zoneDexProgress({...map,encounterZones:[{...zone,right:4}]},0,idx),null);
});
test('floor and readiness filters distinguish unknown floors and unevaluated requirements',()=>{
 const q={pokemon:[],items:[{item:{id:'a',kind:'hidden',floor:'1F'},done:false},{item:{id:'b',kind:'item',floor:'2F'},done:false},{item:{id:'c',kind:'hidden',floor:''},done:false},{item:{id:'d',kind:'hidden',floor:'1F'},done:true}]},readiness={rows:[{item:{id:'a'},status:'met'},{item:{id:'b'},status:'missing'},{item:{id:'d'},status:'done'}]},ids=f=>L.filterAreaCollection(q,{...f,readiness}).items.map(x=>x.item.id);
 assert.deepEqual(ids({itemFloor:'1F',itemStatus:'remaining'}),['a']);assert.deepEqual(ids({itemFloor:'@unknown'}),['c']);assert.deepEqual(ids({itemAccess:'missing'}),['b']);assert.deepEqual(ids({itemAccess:'unevaluated'}),['c']);assert.deepEqual(ids({itemAccess:'met',items:'hidden'}),['a']);
});
