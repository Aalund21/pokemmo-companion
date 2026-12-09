'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{build}=require('../build-compact-learnsets.cjs');
const names=Array.from({length:649},(_,i)=>'Species '+(i+1));
const provenance={sourceURL:'https://example.com/source',speciesBlob:'a'.repeat(40),movesBlob:'b'.repeat(40),retrievedOn:'2026-12-08'};
const fixture=()=>({
 species:names.map((name,i)=>({id:i+1,name,moves:[{id:2,name:'Example',type:'level',level:1},{id:2,name:'Example',type:'level',level:4},{id:2,name:'Example',type:'EGG'}]})),
 moves:[{id:2,name:'Example',type:'NORMAL',skill_damage_type:'STATUS',base_power:0,base_accuracy:101,base_pp:15},{id:3,name:'Unused',type:'NORMAL',skill_damage_type:'PHYSICAL',base_power:40,base_accuracy:100,base_pp:20}]
});
test('compact builder retains every learning row and shares one catalog entry',()=>{
 const {species,moves}=fixture();
 const q=build(species,moves,names,provenance);
 a.deepEqual(q.counts,{species:649,moves:1,rows:1947});
 a.deepEqual(q.catalog,[[2,'Example','NORMAL','status',0,101,15]]);
 a.deepEqual(q.learnsets[648],[[2,0,1],[2,0,4],[2,1]]);
 a.deepEqual(q.provenance,provenance);
 a.equal(q.version,1);
});
test('compact builder fails closed on missing identities or metadata',()=>{
 const {species,moves}=fixture();
 a.throws(()=>build(species.slice(1),moves,names,provenance),/mismatch/);
 a.throws(()=>build(species,[{...moves[0],base_pp:0}],names,provenance),/Incomplete/);
 a.throws(()=>build(species,moves,names,{}),/provenance/);
});
test('compact builder rejects inconsistent move names, type or nonlevel levels',()=>{
 const {species,moves}=fixture();
 species[0].moves[0].name='Wrong';
 a.throws(()=>build(species,moves,names,provenance),/inconsistent/);
 species[0].moves[0].name='Example';
 a.throws(()=>build(species,[{...moves[0],type:'UNKNOWN'}],names,provenance),/inconsistent/);
 species[0].moves[2].level=7;
 a.throws(()=>build(species,moves,names,provenance),/inconsistent/);
});
