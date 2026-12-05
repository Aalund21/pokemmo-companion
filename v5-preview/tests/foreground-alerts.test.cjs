'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-foreground-alerts.js');
test('foreground alerts use actual near-due schedules and fresh unexpired reports only',()=>{
 const now=100000000,rows=[{id:'s',title:'Farm',category:'Farming',target:now+60000,label:'Due',link:'Workshop|Farming'},{id:'later',title:'Later',category:'Farming',target:now+3600000},{id:'other',title:'Other',category:'Personal',target:now}];
 const r={id:'r',kind:'alpha',title:'Alpha',species:'Synthetic',region:'Unova',area:'Route 1',observedAt:now-1,expiresAt:now+600000};
 const out=A.candidates(rows,[r,{...r,id:'expired',expiresAt:now},{...r,id:'unknown',expiresAt:null}],{now,categories:['Farming'],lead:10});
 a.deepEqual(out.map(x=>x.title),['Alpha','Farm']);a.equal(A.active(out,{[out[0].key]:out[0].expires},now).length,1);
 a.equal(A.candidates(rows,[r],{now,world:false,categories:[]}).length,0);
 a.equal(A.active(out,{},now+7200001).length,1);
});
