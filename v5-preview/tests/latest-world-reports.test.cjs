const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-latest-world-reports.js');
const report=(kind,id,observedAt,area='Ilex Forest')=>({kind,id:String(1234567890123456)+id,observedAt,title:'Fixture',region:'Johto',area,expiresAt:observedAt+10,rawPayload:'must not persist',messageUrl:'must not persist'});
test('latest report persists through expiry, missing snapshots and older reports, and is replaced per kind',()=>{
 const old=report('alpha','01',20),newer=report('alpha','02',40,'Route 30'),swarm=report('swarm','03',45);
 const first=R.choose([newer,swarm,old],null,60);
 a.deepEqual(Object.keys(first),['alpha','swarm']);a.equal(first.alpha.area,'Route 30');a.equal(first.alpha.expiresAt,50);
 a.equal(first.alpha.messageUrl,undefined);a.equal(first.alpha.rawPayload,undefined);
 a.deepEqual(R.choose([],first,70),first);a.deepEqual(R.choose([old],first,70),first);
 const replacement=R.choose([report('alpha','04',55,'Route 31')],first,70);
 a.equal(replacement.alpha.area,'Route 31');a.equal(replacement.swarm.id,swarm.id);
});
test('future and malformed reports cannot replace a verified latest entry; known rotation sections are kept',()=>{
 const old=report('alpha','01',20);
 const all=R.choose([old,report('alpha','02',80),report('alpha','03',45,''),{...report('rotation','07',50),sections:[{name:'Altering Cave',value:'Water'}]}],null,60);
 a.equal(all.alpha.id,old.id);a.deepEqual(all.rotation.sections,[{name:'Altering Cave',value:'Water',undiscovered:false}]);
 a.equal(all.pheno,undefined);
});
