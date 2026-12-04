const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api){
 const h={maxHP:160,initialHP:160,reserveHP:0,attempts:3,initialPoisoned:false,confirmed:true,turns:[{kind:"cost",amount:40},{kind:"poison-heal",amount:20},{kind:"poison-on"},{kind:"poison-heal",amount:20},{kind:"poison-heal",amount:20}]};
 const b={mode:"held",move:"Sweet Scent",maxPP:10,initialPP:10,ppPerAttempt:5,attempts:8,restorePP:10,stock:3,secondsPerAttempt:10,unitCost:100,secondsPerBerry:2,triggerPP:0,confirmed:true,restockConfirmed:true};
 test("poison healing begins only after observed poison activation",()=>{const r=api.hp({...h,attempts:1});assert.equal(r.healedHP,40);assert.equal(r.endingHP,160)});
 test("HP costs and damage are ordered before later recovery",()=>{const r=api.hp({...h,initialHP:30,turns:[{kind:"damage",amount:30},{kind:"heal",amount:50}]});assert.equal(r.completedAttempts,0);assert.equal(r.endingHP,0)});
 test("capped healing records waste",()=>{const r=api.hp({...h,initialPoisoned:true,turns:[{kind:"poison-heal",amount:20}],attempts:1});assert.equal(r.wastedHP,20)});
 test("poison removed prevents passive heal",()=>{const r=api.hp({...h,initialPoisoned:true,turns:[{kind:"damage",amount:30},{kind:"poison-off"},{kind:"poison-heal",amount:20}],attempts:1});assert.equal(r.endingHP,130)});
 test("reserve and unavailable substitute cost stop the replay",()=>{assert.equal(api.hp({...h,initialHP:40}).reason,"HP cost unavailable");assert.equal(api.hp({...h,reserveHP:130}).completedAttempts,0)});
 test("unconfirmed routines unresolved",()=>{assert.equal(api.hp({...h,confirmed:false}).status,"unresolved");assert.equal(api.berry({...b,confirmed:false}).status,"unresolved")});
 test("held berry trigger consumes stock, never free restock",()=>{const r=api.berry(b);assert.equal(r.completedAttempts,8);assert.equal(r.berriesUsed,3);assert.equal(r.cost,300);assert.equal(r.totalSeconds,86)});
 test("unconfirmed restocking limits held berry to one",()=>{const r=api.berry({...b,restockConfirmed:false});assert.equal(r.completedAttempts,4);assert.equal(r.berriesUsed,1)});
 test("held trigger cannot fix insufficient starting PP",()=>{assert.equal(api.berry({...b,initialPP:4}).completedAttempts,0)});
 test("bag automatic replenishment scoped to Sweet Scent",()=>{assert.throws(()=>api.berry({...b,mode:"sweet-scent-bag",move:"Spore"}));assert.equal(api.berry({...b,mode:"sweet-scent-bag",initialPP:0,attempts:2}).berriesUsed,1)});
 test("all recovery modes respect actual stock",()=>{assert.equal(api.berry({...b,mode:"manual",stock:0}).completedAttempts,2);assert.equal(api.berry({...b,stock:0}).cost,0)});
})(test,assert,require('../v5-farm-sustain.js'));
