'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../v5-route-tools.js'),routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
test('indexed trainer catalog preserves direct search order, roster stages and filters',()=>{
 const index=A.trainerReferenceIndex(routes),expected=[...new Map(routes.flatMap(r=>r.trainers.flatMap(t=>A.battleStages(t).map(s=>[s.id,s.stage])))).entries()];
 assert.deepEqual(index.stages,expected);
 const cases=[{},...['Kanto','Johto','Hoenn','Sinnoh','Unova'].map(region=>({region})),...['all','rematch','stages','unknown'].map(filter=>({filter})),...['Bianca','Route 8','Lass','Gym','é','nothing matches'].map(query=>({query})),...index.stages.map(([stage])=>({stage})),{region:'Unova',query:'Bianca',filter:'all',stage:'initial'}];
 for(const q of cases)assert.deepEqual(index.search(q),A.trainerReferences(routes,q),JSON.stringify(q));
 assert.throws(()=>index.search({filter:'invalid'}),/Invalid trainer filter/);
 const first=index.search()[0];first.stages[0].stage='Changed display copy';
 assert.deepEqual(index.search(),A.trainerReferences(routes));
});
