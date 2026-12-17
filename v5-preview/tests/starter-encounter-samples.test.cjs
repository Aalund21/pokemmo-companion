'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../v5-starter-dex.js'),samples=require('../v5-starter-encounter-samples.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html'),names=new Function(html.slice(html.indexOf('const names='),html.indexOf('const regions='))+'return names')();
const dependencies=['v5-unova-horde-reference.js','v5-kanto-encounter-snapshot.js','v5-johto-encounter-snapshot.js','v5-hoenn-encounter-snapshot.js','v5-sinnoh-encounter-snapshot.js','v5-starter-encounter-samples.js','v5-starter-dex.js'];
test('curated samples are immutable and retain identity-based provenance',()=>{
 assert.ok(Object.isFrozen(samples));assert.ok(Object.keys(samples).length>0);
 for(const [id,rows] of Object.entries(samples)){
  const n=Number(id);assert.ok(Number.isInteger(n)&&n>=1&&n<=649);assert.ok(Object.isFrozen(rows));
  const display=D.displayEncounterRows({id:n,name:names[n-1],locations:[]});
  for(const row of rows){assert.ok(Object.isFrozen(row));assert.ok(display.includes(row));assert.equal(D.publicEncounterSources(row),row.referenceSources);assert.deepEqual(D.publicEncounterSources({...row}),[]);}
  const imported=[{region_name:'Fixture',location_name:'Imported location'}];assert.equal(D.displayEncounterRows({id:n,name:names[n-1],locations:imported}),imported);
 }
});
test('browser loads the data before its consumer, and all 649 encounter cards match Node',()=>{
 const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 for(let i=0;i<dependencies.length;i++){assert.ok(scripts.includes(dependencies[i]),dependencies[i]);if(i)assert.ok(scripts.indexOf(dependencies[i-1])<scripts.indexOf(dependencies[i]),dependencies[i]);}
 const ctx=vm.createContext({});
 for(const f of dependencies)vm.runInContext(read(f),ctx,{filename:f});
 const browser=ctx.V5StarterDex;
 assert.deepEqual(Object.keys(browser),Object.keys(D));assert.equal(names.length,649);
 for(const [i,name] of names.entries()){
  const x={id:i+1,name,locations:[]},a=D.displayEncounterRows(x),b=browser.displayEncounterRows(x);
  assert.equal(JSON.stringify(b),JSON.stringify(a),name+' encounter rows');
  assert.equal(JSON.stringify(b.map(browser.publicEncounterSources)),JSON.stringify(a.map(D.publicEncounterSources)),name+' provenance');
 }
});
