const test=require('node:test'),a=require('node:assert/strict'),I=require('../v5-alpha-reference-index');
const rows=[
 {region:'Unova',zone:'Route 8',species:'Fixture A'},
 {region:'Unova',zone:'Route 8',subzone:'Cold Cave',species:'Fixture B'},
 {region:'Unova',zone:'Route 8',subzone:'Unknown Chamber',species:'Fixture C'},
 {region:'Johto',zone:'Mount Méteor',species:'Fixture D'},
 {region:'Kanto',zone:'Route 8',species:'Fixture E',locationConflict:true}
];
const routes=[
 {region:'Unova',name:'Route 8',id:'unova:route-8'},{region:'Kanto',name:'Route 8',id:'kanto:route-8'},
 {region:'Unova',name:'Cold Cave',id:'unova:cold-cave'},{region:'Johto',name:'Mount Meteor',id:'johto:mount-meteor'},
 {region:'Kanto',name:'Unknown Chamber',id:'kanto:unknown-chamber'}
];
test('exact regional identity and subzone policy match legacy Alpha link semantics',()=>{
 const x=I.build(rows,routes);
 a.deepEqual([...x.byArea.keys()],['unova:route-8','unova:cold-cave','johto:mount-meteor']);
 a.equal(x.matched,3);a.equal(x.total,5);a.equal(x.byRecord.get(rows[3]).areaId,'johto:mount-meteor');
 a.deepEqual(x.unresolved.map(z=>z.link.status),['unmatched-area','source-conflict']);
 for(const b of x.byArea.values())for(const z of b){a.equal(z.link.positionVerified,false);a.equal(z.link.navigationVerified,false)}
});
test('duplicates are ambiguous; regenerated indexes see replacements and do not mutate inputs',()=>{
 const before=JSON.stringify([rows,routes]),duplicate=[...routes,{...routes[0]}];
 const a1=I.build(rows,duplicate);a.equal(a1.byRecord.get(rows[0]).status,'ambiguous-area');
 const next=I.build(rows,routes.slice(1));a.equal(next.byRecord.get(rows[0]).status,'unmatched-area');
 a.equal(JSON.stringify([rows,routes]),before);
});
test('large render workload checks each route ID once, not once per historical row',()=>{
 let reads=0;const areas=Array.from({length:348},(_,i)=>({get id(){reads++;return 'kanto:r'+i},name:'Route '+i,region:'Kanto'}));
 const many=Array.from({length:278},(_,i)=>({zone:'Route '+i,region:'Kanto'}));
 const x=I.build(many,areas);a.equal(x.matched,278);a.equal(x.byRecord.size,278);
 a.ok(reads<=696,'at most two ID reads per area, independent of callout count');
});
