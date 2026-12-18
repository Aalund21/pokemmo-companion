const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const row=(region,area,days)=>({region_name:region,location_name:area,...days});
test('rank each region and area by its best explicit window; keep its distinct methods and floors',()=>{
 const rows=[
  row('Kanto','Route 4',{location_name_full:'Route 4 (water)',rarity_night:'15%',type:'Surf',season:'Winter'}),
  row('Johto','Route 4',{rarity_morning:'25%',type:'Grass'}),
  row('Kanto','Route 4',{location_name_full:'Route 4 (north)',rarity_day:'30.5%',type:'Grass',season:'Summer'}),
  row('Hoenn','Route 104',{rarity_morning:'0%'}),
  row('Unova','Route 1',{rarity_morning:99,rarity_day:'80',rarity_night:'Common'}),
  row('Sinnoh','Route 201',{rarity_day:'130%'}),
  {region_name:'Johto',location_name_full:'Cave B1F',rarity_morning:'20%'}
 ];
 const all=D.rankEncounterAreas(rows);
 a.deepEqual(all.map(x=>[x.region,x.area,x.best?.percent??null]),[['Kanto','Route 4',30.5],['Johto','Route 4',25],['Johto','Cave B1F',20],['Hoenn','Route 104',0],['Unova','Route 1',null],['Sinnoh','Route 201',null]]);
 a.deepEqual(all[0].best,{percent:30.5,time:'day',method:'Grass',season:'Summer'});
 a.deepEqual(all[0].rows.map(x=>x.row.location_name_full),['Route 4 (north)','Route 4 (water)']);
 a.deepEqual(D.rankEncounterAreas(rows,'johto').map(x=>x.best.percent),[25,20]);
 a.deepEqual(D.rankEncounterAreas(rows,'unknown'),[]);
 a.equal(rows[0].type,'Surf');
});

test('public examples appear only without imported rows and do not trust imported source URLs',()=>{
 const publicRows=D.displayEncounterRows({id:16,locations:[]});
 const choice=D.resultEncounterAreas(publicRows);
 a.equal(choice.single.rate.percent,50);
 a.equal(choice.multi.rate.season,'Autumn');
 a.equal(choice.multi.rate.percent,100);
 a.ok(D.publicEncounterSources(publicRows[0]).every(s=>s.startsWith('https://')));
 const imported=[{...publicRows[0],referenceSources:['javascript:invalid']}];
 a.equal(D.displayEncounterRows({id:16,locations:imported}),imported);
 a.deepEqual(D.publicEncounterSources(imported[0]),[]);
});

test('compact evolution links prefer exact imported targets and show final forms going back',()=>{
 const ref=id=>({1:{previous:null,next:[2]},2:{previous:1,next:[]},3:{previous:null,next:[]}}[id]);
 const known=(id,name,imported=null)=>({id,name,imported});
 const snapshot=(first)=>new Map([[1,first],[2,known(2,'Middle')],[3,known(3,'Other')],[4,known(4,'Unknown')],[5,known(5,'End')]]);
 let out=D.resultEvolutionLookup(snapshot(known(1,'Base')),new Map(),ref);
 a.deepEqual(out.get(2).forms,[{id:1,name:'Base'}]);
 a.equal(out.get(2).label,'Evolved from');a.equal(out.get(2).fallback,true);
 out=D.resultEvolutionLookup(snapshot(known(1,'Base',{evolutions:[{id:1500,name:'Middle'}]})),new Map([[1500,{name:'End'}]]),ref);
 a.deepEqual(out.get(1).forms,[{id:5,name:'End'}]);
 a.deepEqual(out.get(2).forms,[],'known discordant imported evidence does not manufacture a reverse link');
 a.deepEqual(out.get(5).forms,[{id:1,name:'Base'}]);
 a.equal(out.get(5).fallback,false);
});

test('reviewed Unova horde reference supplies ten species with correct horde sizes and no invented rates or import overrides',()=>{
 const ref=require('../v5-unova-horde-reference.js');
 const names=[...new Set(ref.entries.map(x=>x.species))];
 a.equal(names.length,10);
 let count=0;
 for(const name of names){
  const rows=D.displayEncounterRows({name,locations:[]});count+=rows.length;
  const picked=D.resultEncounterAreas(rows);
  a.equal(picked.single,null);a.equal(picked.hasMulti,true);a.equal(picked.multi.rate,null);
  const expected=ref.entries.filter(e=>e.species===name);
  a.equal(rows.length,expected.length);
  for(let i=0;i<rows.length;i++){const r=rows[i],e=expected[i];a.equal(r.is_horde_3x===true,e.hordeSize===3);a.equal(r.is_horde_5x===true,e.hordeSize===5);a.equal(r.rarity_day,undefined);a.deepEqual(D.publicEncounterSources(r),e.sourceUrls);}
  if(expected.length===1){a.deepEqual(picked.multi.hordes,[expected[0].hordeSize]);a.ok(picked.multi.record);}
  else{a.equal(picked.multi.hordes,undefined,'multiple unrated pools must not be collapsed into one');a.equal(picked.multi.record,undefined);}
  for(let i=0;i<rows.length;i++)a.deepEqual(D.encounterConditionRecord(rows[i]).hordes,[expected[i].hordeSize]);
  a.ok(rows.every(r=>r.condition_reference.includes('unverified')));
  const imported=[{region_name:'Unova',location_name:'Imported area',type:'Surf'}];
  a.equal(D.displayEncounterRows({name,locations:imported}),imported);
 }
 a.equal(count,12);
 for(const name of ['Patrat','Lillipup']){const r=D.displayEncounterRows({name})[0];a.equal(r.location_name,'Route 1');a.equal(r.season,'Winter');a.equal(r.type,'Low-level grass Sweet Scent horde');a.equal(r.is_horde_3x,true);}
 const golett=D.displayEncounterRows({name:'Golett'});a.deepEqual(golett.map(r=>r.location_name_full),['Dragonspiral Tower · 1f','Dragonspiral Tower · 2f']);a.match(golett[0].condition_reference,/one step forward/);a.doesNotMatch(golett[1].condition_reference,/one step forward/);
 const basculin=D.resultEncounterAreas(D.displayEncounterRows({name:'Basculin'})).multi;
 a.equal(basculin.area,'Route 1');a.equal(basculin.record.method,'Surf horde');a.deepEqual(basculin.hordes,[5]);
 a.match(basculin.record.conditions[0].value,/Requires usable Surf/);
 const druddigon=D.displayEncounterRows({name:'Druddigon'});
 a.equal(druddigon.length,2);a.notEqual(druddigon[0].type,druddigon[1].type);
 a.ok(druddigon.every(r=>r.location_name_full.includes('entrance')));
 a.deepEqual(D.publicEncounterSources({...druddigon[0]}),[]);
 a.deepEqual(D.displayEncounterRows({name:'Unknown synthetic species'}),[]);
});

test('additional Kanto sample cards preserve single and multi windows without filling undocumented pools',()=>{
 const expected=[[25,"Viridian Forest",15,100,3],[43,"Viridian Forest",25,50,3],[44,"Berry Forest",30,null,1],[48,"Berry Forest",15,null,1],[49,"Berry Forest",15,2.5,2],[69,"Berry Forest",5,null,1],[70,"Berry Forest",30,2,2],[96,"Berry Forest",10,null,1],[97,"Berry Forest",15,2.5,2],[102,"Berry Forest",15,1,2],[161,"Route 1",15,33.33,2],[163,"Route 1",35,100,2]];
 for(const [id,area,single,multi,count] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Kanto'&&!r.reference_snapshot_date&&!['Route 2','Route 3','Route 4','Route 5','Route 6','Route 7','Route 8','Route 9','Route 10','Route 11','Route 12','Route 13','Route 14','Route 15','Route 16','Route 17','Route 18','Route 19','Route 20','Route 21','Route 22','Route 23','Route 24','Route 25','Pallet Town','Viridian City','Cerulean City'].includes(r.location_name));a.equal(rows.length,count);
  const result=D.resultEncounterAreas(rows);a.equal(result.single.area,area);a.equal(result.single.rate.percent,single);a.equal(result.multi?.rate?.percent??null,multi);a.equal(result.hasMulti,multi!==null);
  a.ok(rows.every(r=>r.region_name==='Kanto'&&D.publicEncounterSources(r).length===2));
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const sentret=D.resultEncounterAreas(D.displayEncounterRows({id:161}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Route 1'&&!r.reference_snapshot_date));a.deepEqual(sentret.multi.hordes,[3]);a.equal(sentret.multi.rate.season,'Spring');a.equal(sentret.multi.rate.time,'morning');
 const hypno=D.resultEncounterAreas(D.displayEncounterRows({id:97}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Berry Forest'&&!r.reference_snapshot_date));a.deepEqual(hypno.multi.hordes,[5]);a.equal(hypno.multi.rate.time,'night');
});

test('Reviewed fixture: Hoenn card samples retain region, method, season and individual horde pool',()=>{
 const expected=[[261,"Route 101",50,100,"Autumn","Autumn",3,"Grass","Sweet Scent horde"],[263,"Route 101",45,100,"Winter","Winter",3,"Grass","Sweet Scent horde"],[265,"Route 101",50,100,"Summer","Spring",3,"Grass","Sweet Scent horde"],[270,"Route 102",20,50,"Spring","Spring",3,"Grass","Sweet Scent horde"],[273,"Route 102",20,50,"Spring","Spring",3,"Grass","Sweet Scent horde"],[280,"Route 102",5,33.33,"All year","Spring",3,"Grass","Sweet Scent horde"],[283,"Route 102",20,2.5,"Summer","Summer",5,"Surf","Surf horde"],[183,"Route 102",45,5,"Winter","Winter",5,"Surf","Surf horde"],[118,"Route 102",25,5,"Autumn","Autumn",5,"Surf","Surf horde"]];
 for(const [id,area,single,multi,sSeason,mSeason,horde,sMethod,mMethod] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Hoenn'&&r.location_name===area);a.equal(rows.length,2);
  const choice=D.resultEncounterAreas(rows);a.equal(choice.single.region,'Hoenn');a.equal(choice.multi.region,'Hoenn');a.equal(choice.single.area,area);a.equal(choice.multi.area,area);
  a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.equal(choice.single.rate.season,sSeason);a.equal(choice.multi.rate.season,mSeason);a.equal(choice.single.rate.method,sMethod);a.equal(choice.multi.rate.method,mMethod);a.deepEqual(choice.multi.hordes,[horde]);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const ralts=D.displayEncounterRows({id:280}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Route 102');a.equal(ralts[1].rarity_night,null);
 const surskit=D.resultEncounterAreas(D.displayEncounterRows({id:283}).filter(r=>!r.reference_snapshot_date));a.equal(surskit.multi.rate.time,'night');
});

test('Reviewed fixture: Johto and Sinnoh partial samples retain headbutt and grass methods, seasonal horde windows and unknown rates',()=>{
 const expected=[[21,"Johto","Route 29",15,null,"Autumn","Headbutt",null],[187,"Johto","Route 29",10,100,"Spring","Tall Grass","Spring"],[204,"Johto","Route 29",40,null,"Summer","Headbutt",null],[396,"Sinnoh","Route 201",50,50,"Spring / Autumn","Tall Grass","Spring / Autumn"],[399,"Sinnoh","Route 201",75,100,"Winter","Tall Grass","Winter"],[401,"Sinnoh","Route 201",50,50,"Summer","Tall Grass","Summer"]];
 for(const [id,region,area,single,multi,season,method,mSeason] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name===region&&r.location_name===area&&(area!=='Route 201'||r.season===season));const choice=D.resultEncounterAreas(rows);
  a.equal(choice.single.region,region);a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.season,season);a.equal(choice.single.rate.method,method);
  a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);a.equal(choice.multi?.rate?.season??null,mSeason);
  if(multi!==null){a.equal(choice.multi.region,region);a.deepEqual(choice.multi.hordes,[3]);}
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const kricketot=D.displayEncounterRows({id:401}).filter(r=>!r.reference_snapshot_date);a.ok(kricketot.every(r=>r.rarity_day===null));
});

test('Unova route 2 and 3 samples preserve exact source windows and missing rates',()=>{
 const expected=[[39,"Route 2",10,50,"All year","Tall Grass","Winter","Sweet Scent horde"],[108,"Route 2",5,null,"All year","Tall Grass",null,null],[504,"Route 2",35,100,"Spring","Tall Grass","Spring","Sweet Scent horde"],[506,"Route 2",40,100,"Summer","Tall Grass","Summer","Sweet Scent horde"],[509,"Route 2",40,50,"Autumn","Tall Grass","Autumn","Sweet Scent horde"],[522,"Route 3",25,5,"Spring","Shaking Grass","Spring","Shaking Grass horde"],[406,"Route 3",10,2.5,"Spring","Shaking Grass","Spring","Shaking Grass horde"],[193,"Route 3",15,2.5,"Summer","Shaking Grass","Summer","Shaking Grass horde"],[519,"Route 3",25,2.5,"Autumn","Shaking Grass","Summer","Shaking Grass horde"]];
 for(const [id,area,single,multi,season,method,mSeason,mMethod] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area);const choice=D.resultEncounterAreas(rows);
  a.equal(choice.single.region,'Unova');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.season,season);a.equal(choice.single.rate.method,method);
  a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);a.equal(choice.multi?.rate?.season??null,mSeason);a.equal(choice.multi?.rate?.method??null,mMethod);
  if(multi!==null){a.equal(choice.multi.region,'Unova');a.deepEqual(choice.multi.hordes,[3]);}
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const purrloin=D.displayEncounterRows({id:509}).find(r=>r.region_name==='Unova'&&r.location_name==='Route 2'&&r.type==='Sweet Scent horde');a.equal(purrloin.rarity_morning,null);a.equal(purrloin.rarity_day,null);
 const budew=D.displayEncounterRows({id:406}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 3');a.ok(budew.every(r=>r.rarity_night===null));
});

test('Pinwheel Forest published samples retain inside/outside and exact habitat',()=>{
 const expected=[[543,"Inside",50,5,"Autumn","Tall Grass","Autumn","Tall Grass horde"],[540,"Inside",30,3,"Summer","Tall Grass","Summer","Tall Grass horde"],[546,"Inside",20,3,"Spring","Tall Grass","Spring","Tall Grass horde"],[548,"Inside",20,2.5,"Spring","Tall Grass","Spring","Tall Grass horde"],[532,"Outside",50,5,"Autumn","Tall Grass","Autumn","Tall Grass horde"],[535,"Outside",35,5,"Spring","Tall Grass","Spring","Shaking Grass horde"],[453,"Outside",15,null,"Spring","Tall Grass",null,null],[538,"Outside",10,null,"Winter","Tall Grass",null,null],[287,"Inside",7.5,null,"Autumn","Tall Grass",null,null],[511,"Inside",7.5,null,"Spring","Tall Grass",null,null],[513,"Inside",7.5,null,"Summer","Tall Grass",null,null],[515,"Inside",7.5,null,"Winter","Tall Grass",null,null]];
 for(const [id,sub,single,multi,season,method,mSeason,mMethod] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Pinwheel Forest');const choice=D.resultEncounterAreas(rows);
  a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Pinwheel Forest');a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.season,season);a.equal(choice.single.rate.method,method);
  a.ok(rows.every(r=>r.location_name_full==='Pinwheel Forest · '+sub&&r.condition_subarea===sub&&D.publicEncounterSources(r).length===2));
  a.ok(choice.single.record.conditions.some(x=>x.key==='condition_subarea'&&x.value===sub));
  a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);a.equal(choice.multi?.rate?.season??null,mSeason);a.equal(choice.multi?.rate?.method??null,mMethod);
  if(multi!==null){a.deepEqual(choice.multi.hordes,[3]);a.ok(choice.multi.record.conditions.some(x=>x.key==='condition_subarea'&&x.value===sub));}
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
});

test('Desert Resort examples preserve inside/outside, seasons, rates and horde separation',()=>{
 const expected=[[551,40,2.5,3],[554,30,5,3],[557,15,5,4],[556,20,3,4],[559,30,5,2],[27,15,2.5,3],[328,10,2.5,2],[561,10,3,2]];
 for(const [id,single,multi,count] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name==="Desert Resort"&&r.type!=="Shadow phenomenon");const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Desert Resort');a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.deepEqual(choice.multi.hordes,[3]);
  a.ok(rows.every(r=>['Inside','Outside'].includes(r.condition_subarea)&&r.location_name_full==='Desert Resort · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  a.ok(choice.single.record.conditions.some(x=>x.key==='condition_subarea'));a.ok(choice.multi.record.conditions.some(x=>x.key==='condition_subarea'));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const sandile=D.displayEncounterRows({id:551}).filter(r=>r.region_name==='Unova'&&r.location_name==='Desert Resort');a.equal(sandile.find(r=>r.is_horde_3x).rarity_night,null);a.equal(D.resultEncounterAreas(sandile).single.record.conditions.find(x=>x.key==='condition_subarea').value,'Outside');
 const trapinch=D.displayEncounterRows({id:328}).filter(r=>r.region_name==='Unova'&&r.location_name==='Desert Resort');a.ok(trapinch.every(r=>r.condition_subarea==='Inside'&&r.season==='Summer'));
});

test('Chargestone Cave samples retain distinct floors and five-member horde rates',()=>{
 const expected=[[595,42.5,5,6],[597,25,5,3],[599,25,5,4],[525,15,3,3],[299,15,null,3],[602,10,2,4]];
 for(const [id,single,multi,count] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Chargestone Cave');const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Chargestone Cave');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>['1F','B1F','B2F'].includes(r.condition_subarea)&&r.location_name_full==='Chargestone Cave · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const tynamo=D.resultEncounterAreas(D.displayEncounterRows({id:602}));a.equal(tynamo.single.record.conditions.find(x=>x.key==='condition_subarea').value,'B2F');a.equal(tynamo.multi.record.conditions.find(x=>x.key==='condition_subarea').value,'B2F');
 const klink=D.resultEncounterAreas(D.displayEncounterRows({id:599}));a.equal(klink.multi.record.conditions.find(x=>x.key==='condition_subarea').value,'B1F');
});

test('Mistralton Cave card samples keep floor-specific ordinary and five-member horde rates',()=>{
 for(const [id,single,multi,sub] of [[304,20,5,'2F'],[527,40,3,'1F'],[610,30,null,null]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Mistralton Cave');const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,3);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Mistralton Cave');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>['1F','2F'].includes(r.condition_subarea)&&r.location_name_full==='Mistralton Cave · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  if(multi!==null){a.deepEqual(choice.multi.hordes,[5]);a.equal(choice.multi.record.conditions.find(x=>x.key==='condition_subarea').value,sub);}
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const woobat=D.resultEncounterAreas(D.displayEncounterRows({id:527}).filter(r=>r.region_name==='Unova'&&r.location_name==='Mistralton Cave'));a.equal(woobat.single.rate.time,'night');
 const aron=D.resultEncounterAreas(D.displayEncounterRows({id:304}).filter(r=>r.region_name==='Unova'&&r.location_name==='Mistralton Cave'));a.equal(aron.multi.rate.season,'Autumn');
});

test('Route 6 samples retain five-member hordes, grass and fishing method distinctions',()=>{
 const expected=[[585,30,5,2],[588,25,2.5,2],[590,20,3,2],[616,15,2.5,2],[541,15,5,3],[520,15,null,1],[582,15,null,1],[191,10,null,1],[77,5,null,1],[60,50,null,1],[61,20,null,1]];
 for(const [id,single,multi,count] of expected){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 6');const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Route 6');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:60}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 6')).single.rate.method,'Super Rod');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:585}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 6')).multi.rate.method,'Shaking Grass horde');
 a.equal(D.displayEncounterRows({id:520}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 6')[0].rarity_night,null);
});

test('Route 9 samples preserve conditional five-member hordes and night-only evidence',()=>{
 for(const [id,single,multi,count] of [[578,20,5,4],[569,10,2,2],[575,20,5,3],[510,15,3,3],[572,25,5,3],[89,10,2,2],[624,25,null,2],[302,10,3,2],[88,10,5,2]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 9');const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Route 9');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const liepard=D.resultEncounterAreas(D.displayEncounterRows({id:510}));a.equal(liepard.single.rate.time,'night');a.equal(liepard.multi.rate.time,'night');a.equal(D.displayEncounterRows({id:510})[0].rarity_day,null);
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:575})).multi.rate.season,'Autumn');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:624})).hasMulti,false);
});

test('Victory Road samples preserve floor, outside, Rock Smash and five-member horde distinctions',()=>{
 for(const [id,single,multi,count] of [[611,20,2,3],[631,50,3,2],[619,45,5,3],[629,30,3,2],[627,20,null,2],[633,25,1.5,3],[632,20,2.5,2],[621,10,2.5,2],[95,15,2.5,2],[526,15,null,1]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==="Unova"&&r.location_name==="Victory Road");const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,'Victory Road');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>['1F','Outside'].includes(r.condition_subarea)&&r.location_name_full==='Victory Road · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal(D.displayEncounterRows({id:627})[0].rarity_night,null);
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:526})).single.rate.method,'Rock Smash');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:633})).single.record.conditions.find(x=>x.key==='condition_subarea').value,'1F');
});

test('Giant Chasm and Dragonspiral Tower retain separate method, subarea, time and horde windows',()=>{
 for(const [id,area,single,multi,count] of [[132,"Giant Chasm",35,5,3],[337,"Giant Chasm",35,5,2],[338,"Giant Chasm",35,5,2],[221,"Giant Chasm",42.5,5,3],[215,"Giant Chasm",20,1,2],[225,"Giant Chasm",20,1,2],[375,"Giant Chasm",2.5,null,2],[35,"Giant Chasm",10,null,1],[583,"Giant Chasm",20,2.5,2],[124,"Giant Chasm",5,null,1],[622,"Dragonspiral Tower",95,5,2],[614,"Dragonspiral Tower",10,2.5,2],[586,"Dragonspiral Tower",40,5,2]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name===area);const choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Unova');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>r.location_name_full===area+' · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const ditto=D.resultEncounterAreas(D.displayEncounterRows({id:132}).filter(r=>r.region_name==='Unova'&&r.location_name==='Giant Chasm'));a.equal(ditto.single.rate.method,'Tall Grass');a.equal(ditto.multi.rate.method,'Shaking Grass horde');a.equal(ditto.multi.rate.season,'Autumn');
 const sneasel=D.resultEncounterAreas(D.displayEncounterRows({id:215}).filter(r=>r.region_name==='Unova'&&r.location_name==='Giant Chasm'));a.equal(sneasel.single.rate.time,'night');a.equal(sneasel.multi.rate.time,'night');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:622})).single.record.conditions.find(x=>x.key==='condition_subarea').value,'2F');
});

test('Viridian Forest additions preserve prior areas, seasonal rates and three-member horde pools',()=>{
 for(const [id,single,multi,count] of [[10,30,50,3],[11,10,null,2],[13,30,50,3],[14,10,null,2],[165,20,50,2],[167,20,33.33,2],[25,15,100,3],[43,25,50,3]]){
  // Retain the original Kanto sample set (including prior Route 1/Berry Forest records).
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Kanto'&&!r.reference_snapshot_date&&!['Route 2','Route 3','Route 4','Route 5','Route 6','Route 7','Route 8','Route 9','Route 10','Route 11','Route 12','Route 13','Route 14','Route 15','Route 16','Route 17','Route 18','Route 19','Route 20','Route 21','Route 22','Route 23','Route 24','Route 25','Pallet Town','Viridian City','Cerulean City'].includes(r.location_name)),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Kanto');a.equal(choice.single.area,'Viridian Forest');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null){a.deepEqual(choice.multi.hordes,[3]);a.equal(choice.multi.area,'Viridian Forest');}
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.ok(D.displayEncounterRows({id:25}).some(r=>r.location_name==='Route 1'));
 a.ok(D.displayEncounterRows({id:43}).some(r=>r.location_name==='Berry Forest'));
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:165}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Viridian Forest'&&!r.reference_snapshot_date)).multi.rate.time,'morning');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:167}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Viridian Forest'&&!r.reference_snapshot_date)).multi.rate.time,'night');
});

test('Mt. Moon selected ordinary encounters retain floors, exact time windows and prior regions',()=>{
 for(const [id,single,multi,count] of [[41,40,3,5],[46,80,5,8],[74,45,3,5],[27,20,2.5,4],[35,10,1,4],[95,5,2.5,4]]){
  const all=D.displayEncounterRows({id,locations:[]}),rows=all.filter(r=>r.location_name==='Mt. Moon'&&!r.reference_snapshot_date),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Kanto');a.equal(choice.single.area,'Mt. Moon');a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.deepEqual(choice.multi.hordes,[3]);
  a.ok(rows.every(r=>['1F','B1F','B2F'].includes(r.condition_subarea)&&r.location_name_full==='Mt. Moon · '+r.condition_subarea&&D.publicEncounterSources(r).length===2));
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const paras=D.resultEncounterAreas(D.displayEncounterRows({id:46}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Mt. Moon'&&!r.reference_snapshot_date));a.equal(paras.single.record.conditions.find(x=>x.key==='condition_subarea').value,'B1F');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:27}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Mt. Moon'&&!r.reference_snapshot_date)).single.area,'Mt. Moon');
 a.ok(D.displayEncounterRows({id:27}).some(r=>r.location_name==='Desert Resort'));
 a.ok(D.displayEncounterRows({id:35}).some(r=>r.location_name==='Giant Chasm'));
 a.ok(D.displayEncounterRows({id:95}).some(r=>r.location_name==='Victory Road'));
 a.ok(D.displayEncounterRows({id:35}).filter(r=>r.location_name==='Mt. Moon'&&!r.reference_snapshot_date).every(r=>r.rarity_day===null&&r.rarity_morning===null));
});

test('Rock Tunnel preserves exact floor, conditional rates and Rock Smash method',()=>{
 for(const [id,single,multi,count] of [[56,20,2.5,4],[66,15,2.5,4],[104,10,2.5,3],[111,10,5,4],[75,10,null,1]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name==='Rock Tunnel'&&!r.reference_snapshot_date),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Kanto');a.equal(choice.single.area,'Rock Tunnel');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>['1F','B1F'].includes(r.condition_subarea)&&D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[3]);
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const rh=D.resultEncounterAreas(D.displayEncounterRows({id:111}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Rock Tunnel'&&!r.reference_snapshot_date));a.equal(rh.multi.rate.season,'Winter');a.equal(rh.multi.record.conditions.find(x=>x.key==='condition_subarea').value,'1F');
 const graveler=D.resultEncounterAreas(D.displayEncounterRows({id:75}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Rock Tunnel'&&!r.reference_snapshot_date));a.equal(graveler.single.rate.method,'Rock Smash');
});

test('Power Plant and Pokémon Tower retain exact season, floor and ordinary horde windows',()=>{
 for(const [id,area,single,multi,count] of [[81,"Power Plant",15,2,2],[82,"Power Plant",5,null,1],[100,"Power Plant",15,2,3],[101,"Power Plant",5,null,1],[109,"Power Plant",10,2,3],[110,"Power Plant",5,null,1],[125,"Power Plant",5,1,2],[92,"Pokémon Tower",75,5,8],[93,"Pokémon Tower",15,2,5],[42,"Pokémon Tower",10,1,4]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.location_name===area&&!r.reference_snapshot_date),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Kanto');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[area==='Power Plant'?5:3]);
  if(area==='Pokémon Tower')a.ok(rows.every(r=>['3F','4F','5F','6F','7F'].includes(r.condition_subarea)));
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const haunter=D.resultEncounterAreas(D.displayEncounterRows({id:93}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Pokémon Tower'&&!r.reference_snapshot_date));a.equal(haunter.single.rate.season,'Autumn');a.equal(haunter.single.record.conditions.find(x=>x.key==='condition_subarea').value,'7F');
 const golbat=D.resultEncounterAreas(D.displayEncounterRows({id:42}).filter(r=>r.location_name==='Pokémon Tower'&&!r.reference_snapshot_date));a.equal(golbat.single.rate.time,'night');a.equal(golbat.multi.record.conditions.find(x=>x.key==='condition_subarea').value,'6F');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:81}).filter(r=>r.location_name==='Power Plant'&&!r.reference_snapshot_date)).multi.rate.season,'Winter');
});

test('rated encounter samples do not hide earlier unrated community horde leads',()=>{
 const rows=D.displayEncounterRows({id:621,name:'Druddigon',locations:[]});
 a.ok(rows.some(r=>r.location_name==='Victory Road'&&r.rarity_day==='10%'));
 const older=rows.filter(r=>r.location_name==='Dragonspiral Tower');
 a.equal(older.length,2);a.ok(older.every(r=>r.rarity_day===undefined&&r.is_horde_5x&&D.publicEncounterSources(r).length===2));
 a.ok(older.every(r=>r.condition_reference.includes('unverified')));
 const chosen=D.resultEncounterAreas(rows);a.equal(chosen.single.area,'Trial Chamber');a.equal(chosen.single.rate.percent,20);a.equal(chosen.multi.area,'Victory Road');a.equal(chosen.multi.rate.percent,2.5);
 const imported=[{region_name:'Unova',location_name:'Imported',type:'Grass'}];
 a.equal(D.displayEncounterRows({id:621,name:'Druddigon',locations:imported}),imported);
});

test('Mansion and Seafoam matching samples preserve floors, restricted times and ordinary horde rates',()=>{
 for(const [id,area,single,multi,count] of [[37,"Pokémon Mansion",30,null,4],[58,"Pokémon Mansion",30,2.5,4],[126,"Pokémon Mansion",10,2.5,3],[20,"Pokémon Mansion",20,5,3],[54,"Seafoam Islands",15,2.5,3],[55,"Seafoam Islands",20,3,4],[86,"Seafoam Islands",15,3,3],[87,"Seafoam Islands",10,2.5,2],[79,"Seafoam Islands",10,null,1],[80,"Seafoam Islands",10,null,1],[98,"Seafoam Islands",10,2.5,2],[99,"Seafoam Islands",5,2.5,2]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Kanto'&&r.location_name===area&&!r.reference_snapshot_date),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Kanto');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full===area+' · '+r.condition_subarea));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.ok(D.displayEncounterRows({id:37}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Pokémon Mansion'&&!r.reference_snapshot_date).every(r=>r.rarity_day===null&&r.rarity_morning===null));
 a.ok(D.displayEncounterRows({id:58}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Pokémon Mansion'&&!r.reference_snapshot_date).every(r=>r.rarity_night===null));
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:87}).filter(r=>r.region_name==='Kanto'&&r.location_name==='Seafoam Islands'&&!r.reference_snapshot_date)).multi.record.conditions.find(x=>x.key==='condition_subarea').value,'B1F');
});

test('Reviewed fixture: matched Johto cave records keep distinct floors, seasons and conditional methods',()=>{
 for(const [id,area,single,multi,count,size] of [[19,'Sprout Tower',95,5,16,3],[92,'Sprout Tower',65,3,16,3],[202,'Dark Cave',20,5,5,5],[216,'Dark Cave',5,null,2,null],[194,'Union Cave',40,2.5,9,5],[195,'Union Cave',25,2.5,5,5]]){
  const all=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date),rows=all.filter(r=>r.region_name==='Johto'&&r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);if(size!==null)a.deepEqual(choice.multi.hordes,[size]);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.condition_subarea));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:19}).filter(r=>!r.reference_snapshot_date)).single.area,'Sprout Tower');
 a.ok(D.displayEncounterRows({id:19}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Route 1'));
 a.ok(D.displayEncounterRows({id:92}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Pokémon Tower'));
 a.ok(D.displayEncounterRows({id:194}).filter(r=>!r.reference_snapshot_date).every(r=>r.rarity_day===null&&r.rarity_morning===null));
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:194}).filter(r=>!r.reference_snapshot_date)).single.rate.method,'Surf');
});

test('Reviewed fixture: Ilex and Burned Tower matching rows distinguish Headbutt, Rock Smash and cave hordes',()=>{
 for(const [id,area,single,multi,count,method] of [[190,'Ilex Forest',40,null,4,'Headbutt'],[12,'Ilex Forest',25,null,4,'Headbutt'],[218,'Burned Tower',40,null,8,'Rock Smash'],[240,'Burned Tower',20,2.5,5,'Cave']]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Johto');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);a.equal(choice.hasMulti,multi!==null);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const slugma=D.resultEncounterAreas(D.displayEncounterRows({id:218}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==='Burned Tower'));a.equal(slugma.single.rate.season,'Summer');a.equal(slugma.single.record.conditions.find(x=>x.key==='condition_subarea').value,'Ss1');
 const magby=D.resultEncounterAreas(D.displayEncounterRows({id:240}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==='Burned Tower'));a.equal(magby.multi.rate.season,'Summer');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:12}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==='Ilex Forest')).single.rate.time,'night');
});

test('Reviewed fixture: National Park and Mt. Mortar preserve matched method, floor and seasonal windows',()=>{
 for(const [id,area,single,multi,count,method] of [[177,'National Park',30,null,2,'Headbutt'],[67,'Mt. Mortar',20,5,3,'Cave'],[200,'Mt. Mortar',10,null,1,'Cave'],[129,'Mt. Mortar',85,null,2,'Old Rod'],[130,'Mt. Mortar',5,null,1,'Super Rod'],[119,'Mt. Mortar',15,2.5,5,'Surf']]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Johto');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  if(area==='Mt. Mortar')a.ok(rows.every(r=>r.condition_subarea==='2F'));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const fish=D.resultEncounterAreas(D.displayEncounterRows({id:129}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name==='Mt. Mortar'));a.equal(fish.single.rate.season,'Spring / Summer / Winter');
 a.equal(D.encounterWindow(fish.single.record,{season:'autumn',time:'day'}).status,'mismatch');
 const ghost=D.displayEncounterRows({id:200}).filter(r=>!r.reference_snapshot_date).find(r=>r.region_name==='Johto'&&r.location_name==='Mt. Mortar'&&r.type==='Cave');a.equal(ghost.rarity_day,null);a.equal(ghost.rarity_night,'10%');
});

test('Reviewed fixture: Lake of Rage and Ice Path keep method-specific source-backed windows',()=>{
 for(const [id,area,single,multi,count,method] of [[220,'Ice Path',35,5,5,'Cave'],[124,'Ice Path',15,null,3,'Cave'],[129,'Lake of Rage',100,null,4,'Old Rod'],[130,'Lake of Rage',30,5,4,'Super Rod'],[198,'Lake of Rage',25,null,3,'Headbutt']]){
  const all=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date),rows=all.filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Johto');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(area==='Ice Path')a.ok(rows.every(r=>r.condition_subarea==='1F'));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const johtoKarp=D.resultEncounterAreas(D.displayEncounterRows({id:129}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'));a.equal(johtoKarp.single.area,'Lake of Rage');a.equal(johtoKarp.single.rate.percent,100);
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:130}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto')).multi.rate.method,'Surf horde');
 a.ok(D.displayEncounterRows({id:124}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Giant Chasm'));
 a.ok(D.displayEncounterRows({id:129}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Mt. Mortar'));
});

test("Reviewed fixture: Dragon's Den preserves matched fishing and Surf windows separately",()=>{
 for(const [id,count,single,multi,method] of [[147,10,35,1,'Super Rod'],[116,11,30,4,'Surf'],[148,2,10,null,'Super Rod'],[117,2,10,null,'Super Rod']]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==="Dragon's Den"),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.area,"Dragon's Den");a.equal(choice.single.region,'Johto');a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>r.condition_subarea==='B1F'&&D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const dratini=D.resultEncounterAreas(D.displayEncounterRows({id:147}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==="Dragon's Den"));a.equal(dratini.single.rate.season,'Summer');a.equal(dratini.multi.rate.season,'Spring / Summer / Autumn');a.equal(dratini.multi.rate.method,'Surf horde');
 a.equal(D.encounterWindow(dratini.multi.record,{season:'winter',time:'day'}).status,'mismatch');
});

test('Reviewed fixture: Mt. Silver Cave rates keep endgame access conditions, distinct floors and methods',()=>{
 for(const [id,count,single,multi] of [[246,5,15,1],[247,4,15,1],[232,6,30,2],[217,4,15,2]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==='Mt. Silver Cave'),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.area,'Mt. Silver Cave');a.equal(choice.single.region,'Johto');a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.deepEqual(choice.multi.hordes,[5]);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===3&&r.condition_access.includes('National OT Dex')));
  a.ok(choice.single.record.conditions.some(c=>c.key==='condition_access'));
  a.equal(D.encounterWindow(choice.single.record,{season:choice.single.rate.season.split(' / ')[0],time:'day'}).status,'review');
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:246}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Johto'&&r.location_name==='Mt. Silver Cave')).multi.record.conditions.find(c=>c.key==='condition_subarea').value,'North Room');
});

test('Reviewed fixture: Petalburg Woods and Granite Cave matched encounter samples keep methods, floors and time restrictions',()=>{
 for(const [id,area,count,single,multi] of [[285,'Petalburg Woods',3,15,null],[266,'Petalburg Woods',3,20,100],[268,'Petalburg Woods',3,20,100],[276,'Petalburg Woods',1,5,null],[296,'Granite Cave',4,45,5],[63,'Granite Cave',2,15,2.5],[303,'Granite Cave',2,10,2.5]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[3]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const silcoon=D.resultEncounterAreas(D.displayEncounterRows({id:266}).filter(r=>!r.reference_snapshot_date));a.equal(silcoon.multi.rate.method,'Sweet Scent horde');a.equal(silcoon.multi.rate.time,'day');
 const cascoon=D.resultEncounterAreas(D.displayEncounterRows({id:268}).filter(r=>!r.reference_snapshot_date));a.equal(cascoon.multi.rate.time,'night');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:296}).filter(r=>!r.reference_snapshot_date)).multi.rate.method,'Cave horde');
 a.ok(D.displayEncounterRows({id:303}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name==='Granite Cave').every(r=>r.condition_subarea==='B1F'));
});

test('Reviewed fixture: Hoenn Meteor Falls, Fiery Path and Jagged Pass retain matching seasonal rows and ordinary horde pools',()=>{
 for(const [id,area,count,single,multi,size] of [[371,'Meteor Falls',3,35,null,null],[322,'Fiery Path',3,35,2.5,3],[322,'Jagged Pass',4,60,2.5,5],[324,'Fiery Path',4,20,2.5,3],[325,'Jagged Pass',5,30,5,5],[218,'Fiery Path',4,15,2.5,3]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);if(size!==null)a.deepEqual(choice.multi.hordes,[size]);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:322}).filter(r=>!r.reference_snapshot_date)).single.area,'Jagged Pass');
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:371}).filter(r=>!r.reference_snapshot_date)).single.record.conditions.find(c=>c.key==='condition_subarea').value,'Back Room');
 a.ok(D.displayEncounterRows({id:218}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Burned Tower'));
});

test('Reviewed fixture: Mt. Pyre and New Mauville agree across source tables, with distinct floors and seasonal horde pools',()=>{
 for(const [id,area,count,single,multi] of [[353,'Mt. Pyre',16,60,5],[355,'Mt. Pyre',16,35,5],[81,'New Mauville',6,50,5],[100,'New Mauville',6,50,5]]){
  const all=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date),rows=all.filter(r=>r.location_name===area),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.deepEqual(choice.multi.hordes,[5]);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.condition_subarea));
  a.equal(new Set(rows.map(r=>r.condition_subarea)).size,area==='Mt. Pyre'?6:2);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const shuppet=D.displayEncounterRows({id:353}).filter(r=>!r.reference_snapshot_date),duskull=D.displayEncounterRows({id:355}).filter(r=>!r.reference_snapshot_date);
 a.ok(shuppet.some(r=>r.condition_subarea==='6F'&&r.season==='Spring / Autumn'&&r.is_horde_5x&&r.rarity_day==='5%'));
 a.ok(duskull.some(r=>r.condition_subarea==='1F'&&r.season==='Spring / Autumn'&&r.is_horde_5x&&r.rarity_day==='5%'));
 for(const id of [81,100]){a.ok(D.displayEncounterRows({id}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Power Plant'));a.equal(D.resultEncounterAreas(D.displayEncounterRows({id}).filter(r=>!r.reference_snapshot_date)).single.area,'New Mauville');}
});

test('Shoal Cave and Sky Pillar preserve matching floor and seasonal encounter windows',()=>{
 for(const [id,area,sub,count,single,multi] of [[361,'Shoal Cave','B2F',5,25,5],[362,'Shoal Cave','B2F',1,5,null],[363,'Shoal Cave','B2F',4,25,5],[364,'Shoal Cave','B2F',4,30,5],[354,'Sky Pillar','2F',3,20,2.5],[356,'Sky Pillar','2F',3,20,2.5]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Hoenn'&&r.location_name===area&&r.condition_subarea===sub),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.area,area);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>r.condition_subarea===sub&&D.publicEncounterSources(r).length===2));if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const snorunt=D.displayEncounterRows({id:361}).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Shoal Cave');a.ok(snorunt.some(r=>r.season==='Summer'&&r.rarity_day===null&&r.rarity_night==='10%'));
 a.equal(D.resultEncounterAreas(snorunt).single.rate.time,'night');
});

test('Reviewed fixture: Sky Pillar 2F additional records retain explicit night restrictions and preserve previous regions',()=>{
 for(const [id,count,single,multi] of [[168,3,20,null],[344,4,25,null],[302,4,25,5],[303,4,20,2.5]]){
  const all=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date),rows=all.filter(r=>r.location_name==='Sky Pillar'),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>r.condition_subarea==='2F'&&D.publicEncounterSources(r).length===2));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.ok(D.displayEncounterRows({id:168}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Sky Pillar').every(r=>r.rarity_morning===null&&r.rarity_day===null));
 a.equal(D.resultEncounterAreas(D.displayEncounterRows({id:302}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Sky Pillar')).single.area,'Sky Pillar');
 a.ok(D.displayEncounterRows({id:302}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Route 9'));
 a.ok(D.displayEncounterRows({id:303}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Granite Cave'));
});

 test('Hoenn Victory Road preserves matched floor-specific ordinary cave pools',()=>{
 for(const [id,count,single,multi,floors] of [[297,5,30,5,2],[305,6,20,2.5,3],[294,5,25,5,2],[308,7,20,5,2]]){
  const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Victory Road'),choice=D.resultEncounterAreas(rows);
  a.equal(rows.length,count);a.equal(choice.single.region,'Hoenn');a.equal(choice.single.area,'Victory Road');a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.equal(choice.multi.rate.method,'Cave horde');a.deepEqual(choice.multi.hordes,[5]);
  a.equal(new Set(rows.map(r=>r.condition_subarea)).size,floors);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.rarity_morning===r.rarity_day&&r.rarity_day===r.rarity_night));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const rows=D.displayEncounterRows({id:308});a.ok(rows.some(r=>r.condition_subarea==='B2F'&&r.season==='Autumn / Winter'&&r.is_horde_5x&&r.rarity_day==='2.5%'));
 });

 test('Hoenn Victory Road remaining numeric encounter windows keep each method and floor distinct',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Hoenn'&&r.location_name==='Victory Road');
 for(const [id,count,single,multi,method] of [[42,11,95,5,'Surf'],[302,8,25,2.5,'Cave'],[303,6,20,2.5,'Cave'],[75,1,90,null,'Rock Smash'],[76,1,10,null,'Rock Smash'],[339,2,80,null,'Super Rod'],[340,1,20,null,'Super Rod'],[118,4,50,null,'Old Rod'],[129,4,65,null,'Old Rod']]){
  const rows=rowsFor(id),choice=D.resultEncounterAreas(rows);a.equal(rows.length,count);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);
  a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.condition_subarea&&r.rarity_morning===r.rarity_day&&r.rarity_day===r.rarity_night));
  if(multi!==null)a.deepEqual(choice.multi.hordes,[5]);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.equal([297,305,294,308,42,302,303,75,76,339,340,118,129].flatMap(rowsFor).length,61);
 a.equal(new Set([297,305,294,308,42,302,303,75,76,339,340,118,129].flatMap(id=>rowsFor(id).map(r=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_day])))).size,61);
 a.equal(D.resultEncounterAreas(rowsFor(42)).multi.rate.method,'Surf horde');
 a.ok(rowsFor(75).every(r=>r.condition_subarea==='B1F'));a.ok(rowsFor(339).every(r=>r.condition_subarea==='B2F'));
 a.ok(D.displayEncounterRows({id:42}).some(r=>r.location_name==='Pokémon Tower'));a.ok(D.displayEncounterRows({id:75}).some(r=>r.location_name==='Rock Tunnel'));a.ok(D.displayEncounterRows({id:118}).some(r=>r.location_name==='Route 102'));a.ok(D.displayEncounterRows({id:129}).some(r=>r.location_name==='Lake of Rage'));
 });

 test('Reviewed fixture: Oreburgh Mine and Ravaged Path preserve matched numeric encounter windows and method-specific rates',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 for(const [area,id,count,single,multi,method] of [['Oreburgh Mine',74,8,100,100,'Rock Smash'],['Oreburgh Mine',41,7,25,100,'Cave'],['Oreburgh Mine',95,7,15,100,'Cave'],['Ravaged Path',74,4,100,50,'Rock Smash'],['Ravaged Path',41,6,50,50,'Cave'],['Ravaged Path',54,7,65,100,'Surf'],['Ravaged Path',42,3,10,2.5,'Surf'],['Ravaged Path',55,2,15,null,'Surf'],['Ravaged Path',129,2,100,null,'Old Rod'],['Ravaged Path',339,1,45,null,'Good Rod'],['Ravaged Path',130,1,55,null,'Super Rod'],['Ravaged Path',340,1,45,null,'Super Rod']]){
  const rows=rowsFor(id,area),choice=D.resultEncounterAreas(rows);a.equal(rows.length,count);a.equal(choice.single.rate.percent,single);a.equal(choice.single.rate.method,method);a.equal(choice.multi?.rate?.percent??null,multi);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));
  if(area==='Oreburgh Mine')a.deepEqual([...new Set(rows.map(r=>r.condition_subarea))],['RDC','Ss1']);
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const psy=rowsFor(54,'Ravaged Path');a.ok(psy.some(r=>r.type==='Surf horde'&&r.is_horde_5x&&r.rarity_night==='3%'&&r.rarity_day==='2.5%'));a.ok(psy.some(r=>r.type==='Sweet Scent horde'&&r.is_horde_3x&&r.rarity_day==='100%'));
 a.ok(D.displayEncounterRows({id:74}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Mt. Moon'));a.ok(D.displayEncounterRows({id:54}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Seafoam Islands'));
 });

 test('Reviewed fixture: Eterna Forest and Old Chateau numeric windows preserve distinct season, method, time and floor',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 for(const [area,id,count,single,multi] of [["Eterna Forest",43,2,10,2.5],["Eterna Forest",69,2,10,2.5],["Eterna Forest",92,6,15,3],["Eterna Forest",163,2,10,null],["Eterna Forest",198,3,15,null],["Eterna Forest",200,3,15,2.5],["Eterna Forest",265,5,25,2.5],["Eterna Forest",266,4,15,2.5],["Eterna Forest",267,2,10,null],["Eterna Forest",268,4,15,2.5],["Eterna Forest",269,2,10,null],["Eterna Forest",353,1,5,null],["Eterna Forest",399,3,20,null],["Eterna Forest",401,3,10,null],["Eterna Forest",406,3,25,2],["Eterna Forest",427,4,35,2.5],["Old Chateau",92,10,95,5],["Old Chateau",353,5,20,5]]){
  const rows=rowsFor(id,area),choice=D.resultEncounterAreas(rows);a.equal(rows.length,count);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));if(multi!==null){a.deepEqual(choice.multi.hordes,[3]);a.equal(choice.multi.rate.method,area==='Eterna Forest'?'Tall Grass horde':'Inside horde');}
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 a.ok(rowsFor(198,'Eterna Forest').every(r=>r.rarity_day===null&&r.rarity_morning===null));
 a.equal(new Set(rowsFor(92,'Old Chateau').map(r=>r.condition_subarea)).size,3);
 a.ok(rowsFor(92,'Old Chateau').some(r=>r.condition_subarea==='RDC'&&r.season==='All year'&&r.is_horde_3x));
 a.ok(D.displayEncounterRows({id:92}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Pokémon Tower'));
 a.ok(D.displayEncounterRows({id:353}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Mt. Pyre'));
 });

 test('Wayward Cave matched ordinary encounter rates preserve Gible basement restriction and distinct horde methods',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Wayward Cave');
 for(const [id,count,single,multi,floors] of [[436,6,35,3.5,2],[74,8,100,3.5,2],[95,5,20,5,2],[41,7,25,5,2],[443,4,30,1.5,1]]){
  const rows=rowsFor(id),choice=D.resultEncounterAreas(rows);a.equal(rows.length,count);a.equal(choice.single.rate.percent,single);a.equal(choice.multi.rate.percent,multi);a.deepEqual(choice.multi.hordes,[3]);a.equal(choice.multi.rate.method,'Cave horde');
  a.equal(new Set(rows.map(r=>r.condition_subarea)).size,floors);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.rarity_morning===r.rarity_day&&r.rarity_day===r.rarity_night));
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 const gible=rowsFor(443);a.ok(gible.every(r=>r.condition_subarea==='B1F'));a.ok(gible.some(r=>r.season==='Summer'&&r.rarity_day==='30%'&&!r.is_horde_3x));a.ok(gible.some(r=>r.season==='Spring / Summer'&&r.rarity_day==='1.5%'&&r.is_horde_3x));
 a.equal(D.resultEncounterAreas(rowsFor(74)).single.rate.method,'Rock Smash');a.ok(rowsFor(74).some(r=>r.type==='Rock Smash'&&r.condition_subarea==='1F'&&r.min_level===21&&r.max_level===22));
 a.ok(D.displayEncounterRows({id:74}).some(r=>r.location_name==='Mt. Moon'));a.ok(D.displayEncounterRows({id:95}).some(r=>r.location_name==='Oreburgh Mine'));
 a.equal([436,74,95,41,443].flatMap(rowsFor).length,30);
 });

 test('Mt. Coronet 2F and 3F match published cave windows while keeping night-only rates unknown by day',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Mt. Coronet'&&['2F','3F'].includes(r.condition_subarea));
 for(const [id,count,single,multi] of [[437,7,25,5],[42,8,20,2.5],[67,4,15,2.5],[75,3,15,2.5],[308,3,20,2.5],[35,2,10,null],[215,2,5,null],[299,2,5,null],[358,2,5,null],[436,2,5,null]]){
  const rows=rowsFor(id),choice=D.resultEncounterAreas(rows);a.equal(rows.length,count);a.equal(choice.single.rate.percent,single);a.equal(choice.multi?.rate?.percent??null,multi);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));a.deepEqual([...new Set(rows.map(r=>r.condition_subarea))],['2F','3F']);if(multi!==null){a.deepEqual(choice.multi.hordes,[5]);a.equal(choice.multi.rate.method,'Cave horde');}
  const imported=[{region_name:'Kanto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id,locations:imported}),imported);
 }
 for(const id of [35,215])a.ok(rowsFor(id).every(r=>r.rarity_morning===null&&r.rarity_day===null));
 a.ok(rowsFor(437).some(r=>r.condition_subarea==='3F'&&r.season==='Winter'&&r.is_horde_5x&&r.rarity_day==='5%'));
 a.ok(rowsFor(42).some(r=>r.condition_subarea==='2F'&&r.rarity_night==='20%'&&r.rarity_day==='15%'));
 a.ok(D.displayEncounterRows({id:299}).some(r=>r.location_name==='Chargestone Cave'));a.ok(D.displayEncounterRows({id:436}).some(r=>r.location_name==='Wayward Cave'));
 });

test('New regional samples coexist with earlier Kanto records and participate in global ranking',()=>{
 const oddish=D.displayEncounterRows({id:43,locations:[]}).filter(r=>!r.reference_snapshot_date&&(r.region_name==='Sinnoh'&&r.location_name==='Eterna Forest'||r.region_name==='Kanto'&&['Route 1','Viridian Forest','Berry Forest'].includes(r.location_name)));
 a.equal(oddish.filter(r=>(r.region_name==='Kanto'&&!['Route 2','Route 3','Route 4','Route 5','Route 6','Route 7','Route 8','Route 9','Route 10','Route 11','Route 12','Route 13','Route 14','Route 15','Route 16','Route 17','Route 18','Route 19','Route 20','Route 21','Route 22','Route 23','Route 24','Route 25','Pallet Town','Viridian City','Cerulean City'].includes(r.location_name))||(r.region_name==='Sinnoh'&&r.location_name==='Eterna Forest')).length,5);a.equal(oddish.filter(r=>r.region_name==='Kanto'&&!['Route 2','Route 3','Route 4','Route 5','Route 6','Route 7','Route 8','Route 9','Route 10','Route 11','Route 12','Route 13','Route 14','Route 15','Route 16','Route 17','Route 18','Route 19','Route 20','Route 21','Route 22','Route 23','Route 24','Route 25','Pallet Town','Viridian City','Cerulean City'].includes(r.location_name)).length,3);a.equal(oddish.filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Eterna Forest').length,2);
 const oddishBest=D.resultEncounterAreas(oddish);a.equal(oddishBest.single.area,'Viridian Forest');a.equal(oddishBest.single.rate.percent,25);a.equal(oddishBest.multi.rate.percent,50);
 const psyduck=D.displayEncounterRows({id:54,locations:[]}).filter(r=>!r.reference_snapshot_date&&['Seafoam Islands','Ravaged Path'].includes(r.location_name));a.equal(psyduck.length,10);a.equal(psyduck.filter(r=>r.region_name==='Kanto'&&r.location_name==='Seafoam Islands').length,3);a.equal(psyduck.filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Ravaged Path').length,7);
 const best=D.resultEncounterAreas(psyduck);a.equal(best.single.region,'Sinnoh');a.equal(best.single.area,'Ravaged Path');a.equal(best.single.rate.percent,65);a.equal(best.multi.rate.percent,100);a.equal(best.multi.rate.method,'Sweet Scent horde');a.deepEqual(best.multi.hordes,[3]);
 const kanto=D.resultEncounterAreas(psyduck.filter(r=>r.region_name==='Kanto'));a.equal(kanto.single.area,'Seafoam Islands');a.equal(kanto.single.rate.percent,15);a.equal(kanto.multi.rate.percent,2.5);a.deepEqual(kanto.multi.hordes,[5]);
 const imported=[{region_name:'Hoenn',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Mt. Coronet 4F north and south preserve distinct cave, fishing, Surf and Rock Smash records',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Mt. Coronet'&&['4F North','4F South'].includes(r.condition_subarea));
 const counts=[[35,2],[42,11],[67,5],[75,7],[215,2],[299,3],[308,4],[358,3],[437,4],[41,1],[129,2],[130,1],[147,2],[148,1],[339,1],[340,2],[476,1]];let all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows);}
 a.equal(all.filter(r=>r.condition_subarea==='4F North').length,18);a.equal(all.filter(r=>r.condition_subarea==='4F South').length,34);
 const has=(id,floor,season,rate,horde,method)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.season===season&&r.rarity_day===rate&&r.is_horde_5x===horde&&r.type===method);
 a.ok(has(42,'4F North','Autumn','5%',true,'Cave horde'));a.ok(has(42,'4F South','All year','5%',true,'Surf horde'));a.ok(has(75,'4F South','All year','75%',false,'Rock Smash'));a.ok(has(476,'4F South','All year','5%',false,'Rock Smash'));a.ok(has(147,'4F South','Winter','10%',false,'Super Rod'));a.ok(has(129,'4F South','All year','100%',false,'Old Rod'));
 a.ok(rowsFor(35).every(r=>r.rarity_day===null&&r.rarity_morning===null&&r.rarity_night==='10%'));a.ok(rowsFor(215).every(r=>r.rarity_day===null&&r.rarity_morning===null&&r.rarity_night==='5%'));
 const zubat=D.resultEncounterAreas(rowsFor(41));a.equal(zubat.single.rate.percent,85);a.equal(zubat.single.rate.method,'Surf');a.equal(zubat.multi,null);
 a.ok(D.displayEncounterRows({id:147}).some(r=>r.location_name==="Dragon's Den"));a.ok(D.displayEncounterRows({id:42}).some(r=>r.condition_subarea==='2F'&&r.location_name==='Mt. Coronet'));
});

test('Mt. Coronet 5F and 6F keep distinct seasonal cave and five-member horde rates',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Mt. Coronet'&&['5F','6F'].includes(r.condition_subarea));
 const counts=[[35,2],[42,7],[67,3],[75,4],[215,4],[299,2],[308,5],[358,3],[437,8]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&['Cave','Cave horde'].includes(r.type)));a.deepEqual([...new Set(rows.map(r=>r.condition_subarea))],['5F','6F']);all.push(...rows);}
 a.equal(all.filter(r=>r.condition_subarea==='5F').length,18);a.equal(all.filter(r=>r.condition_subarea==='6F').length,20);
 const has=(id,floor,season,day,night)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.season===season&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x&&r.type==='Cave horde');
 a.ok(has(437,'5F','Winter','5%','2.5%'));a.ok(has(308,'6F','Autumn','5%','2.5%'));a.ok(has(215,'5F','Winter',null,'2.5%'));a.ok(has(215,'6F','Autumn',null,'2.5%'));a.ok(has(358,'6F','Spring','1%','1%'));
 a.ok(rowsFor(215).every(r=>r.rarity_morning===null&&r.rarity_day===null));a.ok(rowsFor(35).every(r=>r.rarity_morning===null&&r.rarity_day===null&&r.rarity_night==='10%'));
 const best=D.resultEncounterAreas(rowsFor(437));a.equal(best.single.rate.percent,25);a.equal(best.multi.rate.percent,5);a.deepEqual(best.multi.hordes,[5]);
 a.ok(D.displayEncounterRows({id:437}).some(r=>r.location_name==='Mt. Coronet'&&r.condition_subarea==='2F'));
});

test('Mt. Coronet lower floors keep separate entrance levels, horde sizes, water methods and seasonal rates',()=>{
 const floors=['1F East','1F North','1F West','B1F'];const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Mt. Coronet'&&floors.includes(r.condition_subarea));
 const counts=[[35,4],[41,10],[66,7],[74,8],[215,4],[299,8],[307,10],[358,4],[436,10],[42,10],[67,6],[75,7],[129,4],[130,2],[339,2],[340,2]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows);}
 a.deepEqual(floors.map(f=>all.filter(r=>r.condition_subarea===f).length),[20,17,33,28]);
 const has=(id,floor,season,method,min,max,day,night,size)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(307,'1F East','Summer','Cave horde',12,13,'5%','5%',3));a.ok(has(436,'B1F','Winter','Cave horde',32,33,'5%','5%',5));a.ok(has(74,'1F West','Autumn','Cave',17,20,'20%','15%',0));a.ok(has(42,'B1F','All year','Surf horde',32,33,'5%','5%',5));a.ok(has(299,'1F East','All year','Rock Smash',18,19,'25%','25%',0));a.ok(has(75,'B1F','All year','Rock Smash',38,39,'35%','35%',0));a.ok(has(340,'B1F','All year','Super Rod',30,40,'45%','45%',0));
 for(const id of [35,215])a.ok(rowsFor(id).every(r=>r.rarity_day===null&&r.rarity_morning===null));
 a.ok(D.displayEncounterRows({id:436}).some(r=>r.location_name==='Wayward Cave'));a.ok(D.displayEncounterRows({id:74}).some(r=>r.location_name==='Mt. Moon'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:307,locations:imported}),imported);
});

test('Mt. Coronet centre and slopes preserve distinct grass, cave and Rock Smash rates',()=>{
 const floors=['Centre','North Slope','South Slope'];const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Mt. Coronet'&&floors.includes(r.condition_subarea));
 const counts=[[35,3],[42,6],[67,12],[75,4],[76,1],[215,6],[299,6],[308,11],[358,4],[437,8],[164,5],[359,4],[459,7],[460,6],[476,2]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows);}
 a.deepEqual(floors.map(f=>all.filter(r=>r.condition_subarea===f).length),[21,32,32]);
 const has=(id,floor,season,method,day,night,size)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.season===season&&r.type===method&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===(size===5));
 a.ok(has(76,'Centre','All year','Rock Smash','10%','10%',0));a.ok(has(308,'Centre','Winter','Cave horde','5%','2.5%',5));a.ok(has(460,'North Slope','Winter','Tall Grass horde','5%','5%',5));a.ok(has(459,'South Slope','Winter','Tall Grass horde','5%','2.5%',5));a.ok(has(164,'South Slope','Summer','Tall Grass horde',null,'1.5%',5));a.ok(has(476,'South Slope','All year','Rock Smash','10%','10%',0));
 for(const id of [35,215,164])a.ok(rowsFor(id).every(r=>r.rarity_morning===null&&r.rarity_day===null));
 a.ok(D.displayEncounterRows({id:75}).some(r=>r.location_name==='Rock Tunnel'));a.ok(D.displayEncounterRows({id:437}).some(r=>r.location_name==='Mt. Coronet'&&r.condition_subarea==='2F'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:459,locations:imported}),imported);
});

test('Iron Island six cave subareas preserve grouped seasonal rates and ordinary five-member hordes',()=>{
 const floors=['1F','B1F East','B1F West','B2F East','B2F West','B3F West'];const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Iron Island'&&floors.includes(r.condition_subarea));
 const counts=[[41,5],[42,16],[74,15],[75,18],[95,9],[218,7]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.rarity_morning===r.rarity_day&&r.rarity_day===r.rarity_night));all.push(...rows);}
 a.deepEqual(floors.map(f=>all.filter(r=>r.condition_subarea===f).length),[11,12,13,11,11,12]);
 const has=(id,floor,season,method,min,max,rate)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_day===rate&&r.is_horde_5x===(method==='Cave horde'));
 a.ok(has(74,'1F','Winter','Cave',33,34,'35%'));a.ok(has(75,'B1F West','Spring','Cave horde',31,32,'5%'));a.ok(has(95,'B3F West','Winter','Cave horde',32,33,'5%'));a.ok(has(218,'B3F West','Summer','Cave horde',32,33,'2.5%'));a.ok(has(42,'B2F East','Summer / Winter','Cave horde',32,33,'2.5%'));
 const graveler=D.resultEncounterAreas(rowsFor(75));a.equal(graveler.single.rate.percent,60);a.equal(graveler.multi.rate.percent,5);a.deepEqual(graveler.multi.hordes,[5]);
 a.ok(D.displayEncounterRows({id:218}).some(r=>r.location_name==='Burned Tower'));a.ok(D.displayEncounterRows({id:75}).some(r=>r.location_name==='Mt. Coronet'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:95,locations:imported}),imported);
});

test('Iron Island exterior separates seasonal fishing and time-specific Surf hordes',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Iron Island'&&r.condition_subarea==='Outside');
 const counts=[[72,3],[73,5],[129,4],[130,3],[211,2],[278,3],[279,2],[363,1],[364,2],[456,3],[457,3]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows);}
 a.equal(all.length,31);a.equal(all.filter(r=>r.type.startsWith('Surf')).length,16);a.equal(all.filter(r=>r.type.endsWith('Rod')).length,15);
 const has=(id,season,method,min,max,day,night,horde)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(129,'All year','Old Rod',5,10,'100%','100%',false));a.ok(has(130,'Winter','Super Rod',30,40,'65%','65%',false));a.ok(has(457,'Summer','Super Rod',31,40,'50%','50%',false));a.ok(has(72,'Spring / Summer / Autumn','Surf',32,33,'45%','70%',false));a.ok(has(72,'Summer','Surf horde',30,31,'2.5%','5%',true));a.ok(has(73,'Autumn','Surf horde',30,31,'5%','5%',true));a.ok(has(364,'Winter','Surf horde',32,32,'2.5%','2.5%',true));
 a.ok(rowsFor(279).every(r=>r.rarity_night===null));a.ok(rowsFor(278).filter(r=>r.is_horde_5x).every(r=>r.rarity_night===null));
 const tentacool=D.resultEncounterAreas(rowsFor(72));a.equal(tentacool.single.rate.percent,70);a.equal(tentacool.multi.rate.percent,5);a.deepEqual(tentacool.multi.hordes,[5]);
 a.ok(D.displayEncounterRows({id:364}).some(r=>r.location_name==='Shoal Cave'));a.ok(D.displayEncounterRows({id:129}).some(r=>r.location_name==='Lake of Rage'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:72,locations:imported}),imported);
});

test('Reviewed fixture: Iron Island water records coexist with older lake and cave records and participate in global ranking',()=>{
 const karp=D.displayEncounterRows({id:129,locations:[]}).filter(r=>!r.reference_snapshot_date);const best=D.resultEncounterAreas(karp).single;
 a.equal(best.rate.percent,100);a.equal(best.rate.method,'Old Rod');
 const maxima=karp.filter(r=>r.type==='Old Rod'&&r.rarity_day==='100%');a.ok(maxima.some(r=>r.region_name==='Johto'&&r.location_name==='Lake of Rage'));a.ok(maxima.some(r=>r.region_name==='Sinnoh'&&r.location_name==='Iron Island'));a.ok(maxima.some(r=>r.region_name===best.region&&r.location_name===best.area));
 const gyara=D.resultEncounterAreas(D.displayEncounterRows({id:130,locations:[]}).filter(r=>!r.reference_snapshot_date));a.equal(gyara.single.region,'Sinnoh');a.equal(gyara.single.rate.percent,100);a.equal(gyara.single.area,'Victory Road');const route218=D.resultEncounterAreas(D.displayEncounterRows({id:130}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name==='Route 218'));a.equal(route218.single.rate.percent,75);const previous=D.resultEncounterAreas(D.displayEncounterRows({id:130}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&['Iron Island','Lake Valor','Lake Acuity','Route 214','Route 212','Route 209','Route 205','Route 228','Route 229','Eterna City','Pastoria City'].includes(r.location_name)));a.equal(previous.single.rate.percent,65);a.ok(['Iron Island','Lake Valor','Lake Acuity','Route 214','Route 212','Route 209','Route 205','Route 228','Route 229','Eterna City','Pastoria City'].includes(previous.single.area));const iron=D.resultEncounterAreas(D.displayEncounterRows({id:130}).filter(r=>!r.reference_snapshot_date).filter(r=>r.location_name==='Iron Island'));a.equal(iron.single.rate.season,'Winter');a.equal(gyara.multi.area,'Lake of Rage');a.equal(gyara.multi.rate.percent,5);a.equal(gyara.multi.rate.method,'Surf horde');
 for(const [id,hoennCount,sinnohCount,percent,horde] of [[363,4,1,25,5],[364,4,2,30,5]]){const rows=D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date);a.equal(rows.filter(r=>r.region_name==='Hoenn'&&r.location_name==='Shoal Cave').length,hoennCount);a.equal(rows.filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Iron Island').length,sinnohCount);const shoal=D.resultEncounterAreas(rows.filter(r=>r.region_name==='Hoenn'&&r.location_name==='Shoal Cave'));a.equal(shoal.single.area,'Shoal Cave');a.equal(shoal.single.rate.percent,percent);const global=D.resultEncounterAreas(rows);a.equal(global.single.rate.percent,id===364?50:30);if(id===364)a.equal(global.single.area,'Route 230');else a.equal(global.single.area,'Undella Town');a.equal(global.multi.rate.percent,horde);}
});

test('Reviewed fixture: Lake Verity separates low-level Sweet Scent from ordinary grass and Surf hordes and deduplicates water rows',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Lake Verity');
 const counts=[[54,2],[55,1],[63,1],[64,3],[118,1],[119,2],[122,1],[129,2],[130,1],[396,5],[397,3],[399,6],[400,4],[401,4],[404,4],[422,1],[423,2],[426,3]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,46);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,46);
 for(const [method,n] of [['Tall Grass',23],['Tall Grass horde',8],['Sweet Scent horde',6],['Surf',2],['Surf horde',1],['Old Rod',1],['Good Rod',3],['Super Rod',2]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(399,'Winter','Sweet Scent horde',2,2,'100%','100%',3));a.ok(has(404,'Autumn','Tall Grass horde',32,33,'5%','2.5%',5));a.ok(has(426,'Autumn','Tall Grass horde',32,33,null,'2.5%',5));a.ok(has(54,'All year','Surf',34,35,'85%','85%',0));a.ok(has(54,'All year','Surf horde',32,33,'5%','5%',5));a.ok(has(119,'All year','Good Rod',33,33,'5%','5%',0));
 a.ok(rowsFor(401).every(r=>r.rarity_day===null));a.ok(rowsFor(397).every(r=>r.rarity_night===null));a.equal(rowsFor(130).length,1);
 const global=D.resultEncounterAreas(D.displayEncounterRows({id:54}).filter(r=>!r.reference_snapshot_date));a.ok(['Lake Verity','Lake Acuity','Route 214','Route 212','Route 210','Route 209','Route 208','Route 204','Route 205','Route 203','Twinleaf Town','Eterna City','Celestic Town'].includes(global.single.area));a.equal(global.single.rate.percent,85);a.ok(['Ravaged Path','Oreburgh Gate'].includes(global.multi.area));a.equal(global.multi.rate.percent,100);a.equal(global.multi.rate.method,'Sweet Scent horde');
 a.ok(D.displayEncounterRows({id:399}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Route 201'));a.ok(D.displayEncounterRows({id:63}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Granite Cave'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Reviewed fixture: Lake Valor and Lake Acuity retain separate grouped seasons, restricted times, horde and fishing pools',()=>{
 const expected=[["Lake Valor",[[54,3],[55,5],[92,2],[93,3],[118,1],[119,1],[129,2],[130,1],[164,3],[358,1],[397,4],[400,4]]],["Lake Acuity",[[54,4],[55,5],[63,2],[64,4],[86,1],[118,1],[119,1],[129,2],[130,1],[164,2],[215,4],[358,2],[361,2],[400,6],[459,3]]]];
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);}
 a.deepEqual(totals,[30,40]);
 const has=(id,area,season,method,min,max,day,night,horde)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(400,'Lake Valor','Winter','Tall Grass',41,43,'45%','15%',false));a.ok(has(93,'Lake Valor','Summer / Autumn','Tall Grass horde',37,38,null,'2.5%',true));a.ok(has(55,'Lake Valor','All year','Surf',41,43,'55%','55%',false));a.ok(has(459,'Lake Acuity','Spring','Tall Grass',36,38,'45%','15%',false));a.ok(has(64,'Lake Acuity','Winter','Tall Grass horde',34,35,'5%','2.5%',true));a.ok(has(215,'Lake Acuity','Autumn / Winter','Tall Grass horde',34,35,null,'2.5%',true));a.ok(has(86,'Lake Acuity','Winter','Surf',37,38,'10%','10%',false));a.ok(has(54,'Lake Acuity','Winter','Surf',36,37,'75%','75%',false));
 for(const area of ['Lake Valor','Lake Acuity']){a.ok(has(129,area,'All year','Old Rod',5,10,'100%','100%',false));a.ok(has(130,area,'All year','Super Rod',30,40,'65%','65%',false));}
 for(const id of [92,93,164])a.ok(rowsFor(id,'Lake Valor').every(r=>r.rarity_day===null&&r.rarity_morning===null));for(const id of [215,361,164])a.ok(rowsFor(id,'Lake Acuity').every(r=>r.rarity_day===null&&r.rarity_morning===null));
 const psy=D.resultEncounterAreas(D.displayEncounterRows({id:54}).filter(r=>!r.reference_snapshot_date));a.equal(psy.single.rate.percent,85);a.ok(['Lake Acuity','Lake Verity','Route 214','Route 212','Route 210','Route 209','Route 208','Route 204','Route 205','Route 203','Twinleaf Town','Eterna City','Celestic Town'].includes(psy.single.area));a.equal(psy.multi.rate.percent,100);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:64,locations:imported}),imported);
});

test('Valor and Acuity Lakefront distinguish daytime, nighttime and seasonal ordinary grass hordes',()=>{
 const expected=[["Valor Lakefront",[[74,2],[75,3],[203,4],[228,3],[397,2],[400,4],[402,5]]],["Acuity Lakefront",[[42,1],[67,5],[164,3],[215,4],[220,4],[307,4],[308,3],[361,4],[459,6]]]];
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.ok(all.every(([,r])=>r.type==='Tall Grass'||r.type==='Tall Grass horde'));}
 a.deepEqual(totals,[23,34]);
 const has=(id,area,season,method,min,max,morning,day,night,horde)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(400,'Valor Lakefront','Summer','Tall Grass horde',23,24,'2%','2.5%','2.5%',true));a.ok(has(402,'Valor Lakefront','Summer','Tall Grass horde',23,24,'1%',null,'2.5%',true));a.ok(has(203,'Valor Lakefront','Autumn','Tall Grass horde',23,24,'5%','5%','5%',true));a.ok(has(459,'Acuity Lakefront','Spring','Tall Grass',36,37,'50%','50%','25%',false));a.ok(has(220,'Acuity Lakefront','Winter','Tall Grass horde',34,35,'5%','5%','2.5%',true));a.ok(has(361,'Acuity Lakefront','Spring / Winter','Tall Grass horde',34,35,null,null,'2.5%',true));
 a.ok(rowsFor(228,'Valor Lakefront').every(r=>r.rarity_day===null&&r.rarity_morning===null));a.ok(rowsFor(397,'Valor Lakefront').every(r=>r.rarity_night===null));a.ok(rowsFor(215,'Acuity Lakefront').every(r=>r.rarity_day===null&&r.rarity_morning===null));
 const global=D.resultEncounterAreas(D.displayEncounterRows({id:459}));a.ok(['Acuity Lakefront','Route 216','Route 217'].includes(global.single.area));a.equal(global.single.rate.percent,50);a.equal(global.multi.rate.percent,5);
 a.ok(D.displayEncounterRows({id:220}).some(r=>r.location_name==='Ice Path'));a.ok(D.displayEncounterRows({id:400}).some(r=>r.location_name==='Lake Valor'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:459,locations:imported}),imported);
});

test('Sinnoh Routes 216 and 217 retain separate snowy grass and horde encounter windows',()=>{
 const expected=[["Route 216",[[42,1],[67,5],[75,5],[164,3],[215,4],[307,6],[361,4],[447,1],[459,5]]],["Route 217",[[42,1],[67,4],[164,3],[215,5],[220,5],[307,4],[308,3],[361,3],[459,5]]]];
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.ok(all.every(([,r])=>r.type==='Tall Grass'||r.type==='Tall Grass horde'));}
 a.deepEqual(totals,[34,33]);
 const has=(id,area,season,method,min,max,morning,day,night,horde)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(447,'Route 216','All year','Tall Grass',35,38,'5%','5%',null,false));a.ok(has(215,'Route 216','Autumn / Winter','Tall Grass',36,37,null,null,'35%',false));a.ok(has(361,'Route 216','Autumn','Tall Grass horde',33,34,null,null,'2%',true));a.ok(has(75,'Route 216','Autumn','Tall Grass horde',33,34,'2.5%','2.5%','1.5%',true));a.ok(has(220,'Route 217','Spring','Tall Grass horde',34,35,'5%','5%','2.5%',true));a.ok(has(220,'Route 217','Summer / Autumn / Winter','Tall Grass horde',34,35,'2.5%','2.5%','2.5%',true));a.ok(has(459,'Route 217','Winter','Tall Grass',36,37,'45%','45%','20%',false));
 for(const area of ['Route 216','Route 217'])for(const id of [42,164,215,361])a.ok(rowsFor(id,area).every(r=>r.rarity_day===null&&r.rarity_morning===null));
 const riolu=D.resultEncounterAreas(rowsFor(447,'Route 216'));a.equal(riolu.single.rate.percent,5);a.equal(riolu.multi,null);const snover=D.resultEncounterAreas(D.displayEncounterRows({id:459}));a.equal(snover.single.rate.percent,50);a.equal(snover.multi.rate.percent,5);
 a.ok(D.displayEncounterRows({id:220}).some(r=>r.location_name==='Ice Path'));a.ok(D.displayEncounterRows({id:459}).some(r=>r.location_name==='Acuity Lakefront'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:447,locations:imported}),imported);
});

test('Sinnoh Routes 214 and 215 distinguish five and three member grass hordes from water and Rock Smash',()=>{
 const expected=[["Route 214",[[41,1],[54,2],[55,1],[74,4],[75,6],[77,4],[111,4],[118,1],[119,1],[129,2],[130,1],[185,1],[203,4],[228,3],[402,5],[434,4]]],["Route 215",[[63,3],[64,2],[74,4],[77,4],[108,2],[123,2],[183,4],[397,3],[402,4]]]];
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.ok(all.every(([,r])=>area==='Route 214'?!r.is_horde_3x:!r.is_horde_5x));}
 a.deepEqual(totals,[44,28]);
 const has=(id,area,season,method,min,max,morning,day,night,size)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(74,'Route 214','All year','Rock Smash',26,27,'90%','90%','90%',0));a.ok(has(111,'Route 214','Autumn','Tall Grass horde',21,22,'5%','5%','2.5%',5));a.ok(has(54,'Route 214','All year','Surf horde',29,30,'5%','5%','5%',5));a.ok(has(183,'Route 215','Summer','Tall Grass',22,23,'7.5%','12.5%','17.5%',0));a.ok(has(183,'Route 215','Winter','Tall Grass horde',20,21,'5%','5%','5%',3));a.ok(has(123,'Route 215','Summer','Tall Grass',23,24,'7.5%','7.5%','7.5%',0));
 a.ok(rowsFor(228,'Route 214').every(r=>r.rarity_day===null&&r.rarity_morning===null));a.ok(rowsFor(397,'Route 215').every(r=>r.rarity_night===null));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:123,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Route 213 preserves coastal grass and Surf pools, seasonal fishing and Rock Smash',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 213');const counts=[[72,4],[73,1],[74,1],[75,1],[114,2],[129,2],[130,2],[223,1],[224,1],[278,7],[279,1],[319,2],[418,5],[419,2],[422,9],[423,1],[441,2]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,44);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,44);
 for(const [method,n] of [["Surf",8],["Surf horde",8],["Rock Smash",2],["Tall Grass",12],["Tall Grass horde",6],["Old Rod",1],["Good Rod",2],["Super Rod",5]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,horde)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(422,'Summer / Autumn / Winter','Tall Grass',26,28,'30%','30%','45%',false));a.ok(has(422,'Spring','Surf horde',29,30,'1.5%','1.5%','2.5%',true));a.ok(has(278,'Autumn / Winter','Surf horde',29,30,'2.5%','2.5%',null,true));a.ok(has(72,'All year','Surf',31,32,'45%','45%','55%',false));a.ok(has(74,'All year','Rock Smash',29,30,'75%','75%','75%',false));a.ok(has(319,'Autumn','Super Rod',30,40,'10%','10%','10%',false));a.ok(has(130,'Spring / Summer / Winter','Super Rod',30,40,'60%','60%','60%',false));
 a.ok(rowsFor(441).every(r=>r.rarity_night===null));a.ok(rowsFor(279).every(r=>r.rarity_night===null));
 const shellos=D.resultEncounterAreas(rowsFor(422));a.equal(shellos.single.rate.percent,45);a.equal(shellos.multi.rate.percent,5);a.deepEqual(shellos.multi.hordes,[5]);a.ok(D.displayEncounterRows({id:422}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Lake Verity'));a.ok(D.displayEncounterRows({id:72}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Iron Island'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:422,locations:imported}),imported);
});

test('Ponyta preserves Unova Route 6 and both added Sinnoh routes',()=>{
 const rows=D.displayEncounterRows({id:77,locations:[]});for(const [region,area,count] of [['Unova','Route 6',1],['Sinnoh','Route 214',4],['Sinnoh','Route 215',4]])a.equal(rows.filter(r=>r.region_name===region&&r.location_name===area).length,count);
 const prior=D.resultEncounterAreas(rows.filter(r=>r.region_name==='Sinnoh'&&!['Route 206','Route 207','Route 210'].includes(r.location_name)));a.ok(['Route 211','Route 214'].includes(prior.single.area));a.equal(prior.single.rate.percent,25);a.equal(prior.multi.rate.percent,5);a.deepEqual(prior.multi.hordes,[5]);const prior210=D.resultEncounterAreas(rows.filter(r=>r.region_name==='Sinnoh'&&!['Route 206','Route 207'].includes(r.location_name)));a.equal(prior210.single.area,'Route 210');a.equal(prior210.single.rate.percent,30);a.equal(prior210.multi.rate.percent,5);const best=D.resultEncounterAreas(rows.filter(r=>r.region_name==='Sinnoh'));a.equal(best.single.area,'Route 206');a.equal(best.single.rate.percent,40);a.equal(best.multi.rate.percent,5);
});

test('Reviewed fixture: Route 212 North and South keep distinct grass, Surf, rod and seasonal horde pools',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 212'&&r.condition_subarea===sub);const expected=[["North",[[54,2],[55,1],[118,1],[119,1],[129,2],[130,1],[183,6],[280,2],[281,1],[315,5],[396,3],[397,2],[402,4],[406,3]]],["South",[[72,2],[73,2],[114,1],[129,2],[130,1],[194,5],[195,6],[223,1],[224,1],[315,5],[339,1],[340,1],[400,4],[402,4],[418,3],[422,7],[423,4],[453,3]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 212 · '+sub&&!r.is_horde_3x));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);}
 a.deepEqual(totals,[34,53]);
 const has=(id,sub,season,method,min,max,morning,day,night,horde)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(183,'North','Winter','Tall Grass',27,29,'30%','30%','50%',false));a.ok(has(315,'North','Spring','Tall Grass horde',25,26,'3%','5%',null,true));a.ok(has(402,'North','Spring / Autumn','Tall Grass horde',25,26,'2%',null,'5%',true));a.ok(has(130,'North','All year','Super Rod',30,40,'65%','65%','65%',false));a.ok(has(130,'South','All year','Super Rod',30,40,'50%','50%','50%',false));a.ok(has(423,'South','Summer / Winter','Surf horde',30,30,'5%','5%','5%',true));a.ok(has(194,'South','Spring','Tall Grass horde',25,26,null,null,'1.5%',true));a.ok(has(422,'South','Autumn','Tall Grass horde',25,26,'5%','5%','2.5%',true));
 a.ok(rowsFor(194,'South').every(r=>r.rarity_day===null&&r.rarity_morning===null));a.ok(rowsFor(406,'North').every(r=>r.rarity_night===null));a.ok(D.displayEncounterRows({id:194}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Union Cave'));a.ok(D.displayEncounterRows({id:183}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Route 215'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:315,locations:imported}),imported);
});

test('Route 211 East and West preserve distinct level windows, rock encounters and horde sizes',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 211'&&r.condition_subarea===sub);const expected=[["East",[[41,2],[67,2],[75,4],[77,4],[164,2],[220,2],[299,1],[307,4],[322,2],[323,1],[358,1],[436,3]]],["West",[[41,2],[66,2],[74,3],[77,4],[163,1],[220,2],[299,1],[307,3],[322,2],[358,1],[399,3],[436,3]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 211 · '+sub&&(sub==='East'?!r.is_horde_3x:!r.is_horde_5x)));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);}
 a.deepEqual(totals,[28,27]);
 const has=(id,sub,season,method,min,max,morning,day,night,size)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(75,'East','All year','Rock Smash',35,36,'90%','90%','90%',0));a.ok(has(74,'West','All year','Rock Smash',18,19,'90%','90%','90%',0));a.ok(has(307,'East','Spring','Tall Grass horde',28,29,'5%','5%','2.5%',5));a.ok(has(307,'West','Spring / Winter','Tall Grass horde',12,13,'2.5%','2.5%','2.5%',3));a.ok(has(41,'West','Summer','Tall Grass',14,16,null,null,'5%',0));a.ok(has(41,'East','Summer / Winter','Tall Grass',30,32,null,null,'5%',0));
 const croagunk=D.displayEncounterRows({id:453});a.ok(croagunk.some(r=>r.region_name==='Unova'&&r.location_name==='Pinwheel Forest'));a.ok(croagunk.some(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 212'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:307,locations:imported}),imported);
});

test('Route 210 North and South preserve fog-route and southern grass, distinct horde sizes and northern water pools',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 210'&&r.condition_subarea===sub);const expected=[["North",[[54,5],[55,1],[66,2],[67,1],[74,1],[75,1],[123,2],[129,2],[130,1],[163,2],[164,1],[307,3],[333,4],[339,1],[340,2],[400,3]]],["South",[[74,6],[77,7],[113,1],[122,1],[123,2],[163,3],[164,3],[185,2],[228,2],[315,5],[397,2],[402,5]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 210 · '+sub&&(sub==='North'?!r.is_horde_3x:!r.is_horde_5x)));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);if(sub==='South')a.ok(all.every(([,r])=>r.type==='Tall Grass'||r.type==='Tall Grass horde'));}
 a.deepEqual(totals,[32,39]);
 const has=(id,sub,season,method,min,max,morning,day,night,size)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(74,'North','All year','Rock Smash',32,33,'65%','65%','65%',0));a.ok(has(340,'North','All year','Good Rod',30,30,'5%','5%','5%',0));a.ok(has(54,'North','Autumn','Tall Grass horde',27,28,'2%','2%','5%',5));a.ok(has(333,'North','Spring','Tall Grass horde',27,28,'5%','5%',null,5));a.ok(has(74,'South','Winter','Tall Grass',20,22,'32.5%','32.5%','27.5%',0));a.ok(has(77,'South','Summer','Tall Grass horde',19,20,'3%','5%','2%',3));a.ok(has(228,'South','Autumn','Tall Grass horde',19,20,null,null,'1%',3));a.ok(has(113,'South','All year','Tall Grass',21,23,'2.5%','2.5%','2.5%',0));
 a.ok(rowsFor(333,'North').every(r=>r.rarity_night===null));a.ok(rowsFor(402,'South').every(r=>r.rarity_day===null));const pony=D.resultEncounterAreas(rowsFor(77,'South'));a.equal(pony.single.rate.percent,30);a.equal(pony.multi.rate.percent,5);a.deepEqual(pony.multi.hordes,[3]);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:333,locations:imported}),imported);
});

test('Reviewed fixture: Route 209 exterior retains exact outdoor grass, water and horde windows without tower conflation',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 209'&&!r.condition_subarea);const counts=[[41,4],[54,2],[55,1],[92,3],[113,1],[118,1],[119,1],[122,1],[129,2],[130,1],[185,1],[228,3],[280,3],[315,4],[355,3],[396,4],[397,3],[399,2],[400,6]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,46);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,46);for(const [method,n] of [["Tall Grass",27],["Tall Grass horde",11],["Surf",2],["Surf horde",1],["Good Rod",2],["Super Rod",2],["Old Rod",1]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(400,'Spring','Tall Grass',21,22,'17.5%','17.5%','37.5%',0));a.ok(has(400,'Autumn','Tall Grass horde',17,18,'5%','5%','2%',3));a.ok(has(280,'Spring','Tall Grass horde',17,18,'1%','1%',null,3));a.ok(has(355,'Autumn / Winter','Tall Grass',19,21,null,null,'15%',0));a.ok(has(54,'All year','Surf horde',29,30,'5%','5%','5%',5));a.ok(has(130,'All year','Super Rod',30,40,'65%','65%','65%',0));
 for(const id of [41,92,228,355])a.ok(rowsFor(id).every(r=>r.rarity_morning===null&&r.rarity_day===null));a.equal(rowsFor(440).length,0);a.equal(rowsFor(342).length,0);a.ok(D.displayEncounterRows({id:355}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Mt. Pyre'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:355,locations:imported}),imported);
});

test('Reviewed fixture: Lost Tower aligns French ground-floor numbering to Tower 1F through 5F and keeps exact encounter windows',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 209'&&r.condition_subarea===sub);const expected=[["Tower 1F",[[41,4],[92,6],[198,4],[200,2],[355,4]]],["Tower 2F",[[41,4],[92,6],[198,4],[200,2],[355,4]]],["Tower 3F",[[41,3],[42,2],[92,5],[198,4],[200,2],[355,4]]],["Tower 4F",[[41,4],[42,2],[92,4],[198,3],[200,2],[355,4]]],["Tower 5F",[[41,3],[42,3],[92,6],[198,4],[200,3],[355,3]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 209 · '+sub&&!r.is_horde_5x&&r.is_horde_3x===(r.type==='Cave horde')));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);}
 a.deepEqual(totals,[20,20,20,19,22]);
 const has=(id,sub,season,method,min,max,morning,day,night,horde)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===horde);
 a.ok(has(355,'Tower 1F','Spring','Cave horde',19,20,'2.5%','2.5%','2.5%',true));a.ok(has(355,'Tower 2F','Summer','Cave horde',19,20,'2.5%','2.5%','2.5%',true));a.ok(has(355,'Tower 3F','Autumn','Cave horde',19,20,'2.5%','2.5%','2.5%',true));a.ok(has(355,'Tower 4F','Winter','Cave horde',19,20,'2.5%','2.5%','2.5%',true));a.ok(has(92,'Tower 1F','Summer','Cave horde',19,20,'5%','5%','5%',true));a.ok(has(92,'Tower 2F','Spring','Cave horde',19,20,'5%','5%','2.5%',true));a.ok(has(92,'Tower 4F','All year','Cave horde',19,20,'2.5%','2.5%','2.5%',true));a.ok(has(200,'Tower 5F','Autumn','Cave horde',19,20,null,null,'2.5%',true));a.ok(has(41,'Tower 4F','Spring / Summer','Cave',21,23,'35%','35%','20%',false));
 const gastly=D.resultEncounterAreas(expected.flatMap(([sub])=>rowsFor(92,sub)));a.equal(gastly.single.rate.percent,55);a.equal(gastly.multi.rate.percent,5);a.deepEqual(gastly.multi.hordes,[3]);a.ok(D.displayEncounterRows({id:92}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Route 209'&&!r.condition_subarea&&r.type==='Tall Grass'));a.ok(D.displayEncounterRows({id:355}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Mt. Pyre'));a.ok(expected.every(([sub])=>rowsFor(353,sub).length===0));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:200,locations:imported}),imported);
});

test('Reviewed fixture: Route 208 preserves all matched numeric grass, water, fishing and Rock Smash windows',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 208');const counts=[[41,2],[54,5],[55,1],[66,4],[74,1],[118,1],[119,1],[129,2],[130,1],[280,2],[299,1],[307,3],[315,4],[339,1],[340,1],[399,4],[400,2],[406,3],[434,4]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,43);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,43);for(const [method,n] of [["Tall Grass",22],["Tall Grass horde",9],["Surf",2],["Surf horde",1],["Rock Smash",2],["Good Rod",3],["Super Rod",3],["Old Rod",1]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(54,'Spring','Tall Grass horde',16,17,'2%','2%','5%',3));a.ok(has(54,'Winter','Tall Grass horde',16,17,'2.5%','2.5%','3%',3));a.ok(has(54,'All year','Surf horde',29,30,'5%','5%','5%',5));a.ok(has(66,'Autumn','Tall Grass horde',16,17,'5%','5%','2.5%',3));a.ok(has(307,'Summer','Tall Grass horde',16,17,'2.5%','2.5%','5%',3));a.ok(has(280,'Spring','Tall Grass horde',16,17,'1%','1%',null,3));a.ok(has(74,'All year','Rock Smash',21,22,'90%','90%','90%',0));a.ok(has(339,'All year','Good Rod',20,30,'25%','25%','25%',0));
 for(const id of [315,406])a.ok(rowsFor(id).every(r=>r.rarity_night===null));for(const id of [41,434])a.ok(rowsFor(id).every(r=>r.rarity_morning===null&&r.rarity_day===null));a.equal(rowsFor(333).length,0);a.ok(rowsFor(130).every(r=>r.type==='Super Rod'));a.ok(D.displayEncounterRows({id:54}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Ravaged Path'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Routes 206 and 207 preserve exact seasonal grass and three-member horde windows',()=>{
 const expected=[["Route 206",[[41,2],[66,5],[74,5],[77,5],[207,3],[322,1],[401,4],[402,3],[434,4],[436,6]]],["Route 207",[[41,2],[66,6],[74,5],[77,5],[401,4],[434,2]]]];
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_5x&&r.is_horde_3x===(r.type==='Tall Grass horde')));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.ok(all.every(([,r])=>r.type==='Tall Grass'||r.type==='Tall Grass horde'));a.equal(all.filter(([,r])=>r.is_horde_3x).length,area==='Route 206'?9:7);}
 a.deepEqual(totals,[38,24]);
 const has=(id,area,season,method,min,max,morning,day,night,horde)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===horde);
 a.ok(has(77,'Route 206','Summer','Tall Grass',18,19,'35%','40%','10%',false));a.ok(has(436,'Route 206','Summer','Tall Grass horde',15,16,'5%','5%','2.5%',true));a.ok(has(207,'Route 206','Winter','Tall Grass horde',15,16,null,null,'1.5%',true));a.ok(has(66,'Route 207','Winter','Tall Grass',7,9,'50%','50%','40%',false));a.ok(has(66,'Route 207','Autumn','Tall Grass horde',5,6,'5%','5%','2.5%',true));a.ok(has(401,'Route 207','Spring','Tall Grass horde',5,6,'2%',null,'3%',true));
 for(const area of ['Route 206','Route 207']){a.ok(rowsFor(401,area).every(r=>r.rarity_day===null));a.ok(rowsFor(434,area).every(r=>r.rarity_morning===null&&r.rarity_day===null));}a.equal(rowsFor(472,'Route 206').length,0);a.equal(rowsFor(449,'Route 207').length,0);
 const pony=D.resultEncounterAreas(rowsFor(77,'Route 206'));a.equal(pony.single.rate.percent,40);a.equal(pony.multi.rate.percent,5);a.deepEqual(pony.multi.hordes,[3]);a.ok(D.displayEncounterRows({id:436}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Wayward Cave'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:207,locations:imported}),imported);
});

test('Reviewed fixture: Route 204 North and South distinguish ordinary grass hordes from conditional Sweet Scent and water',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 204'&&r.condition_subarea===sub);const expected=[["North",[[41,3],[265,4],[396,5],[399,6],[401,4],[403,4],[406,6]]],["South",[[41,3],[54,2],[55,1],[118,1],[119,1],[129,2],[130,1],[265,6],[396,4],[399,5],[401,4],[403,4],[406,5]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 204 · '+sub));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.equal(all.filter(([,r])=>r.type==='Tall Grass horde').length,sub==='North'?9:0);a.equal(all.filter(([,r])=>r.type==='Sweet Scent horde').length,sub==='South'?8:0);}
 a.deepEqual(totals,[32,39]);
 const has=(id,sub,season,method,min,max,morning,day,night,size)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(403,'North','Winter','Tall Grass horde',6,7,'3%','3%','5%',3));a.ok(has(403,'South','Winter','Sweet Scent horde',2,3,'100%','100%','100%',3));a.ok(has(265,'South','Spring','Sweet Scent horde',2,3,'100%','100%','50%',3));a.ok(has(406,'South','Summer','Sweet Scent horde',2,3,'33.33%','50%',null,3));a.ok(has(401,'South','Summer','Sweet Scent horde',2,3,'33.33%',null,'50%',3));a.ok(has(54,'South','All year','Surf horde',29,30,'5%','5%','5%',5));a.ok(has(129,'South','All year','Good Rod',20,30,'55%','55%','55%',0));
 const shinx=D.resultEncounterAreas(rowsFor(403,'South'));a.equal(shinx.single.rate.percent,30);a.equal(shinx.multi.rate.percent,100);a.equal(shinx.multi.rate.method,'Sweet Scent horde');a.deepEqual(shinx.multi.hordes,[3]);a.ok(rowsFor(406,'North').every(r=>r.rarity_night===null));a.ok(rowsFor(401,'South').every(r=>r.rarity_day===null));a.equal(rowsFor(183,'North').length,0);a.equal(rowsFor(284,'South').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:403,locations:imported}),imported);
});

test('Reviewed fixture: Route 205 North and South retain distinct fishing pools, ordinary grass and Surf horde sizes',()=>{
 const rowsFor=(id,sub)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 205'&&r.condition_subarea===sub);const expected=[["North",[[43,2],[54,2],[55,1],[129,2],[130,1],[163,2],[265,4],[266,2],[267,1],[268,2],[269,1],[339,1],[340,1],[399,5],[401,4],[406,5],[417,4],[418,3],[422,2]]],["South",[[69,2],[72,3],[73,2],[90,2],[129,4],[130,3],[240,1],[278,3],[279,1],[399,2],[417,2],[418,4],[422,7],[423,1],[456,3],[457,3]]]];const totals=[];
 for(const [sub,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,sub);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.location_name_full==='Route 205 · '+sub));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.equal(all.filter(([,r])=>r.is_horde_3x).length,7);a.equal(all.filter(([,r])=>r.is_horde_5x).length,sub==='North'?1:4);}
 a.deepEqual(totals,[45,43]);
 const has=(id,sub,season,method,min,max,morning,day,night,size)=>rowsFor(id,sub).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(54,'North','All year','Surf',31,33,'85%','85%','85%',0));a.ok(has(417,'North','Spring','Tall Grass horde',11,12,'5%','5%','2.5%',3));a.ok(has(43,'North','Spring','Tall Grass horde',11,12,null,null,'2.5%',3));a.ok(has(129,'South','Winter','Good Rod',20,30,'80%','80%','80%',0));a.ok(has(457,'South','Summer','Super Rod',31,40,'60%','60%','60%',0));a.ok(has(90,'South','Winter','Super Rod',30,40,'15%','15%','15%',0));a.ok(has(72,'South','Summer / Winter','Surf horde',29,30,'2.5%','2.5%','5%',5));a.ok(has(422,'South','Autumn / Winter','Tall Grass',12,14,'45%','45%','45%',0));a.ok(has(418,'South','Summer','Tall Grass horde',10,11,'5%','5%','5%',3));
 for(const sub of ['North','South'])for(const id of [21,195])a.equal(rowsFor(id,sub).length,0);a.ok(rowsFor(266,'North').every(r=>r.rarity_night===null));a.ok(rowsFor(268,'North').every(r=>r.rarity_day===null&&r.rarity_morning===null));a.ok(D.displayEncounterRows({id:43}).filter(r=>!r.reference_snapshot_date).some(r=>r.location_name==='Eterna Forest'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:417,locations:imported}),imported);
});

test('Reviewed fixture: Routes 201–203 retain grouped seasonal rates without duplicate starter samples',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const expected=[["Route 201",[[396,5],[399,6],[401,4]]],["Route 202",[[396,3],[399,4],[401,4],[403,5]]],["Route 203",[[41,4],[54,2],[55,1],[63,3],[118,1],[119,1],[129,2],[130,1],[396,5],[399,3],[401,3],[403,5]]]];const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.equal(all.filter(([,r])=>r.type==='Sweet Scent horde'&&r.is_horde_3x).length,area==='Route 203'?7:6);}
 a.deepEqual(totals,[15,16,31]);
 const has=(id,area,season,method,min,max,morning,day,night,size)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_3x===(size===3)&&r.is_horde_5x===(size===5));
 a.ok(has(399,'Route 201','Spring / Autumn','Sweet Scent horde',2,2,'50%','50%','100%',3));a.ok(has(396,'Route 201','Summer','Sweet Scent horde',2,2,'33.33%','50%',null,3));a.ok(has(401,'Route 201','Summer','Tall Grass',3,3,'15%',null,'50%',0));a.ok(has(403,'Route 202','Autumn','Sweet Scent horde',2,2,'50%','100%','50%',3));a.ok(has(63,'Route 203','Winter','Sweet Scent horde',3,4,'50%','50%','100%',3));a.ok(has(396,'Route 203','Spring','Sweet Scent horde',3,4,'100%','100%',null,3));a.ok(has(41,'Route 203','Spring','Sweet Scent horde',3,4,null,null,'100%',3));a.ok(has(54,'Route 203','All year','Surf horde',29,30,'5%','5%','5%',5));
 for(const [id,area] of [[439,'Route 201'],[25,'Route 202'],[133,'Route 203'],[298,'Route 203']])a.equal(rowsFor(id,area).length,0);for(const area of ['Route 201','Route 202','Route 203'])a.ok(rowsFor(401,area).every(r=>r.rarity_day===null));const abra=D.resultEncounterAreas(rowsFor(63,'Route 203'));a.equal(abra.single.rate.percent,20);a.equal(abra.multi.rate.percent,100);a.equal(abra.multi.rate.method,'Sweet Scent horde');
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:63,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Routes 218 and 219 distinguish coastal methods, seasonal fishing and five-member hordes',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);const expected=[["Route 218",[[72,3],[73,3],[122,1],[129,4],[130,3],[278,6],[279,2],[359,1],[363,4],[419,4],[422,3],[423,4],[431,3],[441,3],[456,3],[457,3]]],["Route 219",[[72,4],[73,3],[129,4],[130,3],[131,1],[278,3],[279,2],[366,3],[422,1],[423,1],[456,3],[457,5]]]];const totals=[];
 for(const [area,counts] of expected){const all=[];for(const [id,count] of counts){const rows=rowsFor(id,area);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x));all.push(...rows.map(r=>[id,r]));}totals.push(all.length);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,all.length);a.equal(all.filter(([,r])=>r.type==='Surf horde').length,7);a.equal(all.filter(([,r])=>r.type==='Tall Grass horde').length,area==='Route 218'?7:0);}
 a.deepEqual(totals,[50,33]);
 const has=(id,area,season,method,min,max,morning,day,night,horde)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===horde);
 a.ok(has(130,'Route 218','Winter','Super Rod',30,40,'75%','75%','75%',false));a.ok(has(431,'Route 218','Autumn','Tall Grass horde',30,31,'2%','2%','5%',true));a.ok(has(441,'Route 218','Autumn','Tall Grass horde',30,31,'1%','1%',null,true));a.ok(has(73,'Route 218','Summer','Surf horde',30,30,'2.5%','2.5%','5%',true));a.ok(has(72,'Route 219','Winter','Surf horde',30,30,'2.5%','2.5%','5%',true));a.ok(has(457,'Route 219','Summer','Good Rod',31,31,'10%','10%','10%',false));a.ok(has(366,'Route 219','Winter','Super Rod',30,40,'20%','20%','20%',false));a.ok(has(131,'Route 219','Winter','Surf',32,33,'5%','5%','5%',false));
 for(const [id,area] of [[369,'Route 218'],[364,'Route 218'],[211,'Route 219']])a.equal(rowsFor(id,area).length,0);a.ok(rowsFor(279,'Route 219').every(r=>r.rarity_night===null));const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:366,locations:imported}),imported);
});

test('Reviewed fixture: Route 222 preserves matching grass, water, fishing and Rock Smash records and five-member hordes',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 222');const counts=[[72,2],[73,5],[75,1],[81,3],[82,1],[122,1],[125,2],[129,2],[130,2],[223,1],[224,1],[278,3],[279,6],[319,2],[404,3],[419,2],[423,2],[431,3],[432,1],[441,2]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,45);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,45);for(const [method,n] of [["Surf",8],["Surf horde",5],["Rock Smash",1],["Tall Grass",14],["Tall Grass horde",9],["Old Rod",1],["Good Rod",2],["Super Rod",5]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===(size===5));
 a.ok(has(75,'All year','Rock Smash',45,46,'100%','100%','100%',0));a.ok(has(125,'Spring / Summer','Tall Grass horde',38,39,'1%','1%','1%',5));a.ok(has(404,'Winter','Tall Grass horde',38,39,'5%','5%','5%',5));a.ok(has(81,'Autumn','Tall Grass horde',38,39,'2%','2%','2.5%',5));a.ok(has(73,'Summer','Surf horde',38,39,'5%','5%','5%',5));a.ok(has(73,'Winter','Surf horde',38,39,'3%','3%','5%',5));a.ok(has(319,'Autumn','Super Rod',30,40,'10%','10%','10%',0));a.ok(rowsFor(279).every(r=>r.rarity_night===null));a.ok(rowsFor(441).every(r=>r.rarity_night===null));a.equal(rowsFor(395).length,0);a.equal(rowsFor(364).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:404,locations:imported}),imported);
});

test('Reviewed fixture: Route 221 retains matched seasonal grass, water, fishing and distinct five-member horde level ranges',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 221');const counts=[[72,3],[73,3],[123,2],[129,4],[130,3],[131,1],[185,1],[203,4],[278,5],[279,2],[315,4],[366,2],[419,5],[422,3],[423,3],[427,3],[434,3],[435,3],[456,3],[457,5]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,62);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,62);for(const [method,n] of [["Surf",7],["Surf horde",7],["Tall Grass",24],["Old Rod",1],["Good Rod",8],["Super Rod",8],["Tall Grass horde",7]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===(size===5));
 a.ok(has(419,'Summer','Tall Grass',32,34,'12.5%','12.5%','17.5%',0));a.ok(has(203,'Summer','Tall Grass horde',30,31,'2.5%','2.5%','5%',5));a.ok(has(423,'Autumn','Tall Grass horde',30,31,'5%','5%','2.5%',5));a.ok(has(435,'Autumn','Tall Grass horde',34,34,null,null,'2.5%',5));a.ok(has(72,'Summer','Surf horde',30,30,'2.5%','2.5%','5%',5));a.ok(has(72,'Spring','Surf horde',29,30,'2.5%','2.5%','2.5%',5));a.ok(has(457,'Summer','Good Rod',31,35,'10%','10%','10%',0));a.ok(has(457,'Summer','Super Rod',31,40,'60%','60%','60%',0));a.ok(has(366,'Winter','Super Rod',30,40,'20%','20%','20%',0));a.ok(rowsFor(315).every(r=>r.rarity_night===null));a.equal(rowsFor(391).length,0);a.equal(rowsFor(211).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:203,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Route 220 normalizes the Chenal and Sea Route names without losing seasonal water windows',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 220');const counts=[[72,4],[73,3],[129,4],[130,2],[131,1],[170,3],[171,1],[278,3],[279,2],[422,1],[423,1],[456,3],[457,5]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===(r.type==='Surf horde')));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,33);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,33);for(const [method,n] of [["Surf",8],["Surf horde",7],["Old Rod",1],["Good Rod",8],["Super Rod",9]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===(size===5));
 a.ok(has(72,'Spring / Summer / Autumn','Surf',31,32,'55%','55%','70%',0));a.ok(has(72,'Spring','Surf horde',29,30,'2.5%','2.5%','5%',5));a.ok(has(422,'Summer / Autumn','Surf horde',29,30,'2.5%','2.5%','5%',5));a.ok(has(423,'Winter','Surf horde',30,30,'2.5%','2.5%','2.5%',5));a.ok(has(73,'Summer','Surf horde',30,30,'2.5%','2.5%',null,5));a.ok(has(131,'Winter','Surf',32,33,'5%','5%','5%',0));a.ok(has(457,'Summer','Good Rod',31,35,'10%','10%','10%',0));a.ok(has(170,'Winter','Super Rod',30,40,'35%','35%','35%',0));a.ok(has(171,'All year','Super Rod',30,40,'10%','10%','10%',0));a.ok(rowsFor(279).every(r=>r.rarity_night===null));a.equal(rowsFor(211).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:170,locations:imported}),imported);
});

test('Reviewed fixture: Route 223 seasonal Surf and fishing windows match both public tables',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 223');const counts=[[73,5],[129,2],[130,1],[223,1],[224,2],[226,3],[279,3],[320,1],[321,1]];const all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===(r.type==='Surf horde')));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,19);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,19);for(const [method,n] of [["Surf",6],["Surf horde",5],["Old Rod",1],["Good Rod",3],["Super Rod",4]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night,size)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night&&r.is_horde_5x===(size===5));
 a.ok(has(73,'Winter','Surf',43,45,'75%','75%','85%',0));a.ok(has(73,'Spring / Autumn','Surf horde',41,42,'2.5%','2.5%','5%',5));a.ok(has(226,'Summer','Surf horde',41,42,'2.5%','2.5%','2.5%',5));a.ok(has(279,'Spring / Autumn','Surf horde',41,42,'2.5%','2.5%',null,5));a.ok(has(224,'All year','Good Rod',25,35,'5%','5%','5%',0));a.ok(has(224,'All year','Super Rod',30,40,'5%','5%','5%',0));a.ok(has(321,'All year','Super Rod',40,40,'5%','5%','5%',0));a.equal(rowsFor(131).length,0);
 for(const season of ['Spring','Summer','Autumn','Winter'])for(const key of ['rarity_morning','rarity_day','rarity_night']){const matching=all.filter(([,r])=>r.type==='Surf'&&(r.season==='All year'||r.season.split(' / ').includes(season)));a.equal(matching.reduce((sum,[,r])=>sum+Number.parseFloat(r[key]||'0'),0),95);}
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:226,locations:imported}),imported);
});

test('Reviewed fixture: Route 224 preserves 56 matched numeric encounter windows and unquantified lure exclusions',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 224');
 const counts=[[419,5],[423,8],[44,4],[70,4],[315,3],[441,4],[267,4],[269,4],[279,4],[43,1],[69,1],[73,2],[129,2],[223,1],[370,3],[130,3],[224,3]],all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===r.type.endsWith(' horde')));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,56);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,56);
 for(const [method,n] of [['Tall Grass',28],['Tall Grass horde',10],['Surf',5],['Surf horde',1],['Old Rod',1],['Good Rod',2],['Super Rod',9]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night);
 a.ok(has(423,'Autumn','Tall Grass horde',51,52,'2%','2%','2.5%'));
 a.ok(has(269,'Autumn','Tall Grass horde',51,52,null,null,'2.5%'));
 a.ok(has(279,'Winter','Surf',55,56,'25%','25%',null));
 a.ok(has(73,'Winter','Surf',55,56,'60%','60%','70%'));
 a.ok(has(129,'All year','Old Rod',5,10,'100%','100%','100%'));
 a.ok(has(370,'Summer','Super Rod',30,40,'70%','70%','70%'));
 a.equal(rowsFor(282).length,0);a.equal(rowsFor(368).length,0);
 for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night'])for(const method of ['Tall Grass','Surf','Old Rod','Good Rod','Super Rod']){
  const total=all.filter(([,r])=>r.type===method&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
  a.equal(total,['Tall Grass','Surf'].includes(method)?95:100,season+' '+time+' '+method);
 }
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:423,locations:imported}),imported);
});

test('Reviewed fixture: Route 225 retains matching grass, Surf, horde and fishing windows with seasonal pool totals',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Route 225');
 const counts=[[20,4],[22,4],[315,4],[354,4],[435,4],[67,5],[75,3],[19,2],[21,1],[55,3],[61,5],[54,2],[129,3],[339,2],[60,2],[130,2],[340,2]],all=[];
 for(const [id,count] of counts){const rows=rowsFor(id);a.equal(rows.length,count);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===r.type.endsWith(' horde')));all.push(...rows.map(r=>[id,r]));}
 a.equal(all.length,52);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,52);
 for(const [method,n] of [['Tall Grass',24],['Tall Grass horde',7],['Surf',6],['Surf horde',2],['Old Rod',1],['Good Rod',6],['Super Rod',6]])a.equal(all.filter(([,r])=>r.type===method).length,n);
 const has=(id,season,method,min,max,morning,day,night)=>rowsFor(id).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night);
 a.ok(has(67,'Autumn / Winter','Tall Grass horde',48,49,'5%','5%','2.5%'));
 a.ok(has(20,'Summer','Tall Grass horde',48,49,'2.5%','2.5%','3%'));
 a.ok(has(354,'Spring','Tall Grass horde',48,49,null,null,'5%'));
 a.ok(has(55,'Autumn / Winter','Surf horde',48,49,'5%','5%','5%'));
 a.ok(has(339,'Winter','Good Rod',20,30,'35%','35%','30%'));
 a.ok(has(130,'Winter','Super Rod',30,40,'60%','60%','55%'));
 a.equal(rowsFor(143).length,0);a.equal(rowsFor(342).length,0);
 for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night'])for(const method of ['Tall Grass','Surf','Old Rod','Good Rod','Super Rod']){
  const total=all.filter(([,r])=>r.type===method&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
  a.equal(total,['Tall Grass','Surf'].includes(method)?95:100,season+' '+time+' '+method);
 }
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:61,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Routes 226 and 227 retain matched grass, water, horde and seasonal rod windows',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const batches=[
 ['Route 226',57,[[19,1],[20,2],[21,1],[22,3],[55,2],[67,3],[73,5],[75,4],[86,1],[87,5],[116,3],[117,3],[129,4],[130,3],[279,7],[354,3],[363,1],[364,4],[369,2]],[15,7,14,6,1,6,8],[68,230]],
 ['Route 227',33,[[22,2],[42,2],[60,1],[61,2],[75,3],[110,3],[112,5],[129,2],[130,1],[227,1],[322,1],[323,4],[339,1],[340,1],[354,4]],[19,6,2,1,1,2,2],[392,62]]
 ];
 for(const [area,total,counts,methods,excluded] of batches){
  const all=[];for(let id=1;id<=649;id++){const rows=rowsFor(id,area);a.equal(rows.length,counts.find(x=>x[0]===id)?.[1]||0);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===r.type.endsWith(' horde')));all.push(...rows.map(r=>[id,r]));}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [i,method] of ['Tall Grass','Tall Grass horde','Surf','Surf horde','Old Rod','Good Rod','Super Rod'].entries())a.equal(all.filter(([,r])=>r.type===method).length,methods[i]);
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night'])for(const method of ['Tall Grass','Surf','Old Rod','Good Rod','Super Rod']){
   const sum=all.filter(([,r])=>r.type===method&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,['Tall Grass','Surf'].includes(method)?95:100,area+' '+season+' '+time+' '+method);
  }
  for(const id of excluded)a.equal(rowsFor(id,area).length,0);
 }
 const has=(id,area,season,method,min,max,morning,day,night)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night);
 a.ok(has(354,'Route 226','Autumn / Winter','Tall Grass horde',50,51,null,null,'2.5%'));
 a.ok(has(279,'Route 226','Summer','Surf horde',50,51,'2.5%','2.5%',null));
 a.ok(has(117,'Route 226','Summer','Super Rod',32,40,'60%','60%','60%'));
 a.ok(has(369,'Route 226','Winter','Super Rod',30,40,'20%','20%','20%'));
 a.ok(has(75,'Route 227','Winter','Tall Grass horde',52,53,'5%','5%','2.5%'));
 a.ok(has(61,'Route 227','All year','Surf',54,56,'85%','85%','85%'));
 a.ok(has(354,'Route 227','Autumn','Tall Grass',55,56,null,null,'25%'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:75,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Routes 228–230 preserve seasonal encounter rates, exact methods and numeric-only lure handling',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const batches=[
 ['Route 228',29,[[50,1],[51,5],[60,1],[61,2],[112,5],[129,2],[130,1],[331,2],[332,4],[339,1],[340,2],[450,3]],[14,6,2,1,1,3,2,0],[452,62]],
 ['Route 229',61,[[16,1],[17,4],[44,5],[70,3],[118,1],[119,1],[123,2],[127,2],[129,2],[130,1],[166,4],[168,4],[267,3],[269,3],[278,1],[279,2],[283,1],[284,2],[313,4],[314,4],[315,4],[432,7]],[40,10,4,2,1,2,2,0],[389,186]],
 ['Route 230',59,[[43,1],[44,4],[55,5],[69,1],[70,4],[73,3],[75,1],[76,1],[86,1],[87,3],[129,2],[130,1],[223,1],[224,1],[267,2],[269,2],[279,6],[315,4],[320,1],[321,1],[363,1],[364,4],[419,5],[423,4]],[28,7,14,1,1,2,4,2],[468,365]]
 ];
 for(const [area,total,counts,methods,excluded] of batches){
  const all=[];for(let id=1;id<=649;id++){const rows=rowsFor(id,area);a.equal(rows.length,counts.find(x=>x[0]===id)?.[1]||0);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===r.type.endsWith(' horde')));all.push(...rows.map(r=>[id,r]));}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [i,method] of ['Tall Grass','Tall Grass horde','Surf','Surf horde','Old Rod','Good Rod','Super Rod','Rock Smash'].entries())a.equal(all.filter(([,r])=>r.type===method).length,methods[i]);
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night'])for(const method of ['Tall Grass','Surf','Old Rod','Good Rod','Super Rod',...(area==='Route 230'?['Rock Smash']:[])]){
   const sum=all.filter(([,r])=>r.type===method&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,['Tall Grass','Surf'].includes(method)?95:100,area+' '+season+' '+time+' '+method);
  }
  for(const id of excluded)a.equal(rowsFor(id,area).length,0);
 }
 const has=(id,area,season,method,min,max,morning,day,night)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night);
 a.ok(has(332,'Route 228','Summer','Tall Grass horde',50,51,null,null,'2%'));
 a.ok(has(340,'Route 228','All year','Good Rod',30,30,'5%','5%','5%'));
 a.ok(has(313,'Route 229','Summer / Autumn','Tall Grass horde',49,50,null,null,'1.5%'));
 a.ok(has(432,'Route 229','Spring','Tall Grass horde',49,50,'2.5%','5%','2.5%'));
 a.ok(has(284,'Route 229','All year','Surf horde',49,50,null,null,'5%'));
 a.ok(has(75,'Route 230','All year','Rock Smash',55,56,'90%','90%','90%'));
 a.ok(has(423,'Route 230','Autumn','Tall Grass horde',48,49,'2.5%','2.5%','2%'));
 a.ok(has(321,'Route 230','All year','Super Rod',40,40,'5%','5%','5%'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:75,locations:imported}),imported);
});

test('Reviewed fixture: Fuego Ironworks and Valley Windworks preserve matched seasonal encounters and distinct horde sizes',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const batches=[
 ['Fuego Ironworks',52,{72:4,73:2,81:2,90:2,126:4,129:4,130:2,278:5,279:2,403:2,404:3,417:2,419:3,422:6,423:3,456:3,457:3},[16,6,9,7,1,6,7],5],
 ['Valley Windworks',45,{72:4,73:1,90:2,129:4,130:3,278:3,279:1,399:1,403:2,417:3,418:3,422:8,423:1,425:3,456:3,457:3},[9,6,9,6,1,6,8],3]
 ];
 for(const [area,total,counts,methods,grassSize] of batches){
  const all=[];for(let id=1;id<=649;id++){const rows=rowsFor(id,area);a.equal(rows.length,counts[id]||0);a.ok(rows.every(r=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===(grassSize===3&&r.type==='Tall Grass horde')&&r.is_horde_5x===(r.type==='Surf horde'||grassSize===5&&r.type==='Tall Grass horde')));all.push(...rows.map(r=>[id,r]));}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [i,method] of ['Tall Grass','Tall Grass horde','Surf','Surf horde','Old Rod','Good Rod','Super Rod'].entries())a.equal(all.filter(([,r])=>r.type===method).length,methods[i]);
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night'])for(const method of ['Tall Grass','Surf','Old Rod','Good Rod','Super Rod']){
   const sum=all.filter(([,r])=>r.type===method&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,['Tall Grass','Surf'].includes(method)?95:100,area+' '+season+' '+time+' '+method);
  }
 }
 const has=(id,area,season,method,min,max,morning,day,night)=>rowsFor(id,area).some(r=>r.season===season&&r.type===method&&r.min_level===min&&r.max_level===max&&r.rarity_morning===morning&&r.rarity_day===day&&r.rarity_night===night);
 a.ok(has(126,'Fuego Ironworks','Summer','Tall Grass horde',30,30,'2.5%','2.5%','2.5%'));
 a.ok(has(73,'Fuego Ironworks','Winter','Surf horde',30,30,'2.5%','2.5%',null));
 a.ok(has(425,'Valley Windworks','Autumn','Tall Grass horde',8,9,null,null,'2.5%'));
 a.ok(has(422,'Valley Windworks','Autumn','Tall Grass horde',8,9,'5%','5%','2.5%'));
 a.ok(has(129,'Valley Windworks','Winter','Good Rod',20,30,'80%','80%','80%'));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:422,locations:imported}),imported);
});

test('Reviewed fixture: Stark Mountain keeps four distinct subareas and Maniac Tunnel does not merge unfinished cave pools',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const expected=[['Stark Mountain','Entrance','Cave',21],['Stark Mountain','Entrance','Cave horde',5],['Stark Mountain','Entrance','Rock Smash',6],['Stark Mountain','Inside','Cave',21],['Stark Mountain','Inside','Cave horde',6],['Stark Mountain','Inside','Rock Smash',6],['Stark Mountain','Back Room','Inside',23],['Stark Mountain','Back Room','Inside horde',5],['Stark Mountain','Outside','Tall Grass',23],['Stark Mountain','Outside','Tall Grass horde',6],['Maniac Tunnel',null,'Cave',3],['Maniac Tunnel',null,'Cave horde',5]];
 const all=[];for(let id=1;id<=649;id++)for(const area of ['Stark Mountain','Maniac Tunnel'])for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type.endsWith(' horde'));all.push([id,r]);}
 a.equal(all.length,130);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.location_name,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,130);
 for(const [area,sub,method,count] of expected){
  const rows=all.filter(([,r])=>r.location_name===area&&(r.condition_subarea??null)===sub&&r.type===method);a.equal(rows.length,count);
  if(!method.endsWith(' horde'))for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method==='Rock Smash'?100:95,area+' '+sub+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,area,sub,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>(r.condition_subarea??null)===sub&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(219,'Stark Mountain','Back Room','Inside','Summer',69,70,['30%','30%','30%']));
 a.ok(has(75,'Stark Mountain','Entrance','Rock Smash','Winter',60,61,['60%','60%','60%']));
 a.ok(has(75,'Stark Mountain','Inside','Rock Smash','Winter',61,62,['60%','60%','60%']));
 a.ok(has(354,'Stark Mountain','Outside','Tall Grass horde','Summer',52,53,[null,null,'2.5%']));
 a.ok(has(449,'Maniac Tunnel',null,'Cave','All year',24,25,['20%','20%','20%']));
 a.ok(has(41,'Maniac Tunnel',null,'Cave horde','Spring / Autumn',22,23,['1.5%','1.5%','1.5%']));
 a.equal(rowsFor(464,'Stark Mountain').length,0);a.equal(rowsFor(51,'Maniac Tunnel').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:449,locations:imported}),imported);
});

test('Reviewed fixture: Oreburgh Gate preserves separate 1F and B1F encounter pools and three-member methods',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Oreburgh Gate');
 const expected=[['1F','Cave',6],['1F','Rock Smash',1],['1F','Sweet Scent horde',4],['B1F','Cave',6],['B1F','Cave horde',6],['B1F','Surf',8],['B1F','Surf horde',5],['B1F','Old Rod',1],['B1F','Good Rod',2],['B1F','Super Rod',2],['B1F','Rock Smash',1]];
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,['Cave horde','Sweet Scent horde'].includes(r.type));a.equal(r.is_horde_5x,r.type==='Surf horde');all.push([id,r]);}
 a.equal(all.length,42);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,42);
 for(const [sub,method,count] of expected){
  const rows=all.filter(([,r])=>r.condition_subarea===sub&&r.type===method);a.equal(rows.length,count);
  if(!method.endsWith(' horde')||method==='Sweet Scent horde')for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,sub==='B1F'&&['Cave','Surf'].includes(method)?95:100,sub+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,sub,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===sub&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(54,'1F','Sweet Scent horde','Spring',4,5,['100%','100%','100%']));
 a.ok(has(54,'B1F','Cave horde','Spring / Autumn',7,8,['2.5%','2.5%','3%']));
 a.ok(has(54,'B1F','Surf','Winter',31,33,['55%','55%','60%']));
 a.ok(has(54,'B1F','Surf horde','Summer / Autumn',29,30,['2.5%','2.5%','3%']));
 a.ok(has(340,'B1F','Super Rod','All year',30,40,['45%','45%','45%']));
 a.equal(rowsFor(111).length,0);a.equal(rowsFor(86).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Reviewed fixture: Snowpoint Temple keeps all six floors, exact time windows and distinct rock and horde methods',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Snowpoint Temple');
 const expected=[['1F',24,6,0],['B1F',24,7,0],['B2F',24,7,2],['B3F',24,7,0],['B4F',21,6,0],['B5F',21,4,0]],all=[];
 for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type==='Cave horde');all.push([id,r]);}
 a.equal(all.length,177);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,177);
 for(const [floor,cave,horde,rock] of expected)for(const [method,count] of [['Cave',cave],['Cave horde',horde],['Rock Smash',rock]]){
  const rows=all.filter(([,r])=>r.condition_subarea===floor&&r.type===method);a.equal(rows.length,count);
  if(count&&method!=='Cave horde')for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method==='Rock Smash'?100:95,floor+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,floor,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(437,'B1F','Cave horde','Winter',48,49,['2.5%','2.5%','1.25%']));
 a.ok(has(215,'B3F','Cave horde','Spring / Autumn',50,51,[null,null,'2.5%']));
 a.ok(has(281,'B2F','Cave','All year',52,54,['10%','10%','5%']));
 a.ok(has(281,'B4F','Cave','All year',52,53,['15%','15%','5%']));
 a.ok(has(76,'B2F','Rock Smash','All year',57,58,['10%','10%','10%']));
 a.ok(has(362,'B5F','Cave horde','Spring / Summer / Autumn',51,52,[null,null,'2.5%']));
 a.equal(rowsFor(475).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:281,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh Victory Road preserves six distinct subareas and 100% Gyarados fishing',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Victory Road');
 const expected=[['1F',10,4,0,0,0,0,0,0],['1F East',9,7,0,0,0,0,0,0],['2F',9,6,2,0,0,0,0,0],['B1F',9,6,0,6,4,1,2,1],['B1F East',13,9,0,11,3,1,2,1],['B2F East',9,6,0,0,0,0,0,0]],all=[];
 for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type.endsWith(' horde'));all.push([id,r]);}
 a.equal(all.length,131);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,131);
 for(const [floor,...counts] of expected)for(const [i,method] of ['Cave','Cave horde','Rock Smash','Surf','Surf horde','Old Rod','Good Rod','Super Rod'].entries()){
  const rows=all.filter(([,r])=>r.condition_subarea===floor&&r.type===method);a.equal(rows.length,counts[i]);
  if(rows.length&&!method.endsWith(' horde'))for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,['Cave','Surf'].includes(method)?95:100,floor+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,floor,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===floor&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 for(const floor of ['B1F','B1F East'])a.ok(has(130,floor,'Super Rod','All year',30,40,['100%','100%','100%']));
 a.ok(has(444,'1F East','Cave horde','Spring / Summer',48,49,['1%','1%','1%']));
 a.ok(has(67,'1F','Cave','All year',45,46,['15%','15%','20%']));
 a.ok(has(76,'2F','Rock Smash','All year',50,51,['15%','15%','15%']));
 a.ok(has(131,'B1F East','Surf','Winter',53,54,['10%','10%','10%']));
 a.ok(has(308,'B2F East','Cave horde','Autumn',50,51,['5%','5%','5%']));
 a.equal(rowsFor(445).length,0);a.equal(rowsFor(149).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:130,locations:imported}),imported);
});

test('Reviewed fixture: Canalave and Sunyshore preserve distinct seasonal coastal and night-only fishing windows',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const batches=[['Canalave City',27,[10,1,1,6,9]],['Sunyshore City',24,[10,3,1,2,8]]];
 for(const [area,total,counts] of batches){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type==='Surf horde');all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [i,method] of ['Surf','Surf horde','Old Rod','Good Rod','Super Rod'].entries()){
   const rows=all.filter(([,r])=>r.type===method);a.equal(rows.length,counts[i]);
   if(method!=='Surf horde')for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,method==='Surf'?95:100,area+' '+method+' '+season+' '+time);
   }
  }
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(130,'Canalave City','Super Rod','Winter',30,40,['75%','75%','70%']));
 a.ok(has(120,'Canalave City','Super Rod','Summer',30,40,[null,null,'30%']));
 a.ok(has(423,'Canalave City','Surf horde','All year',30,31,['5%','5%','5%']));
 a.ok(has(120,'Sunyshore City','Super Rod','Winter',30,40,[null,null,'5%']));
 a.ok(has(73,'Sunyshore City','Surf horde','Spring / Summer',39,40,['2.5%','2.5%','5%']));
 a.ok(has(279,'Sunyshore City','Surf horde','Spring / Summer',39,40,['2.5%','2.5%',null]));
 a.equal(rowsFor(121,'Canalave City').length,0);a.equal(rowsFor(131,'Sunyshore City').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:120,locations:imported}),imported);
});

test('Reviewed fixture: Twinleaf Town preserves year-round Surf, separate horde and three rod pools',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Twinleaf Town');
 const expected=[[54,'Surf',31,33,85,0],[55,'Surf',33,33,10,0],[54,'Surf horde',29,30,5,5],[129,'Old Rod',5,10,100,0],[129,'Good Rod',20,30,55,0],[118,'Good Rod',20,30,45,0],[130,'Super Rod',30,40,55,0],[119,'Super Rod',33,40,45,0]],all=[];
 for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.season,'All year');all.push([id,r]);}
 a.equal(all.length,8);
 for(const [id,m,lo,hi,rate,h] of expected){const r=rowsFor(id).find(r=>r.type===m);a.ok(r);a.equal(r.min_level,lo);a.equal(r.max_level,hi);a.equal(r.is_horde_5x,h===5);a.deepEqual([r.rarity_morning,r.rarity_day,r.rarity_night],Array(3).fill(rate+'%'));}
 a.equal(rowsFor(283).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Reviewed fixture: Eterna City preserves eight matching year-round water encounters and distinct rod pools',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Eterna City');
 const expected=[[54,'Surf',31,33,85,0],[55,'Surf',33,33,10,0],[54,'Surf horde',29,30,5,5],[129,'Old Rod',5,10,100,0],[129,'Good Rod',20,30,65,0],[339,'Good Rod',20,30,35,0],[130,'Super Rod',30,40,65,0],[340,'Super Rod',30,40,35,0]],all=[];
 for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.season,'All year');all.push([id,r]);}
 a.equal(all.length,8);
 for(const [id,m,lo,hi,rate,h] of expected){const r=rowsFor(id).find(r=>r.type===m);a.ok(r);a.equal(r.min_level,lo);a.equal(r.max_level,hi);a.equal(r.is_horde_5x,h===5);a.deepEqual([r.rarity_morning,r.rarity_day,r.rarity_night],Array(3).fill(rate+'%'));}
 for(const [method,total] of [['Surf',95],['Surf horde',5],['Old Rod',100],['Good Rod',100],['Super Rod',100]])a.equal(all.filter(([,r])=>r.type===method).reduce((n,[,r])=>n+Number.parseFloat(r.rarity_day),0),total);
 a.equal(rowsFor(284).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:54,locations:imported}),imported);
});

test('Reviewed fixture: Trophy Garden preserves fixed numeric rates and does not normalize missing daily rotations',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Trophy Garden');
 const counts={25:5,402:5,315:5,397:5,220:2,172:1},all=[];
 for(let id=1;id<=649;id++){const rows=rowsFor(id);a.equal(rows.length,counts[id]||0);for(const r of rows){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type==='Tall Grass horde');all.push([id,r]);}}
 a.equal(all.length,23);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,23);
 a.equal(all.filter(([,r])=>r.type==='Tall Grass').length,16);a.equal(all.filter(([,r])=>r.type==='Tall Grass horde').length,7);
 for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
  const sum=all.filter(([,r])=>r.type==='Tall Grass'&&(r.season==='All year'||r.season.split(' / ').includes(season))).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,85,season+' '+time);
 }
 const has=(id,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(25,'Tall Grass','Winter',27,29,['40%','40%','50%']));
 a.ok(has(402,'Tall Grass','Spring / Autumn',28,30,['10%',null,'45%']));
 a.ok(has(402,'Tall Grass horde','Spring / Summer',25,26,['2%',null,'5%']));
 a.ok(has(315,'Tall Grass horde','Spring',25,26,['3%','5%',null]));
 a.ok(has(220,'Tall Grass horde','Winter',25,26,['3%','3%','3%']));
 a.equal(rowsFor(428).length,0);a.equal(rowsFor(133).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:25,locations:imported}),imported);
});

test('Great Marsh Zones 1 and 2 keep fixed Safari pools and distinct zone identifiers',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Great Marsh'&&['Zone 1','Zone 2'].includes(r.condition_subarea));
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,false);all.push([id,r]);}
 a.equal(all.length,84);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,84);
 for(const zone of ['Zone 1','Zone 2'])for(const [method,count,total] of [['Inside',24,80],['Surf',8,100],['Old Rod',1,100],['Good Rod',3,100],['Super Rod',6,100]]){
  const rows=all.filter(([,r])=>r.condition_subarea===zone&&r.type===method);a.equal(rows.length,count);
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,total,zone+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,zone,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===zone&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 for(const zone of ['Zone 1','Zone 2']){
  a.ok(has(357,zone,'Inside','Spring / Summer',28,29,['25%','25%',null]));
  a.ok(has(194,zone,'Surf','Spring / Summer / Autumn',31,32,[null,null,'50%']));
  a.ok(has(318,zone,'Super Rod','Autumn',30,40,['60%','60%','60%']));
  a.ok(has(130,zone,'Good Rod','All year',20,30,['5%','5%','5%']));
 }
 for(const id of [455,451,453,469,319])a.equal(rowsFor(id).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:318,locations:imported}),imported);
});

test('Great Marsh Zones 3–6 keep separate fixed pools and no invented Zone 5 water encounters',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Great Marsh'&&['Zone 3','Zone 4','Zone 5','Zone 6'].includes(r.condition_subarea));
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,false);all.push([id,r]);}
 a.equal(all.length,143);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,143);
 for(const [zone,inside,surf,oldRod,good,superRod] of [['Zone 3',24,8,1,3,6],['Zone 4',24,8,1,3,6],['Zone 5',22,0,0,0,0],['Zone 6',22,8,1,3,3]])for(const [method,count,total] of [['Inside',inside,80],['Surf',surf,100],['Old Rod',oldRod,100],['Good Rod',good,100],['Super Rod',superRod,100]]){
  const rows=all.filter(([,r])=>r.condition_subarea===zone&&r.type===method);a.equal(rows.length,count);
  if(count)for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,total,zone+' '+method+' '+season+' '+time);
  }
 }
 const has=(id,zone,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===zone&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 for(const zone of ['Zone 3','Zone 4']){a.ok(has(114,zone,'Inside','Spring',27,29,['25%','25%','15%']));a.ok(has(318,zone,'Super Rod','Autumn',30,40,['60%','60%','60%']));}
 a.ok(has(400,'Zone 5','Inside','Winter',28,29,['30%','30%','20%']));
 a.ok(has(193,'Zone 6','Inside','Summer',27,29,['30%','30%',null]));
 a.ok(has(318,'Zone 6','Super Rod','All year',30,40,['45%','45%','45%']));
 for(const id of [455,451,453,469,319])a.equal(rowsFor(id).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:318,locations:imported}),imported);
});

test('Reviewed fixture: Sinnoh League, Sendoff Spring and Resort Area preserve numeric water and seasonal grass pools',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 const methods=['Tall Grass','Tall Grass horde','Surf','Surf horde','Old Rod','Good Rod','Super Rod'];
 for(const [area,total,counts] of [['Pokémon League',20,[0,0,6,2,1,2,9]],['Sendoff Spring',32,[16,9,1,1,1,2,2]],['Resort Area',7,[0,0,2,1,1,2,1]]]){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type.endsWith(' horde'));all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [i,method] of methods.entries()){
   const rows=all.filter(([,r])=>r.type===method);a.equal(rows.length,counts[i]);
   if(rows.length)for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,method.endsWith(' horde')?5:['Tall Grass','Surf'].includes(method)?95:100,area+' '+method+' '+season+' '+time);
   }
  }
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(73,'Pokémon League','Surf','Winter',44,46,['65%','65%','90%']));
 a.ok(has(370,'Pokémon League','Super Rod','Summer',30,40,['70%','70%','70%']));
 a.ok(has(356,'Sendoff Spring','Tall Grass horde','Autumn',38,39,[null,null,'5%']));
 a.ok(has(55,'Sendoff Spring','Surf','All year',41,43,['95%','95%','95%']));
 a.ok(has(129,'Resort Area','Super Rod','All year',1,100,['100%','100%','100%']));
 a.ok(has(55,'Resort Area','Surf horde','All year',49,50,['5%','5%','5%']));
 a.equal(rowsFor(131,'Pokémon League').length,0);a.equal(rowsFor(398,'Sendoff Spring').length,0);a.equal(rowsFor(298,'Resort Area').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:129,locations:imported}),imported);
});

test('Reviewed fixture: Celestic Town and Honey Tree preserve matched numeric and time-specific pools',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 for(const [area,total,methods] of [['Celestic Town',15,[['Surf',2,95],['Surf horde',1,5],['Old Rod',1,100],['Good Rod',3,100],['Super Rod',8,100]]],['Honey Tree',9,[['Honey Tree',9,90]]]]){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type==='Surf horde');all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [method,count,pool] of methods){const rows=all.filter(([,r])=>r.type===method);a.equal(rows.length,count);for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,area+' '+method+' '+season+' '+time);
  }}
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(342,'Celestic Town','Super Rod','Autumn',30,40,['20%','20%','20%']));
 a.ok(has(54,'Celestic Town','Surf horde','All year',29,30,['5%','5%','5%']));
 a.ok(has(415,'Honey Tree','Honey Tree','All year',15,20,['30%','30%','30%']));
 a.ok(has(266,'Honey Tree','Honey Tree','All year',15,20,['5%','10%',null]));
 a.ok(has(268,'Honey Tree','Honey Tree','All year',15,20,['5%',null,'10%']));
 a.equal(rowsFor(147,'Celestic Town').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:415,locations:imported}),imported);
});

test('Reviewed fixture: Pastoria City and unfinished Ruin Maniac Cave preserve distinct matched pools',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
 for(const [area,total,methods] of [['Pastoria City',21,[['Surf',8,95],['Surf horde',8,5],['Old Rod',1,100],['Good Rod',2,100],['Super Rod',2,100]]],['Ruin Maniac Cave',10,[['Cave',5,90],['Cave horde',5,5]]]]){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,r.type.endsWith(' horde'));all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [method,count,pool] of methods){const rows=all.filter(([,r])=>r.type===method);a.equal(rows.length,count);for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,area+' '+method+' '+season+' '+time);
  }}
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(422,'Pastoria City','Surf horde','Winter',29,30,['2%','2%','2.5%']));
 a.ok(has(278,'Pastoria City','Surf horde','Summer / Autumn',29,30,['2.5%','2.5%',null]));
 a.ok(has(74,'Ruin Maniac Cave','Cave','Winter',24,25,['75%','75%','75%']));
 a.ok(has(449,'Ruin Maniac Cave','Cave','All year',24,25,['5%','5%','5%']));
 a.ok(has(449,'Maniac Tunnel','Cave','All year',24,25,['20%','20%','20%']));
 a.equal(rowsFor(51,'Ruin Maniac Cave').length,0);a.equal(rowsFor(318,'Pastoria City').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:449,locations:imported}),imported);
});

test('Reviewed fixture: Turnback Cave preserves matched level bands without assigning unverified room identities',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>!r.reference_snapshot_date).filter(r=>r.region_name==='Sinnoh'&&r.location_name==='Turnback Cave');
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);a.ok(r.condition_subarea.startsWith('Unverified room ('));a.equal(r.is_horde_3x,false);a.equal(r.is_horde_5x,false);all.push([id,r]);}
 a.equal(all.length,60);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.condition_subarea,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,60);
 for(let i=0;i<4;i++)for(const [method,sub,count,total] of [['Inside','Unverified room (inside level band '+(51+i)+'–'+(53+i)+')',10,95],['Rock Smash','Unverified room (rock level band '+(55+i)+'–'+(57+i)+')',5,100]]){
  const rows=all.filter(([,r])=>r.type===method&&r.condition_subarea===sub);a.equal(rows.length,count);
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,total,sub+' '+season+' '+time);
  }
 }
 a.ok(rowsFor(442).some(r=>r.type==='Rock Smash'&&r.min_level===59&&r.max_level===60&&r.season==='Autumn'&&r.rarity_day==='12.5%'));
 a.ok(rowsFor(356).some(r=>r.type==='Inside'&&r.min_level===54&&r.max_level===56&&r.season==='Autumn'&&r.rarity_day===null&&r.rarity_night==='20%'));
 a.equal(rowsFor(477).length,0);a.equal(rowsFor(201).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:442,locations:imported}),imported);
});

test('Unova Routes 1 and 4 preserve separate methods, horde sizes and seasonal rates',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area);
 for(const [area,total,methods] of [['Route 1',29,[['Tall Grass',3,100,0],['Dark Grass',11,95,0],['Dark Grass horde',5,5,5],['Surf',3,95,0],['Surf horde',1,5,5],['Super Rod',1,100,0],['Sweet Scent horde',3,100,3]]],['Route 4',47,[['Tall Grass',16,95,0],['Tall Grass horde',6,5,3],['Surf',1,95,0],['Surf horde',1,5,5],['Super Rod',15,100,0],['Rock Smash',6,100,0]]]]){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area)){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  const special=all.filter(([,r])=>r.type==='Rippling Water phenomenon (Surf)');
  a.equal(special.length,1);
  const [[sourceId,spot]]=special;a.equal(sourceId,594);a.deepEqual([spot.min_level,spot.max_level],[30,40]);
  a.ok(!Object.keys(spot).some(k=>k.startsWith('rarity_')));
  for(const [method,count,pool,h] of methods){const rows=all.filter(([,r])=>r.type===method&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&v.endsWith('%')));a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,area+' '+method+' '+season+' '+time);
  }}
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(550,'Route 1','Super Rod','All year',30,40,['100%','100%','100%']));
 a.ok(has(39,'Route 1','Sweet Scent horde','Spring / Autumn',2,2,['50%','50%','50%']));
 a.ok(has(559,'Route 1','Dark Grass','Summer / Autumn',32,34,['35%','35%','55%']));
 a.ok(has(551,'Route 4','Tall Grass horde','Spring / Summer',15,16,['2.5%','2.5%',null]));
 a.ok(has(557,'Route 4','Rock Smash','Summer',20,22,['90%','90%','90%']));
 a.ok(has(592,'Route 4','Surf','All year',31,33,['95%','95%','95%']));
 a.equal(rowsFor(508,'Route 1').filter(r=>r.condition_lure).length,1);a.equal(rowsFor(338,'Route 4').length,0);
 a.ok(has(39,'Route 1','Dark Grass','All year',32,34,['10%','10%','10%']));
 a.equal(rowsFor(39,'Route 1').filter(r=>r.type==='Shaking Grass').length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:550,locations:imported}),imported);
});

test('Unova Route 5 retains separate tall and dark-grass pools, horde sizes and seasonal rates',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 5'&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)));
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
 a.equal(all.length,39);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,39);
 for(const [method,count,pool,h] of [['Tall Grass',13,95,0],['Shaking Grass',13,95,0],['Tall Grass horde',7,5,3],['Shaking Grass horde',6,5,5]]){
  const rows=all.filter(([,r])=>r.type.replace(/^Dark Grass/,'Shaking Grass')===method);a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,method+' '+season+' '+time);
  }
 }
 const has=(id,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(510,'Tall Grass horde','Spring',20,21,[null,null,'3%']));
 a.ok(has(574,'Dark Grass horde','Autumn / Winter',22,23,['2%','2%','3%']));
 a.ok(has(77,'Tall Grass','Summer',22,23,['15%','15%','15%']));
 a.ok(has(77,'Dark Grass','Summer',24,26,['15%','15%','15%']));
 for(const id of [132,425,531,573,587])a.equal(rowsFor(id).length,0);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:574,locations:imported}),imported);
});

test('Unova Routes 7 and 8 preserve separate grass, water, horde and seasonal windows',()=>{
 const rowsFor=(id,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name===area);
 for(const [area,total,methods] of [['Route 7',49,[['Tall Grass',18,95,0],['Shaking Grass',18,95,0],['Tall Grass horde',5,5,5],['Shaking Grass horde',8,5,5]]],['Route 8',29,[['Tall Grass',11,95,0],['Tall Grass horde',5,5,5],['Surf',7,95,0],['Surf horde',4,5,5],['Super Rod',2,100,0]]]]){
  const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id,area))if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v))){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
  a.equal(all.length,total);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,total);
  for(const [method,count,pool,h] of methods){const rows=all.filter(([,r])=>(area==='Route 7'?r.type.replace(/^Dark Grass/,'Shaking Grass'):r.type)===method);a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===false&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,area==='Route 8'&&method.startsWith('Tall Grass')&&season==='Winter'?0:pool,area+' '+method+' '+season+' '+time);
   }
  }
 }
 const has=(id,area,method,season,lo,hi,rates)=>rowsFor(id,area).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(523,'Route 7','Tall Grass horde','Summer',27,27,['2.5%','2.5%','2.5%']));
 a.ok(has(520,'Route 7','Shaking Grass horde','Summer',28,29,['3%','3%',null]));
 a.ok(has(618,'Route 8','Surf','Autumn',32,34,['85%','85%','75%']));
 a.ok(has(339,'Route 8','Super Rod','All year',30,40,['70%','70%','70%']));
 a.ok(has(536,'Route 8','Surf horde','Spring / Summer / Autumn',30,31,['2.5%','2.5%','3%']));
 a.equal(rowsFor(531,'Route 7').length,0);a.ok(rowsFor(537,'Route 8').every(r=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v==null)));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:618,locations:imported}),imported);
});

test('Unova Route 12 distinguishes ordinary and shaking grass evolution families and hordes',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 12');
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
 a.equal(all.length,75);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,75);
 for(const [method,count,pool,h] of [['Tall Grass',28,95,0],['Shaking Grass',28,95,0],['Tall Grass horde',7,5,5],['Shaking Grass horde',7,5,5]]){
  const rows=all.filter(([,r])=>r.type===method&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&v.endsWith('%')));a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===false&&r.is_horde_5x===(h===5)));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,method+' '+season+' '+time);
  }
 }
 const has=(id,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(206,'Tall Grass','Winter',53,55,['40%','40%','45%']));
 a.ok(has(10,'Tall Grass','Summer / Autumn',52,54,['10%','10%','15%']));
 a.ok(has(11,'Shaking Grass','Summer / Autumn',54,56,['10%','10%','15%']));
 a.ok(has(541,'Shaking Grass horde','Spring',52,53,['2.5%','2.5%','5%']));
 a.ok(has(315,'Shaking Grass horde','Spring',52,53,['2.5%','2.5%',null]));
 a.ok(rowsFor(10).every(r=>r.type.startsWith('Tall Grass')));a.ok(rowsFor(11).every(r=>r.type.startsWith('Shaking Grass')));
 for(const id of [12,15,407,587,628,630])a.equal(rowsFor(id).length,0);
 a.deepEqual(rowsFor(521).map(row=>row.type),['Shadow','Dark Grass']);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:206,locations:imported}),imported);
});

test('Unova Route 10 and Badge Check Gates preserve separate matched encounter pools',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 10');
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
 a.equal(all.length,96);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.condition_subarea,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,96);
 for(const [sub,total] of [['Route',48],['Badge Check Gates',46]]){
  const area=all.filter(([,r])=>r.condition_subarea===sub);a.equal(area.length,total);
  for(const [method,count,pool,h] of [['Tall Grass',17,95,0],['Shaking Grass',17,95,0],['Tall Grass horde',6,5,5],['Shaking Grass horde',6,5,5],['Rock Smash',sub==='Route'?2:0,sub==='Route'?100:0,0]]){
   const rows=area.filter(([,r])=>r.type===method);a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===false&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,sub+' '+method+' '+season+' '+time);
   }
  }
 }
 const has=(id,sub,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.condition_subarea===sub&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 for(const sub of ['Route','Badge Check Gates']){
  a.ok(has(507,sub,'Tall Grass','Winter',36,38,['30%','30%','35%']));
  a.ok(has(591,sub,'Shaking Grass horde','Summer',39,39,['2.5%','2.5%','5%']));
  a.ok(has(627,sub,'Shaking Grass horde','Summer',37,38,['2.5%','2.5%',null]));
  a.ok(has(626,sub,'Shaking Grass horde','Winter',37,38,['5%','5%','5%']));
 }
 a.ok(has(525,'Route','Rock Smash','All year',39,41,['90%','90%','90%']));
 for(const id of [22,105,198,334,359,430,472,531,587])a.equal(rowsFor(id).length,0);
 a.deepEqual(rowsFor(508).map(row=>[row.condition_subarea??null,row.min_level]),[[null,43],['Gate',36]]);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:626,locations:imported}),imported);
});

test('Unova Route 11 preserves separate land, water, fishing and rock pools',()=>{
 const rowsFor=id=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name==='Unova'&&r.location_name==='Route 11');
 const all=[];for(let id=1;id<=649;id++)for(const r of rowsFor(id)){a.equal(D.publicEncounterSources(r).length,2);all.push([id,r]);}
 a.equal(all.length,89);a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,89);
 const shadows=all.filter(([,r])=>r.type==='Shadow phenomenon');
 a.equal(shadows.length,1);
 const [[id,shadow]]=shadows;a.deepEqual([id,shadow.min_level,shadow.max_level],[581,60,65]);
 a.ok(!Object.keys(shadow).some(k=>k.startsWith('rarity_')));
 for(const [method,count,pool,h] of [['Tall Grass',29,95,0],['Shaking Grass',29,95,0],['Tall Grass horde',8,5,5],['Shaking Grass horde',8,5,5],['Surf',2,95,0],['Surf horde',4,5,5],['Super Rod',4,100,0],['Rock Smash',2,100,0]]){
  const rows=all.filter(([,r])=>r.type===method);a.equal(rows.length,count);a.ok(rows.every(([,r])=>r.is_horde_3x===false&&r.is_horde_5x===(h===5)));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,pool,method+' '+season+' '+time);
  }
 }
 const has=(id,method,season,lo,hi,rates)=>rowsFor(id).some(r=>r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(183,'Tall Grass','Winter',50,52,['20%','20%','10%']));
 a.ok(has(184,'Shaking Grass','Winter',54,55,['20%','20%','10%']));
 a.ok(has(630,'Shaking Grass horde','Summer',54,54,['5%','5%','2.5%']));
 a.ok(has(207,'Tall Grass horde','Winter',48,49,[null,null,'1%']));
 a.ok(has(550,'Surf','All year',50,52,['70%','70%','60%']));
 a.ok(has(118,'Super Rod','Autumn',30,40,['80%','80%','80%']));
 a.ok(has(526,'Rock Smash','All year',53,55,['20%','20%','20%']));
 for(const id of [22,49,119,193,472,587])a.equal(rowsFor(id).length,0);
 a.deepEqual(rowsFor(589).map(row=>[row.type,row.rarity_day??null]),[['Dark Grass',null],['Grass',null]]);
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:550,locations:imported}),imported);
});

test('Consolidated ten-area Unova batch preserves numeric method, season and time pools',()=>{
 const manifest=[["Route 13",10,[["Rock Smash",1,100,0,false],["Super Rod",9,100,0,false]]],["Route 14",11,[["Rock Smash",1,100,0,false],["Super Rod",4,100,0,false],["Surf",2,95,0,false],["Surf horde",4,5,5,false]]],["Route 15",2,[["Rock Smash",2,100,0,false]]],["Route 16",38,[["Tall Grass",12,95,0,false],["Shaking Grass",12,95,0,false],["Tall Grass horde",7,5,3,false],["Shaking Grass horde",7,5,5,false]]],["Route 17",8,[["Surf",3,95,0,false],["Surf horde",3,5,5,false],["Super Rod",2,100,0,false]]],["Route 18",17,[["Rock Smash",2,100,0,false],["Surf",3,95,0,false],["Surf horde",1,5,5,false],["Super Rod",11,100,0,false]]],["Striaton City",11,[["Surf",4,95,0,false],["Surf horde",3,5,5,false],["Super Rod",4,100,0,false]]],["Driftveil City",11,[["Surf",1,95,0,false],["Surf horde",1,5,5,false],["Super Rod",9,100,0,false]]],["Cold Storage",30,[["Tall Grass",10,95,0,false],["Dark Grass",10,95,0,false],["Tall Grass horde",4,5,5,false],["Dark Grass horde",6,5,5,false]]],["Icirrus City",24,[["Tall Grass",11,95,0,true],["Tall Grass horde",6,5,5,true],["Surf",3,95,0,false],["Surf horde",2,5,5,false],["Super Rod",2,100,0,false]]]];
 const areas=new Map(manifest.map(([area])=>[area,[]]));
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]})){if(r.region_name==='Unova'&&areas.has(r.location_name)&&manifest.find(m=>m[0]===r.location_name)[2].some(m=>m[0]===(r.location_name==='Route 16'?r.type.replace(/^Dark Grass/,'Shaking Grass'):r.type))&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v))){a.equal(D.publicEncounterSources(r).length,2);areas.get(r.location_name).push([id,r]);}}
 let total=0;
 for(const [area,count,methods] of manifest){
  const all=areas.get(area);a.equal(all.length,count,area);total+=all.length;
  a.equal(new Set(all.map(([id,r])=>JSON.stringify([id,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,count,area);
  for(const [method,num,pool,h,noWinter] of methods){
   const rows=all.filter(([,r])=>(area==='Route 16'?r.type.replace(/^Dark Grass/,'Shaking Grass'):r.type)===method);a.equal(rows.length,num,area+' '+method);
   a.ok(rows.every(([,r])=>r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=rows.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);a.equal(sum,noWinter&&season==='Winter'?0:pool,area+' '+method+' '+season+' '+time);
   }
  }
 }
 a.equal(total,162);
 const has=(id,area,method,season,lo,hi,rates)=>areas.get(area).some(([i,r])=>i===id&&r.type===method&&r.season===season&&r.min_level===lo&&r.max_level===hi&&JSON.stringify([r.rarity_morning,r.rarity_day,r.rarity_night])===JSON.stringify(rates));
 a.ok(has(558,'Route 13','Rock Smash','All year',56,58,['100%','100%','100%']));
 a.ok(has(419,'Route 14','Surf','All year',51,53,['65%','65%','75%']));
 a.ok(has(526,'Route 15','Rock Smash','All year',54,56,['20%','20%','20%']));
 a.ok(has(568,'Route 16','Tall Grass horde','Winter',20,21,['3%','3%','2%']));
 a.ok(has(198,'Route 16','Shaking Grass horde','Autumn',22,23,[null,null,'1%']));
 a.ok(has(363,'Route 17','Surf','Winter',31,33,['20%','20%','20%']));
 a.ok(has(222,'Route 18','Super Rod','Summer',30,40,['15%','15%',null]));
 a.ok(has(550,'Striaton City','Surf horde','Spring / Autumn / Winter',29,30,['5%','5%','5%']));
 a.ok(has(592,'Driftveil City','Surf','All year',31,33,['95%','95%','95%']));
 a.ok(has(582,'Cold Storage','Dark Grass horde','Winter',25,26,['5%','5%','5%']));
 a.ok(has(618,'Icirrus City','Surf','Winter',32,34,['65%','65%','65%']));
 a.ok(has(536,'Icirrus City','Tall Grass','Spring',32,34,['25%','25%','40%']));
 const imported=[{region_name:'Johto',location_name:'Imported',type:'Grass'}];a.equal(D.displayEncounterRows({id:592,locations:imported}),imported);
});

test('Celestial Tower keeps all numeric pools separate by encounter floor and season',()=>{
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&r.location_name==='Celestial Tower'&&r.type!=='Shadow phenomenon')rows.push([id,r]);
 a.equal(rows.length,49);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,49);
 for(const [floor,count] of [['2F',2],['3F',14],['4F',15],['Roof',18]]){
  const group=rows.filter(([,r])=>r.condition_subarea===floor);a.equal(group.length,count);
  for(const h of [false,true]){
   const pool=group.filter(([,r])=>r.is_horde_5x===h);
   a.ok(pool.every(([,r])=>!r.is_horde_3x&&r.min_level===(h?27:29)&&r.max_level===(h?28:31)&&D.publicEncounterSources(r).length===2));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,h?5:95,floor+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===607&&r.condition_subarea==='2F'&&r.rarity_day==='95%'&&!r.is_horde_5x));
 a.ok(rows.some(([id,r])=>id===200&&r.condition_subarea==='Roof'&&r.rarity_day===null&&r.rarity_night==='15%'&&!r.is_horde_5x));
 a.ok(!rows.some(([id])=>[198,2000,358,425,426,430].includes(id)));
});

test('Four Unova locations preserve cross-checked numeric pools and seasonal levels',()=>{
 const manifest={
  'P2 Laboratory':[['Tall Grass',17,95,0],['Tall Grass horde',5,5,5],['Surf',3,95,0],['Surf horde',1,5,5],['Super Rod',2,100,0]],
  'Undella Town':[['Surf',19,95,0],['Surf horde',6,5,5],['Super Rod',8,100,0]],
  'Guidance Chamber':[['Cave',11,95,0],['Cave horde',6,5,5],['Rock Smash',1,100,0]],
  'Trial Chamber':[['Cave',15,95,0],['Cave horde',5,5,5]]
 };
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&Object.hasOwn(manifest,r.location_name)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,99);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,99);
 for(const [area,methods] of Object.entries(manifest)){
  const ar=rows.filter(([,r])=>r.location_name===area);
  a.equal(ar.length,methods.reduce((n,m)=>n+m[1],0),area);
  for(const [method,count,expected,h] of methods){
   const group=ar.filter(([,r])=>r.type===method);
   a.equal(group.length,count,area+' '+method);
   a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===false&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,expected,area+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===592&&r.location_name==='P2 Laboratory'&&r.type==='Surf horde'&&r.rarity_night==='5%'));
 a.ok(rows.some(([id,r])=>id===120&&r.location_name==='Undella Town'&&r.season==='Summer'&&r.rarity_day===null&&r.rarity_night==='50%'));
 a.ok(rows.some(([id,r])=>id===525&&r.location_name==='Guidance Chamber'&&r.type==='Rock Smash'&&r.rarity_day==='100%'));
 a.ok(rows.some(([id,r])=>id===525&&r.location_name==='Trial Chamber'&&r.season==='Spring'&&r.min_level===45&&r.max_level===47));
 a.ok(rows.some(([id,r])=>id===447&&r.location_name==='Trial Chamber'&&r.rarity_night===null));
});

test('Wellspring floors, Dreamyard Sweet Scent and Lostlorn water retain distinct numeric pools',()=>{
 const manifest=[
 ['Wellspring Cave','1F',[['Cave',95,0],['Cave horde',5,3],['Surf',95,0],['Surf horde',5,5],['Super Rod',100,0],['Rock Smash',100,0]]],
 ['Wellspring Cave','B1F',[['Cave',95,0],['Cave horde',5,5],['Surf',95,0],['Surf horde',5,5],['Super Rod',100,0],['Rock Smash',100,0]]],
 ['Dreamyard',null,[['Tall Grass',100,0],['Rock Smash',100,0],['Sweet Scent horde',100,3]]],
 ['Lostlorn Forest',null,[['Surf',95,0],['Surf horde',5,5],['Super Rod',100,0]]]
 ];
 const rows=[];for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&manifest.some(m=>m[0]===r.location_name&&m[1]===(r.condition_subarea??null)&&m[2].some(([method])=>method===r.type))&&D.publicEncounterSources(r).length===2&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,75);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,75);
 for(const [area,floor,methods] of manifest){
  const group=rows.filter(([,r])=>r.location_name===area&&(r.condition_subarea??null)===floor);
  for(const [method,expected,h] of methods){
   const pool=group.filter(([,r])=>r.type===method);a.ok(pool.length>0);
   a.ok(pool.every(([,r])=>r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,expected,area+' '+floor+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===524&&r.location_name==='Wellspring Cave'&&r.condition_subarea==='1F'&&r.is_horde_3x&&r.min_level===8));
 a.ok(rows.some(([id,r])=>id===525&&r.location_name==='Wellspring Cave'&&r.condition_subarea==='B1F'&&r.is_horde_5x&&r.min_level===29));
 a.ok(rows.some(([id,r])=>id===517&&r.location_name==='Dreamyard'&&r.type==='Sweet Scent horde'&&r.rarity_day==='100%'));
 a.ok(rows.some(([id,r])=>id===118&&r.location_name==='Lostlorn Forest'&&r.season==='Autumn'&&r.rarity_night==='60%'));
});

test('Undella Bay and Village Bridge preserve all matched numeric pools',()=>{
 const manifest={'Undella Bay':{'Rock Smash':1,'Super Rod':8,'Surf':19,'Surf horde':7},'Village Bridge':{'Surf':4,'Surf horde':5,'Super Rod':4,'Tall Grass':18,'Tall Grass horde':7,'Shaking Grass':18,'Shaking Grass horde':6}};
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&Object.hasOwn(manifest,r.location_name)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,97);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,97);
 for(const [area,methods] of Object.entries(manifest)){
  const ar=rows.filter(([,r])=>r.location_name===area);
  a.equal(ar.length,Object.values(methods).reduce((n,x)=>n+x,0));
  for(const [method,count] of Object.entries(methods)){
   const group=ar.filter(([,r])=>r.type===method);
   a.equal(group.length,count);
   a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===false&&r.is_horde_5x===method.endsWith('horde')));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,method==='Rock Smash'||method==='Super Rod'?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===364&&r.location_name==='Undella Bay'&&r.type==='Surf'&&r.season==='Winter'&&r.rarity_night==='30%'));
 a.ok(rows.some(([id,r])=>id===120&&r.location_name==='Undella Bay'&&r.type==='Surf horde'&&r.season==='Summer'&&r.rarity_day===null&&r.rarity_night==='1%'));
 a.ok(rows.some(([id,r])=>id===558&&r.location_name==='Undella Bay'&&r.type==='Rock Smash'&&r.min_level===57&&r.max_level===59));
 a.ok(rows.some(([id,r])=>id===627&&r.location_name==='Village Bridge'&&r.type==='Tall Grass'));
 a.ok(rows.some(([id,r])=>id===628&&r.location_name==='Village Bridge'&&r.type==='Shaking Grass horde'&&r.min_level===54&&r.max_level===54));
 a.ok(!rows.some(([id,r])=>id===627&&r.location_name==='Village Bridge'&&r.type==='Shaking Grass'));
});

test('Moor of Icirrus and Abundant Shrine preserve season-specific numeric encounter pools',()=>{
 const manifest={'Moor of Icirrus':{'Tall Grass':11,'Tall Grass horde':7,'Surf':7,'Surf horde':3,'Super Rod':2},'Abundant Shrine':{'Tall Grass':29,'Shaking Grass':29,'Tall Grass horde':9,'Shaking Grass horde':9,'Surf':3,'Surf horde':4,'Super Rod':4}};
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&Object.hasOwn(manifest,r.location_name)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,117);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,117);
 for(const [area,methods] of Object.entries(manifest)){
  const ar=rows.filter(([,r])=>r.location_name===area);
  a.equal(ar.length,Object.values(methods).reduce((n,x)=>n+x,0));
  for(const [method,count] of Object.entries(methods)){
   const group=ar.filter(([,r])=>r.type===method);
   a.equal(group.length,count,area+' '+method);
   a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===method.endsWith('horde')));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    const expected=area==='Moor of Icirrus'&&season==='Winter'&&method.startsWith('Tall Grass')?0:method==='Super Rod'?100:method.endsWith('horde')?5:95;
    a.equal(sum,expected,area+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===87&&r.location_name==='Moor of Icirrus'&&r.type==='Surf horde'&&r.min_level===34&&r.max_level===34&&r.season==='Winter'));
 a.ok(rows.some(([id,r])=>id===333&&r.location_name==='Abundant Shrine'&&r.type==='Tall Grass'&&r.rarity_night===null));
 a.ok(rows.some(([id,r])=>id===437&&r.location_name==='Abundant Shrine'&&r.type==='Shaking Grass horde'&&r.min_level===50&&r.max_level===52));
 a.ok(rows.some(([id,r])=>id===37&&r.location_name==='Abundant Shrine'&&r.type==='Shaking Grass'&&r.rarity_day===null&&r.rarity_night==='20%'));
});

test('Cave floor batches preserve distinct verified pools, not duplicate room rows',()=>{
 const manifest=[
 ["Challenger's Cave","1F",{"Cave":15,"Cave horde":6,"Rock Smash":2}],
 ["Challenger's Cave","B1F",{"Cave":15,"Cave horde":5,"Rock Smash":2}],
 ["Challenger's Cave","B2F",{"Cave":15,"Cave horde":6,"Surf":1,"Surf horde":1,"Super Rod":6,"Rock Smash":2}],
 ["Twist Mountain","Cold Room",{"Cave":19,"Cave horde":7,"Rock Smash":1}],
 ["Twist Mountain","Outside",{"Rock Smash":1}],
 ["Twist Mountain","Tunnel",{"Rock Smash":1}],
 ["Relic Castle","1F",{"Cave":10,"Rock Smash":1}],
 ["Relic Castle","B1F",{"Rock Smash":1}]
 ];
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&manifest.some(([area,floor,methods])=>area===r.location_name&&floor===r.condition_subarea&&Object.hasOwn(methods,r.type))&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,117);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,117);
 for(const [area,floor,methods] of manifest){
  const group=rows.filter(([,r])=>r.location_name===area&&r.condition_subarea===floor);
  a.equal(group.length,Object.values(methods).reduce((n,x)=>n+x,0));
  for(const [method,count] of Object.entries(methods)){
   const pool=group.filter(([,r])=>r.type===method);
   a.equal(pool.length,count);
   a.ok(pool.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===method.endsWith('horde')));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,method==='Rock Smash'||method==='Super Rod'?100:method.endsWith('horde')?5:95,area+' '+floor+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===550&&r.location_name==="Challenger's Cave"&&r.condition_subarea==='B2F'&&r.type==='Surf horde'&&r.min_level===51));
 a.ok(rows.some(([id,r])=>id===615&&r.location_name==='Twist Mountain'&&r.condition_subarea==='Cold Room'&&r.type==='Cave horde'&&r.rarity_day==='2%'));
 a.ok(rows.some(([id,r])=>id===562&&r.location_name==='Relic Castle'&&r.condition_subarea==='1F'&&r.season==='Winter'&&r.rarity_night==='80%'));
 a.ok(!rows.some(([,r])=>r.location_name==='Relic Castle'&&r.type==='Cave horde'));
});

test('Unova routes 13, 14, 15 and 18 now include every listed numeric grass and water method',()=>{
 const manifest={'Route 13':{'Tall Grass':24,'Shaking Grass':24,'Tall Grass horde':8,'Shaking Grass horde':9,'Surf':13,'Surf horde':8},'Route 14':{'Tall Grass':22,'Shaking Grass':22,'Tall Grass horde':8,'Shaking Grass horde':9},'Route 15':{'Tall Grass':25,'Shaking Grass':25,'Tall Grass horde':6,'Shaking Grass horde':8},'Route 18':{'Tall Grass':20,'Shaking Grass':20,'Tall Grass horde':6,'Shaking Grass horde':6}};
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&Object.hasOwn(manifest,r.location_name)&&Object.hasOwn(manifest[r.location_name],r.type)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,263);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,263);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const pool=rows.filter(([,r])=>r.location_name===area&&r.type===method);a.equal(pool.length,count,area+' '+method);
  a.ok(pool.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===method.endsWith('horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===558&&r.location_name==='Route 18'&&r.type==='Shaking Grass horde'&&r.min_level===34&&r.max_level===34));
 a.ok(rows.some(([id,r])=>id===426&&r.location_name==='Route 13'&&r.season==='Autumn'&&r.rarity_night==='27.5%'));
 a.ok(rows.some(([id,r])=>id===620&&r.location_name==='Route 14'&&r.type==='Shaking Grass'));
});
test('Unova bridge phenomenon leads remain visible but cannot win numeric encounter rankings',()=>{
 const rows=[278,580,279,581].flatMap(id=>D.displayEncounterRows({id,locations:[]})).filter(r=>['Driftveil Drawbridge','Marvelous Bridge'].includes(r.location_name));
 a.equal(rows.length,5);
 a.ok(rows.every(r=>r.rarity_morning===null&&r.rarity_day===null&&r.rarity_night===null&&r.condition_phenomenon&&/phenomenon/i.test(r.type)));
 a.ok(rows.filter(r=>r.location_name==='Driftveil Drawbridge').every(r=>D.publicEncounterSources(r).length===2));
 a.ok(rows.filter(r=>r.location_name==='Marvelous Bridge').every(r=>D.publicEncounterSources(r).length===1&&/Single-source/.test(r.condition_phenomenon)));
 a.ok(D.rankEncounterAreas(rows).every(r=>r.best===null));
 const picks=D.resultEncounterAreas(rows);a.equal(picks.single,null);a.equal(picks.multi,null);
});


test('Unova closeout preserves verified forest and cave pools without merging level bands',()=>{
 const manifest=[
 ['Dreamyard','Ground level','Shaking Grass',24,0],['Dreamyard','Ground level','Shaking Grass horde',5,5],
 ['Dreamyard','B1F','Shaking Grass',21,0],['Dreamyard','B1F','Shaking Grass horde',8,5],
 ['Lostlorn Forest',null,'Tall Grass',26,0],['Lostlorn Forest',null,'Shaking Grass',26,0],['Lostlorn Forest',null,'Tall Grass horde',6,3],['Lostlorn Forest',null,'Shaking Grass horde',10,5],
 ['Twist Mountain','Tunnel','Cave',18,0],
 ...[['B1F',23,24],['B1F',52,54],['B2F',36,38],['B2F',52,54],['B3F',36,38],['B3F',52,54],['B4F',36,38],['B5F',36,38]].map(([f,lo,hi])=>['Relic Castle',f+' · levels '+lo+'–'+hi+' (room unverified)','Cave',10,0]),
 ...['B2F','B3F','B4F','B5F'].map(f=>['Relic Castle',f,'Rock Smash',1,0])
 ];
 const rows=[];for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Unova'&&manifest.some(([area,floor,method])=>area===r.location_name&&floor===(r.condition_subarea??null)&&method===r.type)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,228);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,228);
 for(const [area,floor,method,count,h] of manifest){
 const pool=rows.filter(([,r])=>r.location_name===area&&(r.condition_subarea??null)===floor&&r.type===method);a.equal(pool.length,count,area+' '+floor+' '+method);
 a.ok(pool.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));
 for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
 const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
 a.equal(sum,method==='Rock Smash'?100:h?5:95,area+' '+floor+' '+method+' '+season+' '+time);
 }
 }
});

test('Five Kanto routes preserve distinct source-matched seasonal grass, horde and fishing pools',()=>{
 const manifest={
  'Route 2':[['Tall Grass',23,100,0],['Sweet Scent horde',7,100,3]],
  'Route 3':[['Tall Grass',21,95,0],['Tall Grass horde',8,5,3]],
  'Route 5':[['Tall Grass',26,95,0],['Tall Grass horde',9,5,3]],
  'Route 6':[['Tall Grass',25,95,0],['Tall Grass horde',8,5,3],['Surf',3,95,0],['Surf horde',4,5,5],['Old Rod',4,100,0],['Good Rod',7,100,0],['Super Rod',8,100,0]],
  'Route 7':[['Tall Grass',31,95,0],['Tall Grass horde',10,5,3]]
 };
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,194);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,194);
 for(const [area,methods] of Object.entries(manifest)){
  const ar=rows.filter(([,r])=>r.location_name===area);
  a.equal(ar.length,methods.reduce((n,m)=>n+m[1],0),area);
  for(const [method,count,expected,h] of methods){
   const pool=ar.filter(([,r])=>r.type===method);a.equal(pool.length,count,area+' '+method);
   a.ok(pool.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===(h===3)&&r.is_horde_5x===(h===5)));
   for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
    const sum=pool.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
    a.equal(sum,expected,area+' '+method+' '+season+' '+time);
   }
  }
 }
 a.ok(rows.some(([id,r])=>id===69&&r.location_name==='Route 2'&&r.type==='Sweet Scent horde'&&r.rarity_day==='100%'&&r.rarity_night===null));
 a.ok(rows.some(([id,r])=>id===23&&r.location_name==='Route 3'&&r.type==='Tall Grass horde'&&r.season==='Autumn'&&r.rarity_night==='5%'));
 a.ok(rows.some(([id,r])=>id===56&&r.location_name==='Route 5'&&r.type==='Tall Grass horde'&&r.season==='Winter'&&r.rarity_day==='5%'&&r.rarity_night==='2.5%'));
 a.ok(rows.some(([id,r])=>id===54&&r.location_name==='Route 6'&&r.type==='Surf'&&r.rarity_night==='60%'));
 a.ok(rows.some(([id,r])=>id===129&&r.location_name==='Route 6'&&r.type==='Old Rod'&&r.rarity_day==='90%'));
 a.ok(rows.some(([id,r])=>id===228&&r.location_name==='Route 7'&&r.type==='Tall Grass horde'&&r.rarity_night==='1%'&&r.rarity_day===null));
});

test('Kanto routes 4, 8 and 9 retain cross-checked numeric windows and asymmetric time rates',()=>{
 const manifest={'Route 4':{'Tall Grass':19,'Tall Grass horde':7,'Surf':7,'Surf horde':5,'Old Rod':4,'Good Rod':13,'Super Rod':14},'Route 8':{'Tall Grass':26,'Tall Grass horde':10},'Route 9':{'Tall Grass':24,'Tall Grass horde':9}};
 const rows=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
 a.equal(rows.length,138);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,138);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&r.type===method);a.equal(group.length,count,area+' '+method);
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===(method==='Tall Grass horde')&&r.is_horde_5x===(method==='Surf horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===119&&r.location_name==='Route 4'&&r.type==='Surf horde'&&r.min_level===33&&r.max_level===33));
 a.ok(rows.some(([id,r])=>id===64&&r.location_name==='Route 8'&&r.type==='Tall Grass horde'&&r.rarity_night==='3%'));
 a.ok(rows.some(([id,r])=>id===19&&r.location_name==='Route 9'&&r.season==='Summer'&&r.type==='Tall Grass'&&r.rarity_morning==='5%'&&r.rarity_day==='10%'));
 a.ok(rows.some(([id,r])=>id===48&&r.location_name==='Route 9'&&r.season==='Summer'&&r.rarity_morning==='5%'&&r.rarity_day===null&&r.rarity_night==='15%'));
});

test('Kanto Routes 10 and 11 preserve full numeric method pools and separate lure leads',()=>{
 const manifest={'Route 10':{'Tall Grass':27,'Tall Grass horde':7,'Surf':13,'Surf horde':7,'Old Rod':4,'Good Rod':13,'Super Rod':15},'Route 11':{'Tall Grass':28,'Tall Grass horde':9,'Surf':2,'Surf horde':3,'Old Rod':1,'Good Rod':13,'Super Rod':12}};
 const rows=[],leads=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)){
  if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
  else if(r.condition_lure)leads.push([id,r]);
 }
 a.equal(rows.length,154);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,154);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&r.type===method);
  a.equal(group.length,count,area+' '+method);
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===(method==='Tall Grass horde')&&r.is_horde_5x===(method==='Surf horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===147&&r.location_name==='Route 10'&&r.type==='Surf horde'&&r.rarity_day==='1%'));
 a.ok(rows.some(([id,r])=>id===119&&r.location_name==='Route 10'&&r.type==='Surf horde'&&r.min_level===33&&r.max_level===33));
 a.ok(rows.some(([id,r])=>id===129&&r.location_name==='Route 11'&&r.type==='Old Rod'&&r.rarity_day==='100%'));
 a.deepEqual(leads.map(([id,r])=>[id,r.location_name,r.min_level]).sort((a,b)=>a[0]-b[0]),[[22,'Route 11',23],[91,'Route 11',38],[148,'Route 10',38],[239,'Route 10',26]]);
 a.ok(leads.every(([,r])=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v===null)&&D.publicEncounterSources(r).length===2));
 a.ok(D.rankEncounterAreas(leads.map(([,r])=>r)).every(x=>x.best===null));
});

test('Kanto Routes 12 through 18 retain distinct seasonal grass, fishing and surf pools',()=>{
 const manifest={'Route 12':{'Tall Grass':31,'Tall Grass horde':6,'Surf':8,'Surf horde':7,'Old Rod':2,'Good Rod':14,'Super Rod':14},'Route 13':{'Tall Grass':39,'Tall Grass horde':8,'Surf':7,'Surf horde':6,'Old Rod':2,'Good Rod':14,'Super Rod':15},'Route 14':{'Tall Grass':38,'Tall Grass horde':3},'Route 15':{'Tall Grass':36,'Tall Grass horde':10},'Route 16':{'Tall Grass':18,'Tall Grass horde':8},'Route 17':{'Tall Grass':21,'Tall Grass horde':8},'Route 18':{'Tall Grass':16,'Tall Grass horde':7}};
 const rows=[],leads=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)){
  if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
  else if(r.condition_lure)leads.push([id,r]);
 }
 a.equal(rows.length,338);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,338);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&r.type===method);a.equal(group.length,count,area+' '+method);
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===method.endsWith('horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===118&&r.location_name==='Route 12'&&r.type==='Good Rod'&&r.season==='Autumn'&&r.rarity_night==='35%'));
 a.ok(rows.some(([id,r])=>id===118&&r.location_name==='Route 13'&&r.type==='Good Rod'&&r.season==='Autumn'&&r.rarity_night==='25%'));
 a.ok(rows.some(([id,r])=>id===30&&r.location_name==='Route 14'&&r.type==='Tall Grass horde'&&r.rarity_night==='2.5%'));
 a.ok(rows.some(([id,r])=>id===132&&r.location_name==='Route 15'&&r.type==='Tall Grass horde'&&r.rarity_day==='2%'));
 a.ok(rows.some(([id,r])=>id===133&&r.location_name==='Route 17'&&r.type==='Tall Grass'&&r.rarity_night==='5%'));
 a.ok(rows.some(([id,r])=>id===85&&r.location_name==='Route 18'&&r.type==='Tall Grass horde'&&r.min_level===31&&r.max_level===31));
 a.equal(leads.length,9);
 a.ok(leads.every(([,r])=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v===null)&&D.publicEncounterSources(r).length===2));
 a.ok(D.rankEncounterAreas(leads.map(([,r])=>r)).every(x=>x.best===null));
});

test('Kanto Routes 22–25 retain source-matched seasonal pools and lure leads',()=>{
 const manifest={'Route 22':{'Tall Grass':14,'Sweet Scent horde':7,'Surf':8,'Surf horde':6,'Old Rod':4,'Good Rod':6,'Super Rod':10},'Route 23':{'Tall Grass':26,'Tall Grass horde':8,'Surf':4,'Surf horde':4,'Old Rod':1,'Good Rod':7,'Super Rod':18},'Route 24':{'Tall Grass':32,'Tall Grass horde':9,'Surf':7,'Surf horde':5,'Old Rod':4,'Good Rod':13,'Super Rod':14},'Route 25':{'Tall Grass':33,'Tall Grass horde':9,'Surf':8,'Surf horde':1,'Old Rod':4,'Good Rod':7,'Super Rod':15}};
 const rows=[],leads=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)){
  if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
  else if(r.condition_lure)leads.push([id,r]);
 }
 a.equal(rows.length,284);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,284);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&r.type===method);a.equal(group.length,count,area+' '+method);
  const three=method==='Sweet Scent horde'||method==='Tall Grass horde'&&area!=='Route 23';
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&r.is_horde_3x===three&&r.is_horde_5x===(method.endsWith('horde')&&!three)));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')||method==='Sweet Scent horde'||area==='Route 22'&&method==='Tall Grass'?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===56&&r.location_name==='Route 22'&&r.type==='Sweet Scent horde'&&r.rarity_night==='100%'));
 a.ok(rows.some(([id,r])=>id===132&&r.location_name==='Route 23'&&r.type==='Tall Grass horde'&&r.rarity_night==='2%'));
 a.ok(rows.some(([id,r])=>id===69&&r.location_name==='Route 24'&&r.season==='Spring'&&r.rarity_morning==='15%'&&r.rarity_day==='25%'));
 a.ok(rows.some(([id,r])=>id===119&&r.location_name==='Route 25'&&r.type==='Surf horde'&&r.min_level===33&&r.max_level===33&&r.rarity_night==='5%'));
 a.equal(leads.length,8);
 a.ok(leads.every(([,r])=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v===null)&&D.publicEncounterSources(r).length===2));
 a.ok(D.rankEncounterAreas(leads.map(([,r])=>r)).every(x=>x.best===null));
});

test('Kanto sea routes retain separate north/south pools and lure-only rows',()=>{
 const manifest=[
 ['Route 19',null,{'Surf':2,'Surf horde':4,'Old Rod':2,'Good Rod':15,'Super Rod':18}],
 ['Route 20',null,{'Surf':2,'Surf horde':4,'Old Rod':2,'Good Rod':8,'Super Rod':17}],
 ['Route 21','North',{'Surf':2,'Surf horde':4,'Old Rod':2,'Good Rod':9,'Super Rod':18,'Tall Grass':28,'Tall Grass horde':5}],
 ['Route 21','South',{'Surf':2,'Surf horde':4,'Old Rod':2,'Good Rod':9,'Super Rod':18}]
 ];
 const rows=[],leads=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&manifest.some(([area])=>area===r.location_name)){
  if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
  else if(r.condition_lure)leads.push([id,r]);
 }
 a.equal(rows.length,177);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.condition_subarea,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,177);
 for(const [area,side,methods] of manifest)for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&(r.condition_subarea??null)===side&&r.type===method);
  a.equal(group.length,count,area+' '+side+' '+method);
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===method.endsWith('horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')?100:method.endsWith('horde')?5:95,area+' '+side+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===370&&r.location_name==='Route 19'&&r.type==='Super Rod'&&r.season==='Summer'&&r.rarity_day==='70%'));
 a.ok(rows.some(([id,r])=>id===72&&r.location_name==='Route 21'&&r.condition_subarea==='North'&&r.type==='Surf'&&r.min_level===33&&r.rarity_day==='85%'));
 a.ok(rows.some(([id,r])=>id===72&&r.location_name==='Route 21'&&r.condition_subarea==='South'&&r.type==='Surf'&&r.min_level===35&&r.rarity_day==='80%'));
 a.ok(rows.some(([id,r])=>id===72&&r.location_name==='Route 21'&&r.condition_subarea==='South'&&r.type==='Surf horde'&&r.season==='Winter'&&r.min_level===33));
 a.ok(rows.some(([id,r])=>id===114&&r.location_name==='Route 21'&&r.condition_subarea==='North'&&r.type==='Tall Grass horde'&&r.rarity_night==='5%'));
 a.equal(leads.length,5);
 a.ok(leads.every(([,r])=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v===null)&&D.publicEncounterSources(r).length===2));
 a.ok(D.rankEncounterAreas(leads.map(([,r])=>r)).every(x=>x.best===null));
});

test('Pallet, Viridian and Cerulean preserve matched city water pools and lure-only leads',()=>{
 const manifest={'Pallet Town':{'Surf':2,'Surf horde':4,'Old Rod':2,'Good Rod':9,'Super Rod':17},'Viridian City':{'Surf':8,'Surf horde':6,'Old Rod':4,'Good Rod':6,'Super Rod':11},'Cerulean City':{'Surf':6,'Surf horde':4,'Old Rod':2,'Good Rod':15,'Super Rod':18}};
 const rows=[],leads=[];
 for(let id=1;id<=649;id++)for(const r of D.displayEncounterRows({id,locations:[]}))if(r.region_name==='Kanto'&&Object.hasOwn(manifest,r.location_name)){
  if([r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&/^\d+(?:\.\d+)?%$/.test(v)))rows.push([id,r]);
  else if(r.condition_lure)leads.push([id,r]);
 }
 a.equal(rows.length,114);
 a.equal(new Set(rows.map(([id,r])=>JSON.stringify([id,r.location_name,r.type,r.season,r.min_level,r.max_level,r.rarity_morning,r.rarity_day,r.rarity_night]))).size,114);
 for(const [area,methods] of Object.entries(manifest))for(const [method,count] of Object.entries(methods)){
  const group=rows.filter(([,r])=>r.location_name===area&&r.type===method);a.equal(group.length,count,area+' '+method);
  a.ok(group.every(([,r])=>D.publicEncounterSources(r).length===2&&!r.is_horde_3x&&r.is_horde_5x===(method==='Surf horde')));
  for(const season of ['Spring','Summer','Autumn','Winter'])for(const time of ['rarity_morning','rarity_day','rarity_night']){
   const sum=group.filter(([,r])=>r.season==='All year'||r.season.split(' / ').includes(season)).reduce((n,[,r])=>n+Number.parseFloat(r[time]||'0'),0);
   a.equal(sum,method.endsWith('Rod')?100:method.endsWith('horde')?5:95,area+' '+method+' '+season+' '+time);
  }
 }
 a.ok(rows.some(([id,r])=>id===170&&r.location_name==='Pallet Town'&&r.type==='Super Rod'&&r.season==='Summer'&&r.rarity_day==='20%'&&r.rarity_night==='15%'));
 a.ok(rows.some(([id,r])=>id===79&&r.location_name==='Viridian City'&&r.type==='Surf'&&r.rarity_day==='50%'&&r.rarity_night==='20%'));
 a.ok(rows.some(([id,r])=>id===119&&r.location_name==='Cerulean City'&&r.type==='Surf horde'&&r.min_level===33&&r.max_level===33));
 a.deepEqual(leads.map(([id,r])=>[id,r.location_name,r.min_level]).sort((a,b)=>a[0]-b[0]),[[62,'Pallet Town',38],[121,'Cerulean City',38],[186,'Viridian City',38]]);
 a.ok(leads.every(([,r])=>[r.rarity_morning,r.rarity_day,r.rarity_night].every(v=>v===null)&&D.publicEncounterSources(r).length===2));
 a.ok(D.rankEncounterAreas(leads.map(([,r])=>r)).every(x=>x.best===null));
});

// The complete dataset must be ranked independently of the reviewed-fixture tests.
test('expanded directory ranks Ditto in Hoenn while preserving its Unova horde',()=>{
 const rows=D.displayEncounterRows({id:132,locations:[]}),ranked=D.resultEncounterAreas(rows);
 a.equal(ranked.single.region,'Hoenn');a.equal(ranked.single.area,'Desert Underpass');a.equal(ranked.single.rate.percent,50);a.equal(ranked.single.rate.method,'Cave');
 a.equal(ranked.multi.region,'Unova');a.equal(ranked.multi.area,'Giant Chasm');a.equal(ranked.multi.rate.percent,5);a.equal(ranked.multi.rate.method,'Shaking Grass horde');
 a.ok(rows.some(r=>r.reference_snapshot_date&&r.region_name==='Hoenn'&&r.location_name==='Desert Underpass'&&r.rarity_morning==='50%'&&D.publicEncounterSources(r).length===1));
});

test('expanded directory ranks reviewed and dated records together without hiding provenance',()=>{
 const cases=[
  [129,['Kanto','Berry Forest',100,'Old Rod'],['Johto','Dark Cave',5,'Surf horde']],
  [130,['Sinnoh','Victory Road',100,'Super Rod'],['Johto','Lake of Rage',5,'Surf horde']],
  [54,['Hoenn','Safari Zone',100,'Surf'],['Sinnoh','Oreburgh Gate',100,'Sweet Scent horde']],
  [77,['Sinnoh','Route 206',40,'Tall Grass'],['Kanto','Route 22',50,'Sweet Scent horde']],
  [459,['Sinnoh','Acuity Lakefront',50,'Tall Grass'],['Sinnoh','Acuity Lakefront',5,'Tall Grass horde']]
 ];
 for(const [id,single,multi] of cases){
  const rows=D.displayEncounterRows({id,locations:[]}),rank=D.resultEncounterAreas(rows);
  for(const [choice,want] of [[rank.single,single],[rank.multi,multi]]){
   a.deepEqual([choice.region,choice.area,choice.rate.percent,choice.rate.method],want);
   const evidence=rows.filter(r=>r.region_name===want[0]&&r.location_name===want[1]&&r.type===want[3]&&[r.rarity_morning,r.rarity_day,r.rarity_night].includes(want[2]+'%'));
   a.ok(evidence.length>0);a.ok(evidence.every(r=>D.publicEncounterSources(r).length>0));
  }
 }
});
test('expanded Sinnoh lure-only leads remain visible but never become numeric rates',()=>{
 for(const [id,area] of [[440,'Route 209'],[472,'Route 206']]){
  const rows=D.displayEncounterRows({id,locations:[]}),leads=rows.filter(r=>r.region_name==='Sinnoh'&&r.location_name===area);
  a.ok(leads.length>0);a.ok(leads.every(r=>r.reference_snapshot_date&&r.condition_lure&&r.reference_rate_tokens.every(t=>t==='Lure')));
  a.ok(leads.every(r=>r.rarity_morning===null&&r.rarity_day===null&&r.rarity_night===null));
  const rank=D.resultEncounterAreas(leads);a.equal(rank.single.rate,null);a.equal(rank.multi,null);
 }
});

test('ordinary compact rankings exclude event-only hordes and unverified rotating pools',()=>{
 const base={region_name:'Kanto',location_name:'Ordinary',type:'Tall Grass',rarity_day:'20%'};
 const horde={...base,type:'Sweet Scent horde',is_horde_3x:true,rarity_day:'15%'};
 const specials=[
  {...horde,location_name:'Swarm',condition_swarm:'Active swarm required',rarity_day:'100%'},
  {...horde,location_name:'Alpha',type:'Alpha horde',rarity_day:'100%'},
  {...horde,location_name:'Event',condition_event:'Event only',rarity_day:'100%'},
  {...horde,location_name:'Phenomenon',condition_phenomenon:'Phenomenon required',rarity_day:'100%'},
  {...base,location_name:'Rotation',condition_rotation:'Current pool unverified',rarity_day:'100%'},
  {...base,location_name:'Special',condition_special:'Unverified special encounter',rarity_day:'100%'}
 ];
 const rows=[base,horde,...specials],pick=D.resultEncounterAreas(rows);
 a.equal(pick.single.area,'Ordinary');a.equal(pick.single.rate.percent,20);
 a.equal(pick.multi.area,'Ordinary');a.equal(pick.multi.rate.percent,15);
 a.deepEqual(D.resultEncounterAreas(specials),{single:null,multi:null,hasMulti:false});
 a.equal(D.rankEncounterAreas(specials).length,specials.length);
 const inactive={...horde,condition_swarm:false};a.equal(D.resultEncounterAreas([inactive]).multi.rate.percent,15);
});

test('form-specific rates retain explicit source identifiers without aggregating alternate forms',()=>{
 const row={region_name:'Sinnoh',location_name:'Example',type:'Cave',rarity_day:'40%'};
 const first={...row,form:0},second={...row,form:3,rarity_day:'60%'};
 a.equal(D.encounterFormLabel(D.encounterConditionRecord(first)),'Form #0');
 a.equal(D.encounterFormLabel(D.encounterConditionRecord({...row,form:-1})),'');
 a.equal(D.encounterFormLabel(D.encounterConditionRecord(row)),'');
 a.equal(D.encounterFormLabel(D.encounterConditionRecord({...row,form:3,condition_form:'Explicit imported form'})),'Form: Explicit imported form');
 const best=D.resultEncounterAreas([first,second]).single;
 a.equal(best.rate.percent,60);a.equal(D.encounterFormLabel(best.record),'Form #3');
 a.equal(D.rankEncounterAreas([first,second])[0].rows.length,2);
 const unown=D.resultEncounterAreas(D.displayEncounterRows({id:201,locations:[]})).single;
 a.equal(unown.rate.percent,100);a.equal(D.encounterFormLabel(unown.record),'Form #3');
});

test('Historical scoped encounter fixtures retain explicit conditions and exact row counts',()=>{
 const local=(id,region,area)=>D.displayEncounterRows({id,locations:[]}).filter(r=>r.region_name===region&&r.location_name===area);
 const p=local(509,'Unova','Route 2').find(r=>r.type==='Sweet Scent horde'&&r.season==='Autumn');
 a.deepEqual([p.rarity_morning,p.rarity_day,p.rarity_night],[null,null,'50%']);
 const budew=local(406,'Unova','Route 3');a.equal(budew.length,2);a.ok(budew.every(r=>r.rarity_night===null));
 const trapinch=local(328,'Unova','Desert Resort');a.equal(trapinch.length,2);a.ok(trapinch.every(r=>r.condition_subarea==='Inside'&&r.season==='Summer'));
 const ghost=local(200,'Johto','Mt. Mortar').filter(r=>r.condition_subarea==='2F');
 a.equal(ghost.length,1);a.deepEqual([ghost[0].rarity_day,ghost[0].rarity_night],[null,'10%']);
 const k=D.resultEncounterAreas(local(54,'Kanto','Route 6'));
 a.deepEqual([k.single.area,k.single.rate.percent,k.multi.rate.percent,k.multi.hordes],['Route 6',60,5,[5]]);
});
test('Additional expanded-directory rankings keep exact region and horde size after snapshot expansion',()=>{
 const cases=[
  [27,['Hoenn','Route 113',30],['Kanto','Route 8',5,[3]]],
  [621,['Unova','Trial Chamber',20],['Unova','Victory Road',2.5,[5]]],
  [43,['Johto','Ilex Forest',35],['Hoenn','Route 103',100,[3]]],
  [363,['Hoenn','Shoal Cave',30],['Hoenn','Route 104',50,[3]]],
  [364,['Sinnoh','Route 230',50],['Hoenn','Route 125',5,[5]]]
 ];
 for(const [id,s,m] of cases){
  const rows=D.displayEncounterRows({id,locations:[]}),rank=D.resultEncounterAreas(rows);
  a.deepEqual([rank.single.region,rank.single.area,rank.single.rate.percent],s);
  a.deepEqual([rank.multi.region,rank.multi.area,rank.multi.rate.percent,rank.multi.hordes],m);
  for(const choice of [rank.single,rank.multi]){
   const supporting=rows.filter(r=>r.region_name===choice.region&&r.location_name===choice.area&&r.type===choice.rate.method&&[r.rarity_morning,r.rarity_day,r.rarity_night].includes(choice.rate.percent+'%'));
   a.ok(supporting.length>0);a.ok(supporting.every(r=>D.publicEncounterSources(r).length>0));
  }
 }
});


test('newly verified Unova Route 5 and 16 habitat labels keep rated rows within their scoped evidence',()=>{
 const rows=[77,198,510,568,572,574,577].flatMap(id=>D.displayEncounterRows({id,locations:[]}));
 for(const [area,confirmed,held] of [['Route 5',16,3],['Route 16',15,4]]){
  const local=rows.filter(r=>r.region_name==='Unova'&&r.location_name===area);
  const verified=local.filter(r=>/^Dark Grass/.test(r.type)&&!r.condition_lure);
  a.equal(verified.length,confirmed);
  a.equal(local.filter(r=>/^Shaking Grass/.test(r.type)).length,held);
  a.ok(verified.every(r=>D.publicEncounterSources(r).some(url=>url.startsWith('https://synergymmo.com/'))));
 }
 const imported=[{region_name:'Unova',location_name:'Route 5',type:'Shaking Grass',rarity_day:'12%'}];
 a.equal(D.displayEncounterRows({id:572,locations:imported}),imported);
});

test('Route 7 and 9 Dark Grass labels only replace corroborated numeric rows',()=>{
 for(const [area,verified,stillUnresolved] of [['Route 7',21,5],['Route 9',9,2]]){
  const rows=Array.from({length:649},(_,k)=>D.displayEncounterRows({id:k+1,locations:[]})).flat()
   .filter(r=>r.region_name==='Unova'&&r.location_name===area&&[r.rarity_morning,r.rarity_day,r.rarity_night].some(v=>typeof v==='string'&&v.endsWith('%')));
  const match=rows.filter(r=>/^Dark Grass/.test(r.type));
  a.equal(match.length,verified);a.equal(rows.filter(r=>/^Shaking Grass/.test(r.type)).length,stillUnresolved);
  a.ok(match.every(r=>D.publicEncounterSources(r).some(url=>url.startsWith('https://synergymmo.com/'))));
 }
});

test('one card render shares exact encounter records across filtering, ranking and display',()=>{
 const water=row('Kanto','Route 4',{type:'Surf',season:'Winter',rarity_night:'15%'});
 const grass=row('Kanto','Route 4',{type:'Grass',rarity_day:'5%'});
 const elsewhere=row('Johto','Route 32',{type:'Grass',rarity_day:'10%'});
 const locations=[water,grass,elsewhere],card=D.encounterCardSnapshot({id:1,locations});
 a.equal(card.rows,locations);
 a.deepEqual(card.methods,['Grass','Surf']);
 a.equal(card.condition(water),card.condition(water),'condition object reused during this render');
 a.deepEqual(card.condition(water),D.encounterConditionRecord(water));
 a.deepEqual(card.rank(r=>card.condition(r).method==='Grass','Kanto'),D.rankEncounterAreas([grass,elsewhere],'Kanto'));
 const refreshed=D.encounterCardSnapshot({id:1,locations:[elsewhere]});
 a.notEqual(refreshed.condition(elsewhere),card.condition(elsewhere),'no record cache across renders or imports');
 a.deepEqual(refreshed.methods,['Grass']);
});
