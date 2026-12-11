const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../v5-catch-rate-cards.js');
const opts={encounter:'wild',hp:100,status:'none',turn:1};
test('shows species rating distinctly and compares basic balls using the stated model',()=>{
 a.match(C.baseLabel(255),/255 \/ 255/);
 a.match(C.baseLabel(255),/not a percentage/);
 a.deepEqual(C.compare(255,opts).rows.map(r=>r.score),[170,127,85,85]);
 a.deepEqual(C.compare(180,{...opts,status:'sleep'}).rows.map(r=>r.score),[240,180,120,120]);
 a.ok(C.compare(45,{...opts,hp:10}).rows[0].chance>C.compare(45,opts).rows[0].chance);
});
test('no estimates on missing, special or invalid inputs, and no guarantee at model ceiling',()=>{
 a.equal(C.compare(255,{...opts,encounter:'special'}).state,'unsupported');
 a.equal(C.compare(255,{...opts,encounter:''}).state,'choose');
 for(const i of [null,0,-1,256,'45'])a.equal(C.compare(i,opts).state,'missing-rate');
 for(const hp of ['',null,0,0.01,101])a.equal(C.compare(255,{...opts,hp}).state,'bad-input');
 const r=C.compare(255,{...opts,hp:1,status:'sleep'});
 a.equal(r.rows[0].ceiling,true);
 a.match(C.result(r),/not guaranteed/);
 a.doesNotMatch(C.result(r),/100\.0%/);
});

test('ranks supported throws by estimated probability and uses completed turns for Timer Ball',()=>{
 const result=turn=>C.compare(100,{...opts,turn});
 const timer=turn=>result(turn).rows.find(x=>x.name==='Timer Ball');
 const ultra=turn=>result(turn).rows.find(x=>x.name==='Ultra Ball');
 a.equal(timer(1).multiplier,1);
 a.equal(timer('2').multiplier,1.3);
 a.equal(timer(4).multiplier,1.9);
 a.ok(timer(4).chance<ultra(4).chance);
 a.equal(timer(5).multiplier,2.2);
 a.ok(timer(5).chance>ultra(5).chance);
 a.equal(result(5).rows[0].name,'Timer Ball');
 a.deepEqual(result(5).milestones.map(x=>[x.turn,x.best[0].name,x.best[0].score]),[[1,'Ultra Ball',66],[5,'Timer Ball',73],[11,'Timer Ball',133]]);
 a.equal(timer(10).multiplier,3.7);
 a.equal(timer(11).multiplier,4);
 a.equal(timer(999).multiplier,4);
 for(const turn of [undefined,'',null,0,-1,1.2,Infinity])a.equal(C.compare(100,{...opts,turn}).state,'bad-input');
 a.equal(result(1).rows.some(r=>r.name==='Quick Ball'),false);
 a.match(C.result(result(1)),/current multiplier is not verified/);
 a.match(C.result(result(2)),/opening-turn bonus does not apply/);
 a.match(C.result(result(5)),/Estimated chance per throw · turn 5/);
 a.doesNotMatch(C.result(C.compare(255,{...opts,hp:1,status:'sleep',turn:11})),/100\.0%/);
});

test('situational ball advice remains in one catch card even without a species rate',()=>{
 const water=C.panel({catch_rate:45,types:['Water']});
 a.equal((water.match(/<form data-v5-catch-calc/g)||[]).length,1);
 a.match(water,/data-v5-catch-guidance/);a.match(water,/Net Ball applies to this Water- or Bug-type reference/);
 a.match(C.panel({types:['Fire']}),/listed types do not match/);
 const missing=C.panel({});a.match(missing,/target type is not loaded/);a.match(missing,/No estimate without a valid species rating/);a.doesNotMatch(missing,/<form data-v5-catch-calc/);
 for(const ball of ['Quick Ball','Dusk Ball','Dive Ball','Repeat Ball','Safari or catching contest'])a.ok(missing.includes(ball));
 a.match(missing,/not ranked by an unverified multiplier/);
});

test('shared hunting guidance is useful without a species or extra data entry',()=>{
 const html=C.guidance();
 a.match(html,/Timer Ball:.*turn 5.*turn 11/);
 a.match(html,/target type is not loaded/);
 a.match(html,/Safari or catching contest/);
 a.match(html,/Do not delay a risky capture/);
 a.doesNotMatch(html,/<form|<input|<select/);
 a.equal((html.match(/data-v5-catch-guidance/g)||[]).length,1);
});
