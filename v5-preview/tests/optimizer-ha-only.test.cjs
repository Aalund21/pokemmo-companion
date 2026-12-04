const test=require('node:test'),assert=require('node:assert/strict'),O=require('../v5-optimizer.js');
const sp=(id,name,g,egg=['field'],evolutions=[])=>({id,name,gender_ratio:g,egg_groups:egg,evolutions,moves:[],obtainable:true});
const reference=[sp(1,'Target',127,['field'],[{id:4,type:'LEVEL',val:20}]),sp(2,'Donor',127),sp(3,'Ditto',255,['ditto']),sp(4,'Evolved target',127)];
const mon=(id,s,g,iv,ha=false,extra={})=>({object_id:id,species_id:s,species_name:reference.find(x=>x.id===s).name,gender:g,iv,form_id:0,location:'pc',nature_name:'Jolly',hidden_ability:ha,...extra});
const a=mon('a',1,1,[31,0,0,0,0,0],true),b=mon('b',2,0,[0,31,0,0,0,0]),args={reference,records:[a,b],targetId:1,wanted:[0,1],requireHA:true,approvedHAIds:['a'],costs:{brace:10000,stone:7500,gender:5000,parent:0},generations:2};
test('independent HA search uses a reviewed same-line female and ordinary shared-group male',()=>{
 const q=O.optimize(args);assert.ok(q.rows.length);const t=q.rows[0].tree;
 assert.equal(t.haRequired,true);assert.equal(t.alphaRequired,undefined);assert.equal(t.parents.find(p=>p.id==='a').haRequired,true);
 assert.equal(t.parents.find(p=>p.id==='b').haRequired,undefined);
 assert.ok(O.optimize({...args,wanted:[]}).rows.length);
});
test('same-line male HA with ordinary female or Ditto; unrelated donor cannot transfer',()=>{
 const male=mon('a',4,0,a.iv,true),female=mon('b',1,1,b.iv);
 assert.ok(O.optimize({...args,records:[male,female]}).rows.length);
 assert.ok(O.optimize({...args,records:[male,mon('b',3,-1,b.iv)]}).rows.length);
 assert.equal(O.optimize({...args,records:[mon('a',2,0,a.iv,true),female]}).rows.length,0);
});
test('unapproved, protected and rare parents remain excluded',()=>{
 for(const patch of [{approvedHAIds:[]},{protectedIds:['a']},{records:[{...a,alpha:true},b]},{records:[{...a,shiny:true},b]},{records:[{...a,location:'party'},b]},{records:[{...a,particles:[1]},b]}])assert.equal(O.optimize({...args,...patch}).rows.length,0);
 assert.equal(O.optimize({...args,requireHA:false}).rows.length,0);
 assert.throws(()=>O.optimize({...args,approvedHAIds:['a','a']}),/distinct/);
 assert.throws(()=>O.optimize({...args,crossFamily:true}),/HA-only/);
 assert.throws(()=>O.optimize({...args,shinyMode:'shiny'}),/Shiny-only/);
});
test('saved HA plan checks actual offspring and protects changed parent snapshot',()=>{
 const plan=O.savePlan(O.optimize(args).rows[0],{id:'p',targetId:1,targetName:'Target',at:100});
 const review=O.reviewPlan(plan,{records:[a,b]});assert.equal(review.needsReview,0);
 assert.equal(O.reviewPlan(plan,{records:[{...a,hidden_ability:false},b]}).needsReview,1);
 assert.equal(O.reviewPlan(plan,{records:[a,b],protectedIds:['a']}).needsReview,1);
 const child=mon('child',1,0,[31,31,0,0,0,0],true),input={stepId:'root',offspringId:'child',cash:20000,at:110,confirmed:true};
 assert.equal(O.recordStep(plan,input,{records:[child],reference,now:120}).completedSteps[0].matches,true);
 assert.equal(O.recordStep(plan,input,{records:[{...child,hidden_ability:false}],reference,now:120}).completedSteps[0].matches,false);
});
test('existing Alpha and HA combination still requires approved Alpha parents',()=>{
 const records=[{...a,alpha:true},{...b,alpha:true}];
 const q=O.optimize({...args,records,alphaMode:true,approvedAlphaIds:['a','b']});
 assert.ok(q.rows.length);assert.equal(q.rows[0].tree.alphaRequired,true);assert.equal(q.rows[0].tree.haRequired,true);
});
