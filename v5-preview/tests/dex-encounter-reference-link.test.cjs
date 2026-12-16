'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
test('encounter destinations prefer canonical maps and use only unique same-region reference-only areas',()=>{
 const area=(id,region,name,referenceOnly=false)=>({id,region,name,referenceOnly});
 const forest=area('map-forest','Kanto','Viridian Forest'),dup=area('map-dup','Kanto','Ambiguous');
 const lost=area('ref-lost','Kanto','Lost Cave',true),trial=area('ref-trial','Unova','Trial Chamber',true);
 let directory=null,calls=0;
 const get=D.createEncounterDestinationLookup([forest,dup,{...dup,id:'map-other'}],()=>{calls++;return directory});
 a.deepEqual(get('Kanto','viridian forest'),{kind:'map',area:forest});a.equal(calls,0);
 a.equal(get('Kanto','Lost Cave'),null);a.equal(calls,1);
 directory=[lost,trial,{...forest,id:'ref-forest',referenceOnly:true},{...dup,id:'ref-dup',referenceOnly:true},area('bad','Hoenn','Not a reference'),area('d1','Johto','Twin',true),area('d2','Johto','Twin',true)];
 a.deepEqual(get(' kanto ','lost cave'),{kind:'reference',area:lost});
 a.deepEqual(get('Unova','Trial Chamber'),{kind:'reference',area:trial});
 a.equal(calls,2);a.equal(get('Johto','Lost Cave'),null);a.equal(get('Kanto','Ambiguous'),null);
 a.equal(get('Hoenn','Not a reference'),null);a.equal(get('Johto','Twin'),null);
 a.equal(get('Sinnoh','Ruin Maniac Cave'),null);a.equal(calls,2);
});