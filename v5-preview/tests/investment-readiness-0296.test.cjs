const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-planner.js'),T=require('../v5-travel.js');
const spec=(id,name,evolutions=[])=>({id,name,evolutions,types:['WATER'],stats:{hp:80,attack:100,defense:80,sp_attack:60,sp_defense:80,speed:80},moves:[]});
const ref=[spec(1,'Base',[{id:2,type:'LEVEL',val:30}]),spec(2,'Target'),spec(3,'Other',[{id:2,type:'LEVEL_FEMALE',val:25}]),spec(4,'Item base',[{id:2,type:'ITEM',val:12}])];
const candidate=(id,extra={})=>({id,kind:'market',speciesId:2,level:20,gender:0,nature:'Hardy',iv:[20,31,20,10,20,31],ev:[0,0,0,0,0,0],costs:{purchase:100,leveling:20,training:30,evolution:0,moves:50,other:0},...extra});
test('regional readiness leaves missing progress and invalid levels unknown and excludes consumed parents',()=>{
 const records=[{object_id:'a',species_name:'A',level:46,locations:['party','pc']},{object_id:'b',species_name:'B',level:55,location:'pc'},{object_id:'c',species_name:'C',level:99,location:'party'},{object_id:'d',species_name:'D',level:null,location:'party'}],progress={Unova:{badges:7},Kanto:{badges:8},Johto:{badges:8,hoOh:true}};
 const x=T.regionalReadiness(records,progress,{consumed:['c'],reserved:['a']});
 assert.equal(x.total,3);assert.equal(x.consumedExcluded,1);assert.equal(x.summary.find(r=>r.region==='Sinnoh').unknown,3);
 assert.equal(x.summary.find(r=>r.region==='Unova').above,1);assert.equal(x.rows.find(r=>r.id==='a').reserved,true);
 assert.equal(T.regionalReadiness(records,progress,{consumed:['c'],filter:'above',region:'Unova',location:'pc'}).rows[0].id,'b');
 assert.equal(T.regionalReadiness(records,progress,{filter:'reserved',reserved:['a']}).matched,1);
});
test('investment ranking only compares complete costs and eligible final projections',()=>{
 const a=candidate('a',{kind:'owned',costs:{purchase:999,leveling:10,training:20,evolution:0,moves:5,other:0}}),b=candidate('b'),c=candidate('c',{costs:{purchase:1}}),d=candidate('d',{level:51});
 const x=P.investmentCompare(ref,2,50,'Physical attacker',[a,b,c,d]);
 assert.equal(x.lowestEnteredCost,'a');assert.equal(x.rows[0].total,35);assert.equal(x.rows[2].total,null);assert.equal(x.rows[3].stats,null);assert.equal(x.rows[3].state,'Above cap');
 assert.ok(x.rows[0].stats[1]>x.rows[0].levelOnly[1]);assert.equal(a.costs.purchase,999);
});
test('evolution paths enforce level thresholds and gender and require explicit review',()=>{
 const a=candidate('a',{speciesId:1}),b=candidate('b',{speciesId:1,routeConfirmed:true}),c=candidate('c',{speciesId:3,routeConfirmed:true,gender:0}),d=candidate('d',{speciesId:4,routeConfirmed:true});
 let r=P.investmentCompare(ref,2,29,'Auto',[a,b,c,d]);assert.equal(r.rows[1].state,'No listed compatible route within cap');assert.equal(r.rows[2].eligible,false);assert.equal(r.rows[3].eligible,true);
 r=P.investmentCompare(ref,2,50,'Auto',[a,b]);assert.equal(r.rows[0].state,'Evolution route needs review');assert.equal(r.rows[1].eligible,true);
 assert.equal(P.investmentCompare(ref,2,50,'Auto',[candidate('x',{speciesId:3,routeConfirmed:true,gender:1})]).rows[0].eligible,true);
});
test('comparison rejects duplicate IDs and invalid IVs without silently substituting defaults',()=>{
 assert.throws(()=>P.investmentCompare(ref,2,50,'Auto',[candidate('a'),candidate('a')]));
 assert.throws(()=>P.investmentCompare(ref,2,50,'Auto',[candidate('a',{iv:[32,0,0,0,0,0]})]));
});
