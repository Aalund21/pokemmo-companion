const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../tools/content-coverage.cjs');

test('inventory keeps listed rows and unknown values separate',()=>{
 const row={id:'kanto:fixture',region:'Kanto',name:'Fixture',map:{status:'external-reference-only',coordinates:null},
 items:[{requires:null},{requires:[],identityUnknown:true}],trainers:[{team:[{species:null},{species:'Pikachu',moves:['Growl']}],teamVariants:[{starter:'Charmander'}],rematchStages:[{team:[{species:null}]}]},{}],
 connections:[{requires:[]},{requires:null},{}],encounterSectors:[{rowCount:99}],npcs:[]};
 const x=C.inventory([row]),a=x.areas[0];
 assert.deepEqual(a.areaId,row.id);
 assert.equal(a.itemCheckpoints,2);assert.equal(a.itemCheckpointsWithUnknownRequirements,1);assert.equal(a.itemCheckpointsWithIdentityFlag,1);
 assert.equal(a.trainerCheckpoints,2);assert.equal(a.trainerCheckpointsWithoutListedBaseTeam,1);assert.equal(a.listedBaseTeamSlots,2);
 assert.equal(a.listedBaseSlotsWithUnknownSpecies,1);assert.equal(a.listedBaseSlotsWithNoMoveList,1);
 assert.equal(a.listedRematchSlotsWithUnknownSpecies,1);assert.equal(a.trainerCheckpointsWithStarterVariantRows,1);
 assert.equal(a.unknownConnectionRequirements,2);assert.equal(a.encounterSectorSummaries,1);
 assert.equal(a.areasWithoutCommittedNonbattleNpcRows,1);assert.equal(a.areasWithoutEncodedMapCoordinates,1);
 assert.match(x.completeness,/not measured/);
});

test('canonical inventory separates same names and rejects duplicate IDs',()=>{
 const rs=[{id:'kanto:route-1',name:'Route 1',region:'Kanto'},{id:'unova:route-1',name:'Route 1',region:'Unova'}];
 const a=C.inventory(rs),b=C.inventory(rs.slice().reverse());
 assert.deepEqual(a,b);assert.equal(a.totals.areas,2);
 assert.throws(()=>C.inventory([rs[0],rs[0]]),/duplicate canonical area/);
});

test('checkout audit totals reconcile against the standalone public route bundle',()=>{
 const raw=C.committedRows(),r=C.inventory(raw);
 assert.deepEqual(Object.keys(r.regions),['Hoenn','Johto','Kanto','Sinnoh','Unova']);
 assert.equal(r.totals.areas,raw.length);
 for(const key of ['itemCheckpoints','trainerCheckpoints','namedConnections','encounterSectorSummaries']){
  assert.equal(r.totals[key],Object.values(r.regions).reduce((n,q)=>n+q[key],0));
 }
 assert.equal(r.totals.namedConnections,raw.reduce((n,q)=>n+q.connections.length,0));
 assert.match(r.catalogScope,/not read or counted/);
});
