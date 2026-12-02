const test=require('node:test');const api=require('../v5-optimizer.js');
function tests(api){let ref=[{id:1,name:'Synthetic',egg_groups:['field'],gender_ratio:127,evolutions:[]}];let p=(id,gender,iv,extra={})=>({object_id:id,species_id:1,species_name:'Synthetic',form_id:0,gender,iv,nature_name:'Hardy',location:'pc',...extra});let records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0]),p('c',0,[0,31,0,0,0,0]),p('d',1,[0,0,31,0,0,0])];let f={records,reference:ref,targetId:1,wanted:[0,1,2],costs:{brace:10,stone:5,gender:2,parent:1}};let r=api.optimize(f);if(!r.rows.length||r.rows[0].steps!==3||r.rows[0].cost!==68||new Set(r.rows[0].usedIds).size!==4)throw Error('Two generation test failed: '+JSON.stringify(r.rows[0]));if(api.optimize({...f,protectedIds:['a']}).rows.length)throw Error('Protected parent used');if(api.optimize({...f,records:records.slice(0,3)}).rows.length)throw Error('Missing parent should not generate solution');if(api.optimize({...f,records:records.map(x=>({...x,location:'party'}))}).rows.length)throw Error('Party used');if(api.optimize({...f,wanted:[0,1],nature:'Hardy'}).rows.length===0)throw Error('Nature inheritance test failed');return 5}
test('bounded two-generation breeding search',()=>tests(api));

function more(api){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const ref=[{id:1,name:'Target',egg_groups:['field'],gender_ratio:127,evolutions:[]},{id:132,name:'Ditto',egg_groups:['ditto'],gender_ratio:255,evolutions:[]}];
 const p=(id,s,g,iv,extra={})=>({object_id:id,species_id:s,species_name:s===132?'Ditto':'Target',form_id:0,gender:g,iv,nature_name:'Hardy',location:'pc',...extra});
 const records=[p('target',1,0,[31,0,0,0,0,0]),p('ditto',132,-1,[0,31,0,0,0,0])],base={records,reference:ref,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1,finalGender:7}};
 let r=api.optimize(base);assert(r.rows[0]?.cost===22,'Ditto direct pairing');assert(r.rows[0].resources.braces===2,'Brace count');assert(r.rows[0].resources.parents===2,'Parent count');assert(r.rows[0].resources.genderFees===0,'Any gender fee');assert(r.rows[0].tree.gender===null,'Any gender');r=api.optimize({...base,finalGender:1});assert(r.rows[0]?.cost===29,'Selected final fee');assert(r.rows[0].tree.gender===1,'Selected final gender');assert(r.rows[0].resources.genderFees===7,'Fee breakdown');assert(api.optimize({...base,protectedIds:['ditto']}).rows.length===0,'Protected Ditto excluded');
 let own=p('owned',1,1,[31,31,0,0,0,0],{location:'party'});r=api.optimize({...base,records:[...records,own],finalGender:1});assert(r.existing.length===1&&r.existing[0].id==='owned','Already owned protected match');assert(r.rows.every(x=>!x.usedIds.includes('owned')),'Party never consumed');assert(api.optimize({...base,records:[...records,own],finalGender:0}).existing.length===0,'Wrong gender not matched');
 let failed=false;try{api.optimize({...base,finalGender:2})}catch{failed=true}assert(failed,'Invalid gender rejected');
}
test('Ditto support, final gender and existing matches',()=>more(api));

test('three-generation search can produce a guaranteed four-IV child from single-IV parents',()=>{const ref=[{id:1,name:'Target',egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(i,gender,stat)=>({object_id:String(i),species_id:1,species_name:'Target',form_id:0,gender,iv:Array.from({length:6},(_,j)=>stat===j?31:0),nature_name:'Hardy',location:'pc'}),records=[p(1,0,0),p(2,1,1),p(3,0,1),p(4,1,2),p(5,0,1),p(6,1,2),p(7,0,2),p(8,1,3)],base={records,reference:ref,targetId:1,wanted:[0,1,2,3],costs:{brace:10,stone:5,gender:2,parent:1}};const two=api.optimize(base);if(two.rows.length)throw Error('Unexpected two-gen result');const three=api.optimize({...base,generations:3});if(!three.rows.length||three.rows.some(x=>new Set(x.usedIds).size!==x.resources.parents||x.resources.parents>8))throw Error('No valid larger plan');});

test('reviewed market parents cost actual asking price, remain separate from owned and cannot repeat',()=>{const reference=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],records=[{object_id:'a',species_id:1,species_name:'Target',form_id:0,gender:0,iv:[31,0,0,0,0,0],nature_name:'Hardy',location:'pc'}],listing={id:'b',speciesId:1,gender:1,iv:'0/31/0/0/0/0',nature:'Hardy',price:30,confirmed:true},base={reference,records,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1},listings:[listing],generations:4};let r=api.optimize(base);if(r.rows[0]?.cost!==51||r.rows[0].resources.purchaseCost!==30||r.rows[0].resources.purchased!==1||r.rows[0].ownedIds.join()!=='a'||r.rows[0].listingIds.join()!=='b'||r.existing.length)throw Error('Market cost mismatch');let rejected=false;try{api.optimize({...base,listings:[listing,listing]})}catch{rejected=true}if(!rejected)throw Error('Duplicate market parent allowed')});

test('budget, candidate diversity and direct purchase comparison',()=>{const reference=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(id,g,iv)=>({object_id:id,species_id:1,species_name:'Target',form_id:0,gender:g,iv,nature_name:'Hardy',location:'pc'}),records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0])],listings=[{id:'ready',speciesId:1,gender:1,iv:[31,31,0,0,0,0],nature:'Hardy',price:15,confirmed:true}],base={reference,records,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1},generations:5,listings,budget:15};const r=api.optimize(base);if(r.direct.length!==1||r.rows.some(x=>x.cost>15)||r.generations!==5)throw Error('Budget or direct purchase failure');const no=api.optimize({...base,budget:0});if(no.direct.length||no.rows.length)throw Error('Over-budget solution');const rr=api.optimize({...base,budget:100,listings:[],selection:'ranked'});if(!rr.rows.length||rr.rows[0].cost!==22)throw Error('Earlier solution lost');});

test('saved breeding plans preserve parent identity and flag missing, protected, changed and shared parents',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Target',form_id:0,gender,iv,nature_name:'Hardy',location:'pc'}),records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0])],r=api.optimize({reference,records,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1}}).rows[0],save=id=>api.savePlan(r,{id,targetId:1,targetName:'Target',at:1000});
 const project=save('p'),other=save('q');assert.equal(api.reviewPlan(project,{records}).needsReview,0);assert.equal(api.reviewPlan(project).needsReview,2);
 assert.equal(api.reviewPlan(project,{records:records.slice(0,1)}).rows.find(x=>x.id==='b').status,'Missing from snapshot');
 assert.equal(api.reviewPlan(project,{records,protectedIds:['a']}).rows.find(x=>x.id==='a').status,'Protected — do not consume');
 assert.equal(api.reviewPlan(project,{records:[{...records[0],iv:[30,0,0,0,0,0]},records[1]]}).rows.find(x=>x.id==='a').status,'Parent details changed');
 assert.equal(api.reviewPlan(project,{records,projects:[project,other]}).shared,2);
 assert.notEqual(project.tree,r.tree);assert.equal(project.steps,1);
 const market=api.optimize({reference,records:records.slice(0,1),targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1},listings:[{id:'m',speciesId:1,gender:1,iv:[0,31,0,0,0,0],nature:'Hardy',price:30,confirmed:true}]}).rows[0],m=api.savePlan(market,{id:'m',targetId:1,targetName:'Target',at:1000});
 assert.equal(api.reviewPlan(m,{records}).rows.find(x=>x.kind==='market').status,'Listing missing from reviewed records');
 assert.equal(api.reviewPlan(m,{records,listings:[{id:'m',speciesId:1,gender:1,iv:[0,31,0,0,0,0],nature:'Hardy',price:30,confirmed:true}]}).rows.find(x=>x.kind==='market').status,'Reviewed listing — recheck availability');
 assert.throws(()=>api.savePlan({...r,tree:{...r.tree,parents:[r.tree.parents[0],r.tree.parents[0]]}},{id:'bad',targetId:1,targetName:'Target'}),/more than once/);
});

test('actual breeding progress validates prerequisite steps, unique offspring, cash and predicted IVs',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Target',form_id:0,gender,iv,nature_name:'Hardy',location:'pc'}),records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0]),p('c',0,[0,31,0,0,0,0]),p('d',1,[0,0,31,0,0,0])],r=api.optimize({reference,records,targetId:1,wanted:[0,1,2],costs:{brace:10,stone:5,gender:2,parent:1}}).rows[0],project=api.savePlan(r,{id:'project',targetId:1,targetName:'Target',at:1000});
 const rows=api.projectSteps(project);assert.equal(rows.length,3);assert.equal(rows.at(-1).id,'root');
 const ctx={reference,records:[],now:10000},input={stepId:'root',confirmed:true,cash:10,at:2000,offspringId:'x'};
 assert.throws(()=>api.recordStep(project,input,ctx),/prerequisites/);
 let q=project;
 for(const [i,s] of rows.entries()){
 const child=p('child'+i,s.node.gender??0,Array.from({length:6},(_,j)=>s.node.guaranteed.includes(j)?31:0));
 q=api.recordStep(q,{...input,stepId:s.id,offspringId:child.object_id,at:2000+i*1000,cash:12},{...ctx,records:[child]});
 }
 assert.equal(api.stepProgress(q).complete,true);assert.equal(api.stepProgress(q).actualCash,36);
 assert.equal(api.stepProgress(project).completed,0);assert.equal(api.reviewPlan(q,{records:[]}).needsReview,0);
 assert.throws(()=>api.undoStep(q,rows[0].id),/dependent/);
 assert.equal(api.stepProgress(api.undoStep(q,'root')).completed,2);
 const s=rows[0],wrong=p('wrong',s.node.gender??0,[0,0,0,0,0,0]),z=api.recordStep(project,{...input,stepId:s.id,offspringId:'wrong'},{...ctx,records:[wrong]});
 assert.equal(api.stepProgress(z).matched,0);assert.equal(api.stepProgress(z).rows.at(-1).ready,false);
 assert.throws(()=>api.recordStep(project,{...input,stepId:s.id,offspringId:'wrong',cash:-1},{...ctx,records:[wrong]}));
 assert.throws(()=>api.recordStep(project,{...input,stepId:s.id,offspringId:'wrong'},{...ctx,records:[wrong],projects:[{...z,id:'other'}]}),/already recorded/);
});

test('confirmed consumption filters stale inventory and market candidates without changing original data',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Target',form_id:0,gender,iv,nature_name:'Hardy',location:'pc'}),records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0])],listings=[{id:'m',speciesId:1,gender:1,iv:[0,31,0,0,0,0],nature:'Hardy',price:5,confirmed:true}],base={reference,records:records.slice(0,1),listings,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1}},row=api.optimize(base).rows[0],project=api.savePlan(row,{id:'p',targetId:1,targetName:'Target',at:1000});
 const child=p('child',0,[31,31,0,0,0,0]),q=api.recordStep(project,{stepId:'root',offspringId:'child',confirmed:true,at:2000,cash:30,marketIds:row.tree.parents.map(x=>x.kind==='market'?'b':'')},{reference,records:[child],now:3000});
 const pool=api.availableParents([...records,child],listings,[q]);
 assert.deepEqual(pool.records.map(x=>x.object_id),['child']);assert.equal(pool.excluded,2);assert.equal(pool.excludedListings,1);assert.equal(records.length,2);assert.equal(listings.length,1);
 assert.equal(api.reviewPlan(q,{records,listings}).needsReview,0);
 const other=api.savePlan(api.optimize({...base,records,listings:[]}).rows[0],{id:'other',targetId:1,targetName:'Target',at:1000});
 assert.equal(api.reviewPlan(other,{records,projects:[q]}).rows[0].status,'Consumed in another project — do not reuse');
 assert.equal(api.availableParents(records,listings,[api.undoStep(q,'root')]).records.length,2);
 assert.throws(()=>api.undoStep(q,'root',[{id:'other',completedSteps:[{parentIds:['child','x']}]}]),/dependent/);
});

test('breeding evolution routes follow directed export edges and respect required gender',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Base',gender_ratio:127,evolutions:[{id:2,type:'LEVEL_MALE',val:20},{id:2,type:'LEVEL_MALE',val:20},{id:3,type:'ITEM',val:9}]},{id:2,name:'Middle',evolutions:[{id:4,type:'TRADE_WITH_ITEM',val:10}]},{id:3,name:'Other',evolutions:[{id:4,type:'LEVEL_FEMALE',val:25},{id:1,type:'UNKNOWN'}]},{id:4,name:'Target',evolutions:[]}],project={targetId:4,tree:{kind:'breed',species:'Base',speciesId:1,gender:null}};
 const r=api.evolutionRoutes(project,reference);assert.equal(r.paths.length,2);assert.deepEqual(r.paths.map(p=>p.genders),[[0],[1]]);
 assert.deepEqual(r.paths[0].steps.map(s=>[s.from,s.to,s.record.type]),[[1,2,'LEVEL_MALE'],[2,4,'TRADE_WITH_ITEM']]);
 assert.equal(api.evolutionRoutes({...project,tree:{...project.tree,gender:1}},reference).paths.length,1);
 assert.equal(api.evolutionRoutes({...project,targetId:1},reference).status,'No evolution needed');
 assert.equal(api.evolutionRoutes({...project,targetId:99},reference).status,'Unresolved target');
 assert.equal(api.evolutionRoutes({...project,tree:{kind:'breed',species:'Base',gender:0}},reference).paths.length,1);
 assert.equal(api.evolutionRoutes({...project,tree:{...project.tree,speciesId:4},targetId:1},reference).paths.length,0);
});

test('selected evolution route records only the same confirmed offspring at the final target',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Base',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[{id:2,type:'ITEM',val:9}]},{id:2,name:'Target',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],mon=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Base',form_id:0,gender,iv,nature_name:'Hardy',location:'pc'}),parents=[mon('a',0,[31,0,0,0,0,0]),mon('b',1,[0,31,0,0,0,0])],row=api.optimize({reference,records:parents,targetId:2,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:1}}).rows[0],p=api.savePlan(row,{id:'p',targetId:2,targetName:'Target',at:1000}),path=api.evolutionRoutes(p,reference).paths[0],selected=api.selectEvolution(p,api.evolutionKey(path),reference);
 const child=mon('child',0,[31,31,0,0,0,0]),done=api.recordStep(selected,{stepId:'root',offspringId:'child',confirmed:true,cash:22,at:2000},{records:[child],reference,now:5000}),evolved={...child,species_id:2,species_name:'Target'},ctx={reference,records:[evolved],now:5000},input={at:3000,cash:40,confirmed:true};
 assert.throws(()=>api.recordEvolution(selected,input,ctx),/breeding steps/);
 assert.throws(()=>api.recordEvolution(done,input,{...ctx,records:[{...evolved,object_id:'other'}]}),/same offspring/);
 assert.throws(()=>api.recordEvolution(done,input,{...ctx,records:[child]}),/exact target/);
 const final=api.recordEvolution(done,input,ctx);assert.equal(final.evolutionCompletion.cash,40);assert.equal(final.evolutionCompletion.offspringId,'child');
 assert.throws(()=>api.recordEvolution(final,input,ctx),/once/);
 assert.throws(()=>api.undoStep(final,'root'),/evolution record/);
 assert.equal(api.undoEvolution(final).evolutionCompletion,undefined);
 assert.equal(api.selectedEvolution(done,[{...reference[0],evolutions:[]},reference[1]]).path,null);
});

test('project cash estimates separate opportunity cost and actual step spending without guessing legacy values',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Base',obtainable:true,egg_groups:['field'],gender_ratio:127,evolutions:[]}],p=(id,gender,iv)=>({object_id:id,species_id:1,species_name:'Base',form_id:0,gender,iv,nature_name:'Hardy',location:'pc'}),records=[p('a',0,[31,0,0,0,0,0]),p('b',1,[0,31,0,0,0,0])],r=api.optimize({reference,records,targetId:1,wanted:[0,1],costs:{brace:10,stone:5,gender:2,parent:3}}).rows[0],project=api.savePlan(r,{id:'p',targetId:1,targetName:'Base',at:1000});
 let x=api.projectCosts(project);assert.equal(x.originalModeled,26);assert.equal(x.estimatedBreedingCash,20);assert.equal(x.opportunityCost,6);assert.equal(x.remainingBreedingCash,20);assert.equal(x.projectedCash,20);
 const child=p('child',0,[31,31,0,0,0,0]),q=api.recordStep(project,{stepId:'root',offspringId:'child',confirmed:true,cash:25,at:2000},{records:[child],reference,now:3000});
 x=api.projectCosts(q);assert.equal(x.actualCash,25);assert.equal(x.breedingVariance,5);assert.equal(x.remainingBreedingCash,0);assert.equal(x.projectedCash,25);
 const old=JSON.parse(JSON.stringify(project));delete old.tree.itemCost;assert.equal(api.projectCosts(old).estimatedBreedingCash,null);
 const wrong=p('wrong',0,[0,0,0,0,0,0]),bad=api.recordStep(project,{stepId:'root',offspringId:'wrong',confirmed:true,cash:25,at:2000},{records:[wrong],reference,now:3000});assert.equal(api.projectCosts(bad).projectedCash,null);
 const evo={...project,targetId:2,evolutionPath:{steps:[]}};assert.equal(api.projectCosts(evo).projectedCash,null);assert.equal(api.projectCosts(api.setEvolutionEstimate(evo,40)).projectedCash,60);assert.equal(api.projectCosts(api.setEvolutionEstimate(evo,0)).projectedCash,20);
 assert.throws(()=>api.setEvolutionEstimate(project,40),/route first/);
});


test('evolution planning does not assume a gender when the reference lacks a gender ratio',()=>{
 const assert=require('node:assert/strict'),reference=[{id:1,name:'Base',evolutions:[{id:2,type:'LEVEL',val:20}]},{id:2,name:'Target',evolutions:[]}];
 const project={targetId:2,tree:{kind:'breed',species:'Base',speciesId:1,gender:null}};
 assert.equal(api.evolutionRoutes(project,reference).paths.length,0);
});
