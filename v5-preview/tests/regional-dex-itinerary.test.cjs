const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js'),T=require('../v5-fly-target-links.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const targets=T.makeTargetIndex(rs,(r,n)=>JSON.stringify([r.toLowerCase(),n.toLowerCase()]));
const x=(id,name,areas,region='Kanto',method='grass')=>({id,name,locations:areas.map(area=>({region_name:region,location_name:area,type:method})),hints:[]});
const I=new Map([x(1,'One',['Route 1','Route 2']),x(2,'Two',['Route 1']),x(3,'Three',['Route 2']),x(4,'Four',['Route 1']),x(5,'Five',['Route 2']),x(6,'Six',['Route 1 B2F']),x(7,'Seven',['Route 2'],'Unova'),x(8,'Eight',[]),x(9,'Nine',['Route 1'],'Kanto','gift'),x(10,'Ten',['Route 1'])].map(x=>[x.id,x]));
const completion={rows:new Map([...I.values()].map(x=>[x.id,{status:x.id===4?'ot':x.id===5?'unresolved':'unmarked',obtainable:x.id!==10,entries:x.id===8?[{method:'gift',record:{region:'Kanto',area:'Route 1',location:'NPC'}}]:[]}]))};
const build=(options={})=>D.regionalCompletionItinerary(I,completion,targets,{region:'Kanto',...options});
test('regional grouping assigns each tracked missing species once; excludes OT and unmarked obtainable',()=>{
 const q=build(),ids=q.stops.flatMap(t=>t.assigned.map(s=>s.id));
 a.equal(q.counts.pending,3);a.equal(q.counts.assigned,3);a.equal(q.counts.stops,2);a.equal(new Set(ids).size,3);a.equal(JSON.stringify(ids.sort()),JSON.stringify([1,2,3]));
 a.equal(q.stops[0].area,'Route 1');a.equal(q.stops[0].assigned.find(s=>s.id===1).otherAreas,1);
});
test('conditional acquisitions, unresolved identity and unmatched floors are not direct encounter assignments',()=>{
 const q=build();a.equal(q.review[0].id,5);a.equal(q.unmatched[0].id,6);a.equal(JSON.stringify(q.alternatives.map(x=>x.id)),JSON.stringify([8,9]));a.ok(!q.stops.some(t=>t.assigned.some(s=>s.id===7)));
});
test('return-later exact destination exclusions preserve alternative areas and leave pending totals intact',()=>{
 const key=targets.resolve('Kanto','Route 1').id,q=build({revisits:[{speciesId:1,target:key,reason:'Later'},{speciesId:2,target:key,reason:'After Cut'}]});
 a.equal(q.counts.pending,3);a.equal(q.counts.assigned,2);a.equal(q.stops[0].area,'Route 2');a.equal(q.deferred.length,2);
 a.ok(q.stops[0].assigned.some(s=>s.id===1));a.ok(!q.stops.some(t=>t.assigned.some(s=>s.id===2)));
});
test('saved origin breaks ties only and grouping does not mutate input',()=>{
 const before=JSON.stringify([...completion.rows]),origin=targets.resolve('Kanto','Route 2').id,q=build({origin});
 a.equal(q.stops[0].area,'Route 2');a.equal(q.counts.assigned,3);a.equal(JSON.stringify([...completion.rows]),before);a.equal(build().stops[0].area,'Route 1');
});
