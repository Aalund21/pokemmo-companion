const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const base={pools:[{id:"Sweet Scent",max:20,initial:10},{id:"Surf",max:15,initial:15}],configurations:[{id:"A",seconds:5,uses:[5,1],reviewed:true},{id:"B",seconds:8,uses:[0,1],reviewed:true}],start:"start",stages:[{id:"A",battles:4},{id:"B",battles:2}],transitions:[{from:"start",to:"A",seconds:10,cost:0,reviewed:true},{from:"A",to:"B",seconds:20,cost:2,reviewed:true}],policy:{mode:"center",stops:[{at:"A",seconds:30,cost:0,reviewed:true}]}};
 test("shared PP with center detour and directional travel",()=>{const r=api.simulate(base);a.equal(r.status,"complete");a.equal(r.seconds,96);a.equal(r.battles,6);a.equal(r.endingPP[0].pp,10);a.equal(r.endingPP[1].pp,11)});
 test("no recovery stops safely",()=>{const r=api.simulate({...base,policy:{mode:"none",stops:[]}});a.equal(r.battles,2);a.equal(r.status,"recovery-required")});
 test("item restores one pool and consumes finite stock",()=>{const r=api.simulate({...base,policy:{mode:"item",stock:1,restore:10,effectConfirmed:true,stops:[{at:"A",seconds:2,cost:300,reviewed:true}]}});a.equal(r.status,"complete");a.equal(r.itemsConsumed,1);a.equal(r.cost,302);a.equal(r.endingPP[0].pp,0)});
 test("insufficient stock partial",()=>a.equal(api.simulate({...base,policy:{mode:"item",stock:1,restore:5,effectConfirmed:true,stops:[{at:"A",seconds:2,cost:300,reviewed:true}]}}).status,"out-of-items"));
 test("unreviewed travel never inferred reversible",()=>{const r=api.simulate({...base,transitions:base.transitions.slice(0,1)});a.equal(r.status,"missing-transition");a.equal(r.battles,4)});
 test("unreviewed item effect stops",()=>a.equal(api.simulate({...base,policy:{mode:"item",stock:1,restore:10,stops:[{at:"A",seconds:2,cost:300,reviewed:true}]}}).status,"review"));
 test("unknown configuration review stops",()=>a.equal(api.simulate({...base,configurations:base.configurations.map(c=>({...c,reviewed:false}))}).status,"review"));
 test("maximum PP cannot sustain battle",()=>a.equal(api.simulate({...base,configurations:[{...base.configurations[0],uses:[21,1]},base.configurations[1]]}).status,"insufficient-max-pp"));
})(test,assert,require('../v5-ev-itinerary.js'));
