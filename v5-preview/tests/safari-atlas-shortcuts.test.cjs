const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-locations.js'),R=require('../v5-reference.js');
test('Safari atlas shortcut preserves full area and region, excludes unrelated names and does not offer gate rotations',()=>{
 const rows=[['Kanto','Safari Zone (Area 1)'],['Johto','Safari Zone (Plains)'],['Johto','Safari Zone Gate'],['Sinnoh','Great Marsh (Area 1)'],['Sinnoh','Great Marsh (Area 2)'],['Unova','Safari Zone'],['Johto','Route 48']];
 const I=R.index([{id:1,name:'Synthetic',locations:rows.map(([region_name,location_name_full])=>({region_name,location_name_full,type:'Grass'}))}],[],[]);
 const out=A.safariAreas(I);a.equal(out.length,5);a.equal(new Set(out.map(x=>x.key)).size,5);a.equal(out.find(x=>x.name==='Safari Zone Gate').site,null);a.equal(out.find(x=>x.region==='Johto'&&!x.gate).site,'johto-safari');a.equal(out.filter(x=>x.site==='great-marsh').length,2);a.equal(out.find(x=>x.region==='Kanto').site,null);a.equal(A.safariAreaInfo('Sinnoh','Area 1'),null);
});
