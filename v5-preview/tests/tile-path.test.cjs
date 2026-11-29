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

test('cross-map portals are directed, gated and invalidated by grid revisions',()=>{const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};const make=(id,revision)=>{let g={...A.create(3,1),revision};for(let col=0;col<3;col++)g=A.edit(g,{col,row:0},'walk');g=A.edit(g,{col:1,row:0},'Portal',id+' portal');return {id,tileGrid:g}};let a=make('a','a1'),b=make('b','b1'),c=make('c','c1'),p=m=>A.portalRef(m,{col:1,row:0}),from={mapId:'a',col:0,row:0},to={mapId:'c',col:2,row:0},links=[{from:p(a),to:p(b),requires:[]},{from:p(b),to:p(c),requires:['Surf']}];let r=A.multiFind([a,b,c],links,from,to);eq(r.status,'No confirmed cross-map path');eq(r.gated,1);r=A.multiFind([a,b,c],links,from,to,['surf']);eq(r.status,'Connected');eq(r.steps.length,5);eq(r.segments.map(x=>x.mapId),['a','b','c']);eq(A.multiFind([a,b,c],links,to,from,['Surf']).status,'No confirmed cross-map path');let changed=make('b','b2');r=A.multiFind([a,changed,c],links,from,to,['Surf']);eq(r.stale,2);eq(r.status,'No confirmed cross-map path');b.tileGrid=A.edit(b.tileGrid,{col:1,row:0},'blocked');eq(A.multiFind([a,b,c],links,from,to,['Surf']).status,'No confirmed cross-map path')});
