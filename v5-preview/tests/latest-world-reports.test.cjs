const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-latest-world-reports.js');
const report=(kind,id,observedAt,area='Ilex Forest')=>({kind,id:String(1234567890123456)+id,observedAt,title:'Fixture',region:'Johto',area,expiresAt:observedAt+10,rawPayload:'must not persist',messageUrl:'must not persist'});
test('latest report persists through expiry, missing snapshots and older reports, and is replaced per kind',()=>{
 const old=report('alpha','01',20),newer=report('alpha','02',40,'Route 30'),swarm=report('swarm','03',45);
 const first=R.choose([newer,swarm,old],null,60);
 a.deepEqual(Object.keys(first),['alpha','swarm']);a.equal(first.alpha.area,'Route 30');a.equal(first.alpha.expiresAt,50);
 a.equal(first.alpha.messageUrl,undefined);a.equal(first.alpha.rawPayload,undefined);
 a.deepEqual(R.choose([],first,70),first);a.deepEqual(R.choose([old],first,70),first);
 const replacement=R.choose([report('alpha','04',55,'Route 31')],first,70);
 a.equal(replacement.alpha.area,'Route 31');a.equal(replacement.swarm.id,swarm.id);
});
test('future and malformed reports cannot replace a verified latest entry; known rotation sections are kept',()=>{
 const old=report('alpha','01',20);
 const all=R.choose([old,report('alpha','02',80),report('alpha','03',45,''),{...report('rotation','07',50),sections:[{name:'Altering Cave',value:'Water'}]}],null,60);
 a.equal(all.alpha.id,old.id);a.deepEqual(all.rotation.sections,[{name:'Altering Cave',value:'Water',undiscovered:false}]);
 a.equal(all.pheno,undefined);
});
test('public map filters and verified display facts survive a missing snapshot without private map URLs',()=>{
 const alpha={...report('alpha','08',20,'Route 18'),region:'Unova',species:'Qwilfish',ability:'Intimidate',eggGroup:'Water B',maleRatio:50,shinyTier:'2',
  moves:['Aqua Jet','Poison Jab','Bounce','Swords Dance'],hasRouteIllustration:true,nextAlphaWindow:{from:55,to:75},image:{url:'https://private.invalid/map'}};
 const saved=R.choose([alpha],null,40),r=R.choose([],saved,80).alpha;
 a.deepEqual(R.reportFacts(r),[['Ability','Intimidate'],['Egg group','Water B'],['Male ratio','50%'],['Shiny tier','2']]);
 a.deepEqual(R.alphaWindow(r),{from:55,to:75});a.equal(r.moves.length,4);
 a.equal(R.alphapediaLocationUrl(r),'https://alpha.pokemmotools.org/alpha-list?pokemon=Qwilfish&region=Unova&location=Route+18');
 a.equal(r.image,undefined);a.equal(r.messageUrl,undefined);a.equal(r.hasRouteIllustration,true);
 const swarm={kind:'swarm',region:'Sinnoh',area:'Iron Island',species:'Lucario'};
 a.equal(R.alphapediaLocationUrl(swarm),'https://alpha.pokemmotools.org/swarm-list?pokemon=Lucario&region=Sinnoh&location=Iron+Island');
 const pheno={kind:'pheno',region:'Unova',area:"Challenger's Cave",phenomenonType:'Dust',publicReport:true,phenoMapId:'Wu1Lc1l'};
 a.equal(new URL(R.alphapediaLocationUrl(pheno)).searchParams.get('map'),'Wu1Lc1l');
 a.equal(new URL(R.alphapediaLocationUrl({...pheno,phenoMapId:'https://bad.invalid/'})).searchParams.has('map'),false);
 a.equal(R.alphapediaLocationUrl({...pheno,publicReport:false}),'');
});

test('invalid region and fractional observation time cannot replace the latest report',()=>{const old=report('alpha','01',20),bad=report('alpha','02',40);const q=R.choose([old,{...bad,region:'Unknown'},{...bad,observedAt:40.5}],null,60);a.equal(q.alpha.id,old.id);a.equal(R.clean(old,NaN),null)});
test('expiry normalization follows the provider window and preserves immediate expiry',()=>{const r=report('alpha','01',20);for(const expiresAt of [19,20.5,20+49*3600000])a.equal(R.clean({...r,expiresAt},60).expiresAt,null);a.equal(R.clean({...r,expiresAt:20},60).expiresAt,20);a.equal(R.clean({...r,expiresAt:20+48*3600000},60).expiresAt,20+48*3600000)});

test('Alpha and swarm destination links use unique canonical region/area, not a guessed tile',()=>{
 const routes=[{id:'johto:dragons-den',region:'Johto',name:"Dragon's Den"},{id:'kanto:route-9',region:'Kanto',name:'Route 9'},{id:'unova:route-9',region:'Unova',name:'Route 9'}];
 const r={kind:'swarm',species:'Lucario',region:'Johto',area:'Dragon’s Den',approach:'From city',hm:'Surf',observedAt:100,expiresAt:200};
 const dest=R.sightingDestination(r,routes);a.equal(dest.id,'johto:dragons-den');a.equal(dest.area,"Dragon's Den");a.equal(dest.approach,'From city');a.equal(dest.hm,'Surf');a.equal(dest.reportedArea,'Dragon’s Den');a.equal(R.sightingDestination(dest,routes).reportedArea,'Dragon’s Den');
 a.equal(R.areaMapUrl({region:dest.region,name:dest.area}),"./unova-local-review.html?region=Johto&area=Dragon%27s+Den");
 a.equal(R.sightingDestination({...r,area:'Dragon’s Den B1F'},routes),null);
 a.equal(R.sightingDestination({...r,region:'Sinnoh'},routes),null);
 a.equal(R.sightingDestination({...r,kind:'pheno'},routes),null);
 a.equal(R.sightingDestination(r,[...routes,{...routes[0],id:'duplicate'}]),null);
 a.equal(R.sightingDestination({...r,region:'Unova',area:'Route 9'},routes).id,'unova:route-9');
 a.equal(R.historyUrl('alpha'),'https://alpha.pokemmotools.org/history');
 a.equal(R.historyUrl('swarm'),'https://alpha.pokemmotools.org/swarm-history');
 a.equal(R.historyUrl('rotation'),'');
 a.equal(R.alphapediaLocationUrl({...r,area:'(unknown)'}),'https://alpha.pokemmotools.org/swarm-list?pokemon=Lucario&region=Johto');
 a.equal(R.sightingDestination({...r,area:'(unknown)'},routes),null);
});

test('Alphapedia source spellings use explicit provider-scoped area identities, including named chamber access',()=>{
 const routes=new Function(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
 const cases=[
  ['Kanto','Pokemon Mansion','kanto:pokemon-mansion','Pokémon Mansion'],
  ['Kanto','Pokemon Tower','kanto:pokemon-tower','Pokémon Tower'],
  ['Kanto','Six Island, Outcast Island','kanto:outcast-island','Outcast Island'],
  ['Kanto','Tanoby Chambers','kanto:tanoby-ruins','Tanoby Ruins'],
  ['Johto','Lighthouse','johto:glitter-lighthouse','Glitter Lighthouse'],
  ['Johto','Mt. Silver Cave','johto:mt-silver-cave','Mt. Silver Cave'],
  ['Sinnoh','Pokemon Mansion','sinnoh:pokemon-mansion','Pokémon Mansion'],
  ['Sinnoh','Turnback Cave, Giratina’s room','sinnoh:turnback-cave','Turnback Cave'],
  ['Unova','Pinwheel Forrest','unova:pinwheel-forest','Pinwheel Forest'],
  ['Unova','Guidance Chamber','unova:mistralton-cave','Mistralton Cave','Guidance Chamber']
 ];
 for(const [region,area,id,name,mapArea] of cases)for(const kind of ['alpha','swarm']){
  const input={kind,region,area,species:'Fixture'},target=R.sightingDestination(input,routes);
  a.equal(target.id,id,region+' '+area);a.equal(target.area,name);a.equal(target.mapArea,mapArea);
  a.equal(target.reportedArea,area);a.deepEqual(R.sightingDestination(target,routes),target);
  a.equal(new URL(R.alphapediaLocationUrl({...target,area:target.reportedArea})).searchParams.get('location'),area);
  a.equal(new URL(R.areaMapUrl({region,name:mapArea||name}),'https://example.test').searchParams.get('area'),mapArea||name);
  if(area!==name){
   a.equal(R.exactArea({...input,kind:'pheno'},routes),null);
   a.equal(R.sightingDestination(input,[...routes,{region,name:area,id:'ambiguous'}]),null);
   a.equal(R.sightingDestination(input,[...routes,{region:'Johto',name:'Unrelated',id}]),null);
  }
 }
 for(const [region,area] of [['Unova','Lighthouse'],['Hoenn','Pokemon Mansion'],['Johto','Six Island, Outcast Island'],['Sinnoh','Guidance Chamber'],['Kanto','Pinwheel Forrest'],['Unova','Guidance Chamber B1F'],['Kanto','Tanoby Chamber unknown'],['Sinnoh','(unknown)'],['Johto','unknown'],['Kanto','Turnback Cave, Giratina’s room']]){
  a.equal(R.sightingDestination({kind:'swarm',region,area},routes),null,region+' '+area);
 }
 const ordinary=R.sightingDestination({kind:'swarm',region:'Unova',area:'Route 6',reportedArea:'Guidance Chamber',mapArea:'Guidance Chamber'},routes);
 a.equal(ordinary.reportedArea,'Route 6');a.equal(ordinary.mapArea,undefined);
 a.equal(R.exactArea({kind:'alpha',region:'constructor',area:'constructor'},routes),null);
});

test('qualified Oreburgh Gate report uses its own area map, without treating access as an exact encounter tile',()=>{
 const routes=new Function(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
 for(const kind of ['alpha','swarm']){
  const r={kind,region:'Sinnoh',area:'Oreburgh Gate (Bike required)',species:'Floatzel',hm:'Rock Smash, Surf'};
  const dest=R.sightingDestination(r,routes);
  a.equal(dest.id,'sinnoh:oreburgh-gate');a.equal(dest.area,'Oreburgh Gate');a.equal(dest.reportedArea,r.area);a.equal(dest.hm,r.hm);
  a.equal(R.sightingMapUrl({region:dest.region,name:dest.area}),'./unova-local-review.html?region=Sinnoh&area=Oreburgh+Gate&map=1&report=1');
  a.deepEqual(R.sightingDestination(dest,routes),dest);
  for(const area of ['Oreburgh Gate (B1F)','Oreburgh Gate (North)','Oreburgh Gate (Bike required) (Surf required)','(unknown)'])a.equal(R.sightingDestination({...r,area},routes),null);
  a.equal(R.sightingDestination({...r,region:'Johto'},routes),null);
  a.equal(R.sightingDestination(r,[...routes,{id:'duplicate',region:'Sinnoh',name:r.area}]),null);
 }
 a.equal(R.sightingMapUrl(null),'');
});

test('Unova phenomenon directions use a unique exact area and preserve only bounded report facts',()=>{
 const routes=new Function(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
 const cases=[['Dust','Drilbur','Wellspring Cave'],['Grass','Emolga','Lostlorn Forest'],['Shadow','Ducklett','Driftveil Drawbridge'],['Water','Audino','Route 1']];
 for(const [phenomenonType,species,area] of cases){
  const report={kind:'pheno',phenomenonType,species,region:'Unova',area,publicReport:true,phenoMapId:'Wu1Lc1l',observedAt:100,expiresAt:null,x:7,y:9,rawPayload:{private:true}};
  const dest=R.sightingDestination(report,routes);
  a.ok(dest,area);a.equal(dest.area,area);a.equal(dest.kind,'pheno');a.equal(dest.phenomenonType,phenomenonType);a.equal(dest.expiresAt,null);
  a.equal(dest.x,undefined);a.equal(dest.rawPayload,undefined);a.equal(dest.mapArea,undefined);
  a.equal(dest.phenoMapId,'Wu1Lc1l');a.deepEqual(R.sightingDestination(dest,routes),dest);
  a.equal(R.areaMapUrl({region:dest.region,name:dest.area}),'./unova-local-review.html?'+new URLSearchParams({region:'Unova',area}));
  a.equal(new URL(R.alphapediaLocationUrl(dest)).searchParams.get('type'),phenomenonType);
  a.equal(R.sightingDestination({...report,region:'Kanto'},routes),null);
  a.equal(R.sightingDestination({...report,phenomenonType:'Unknown'},routes),null);
  a.equal(R.sightingDestination({...report,area:'(unknown)'},routes),null);
  a.equal(R.sightingDestination({...report,area:area+' north'},routes),null);
  a.equal(R.sightingDestination(report,[...routes,{id:dest.id,region:'Unova',name:'Conflicting ID'}]),null);
  a.equal(R.sightingDestination(report,routes.map(r=>r.id===dest.id?{...r,referenceOnly:true}:r)),null);
  const privateDest=R.sightingDestination({...report,publicReport:false},routes);
  a.equal(privateDest.phenoMapId,undefined);a.equal(R.alphapediaLocationUrl(privateDest),'');
  a.equal(R.sightingDestination({...report,phenoMapId:'https://invalid.example/'},routes).phenoMapId,undefined);
 }
 a.equal(R.sightingDestination({kind:'pheno',phenomenonType:'Dust',region:'Unova',area:'Guidance Chamber'},routes),null,'no Alpha/Swarm chamber alias for phenomena');
});

test('private sighting destinations keep labels and channels local, including untyped phenomena',()=>{
 const routes=[{id:'unova:route-6',region:'Unova',name:'Route 6'},{id:'johto:route-6',region:'Johto',name:'Route 6'}];
 for(const kind of ['Alpha','Swarm','Phenomenon']){
  const r={kind,region:'Unova',area:'Route 6',label:'My private '+kind,observedAt:100,expiresAt:null,channel:8,source:'local player report',publicReport:true,phenoMapId:'Wu1Lc1l',messageUrl:'https://example.invalid'};
  const target=R.localSightingDestination(r,routes);
  a.equal(target.id,'unova:route-6');a.equal(target.species,r.label);a.equal(target.channel,8);a.equal(target.privateObservation,true);a.equal(target.publicReport,undefined);a.equal(target.phenoMapId,undefined);a.equal(target.messageUrl,undefined);
  a.equal(R.alphapediaLocationUrl(target),'');a.deepEqual(R.sightingDestination(target,routes),target);
  a.equal(R.localSightingDestination({...r,area:'unknown'},routes),null);
  a.equal(R.localSightingDestination({...r,label:''},routes),null);
  a.equal(R.localSightingDestination({...r,observedAt:null},routes),null);
  a.equal(R.localSightingDestination({...r,channel:1000},routes).channel,undefined);
  a.equal(R.localSightingDestination({...r,expiresAt:99},routes).expiresAt,null);
  a.equal(R.localSightingDestination({...r,endedAt:101},routes).endedAt,101);
  if(kind==='Phenomenon')a.equal(R.localSightingDestination({...r,region:'Johto'},routes),null);
 }
 a.equal(R.localSightingDestination({kind:'Safari',label:'Fixture',area:'Route 6',region:'Unova',observedAt:100},routes),null);
});

test('source-listed neighboring maps use exact same-region areas without certifying the crossing',()=>{
 const routes=[{id:'unova:driftveil-city',region:'Unova',name:'Driftveil City'},{id:'unova:route-6',region:'Unova',name:'Route 6'}];
 const edge={name:'Driftveil City',direction:'east',requires:null};
 a.equal(R.connectionMapUrl('Unova',edge,routes),'./unova-local-review.html?region=Unova&area=Driftveil+City');
 a.equal(R.connectionMapUrl('Kanto',edge,routes),'');
 a.equal(R.connectionMapUrl('Unova',{...edge,name:'Driftveil City (east)'},routes),'');
 a.equal(R.connectionMapUrl('Unova',{...edge,referenceOnly:true},routes),'');
 a.equal(R.connectionMapUrl('Unova',edge,[...routes,{...routes[0],id:'ambiguous'}]),'');
 a.equal(R.connectionMapUrl('Unova',edge,[...routes,{...routes[0],name:'Unrelated'}]),'');
 a.equal(R.connectionMapUrl('Unova',edge,routes.map(r=>({...r,referenceOnly:true}))),'');
});
