'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),D=require('../v5-starter-dex.js'),F=require('../v5-reference-finder.js');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),names=new Function(html.slice(html.indexOf('const names='),html.indexOf('const regions='))+'return names')();
const rows=F.index({nationalNames:names,species:null,moves:null,items:null});
test('all 649 National Pokémon resolve exact names and numeric keys without imports',()=>{
 a.equal(rows.length,649);a.equal(new Set(rows.map(r=>r.id)).size,649);
 for(const [i,name] of names.entries()){
  const result=F.search(rows,String(i+1),{kind:'species'})[0];
  a.equal(result.id,i+1);a.equal(result.name,name);a.equal(result.namespace,'national');
  a.match(result.context,/National reference/);
 }
 for(const [q,id] of [['#001',1],['#649',649],['Nidoran♀',29],['Nidoran male',32],['Mr Mime',122],['farfetchd',83]]){
  const match=F.search(rows,q,{kind:'species'})[0];a.equal(match.id,id,q);
 }
 a.equal(F.search(rows,'Nidoran male',{kind:'species'}).some(x=>x.id===29),false);
 a.equal(F.search(rows,'Nidoran female',{kind:'species'}).some(x=>x.id===32),false);
});
test('public National IDs and unique imported names/internal IDs remain separate, without duplicate base rows',()=>{
 const imports=[{id:9095,name:'Onix'},{id:95,name:'Synthetic Onix form'},{id:649,name:'Synthetic alternate'},{id:7781,name:'Genesect'}];
 const before=JSON.stringify(imports),d=D.nationalReferenceDirectory(names,imports),all=F.index({nationalNames:names,species:imports});
 a.equal(d.national[94].imported.id,9095);a.equal(d.national[648].imported.id,7781);a.equal(d.importedOnly.length,2);
 a.equal(all.length,651);
 for(const [num,name,internal] of [[95,'Onix',9095],[649,'Genesect',7781]]){
  const results=F.search(all,String(num),{kind:'species'});
  a.equal(results[0].namespace,'national');a.equal(results[0].name,name);a.equal(results[0].id,num);a.match(results[0].context,/Imported details available/);
  a.equal(results[1].namespace,'imported');a.equal(results[1].id,num);a.match(results[1].context,/Internal/);a.equal(all.some(x=>x.namespace==='imported'&&x.id===internal),false);
 }
 a.equal(F.search(all,'Synthetic Onix form',{kind:'species'})[0].namespace,'imported');
 a.equal(JSON.stringify(imports),before);
});
test('duplicate or invalid imported identities never replace public fallback or expose ambiguous alternate forms',()=>{
 const imports=[{id:91,name:'Pikachu'},{id:92,name:'Pikachu'},{id:93,name:'Onix'},{id:93,name:'Synthetic same ID'},{id:'94',name:'Genesect'},{id:95,name:'Synthetic dup'},{id:96,name:'Synthetic dup'}];
 const d=D.nationalReferenceDirectory(names,imports);a.equal(d.importedOnly.length,0);
 for(const id of [25,95,649])a.equal(d.national[id-1].imported,null);
 const all=F.index({nationalNames:names,species:imports});a.equal(all.length,649);a.equal(F.search(all,'Pikachu')[0].namespace,'national');a.match(F.search(all,'Onix')[0].context,/National reference/);
 const invalid=names.slice();invalid[1]=invalid[0];a.throws(()=>D.nationalReferenceDirectory(invalid,[]),/649 unique identities/);
});
