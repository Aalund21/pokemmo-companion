'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs'),links=require('../beta-npc-native-links.cjs');
test('native trainer link registry uses exact area and existing unique named reference IDs',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 let count=0;for(const [name,entry] of Object.entries(links)){const ref=read(name);assert.equal(ref.routeId,entry.routeId);for(const [script,id] of Object.entries(entry.trainers)){assert.match(script,/^3[0-6][0-9]{2}$/);assert.equal(ref.scriptLinks[script],id);assert.equal(ref.trainers.filter(t=>t.id===id).length,1);count++}}
 assert.equal(count,233);assert.equal(Object.keys(links).length,38);
 const mall=read('Shopping Mall');assert.deepEqual(Object.entries(mall.scriptLinks).map(([script,id])=>[script,mall.trainers.find(t=>t.id===id).name]),[['3097','Waiter Bert'],['3098','Waitress Flo'],['3107','Lady Isabel'],['3108','Rich Boy Manuel']]);
 assert.equal(mall.shops.length,5);assert.ok(mall.gifts.some(g=>g.name==='Thunderstone'));
 const anville=read('Anville Town');assert.equal(anville.trades.length,3);assert.ok(anville.gifts.some(g=>g.name==='Rare Candy'));assert.deepEqual(anville.scriptLinks,{});
 assert.equal(read('__proto__'),null);assert.equal(read('../beta-server.cjs'),null);
});
test('stale trainer link IDs are excluded and unknown region never falls back to a namesake',()=>{
 const raw='const V5Routes='+JSON.stringify([{region:'Kanto',name:'Route 1',id:'kanto:route-1',trainers:[]},{region:'Unova',name:'Route 1',id:'unova:route-1',trainers:[]}])+ ';';
 const read=createReferenceIndex(raw);assert.deepEqual(read('Route 1').scriptLinks,{});assert.equal(read('Anville Town'),null);
});
