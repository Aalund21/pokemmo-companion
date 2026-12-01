const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-optimizer.js'),S=require('../v5-supply.js');
const ref=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],mon=(id,g,iv=[31,31,0,0,0,0])=>({object_id:id,species_id:1,species_name:'Target',form_id:0,gender:g,iv,nature_name:'Hardy',location:'pc'});
const leaf=(id,g,kind='owned')=>({kind,id,name:'Target',speciesId:1,gender:g,ivs:[31,31,0,0,0,0],nature:'Hardy',price:kind==='market'?5:0});
const node=(a,b,gender=null)=>({kind:'breed',species:'Target',speciesId:1,gender,guaranteed:[0,1],nature:null,items:[0,1],genderFee:0,itemCost:20,cost:20,parents:[a,b]});
const project=(id,a,b,steps=1)=>A.savePlan({tree:node(a,b),cost:20,steps},{id,targetId:1,targetName:'Target',at:1000});
const items=[{id:1,name:'Power Weight'},{id:2,name:'Power Bracer'}];
test('only explicit reservations exclude outstanding owned and market parents',()=>{
 const p=project('p',leaf('a',0),leaf('m',1,'market')),q=project('q',leaf('a',0),leaf('b',1)),records=[mon('a',0),mon('b',1)],listings=[{id:'m'}];
 assert.equal(A.availableParents(records,listings,[p,q]).records.length,2);
 const active=A.reserveProject(p,true,[p,q]);const pool=A.availableParents(records,listings,[active,q]);
 assert.deepEqual(pool.records.map(x=>x.object_id),['b']);assert.equal(pool.reserved,1);assert.equal(pool.reservedListings,1);assert.equal(pool.excluded,0);
 assert.throws(()=>A.reserveProject(q,true,[active,q]),/reserved or consumed/);
 assert.equal(A.availableParents(records,listings,[A.reserveProject(active,false,[active,q]),q]).records.length,2);
 assert.equal(p.reservationV5,undefined);
});
test('confirmed intermediate offspring replaces used leaves in reservation; final offspring is released',()=>{
 const p=project('p',node(leaf('a',0),leaf('b',1),0),leaf('c',1),2),active=A.reserveProject(p,true,[p]),child=mon('child',0),final=mon('final',1);
 const q=A.recordStep(active,{stepId:'root.0',offspringId:'child',cash:20,at:2000,confirmed:true},{records:[child],reference:ref,projects:[active],now:4000});
 assert.deepEqual(A.projectClaims(q).map(x=>x.id).sort(),['c','child']);assert.equal(A.projectClaims(q).find(x=>x.id==='child').intermediate,true);
 const pool=A.availableParents([mon('a',0),mon('b',1),mon('c',1),child],[],[q]);assert.equal(pool.records.length,0);assert.equal(pool.excluded,2);assert.equal(pool.reserved,2);
 const done=A.recordStep(q,{stepId:'root',offspringId:'final',cash:20,at:3000,confirmed:true},{records:[final],reference:ref,projects:[q],now:4000});
 assert.equal(A.projectClaims(done).length,0);assert.deepEqual(A.availableParents([final],[],[done]).records,[final]);
 assert.deepEqual(A.projectClaims(A.undoStep(q,'root.0')).map(x=>x.id).sort(),['a','b','c']);
});
test('same market listing cannot be recorded twice even with different actual parent IDs',()=>{
 const p=project('p',leaf('a',0),leaf('m',1,'market')),q=project('q',leaf('b',0),leaf('m',1,'market'));
 const input={stepId:'root',cash:20,at:2000,confirmed:true},ctx={reference:ref,now:4000};
 const done=A.recordStep(p,{...input,offspringId:'child',marketIds:['','actual1']},{...ctx,records:[mon('child',0)]});
 assert.throws(()=>A.recordStep(q,{...input,offspringId:'other',marketIds:['','actual2']},{...ctx,records:[mon('other',1)],projects:[done]}),/listing already recorded/);
 assert.equal(A.reviewPlan(q,{records:[],projects:[p]}).shared,1);
 const active=A.reserveProject(p,true);assert.throws(()=>A.recordStep(q,{...input,offspringId:'other',marketIds:['','actual2']},{...ctx,records:[mon('other',1)],projects:[active]}),/reserved by another/);
});
test('supply requests prioritize explicit active projects and never double count alternatives',()=>{
 const p=project('p',leaf('a',0),leaf('b',1)),q=project('q',leaf('a',0),leaf('c',1)),r=project('r',leaf('d',0),leaf('e',1)),active=A.reserveProject(q,true,[p,q,r]),ps=[p,active,r];
 const req=ps.reduce((list,p)=>S.syncBreedingRequest(list,p,items,{enable:true,at:1000}),[]);
 const x=S.liveBreedingRequests(req,ps,items,p=>A.reservationReview(p,ps));
 assert.deepEqual(x.requests.map(y=>y.source),['breeding-project:q','breeding-project:r']);assert.equal(x.warnings.length,1);assert.equal(S.shopping([],x.requests,items).rows.find(y=>y.id===1).required,2);
 const alt=[p,q,r],y=S.liveBreedingRequests(req,alt,items,p=>A.reservationReview(p,alt));assert.deepEqual(y.requests.map(z=>z.source),['breeding-project:p','breeding-project:r']);assert.equal(req.length,3);
});
test('live project supply recalculates after recorded step even if saved request is stale',()=>{
 const p=project('p',leaf('a',0),leaf('b',1)),req=S.syncBreedingRequest([],p,items,{enable:true,at:1000});
 const done=A.recordStep(p,{stepId:'root',offspringId:'child',cash:20,at:2000,confirmed:true},{reference:ref,records:[mon('child',0)],now:4000});
 const x=S.liveBreedingRequests(req,[done],items,p=>A.reservationReview(p,[done]));assert.deepEqual(x.requests[0].needs,[]);assert.equal(req[0].needs.length,2);
});

test('a matching base offspring stays reserved until the requested evolution is recorded',()=>{
 const reference=[{...ref[0],evolutions:[{id:2,type:'LEVEL',val:20}]},{...ref[0],id:2,name:'Evolved'}],p={...project('p',leaf('a',0),leaf('b',1)),targetId:2,targetName:'Evolved'},active=A.reserveProject(p,true);
 const q=A.recordStep(active,{stepId:'root',offspringId:'child',cash:20,at:2000,confirmed:true},{reference,records:[mon('child',0)],now:4000});
 assert.deepEqual(A.projectClaims(q).map(x=>[x.id,x.stepId]),[['child','evolution']]);assert.equal(A.availableParents([mon('child',0)],[],[q]).reserved,1);
 const selected=A.selectEvolution(q,A.evolutionKey(A.evolutionRoutes(q,reference).paths[0]),reference);
 const done=A.recordEvolution(selected,{at:3000,cash:0,confirmed:true},{reference,records:[{...mon('child',0),species_id:2}],now:4000});
 assert.equal(A.projectClaims(done).length,0);assert.equal(A.projectClaims(A.undoEvolution(done)).length,1);
});
