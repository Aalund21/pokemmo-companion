'use strict';
const test=require('node:test'),a=require('node:assert/strict'),E=require('../v5-ev-quick-reference.js'),H=require('../v5-unova-horde-reference.js');
test('all six EV reducing berries are stat aligned and counts never imply exact nonzero targets',()=>{
 a.deepEqual(E.stats.map(x=>x[2]),['Pomeg','Kelpsy','Qualot','Hondew','Grepa','Tamato']);
 a.deepEqual(E.reduction(25,20),{count:1,after:15,overshoot:true,missing:5});
 a.deepEqual(E.reduction(5,0),{count:1,after:0,overshoot:false,missing:0});
 a.deepEqual(E.reduction(0,252),{count:0,after:0,overshoot:false,missing:252});
 a.equal(E.reduction(253,0),null);a.equal(E.reduction(1.1,0),null);
});
test('imported horde data is authoritative and absent regions remain empty',()=>{
 const fallback=E.leads('speed','Unova',null,{},H);a.equal(fallback[0].species,'Basculin');a.equal(fallback[0].total,10);a.equal(fallback[0].source,'Community lead');
 a.equal(E.leads('speed','Kanto',null,{},H).length,0);
 a.equal(E.leads('speed','Unova',[],{evSpots:()=>[]},H).length,0);
 const rows=E.leads('speed','Unova',[{}],{evSpots:()=>[{species:'Synthetic',total:5}]},H);a.equal(rows[0].species,'Synthetic');a.equal(rows[0].source,'Imported reference');
});
