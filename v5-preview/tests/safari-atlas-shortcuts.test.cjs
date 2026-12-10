const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-locations.js'),R=require('../v5-reference.js');
test('Safari atlas shortcut preserves full area and region, excludes unrelated names and does not offer gate rotations',()=>{
 const rows=[['Kanto','Safari Zone (Area 1)'],['Johto','Safari Zone (Plains)'],['Johto','Safari Zone Gate'],['Sinnoh','Great Marsh (Area 1)'],['Sinnoh','Great Marsh (Area 2)'],['Unova','Safari Zone'],['Johto','Route 48']];
 const I=R.index([{id:1,name:'Synthetic',locations:rows.map(([region_name,location_name_full])=>({region_name,location_name_full,type:'Grass'}))}],[],[]);
 const out=A.safariAreas(I);a.equal(out.length,5);a.equal(new Set(out.map(x=>x.key)).size,5);a.equal(out.find(x=>x.name==='Safari Zone Gate').site,null);a.equal(out.find(x=>x.region==='Johto'&&!x.gate).site,'johto-safari');a.equal(out.filter(x=>x.site==='great-marsh').length,2);a.equal(out.find(x=>x.region==='Kanto').site,null);a.equal(A.safariAreaInfo('Sinnoh','Area 1'),null);
});

test('Safari rate order sorts explicit time-specific percentages and retains unknowns and separate rows',()=>{
 const mk=(id,m,d,n)=>({species:{id},record:{rarity_morning:m,rarity_day:d,rarity_night:n}});
 const rows=[mk(1,'Unknown','70%','0%'),mk(2,'5%','0%','100%'),mk(2,'25%','Rare','2.5%'),mk(3,'0%','5%','101%'),mk(4,'Rare','5%','-1%'),mk(5,'25%','4%','2.5%')];
 const before=JSON.stringify(rows),rank=t=>A.safariEncounterOrder(rows,t,R.huntListedPercent).map(x=>rows.indexOf(x));
 a.deepEqual(rank('morning'),[2,5,1,3,0,4]);a.deepEqual(rank('day'),[0,3,4,5,1,2]);a.deepEqual(rank('night'),[1,2,5,0,3,4]);a.deepEqual(rank(''),[0,1,2,3,4,5]);a.equal(JSON.stringify(rows),before);a.equal(A.safariEncounterOrder(rows,'day',R.huntListedPercent).length,rows.length);
});
