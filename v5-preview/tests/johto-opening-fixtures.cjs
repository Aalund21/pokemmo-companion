'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const code='IPKE',region='Johto',area='New Bark Town',route='johto:new-bark-town',id='interaction:johto:new-bark-town:elm-starter-machine',key=JSON.stringify([route,'npcs',id]),release='d'.repeat(64);
function portal(key,x,z,target,arrival,target_warp){return {key,type:'warp',status:'linked',x,z,target,arrival,target_warp,reciprocal:true};}
function room(x,z,markers,grid=true){return {bounds:[x,z,x+1,z+1],cells:[{x,z}],complete_terrain:true,walkGridUnit:32,...(grid?{walkGrid:Buffer.alloc(1024,3).toString('base64')}:{}) ,markers};}
function fixture(){
 const ref=R.read(area,region),goal=Q.guideObjectiveDescriptor(ref,key),raw=L.regionalActorRecords.find(x=>x.code===code&&x.section==='61'&&x.key==='b9'),actor=L.regionalMarkerAnnotation(code,'61',raw);
 // Native original coordinate identities; synthetic grids and blank artwork.
 const directory={unit:32,names:{'64':'New Bark Town · Player’s house 2F','63':'New Bark Town · Player’s house 1F','60':area,'61':'New Bark Town · Professor Elm’s lab 1F'},groups:{[area]:['60','61','63','64']}};
 const sections={'64':room(0,0,[portal('w0',3,4,63,[3,3],1)]),'63':room(0,0,[portal('w0',3,10,60,[695,396],1),portal('w1',3,3,64,[3,4],0)],false),'60':room(21,12,[portal('w0',684,393,61,[4,14],0),portal('w1',695,396,63,[3,10],0)]),'61':room(0,0,[portal('w0',4,14,60,[684,393],0),actor])};
 const mother=L.regionalMarkerAnnotation(code,'63',L.regionalActorRecords.find(x=>x.code===code&&x.section==='63'&&x.key==='o0'));sections['63'].markers.push(mother);
 const elm=L.regionalMarkerAnnotation(code,'61',L.regionalActorRecords.find(x=>x.code===code&&x.section==='61'&&x.key==='o0'));sections['61'].markers.push(elm);
 Object.assign(directory.names,{'34':'Route 30','143':'Route 30 · Mr. Pokémon’s house'});directory.groups['Route 30']=['34','143'];
 const egg=L.regionalMarkerAnnotation(code,'143',L.regionalActorRecords.find(x=>x.code===code&&x.section==='143'&&x.key==='o0'));
 sections['34']=room(17,9,[portal('w0',568,294,143,[4,9],0)]);
 sections['143']=room(0,0,[portal('w0',4,9,34,[568,294],0),egg]);
 Object.assign(directory.names,{'33':'Route 29','67':'Cherrygrove City'});directory.groups['Route 29']=['33'];directory.groups['Cherrygrove City']=['67'];
 const gent=L.regionalMarkerAnnotation(code,'67',L.regionalActorRecords.find(x=>x.code===code&&x.section==='67'&&x.key==='o0'));
 sections['33']=room(18,12,[]);sections['67']=room(17,12,[gent]);
 Object.assign(directory.names,{'35':'Route 31','97':'Route 31 · Violet gatehouse','73':'Violet City','110':'Sprout Tower · 1F'});directory.groups['Route 31']=['35','97'];directory.groups['Violet City']=['73'];directory.groups['Sprout Tower']=['110'];
 sections['35']=room(16,8,[portal('w0',518,269,97,[10,7],1),{...portal('w1',518,270,97,[10,7],1),reciprocal:false}]);
 sections['97']=room(0,0,[portal('w0',1,7,73,[511,269],0),portal('w1',10,7,35,[518,269],0)],false);
 sections['73']={...room(14,7,[portal('w0',511,269,97,[1,7],0),portal('w5',487,228,110,[15,28],0)],false),bounds:[14,7,16,9],cells:[{x:14,z:7},{x:15,z:7},{x:14,z:8},{x:15,z:8}]};
 sections['110']=room(0,0,[portal('w0',15,28,73,[487,228],5)]);
 const route31Ref=R.read('Route 31',region),violetRef=R.read('Violet City',region);
 const sproutRef=R.read('Sprout Tower',region);
 Object.assign(directory.names,{'155':'Sprout Tower · 2F','156':'Sprout Tower · 3F','135':'Violet City · Gym'});directory.groups['Sprout Tower'].push('155','156');directory.groups['Violet City'].push('135');
 const elder=L.regionalMarkerAnnotation(code,'156',L.regionalActorRecords.find(x=>x.code===code&&x.section==='156'&&x.key==='o3'));
 const falkner=L.regionalMarkerAnnotation(code,'135',L.regionalActorRecords.find(x=>x.code===code&&x.section==='135'&&x.key==='o0'));
 sections['110'].markers.push(portal('w1',10,15,155,[11,14],0),portal('w2',24,9,155,[24,9],1),portal('w3',6,16,155,[6,16],2));
 sections['155']=room(0,0,[portal('w0',11,14,110,[10,15],1),portal('w1',24,9,110,[24,9],2),portal('w2',6,16,110,[6,16],3),portal('w3',15,27,156,[15,27],0)]);
 sections['156']=room(0,0,[portal('w0',15,27,155,[15,27],3),elder]);
 sections['73'].markers.push(portal('w2',479,257,135,[15,28],0));sections['135']=room(0,0,[portal('w0',15,28,73,[479,257],2),falkner]);

 directory.names['157']='Violet City · Poké Mart';directory.groups['Violet City'].push('157');sections['73'].markers.push(portal('w10',469,257,157,[4,11],0));
 const aide=L.regionalMarkerAnnotation(code,'157',L.regionalActorRecords.find(x=>x.code===code&&x.section==='157'&&x.key==='o4'));sections['157']=room(0,0,[portal('w0',4,11,73,[469,257],10),aide]);
 const eggRef=R.read('Route 30',region);
 const targets={goal,hasPrior:false,prior:null,johtoOpening:true};
 return {ref,eggRef,route31Ref,violetRef,sproutRef,goal,actor,targets,directory,sections,release,region:code,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,client:{async section(_,id){return {section:sections[id]}}}};
}
// Optional existing approved metadata-only source outside repository; no
// artwork bytes are requested, materialized or generated by these tests.
function sourceFixture(path){
 const f=fixture(),d=structuredClone(require(path).regions.IPKE);
 f.directory={unit:32,names:d.names,groups:Object.fromEntries(Object.entries(d.groups).map(([k,v])=>[k,v.map(String)]))};
 f.sections=Object.fromEntries([...new Set(['64','63','60','61','34','143','33','67','35','97','73','110','155','156','135','157',...d.groups['Violet City'].map(String),'36','99','37','74','164','114','177','136','180','100','117','171','38','76','184','101','39','102','96','104','40','112','137','41','78','86','7','217','80','172','42','77','115','220','222','223','225','75','233','139','138','132','44','87','142','45','116','247','248','249','397','396','140','46','120','237','238','239','89','141','125','253','288','118','199','201','202','186','187','188','189','190','83','216','6','111','332','333','334','335','336','337','338','339','340','341','48','134'])].map(id=>[id,{...d.sections[id],markers:d.sections[id].markers.map(m=>L.regionalMarkerAnnotation(code,id,m))}]));
 f.client={async section(_,id){return {section:f.sections[id]}}};
 return f;
}
module.exports={code,region,area,route,id,key,release,fixture,sourceFixture};
