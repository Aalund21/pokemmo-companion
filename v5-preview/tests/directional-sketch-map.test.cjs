'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const data=require('../v5-directional-sketch-data.js'),nodeMaps=require('../v5-built-in-area-maps.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const scripts=['v5-directional-sketch-data.js','v5-honey-tree-references.js','v5-directional-sketch.js','v5-built-in-area-maps.js'];
test('directional sketch modules load in browser order and preserve the public map API',()=>{
 const html=read('index.html'),loaded=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 for(let i=0;i<scripts.length;i++){assert.ok(loaded.includes(scripts[i]),scripts[i]);if(i)assert.ok(loaded.indexOf(scripts[i-1])<loaded.indexOf(scripts[i]),scripts[i]);}
 const ctx=vm.createContext({});for(const name of scripts)vm.runInContext(read(name),ctx,{filename:name});
 const browser=ctx.V5BuiltInAreaMaps;
 assert.deepEqual(Object.keys(browser),Object.keys(nodeMaps));
 assert.ok(Object.keys(data).length>0);
 for(const [id,rows] of Object.entries(data)){
  const route={id,name:'Fixture <& '+id},selected='starter-'+rows[0][0];
  assert.equal(nodeMaps.available(id,null,route),true,id);
  assert.equal(nodeMaps.referenceKind(id,null,route),rows.some(r=>Number.isFinite(r[2])&&Number.isFinite(r[3]))?'diagram':'section',id);
  for(const [key,name,x,y,note] of rows){
   const room={id:'starter-'+key,name,x,y,note};
   assert.deepEqual(nodeMaps.room(id,room.id,null,route),room,id);
  }
  for(const opts of [{selected},{selected,landmarks:false,starterViewport:{zoom:2,x:100,y:100}},{selected:'missing',starterViewport:{zoom:3,x:-10,y:500}}]){
   const expected=nodeMaps.render(id,opts,null,route);
   assert.equal(browser.render(id,opts,null,route),expected,id);
   assert.match(expected,/no building footprint, collision grid, exact doors or guaranteed walking path/);
   assert.ok(!expected.includes('Fixture <&'),id+' escaped');
  }
  assert.equal(nodeMaps.room(id,'starter-not-here',null,route),null,id);
 }
});
test('viewport compatibility functions retain zoom clamping, pan boundaries and reset',()=>{
 const m=nodeMaps;assert.deepEqual(m.starterViewport({},'reset'),{zoom:1,x:150,y:122.5});
 let v=m.starterViewport({},'in');assert.equal(v.zoom,1.5);
 for(let i=0;i<8;i++)v=m.starterViewport(v,'in');assert.equal(v.zoom,3);
 v=m.starterViewportCenter(v,{x:-100,y:1000});assert.equal(v.x,50);assert.equal(v.y,245-245/6);
 assert.deepEqual(m.starterViewport(v,'reset'),{zoom:1,x:150,y:122.5});
});
