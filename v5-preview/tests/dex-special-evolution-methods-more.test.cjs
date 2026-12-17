'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const req=(from,to)=>D.evolutionRequirements({id:from},{id:to},new Map(),()=>null,()=>null);
test('remaining species with an evolution but no bundled wild row get a sourced method',()=>{
 const checks=[[39,40,'Moon Stone'],[64,65,'Trade with another player'],[191,192,'Sun Stone'],[137,233,'Up-Grade'],
 [274,275,'Leaf Stone'],[412,413,'female at level 20'],[412,414,'male at level 20'],[415,416,'female at level 21'],
 [447,448,'high friendship during the day'],[221,473,'Ancient Power'],[233,474,'Dubious Disc'],[511,512,'Leaf Stone'],
 [513,514,'Fire Stone'],[515,516,'Water Stone'],[517,518,'Moon Stone'],[527,528,'high friendship'],[533,534,'Trade with another player'],
 [541,542,'high friendship'],[546,547,'Sun Stone'],[548,549,'Sun Stone'],[572,573,'Shiny Stone'],[603,604,'Thunder Stone'],[608,609,'Dusk Stone']];
 for(const [from,to,words] of checks){
  const row=req(from,to);
  a.equal(row.kind,'pokemmo-reference');
  a.ok(row.methods[0].includes(words),words);
  a.ok(row.source.startsWith('https://'));
 }
});
test('Bag items, actual trades, and different branch conditions are distinct',()=>{
 a.match(req(123,212).methods[0],/Metal Coat.*Bag.*No trade/);
 a.match(req(95,208).methods[0],/Metal Coat.*Bag.*No trade/);
 a.equal(req(93,94).methods[0],'Trade with another player.');
 a.match(req(588,589).methods[0],/for Shelmet/);
 a.match(req(236,106).methods[0],/higher/);
 a.match(req(236,107).methods[0],/lower/);
 a.match(req(236,237).methods[0],/equals/);
 a.equal(req(137,474).kind,'unknown');
 const imported=D.evolutionRequirements({id:137,imported:{evolutions:[]}},{id:233},new Map(),()=>null,()=>null);
 a.equal(imported.kind,'unknown');
});
