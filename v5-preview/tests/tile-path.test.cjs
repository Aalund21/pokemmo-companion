const test=require('node:test'),A=require('../v5-tile-path.js');
test('reviewed tile movement, surf, one-way cells and transitions',()=>{
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))},bad=f=>{let b=false;try{f()}catch{b=true}eq(b,true)},p=(col,row)=>({col,row});
let g=A.create(4,3);eq(A.cellAt(g,{x:1,y:1}),p(3,2));eq(A.center(g,p(0,0)),{x:.125,y:1/6});
const put=(x,y,t,l)=>{g=A.edit(g,p(x,y),t,l)};put(0,0,'start');put(3,0,'end');eq(A.find(g).steps.length,0);
for(let x=0;x<4;x++)put(x,0,'walk');put(1,0,'blocked');eq(A.find(g).status,'No confirmed path');put(1,0,'surf');eq(A.find(g).steps.length,0);eq(A.find(g,true).steps.length,4);
put(1,0,'east');eq(A.find(g).steps.length,4);put(3,0,'start');put(0,0,'end');eq(A.find(g).steps.length,0);
put(1,0,'walk');eq(A.find(g).steps.length,4);put(2,0,'Exit','Route 2');eq(g.portals[0].label,'Route 2');put(2,0,'removePortal');eq(g.portals.length,0);
bad(()=>A.create(200,200));bad(()=>A.edit(g,p(4,0),'walk'));bad(()=>A.edit(g,p(0,0),'Portal',''));eq(A.create(2,2).cells,['unknown','unknown','unknown','unknown']);
});
