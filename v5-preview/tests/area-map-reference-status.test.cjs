'use strict';
const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-area-map.js'),R=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
const saffron=require('../routes/kanto-saffron-city.json'),dreamyard=require('../routes/unova-dreamyard.json'),route8=require('../routes/unova-route-8.json');
const status=(r,k,id,checks={},records=[])=>M.referenceStatus(r,k,r[k].find(x=>x.id===id),checks,R,C,records);
const key=(r,k,id)=>JSON.stringify([r.id,k,id]);
test('sourced Dreamyard mandatory grunt cannot be downgraded by a local optional review',()=>{const id='npc:unova:dreamyard:grunt-1',k=key(dreamyard,'trainers',id);a.equal(status(dreamyard,'trainers',id,{},[{key:k,confirmed:true,status:'optional',evidence:'Synthetic review'}]).classification,'Story required');a.equal(status(dreamyard,'trainers',id,{[k]:true}).progress,'Marked complete');});
test('sourced Dojo trainer and early monkey remain optional',()=>{a.equal(status(saffron,'trainers','npc:kanto:saffron-city:dojo-koichi').classification,'Optional');a.equal(status(dreamyard,'items','early-monkey-gift').classification,'Optional');});
test('unclassified trainer is not inferred mandatory or avoidable',()=>{a.equal(status(route8,'trainers','npc:unova:route-8:pok-mon-ranger-lewis').classification,'Requirement unknown');});
test('actual Dojo alternative completion and legacy conflict appear independently of classification',()=>{const k=key(saffron,'items','dojo-hitmonlee'),j=key(saffron,'items','dojo-hitmonchan');a.equal(status(saffron,'items','dojo-hitmonchan',{[k]:true}).progress,'Alternative excluded');a.equal(status(saffron,'items','dojo-hitmonchan',{[k]:true,[j]:true}).progress,'Choice needs review');});
