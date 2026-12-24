'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=require('../v5-locations.js'),A=require('../v5-route-tools.js'),routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
function baseline(routes,checks,tools,snapshot,species,dex,assigned){
 return routes.map(route=>{const q=L.collectionReadiness(route,checks,tools,snapshot,[]),trainers=(route.trainers||[]).filter(t=>checks[JSON.stringify([route.id,'trainers',t.id])]!==true).length,remaining=q.objectives.length-q.counts.done;
 const pok=L.areaCollection(route,species,dex,checks,tools,assigned),catchable=pok.pokemon.filter(p=>p.id!==null&&p.obtainable===true),unknown=pok.pokemon.filter(p=>p.id===null||p.obtainable!==true&&!p.ot).length;
 return {id:route.id,name:route.name,region:route.region,remaining,trainers,pokemonRemaining:catchable.filter(p=>!p.ot).length,pokemonUnseen:catchable.filter(p=>!p.seen).length,pokemonReview:unknown,pokemonListed:pok.pokemon.length,pokemonImported:pok.imported,hidden:q.rows.filter(x=>x.item.kind==='hidden'&&!x.done&&!x.excluded).length,...q.counts};}).filter(x=>x.remaining||x.trainers||x.pokemonRemaining||x.pokemonReview);
}
test('revisit summary matches detailed collection and evaluates each collectible once',()=>{
 const species=Array.from({length:649},(_,i)=>{const r=routes[i%routes.length];return {id:i+1,name:'Synthetic '+(i+1),obtainable:i%3!==0,locations:[{region_name:r.region,location_name:r.name,type:'Grass',min_level:2,max_level:4,is_horde_5x:i%3===0}]}});
 const dex=Object.fromEntries(species.filter(x=>x.id%4===0).map(x=>[x.id,{seen:true,ot:x.id%8===0}]));
 const checks=Object.fromEntries(routes.flatMap(r=>r.items.slice(0,1).map(x=>[JSON.stringify([r.id,'items',x.id]),true])));
 const total=routes.reduce((n,r)=>n+r.items.filter(i=>i.reportedUnavailable!==true).length,0);
 for(const source of [null,species,[...species,{...species[0],name:'Duplicate name',locations:[]}]]){
  const assigned=L.encounterAssignments(routes,source);let calls=0;const tools={...A,completion(...args){calls++;return A.completion(...args)}};
  const actual=L.revisitAreas(routes,checks,tools,null,[],source,dex,assigned);
  assert.equal(calls,total);
  assert.deepEqual(actual,baseline(routes,checks,A,null,source,dex,assigned));
 }
});
