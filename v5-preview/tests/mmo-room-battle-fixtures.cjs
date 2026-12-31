'use strict';
// Census extracted from prior independent incremental-map-viewer.test.cjs
// reviewed room fixtures (regional, Unova and exact-record cases).
const cases=require('./mmo-room-battle-fixtures.json');
function directory(c){
 const names={},groups={};for(const s of cases.filter(x=>x.code===c.code)){names[s.section]=s.label;(groups[s.group]??=[]).push(s.section)}
 return {unit:['BPRE','BPEE'].includes(c.code)?1:32,names,groups};
}
function views(c){
 const s=c.view;
 return [{kind:'native',zone:s.zone,matrix:s.matrix,label:c.label,w:s.w,h:s.h,cells:s.cells.map(c=>({...c,id:0})),markers:s.anchors.map(m=>({...m,x:.3,y:.4,...(m.type==='actor'?{sprite:1,sw:16,sh:16}:{})}))}];
}
module.exports={cases,directory,views};
