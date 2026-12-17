'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../v5-dex-detail.js'),levelup=require('../v5-dex-levelup-data.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const scripts=[...Array.from({length:5},(_,i)=>'v5-dex-levelup-gen'+(i+1)+'.js'),'v5-dex-levelup-data.js','v5-dex-selected-moves-data.js','v5-dex-detail.js'];
test('generation modules and strict numeric lookup preserve all 649 public references',()=>{
 for(let id=1;id<=649;id++){
  const pair=levelup.get(id),ref=D.reviewedLearnset(id);
  assert.ok(pair&&ref&&ref.rows.length,id);
  assert.equal(ref.sourceURLs,pair[0]);assert.ok(Object.isFrozen(ref.sourceURLs));
  assert.equal(ref.rows.length,pair[1].length);
  assert.notEqual(D.reviewedLearnset(id).rows,ref.rows);
 }
 for(const invalid of [0,650,'1',null,undefined,1.5,NaN,Infinity,1n,'constructor'])assert.equal(D.reviewedLearnset(invalid),null);
});
test('browser script order and all species / method modes match CommonJS',()=>{
 const html=read('index.html'),loaded=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 for(let i=0;i<scripts.length;i++){assert.ok(loaded.includes(scripts[i]),scripts[i]);if(i)assert.ok(loaded.indexOf(scripts[i-1])<loaded.indexOf(scripts[i]),scripts[i]);}
 const ctx=vm.createContext({});for(const name of scripts)vm.runInContext(read(name),ctx,{filename:name});
 const browser=vm.runInContext('V5DexDetail',ctx);
 assert.deepEqual(Object.keys(browser),Object.keys(D));
 for(let id=1;id<=649;id++)for(const opts of [{},{includeSelectedMethods:true},{includeReviewedAdditions:true},{includeSelectedMethods:true,includeReviewedAdditions:true}]){
  assert.equal(JSON.stringify(browser.selectLearnset(id,undefined,new Map(),opts)),JSON.stringify(D.selectLearnset(id,undefined,new Map(),opts)),id+' '+JSON.stringify(opts));
 }
});
test('explicit imported learnsets including empty ones override selected methods and public history',()=>{
 const opts={includeSelectedMethods:true,includeReviewedAdditions:true};
 for(const id of [1,286,493,649]){
  assert.deepEqual(D.selectLearnset(id,[],new Map(),opts),{kind:'imported',sourceURLs:[],rows:[]});
  const imported=[{id:1,level:5}],catalog=new Map([[1,{name:'Fixture',type:'NORMAL',category:'Physical',power:30,accuracy:100,pp:20}]]);
  assert.deepEqual(D.selectLearnset(id,imported,catalog,opts),{kind:'imported',sourceURLs:[],rows:imported.map(m=>D.moveDetails(m,catalog.get(m.id)))});
 }
});
