'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),F=require('./kanto-route5-approach-fixtures.cjs'),{code,release}=require('./kanto-bill-departure-fixtures.cjs');
const L=require('../beta-map-content-links.cjs');
const password='synthetic-tunnel-partial',server=createServer({password});
function fixture(blocked=false){
 const f=F.fixture(),room=(w,h)=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers:[]});
 Object.assign(f.directory.names,{'1_31':'Underground Path · North–south tunnel','1_32':'Underground Path · South entrance','3_24':'Route 6','3_5':'Vermilion City','1_4':'S.S. Anne · Exterior','1_5':'S.S. Anne · 1F corridor','1_6':'S.S. Anne · 2F corridor','1_11':'S.S. Anne · Captain’s office','9_6':'Vermilion City · Gym','3_27':'Route 9','3_28':'Route 10','1_81':'Rock Tunnel · 1F','1_82':'Rock Tunnel · B1F','3_4':'Lavender Town','3_26':'Route 8','1_35':'Underground Path · East entrance','1_33':'Underground Path · West entrance','1_34':'Underground Path · East–west tunnel','3_25':'Route 7','3_6':'Celadon City','10_14':'Celadon City · Game Corner','10_7':'Celadon City · Condominiums 1F','10_16':'Celadon City · Gym'});
 f.directory.groups['Underground Path']=['1_30','1_31','1_32','1_35','1_33','1_34'];f.directory.groups['Route 6']=['3_24'];f.directory.groups['Route 9']=['3_27'];f.directory.groups['Route 10']=['3_28'];f.directory.groups['Rock Tunnel']=['1_81','1_82'];f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Route 8']=['3_26'];f.directory.groups['Route 7']=['3_25'];f.directory.groups['Celadon City']=['3_6','10_14','10_7','10_16'];f.directory.groups['Vermilion City']=['3_5','9_6'];f.directory.groups['S.S. Anne']=['1_4','1_5','1_6','1_11'];
 Object.assign(f.sections,{'1_31':room(12,64),'1_32':room(15,10),'3_24':room(24,40),'3_5':room(48,40),'1_4':room(48,20),'1_5':room(32,24),'1_6':room(34,20),'1_11':room(10,10),'9_6':room(12,20),'3_27':room(72,20),'3_28':room(24,80),'1_81':room(48,40),'1_82':room(48,40),'3_4':room(24,20),'3_26':room(72,20),'1_35':room(15,10),'1_33':room(15,10),'1_34':room(80,10),'3_25':room(24,20),'3_6':room(60,40),'10_14':room(18,15),'10_7':room(15,20),'10_16':room(14,20)});
 f.sections['3_27'].markers.push({type:'object',key:'object9',graphics:95,role:'Cut tree',script:'unresolved',x:2,z:8});
 f.sections['3_28'].markers.push({type:'warp',key:'w0',status:'linked',x:8,z:19,target:'1_81',arrival:[17,2]},{type:'warp',key:'w1',status:'linked',x:8,z:57,target:'1_81',arrival:[18,37]});
 f.sections['1_81'].markers.push({type:'warp',key:'w0',status:'linked',x:17,z:2,target:'3_28',arrival:[8,19]},{type:'warp',key:'w5',status:'linked',x:18,z:37,target:'3_28',arrival:[8,57]});
 const portal=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
 f.directory.names['1_88']='Pokémon Tower · 1F';f.directory.groups['Pokémon Tower']=['1_88'];f.sections['1_88']=room(24,20);
 f.sections['3_4'].markers.push(portal('w0',18,6,'1_88',[11,18]));f.sections['1_88'].markers.push(portal('w0',10,19,'3_4',[18,6]),portal('w1',11,18,'3_4',[18,6]),portal('w2',12,19,'3_4',[18,6]));
 f.directory.names['1_89']='Pokémon Tower · 2F';f.directory.groups['Pokémon Tower'].push('1_89');f.sections['1_89']=room(24,20);f.sections['1_88'].markers.push(portal('w3',18,9,'1_89',[18,10]));f.sections['1_89'].markers.push(portal('w1',18,10,'1_88',[18,9]),L.regionalMarkerAnnotation('BPRE','1_89',L.regionalActorRecords.find(r=>r.section==='1_89'&&r.trainerId==='npc:kanto:pokemon-tower:rival-gary-area')));
 for(let n=3;n<=7;n++){const id='1_'+(87+n);f.directory.names[id]='Pokémon Tower · '+n+'F';f.directory.groups['Pokémon Tower'].push(id);f.sections[id]=room(24,20)}
 for(let i=0;i<4;i++){const from='1_'+(89+i),to='1_'+(90+i),k='w'+(i%2),x=i%2?18:4;f.sections[from].markers.push(portal(k,x,10,to,[x,10]));f.sections[to].markers.push(portal(k,x,10,from,[x,10]))}
 f.sections['1_93'].markers.push(portal('w0',11,16,'1_94',[11,16]));f.sections['1_94'].markers.push(portal('w0',11,16,'1_93',[11,16]));
 for(const r of L.regionalActorRecords.filter(r=>r.section==='1_94'))f.sections['1_94'].markers.push(L.regionalMarkerAnnotation('BPRE','1_94',r));
 f.sections['1_94'].markers.push({key:'object0',type:'object',script:'unresolved',graphics:78,x:11,z:4,role:'Native object — role unverified'});
 f.directory.names['8_2']='Lavender Town · Volunteer Pokémon house';f.directory.groups['Lavender Town'].push('8_2');f.sections['8_2']=room(12,9);
 f.sections['3_4'].markers.push(portal('w2',10,11,'8_2',[4,7]));for(let i=0;i<3;i++)f.sections['8_2'].markers.push(portal('w'+i,3+i,7,'3_4',[10,11]));
 f.sections['8_2'].markers.push(L.regionalMarkerAnnotation('BPRE','8_2',L.regionalActorRecords.find(r=>r.section==='8_2'&&r.key==='object0')));
 f.directory.names['3_30']='Route 12';f.directory.groups['Route 12']=['3_30'];f.sections['3_30']=room(24,120);
 f.directory.names['3_31']='Route 13';f.directory.groups['Route 13']=['3_31'];f.sections['3_31']=room(72,20);
 f.directory.names['3_32']='Route 14';f.directory.groups['Route 14']=['3_32'];f.sections['3_32']=room(24,60);
 f.directory.names['3_33']='Route 15';f.directory.groups['Route 15']=['3_33'];f.sections['3_33']=room(72,20);
 f.directory.names['24_0']='Route 15 · West entrance 1F';f.directory.groups['Route 15'].push('24_0');f.sections['24_0']=room(14,14);
 f.directory.names['3_7']='Fuchsia City';f.directory.groups['Fuchsia City']=['3_7'];f.sections['3_7']=room(48,40);
 f.directory.names['11_3']='Fuchsia City · Gym';f.directory.groups['Fuchsia City'].push('11_3');f.sections['11_3']=room(15,23);f.sections['3_7'].markers.push(portal('w4',9,32,'11_3',[7,21]));
 for(let i=0;i<3;i++)f.sections['11_3'].markers.push(portal('w'+i,6+i,21,'3_7',[9,32]));f.sections['11_3'].markers.push(L.regionalMarkerAnnotation('BPRE','11_3',L.regionalActorRecords.find(r=>r.section==='11_3'&&r.trainerId==='npc:kanto:fuchsia-city:gym-leader-koga')));

 f.directory.names['11_0']='Fuchsia City · Safari Zone entrance';f.directory.groups['Fuchsia City'].push('11_0');f.sections['11_0']=room(9,9);
 f.directory.names['1_63']='Safari Zone · Center';f.directory.groups['Safari Zone']=['1_63'];f.sections['1_63']=room(52,36);
 for(const [id,name,w,h] of [['1_64','East',48,36],['1_65','North',56,40],['1_66','West',48,36]]){f.directory.names[id]='Safari Zone · '+name;f.directory.groups['Safari Zone'].push(id);f.sections[id]=room(w,h)}
 f.sections['1_63'].markers.push(portal('w1',26,30,'11_0',[4,1]));
 for(let i=0;i<3;i++){
  f.sections['1_63'].markers.push(portal('w'+(9+i),43,15+i,'1_64',[8,26+i]));f.sections['1_64'].markers.push(portal('w'+(3+i),8,26+i,'1_63',[43,15+i]));
  f.sections['1_64'].markers.push(portal('w'+i,8,9+i,'1_65',[48,31+i]));f.sections['1_65'].markers.push(portal('w'+(6+i),48,31+i,'1_64',[8,9+i]));
  f.sections['1_65'].markers.push(portal('w'+i,10+i,34,'1_66',[30+i,5]));f.sections['1_66'].markers.push(portal('w'+i,30+i,5,'1_65',[10+i,34]));
 }
 f.sections['1_66'].markers.push(L.regionalMarkerAnnotation('BPRE','1_66',{...L.regionalRecords.find(r=>r.section==='1_66'&&r.key==='object0'),nativeItemName:'Gold Teeth'}));
 f.directory.names['1_71']='Safari Zone · Secret House';f.directory.groups['Safari Zone'].push('1_71');f.sections['1_71']=room(12,11);
 f.sections['1_66'].markers.push(portal('w9',12,7,'1_71',[4,9]));
 for(let i=0;i<3;i++)f.sections['1_71'].markers.push(portal('w'+i,3+i,9,'1_66',[12,7]));
 f.sections['1_71'].markers.push(L.regionalMarkerAnnotation('BPRE','1_71',{...L.regionalActorRecords.find(r=>r.section==='1_71'&&r.key==='object0'),movement:8}));
 f.directory.names['11_7']='Fuchsia City · Warden’s house';f.directory.groups['Fuchsia City'].push('11_7');f.sections['11_7']=room(14,12);
 f.sections['3_7'].markers.push(portal('w1',33,31,'11_7',[6,9]));
 f.sections['11_7'].markers.push(portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0')));
 f.sections['3_7'].markers.push(portal('w0',24,5,'11_0',[4,7]));
 f.sections['11_0'].markers.push(portal('w0',4,1,'1_63',[26,30]),portal('w1',5,7,'3_7',[24,5]),portal('w2',4,7,'3_7',[24,5]),portal('w3',3,7,'3_7',[24,5]));
 f.sections['3_33'].markers.push(portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6]));
 f.sections['24_0'].markers.push(portal('w0',1,6,'3_33',[9,11]),portal('w1',1,7,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11]),portal('w3',11,7,'3_33',[16,11]));

 f.directory.names['23_0']='Route 12 · North entrance 1F';f.directory.groups['Route 12'].push('23_0');f.sections['23_0']=room(12,14);
 f.sections['3_30'].markers.push(portal('w1',14,15,'23_0',[5,1]),portal('w2',15,15,'23_0',[6,1]),portal('w3',14,21,'23_0',[5,11]),L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')));
 f.sections['23_0'].markers.push(portal('w0',5,1,'3_30',[14,15]),portal('w1',6,1,'3_30',[15,15]),portal('w2',5,11,'3_30',[14,21]),portal('w3',6,11,'3_30',[14,21]));





 f.sections['3_6'].markers.push(portal('w0',34,21,'10_14',[9,13]));for(let i=0;i<3;i++)f.sections['10_14'].markers.push(portal('w'+i,9+i,13,'3_6',[34,21]));
 f.sections['3_6'].markers.push(portal('w6',11,30,'10_16',[6,18]));for(let i=0;i<3;i++)f.sections['10_16'].markers.push(portal('w'+i,5+i,18,'3_6',[11,30]));f.sections['10_16'].markers.push(L.regionalMarkerAnnotation('BPRE','10_16',L.regionalActorRecords.find(r=>r.section==='10_16'&&r.trainerId==='npc:kanto:celadon-city:gym-leader-erika')));for(const [i,x,z] of [[8,6,8],[9,3,5],[10,9,6]])f.sections['10_16'].markers.push({type:'object',key:'object'+i,graphics:95,role:'Cut tree',script:'unresolved',x,z});
 f.sections['3_6'].markers.push(portal('w3',30,11,'10_7',[12,18]));
 for(let i=0;i<3;i++)f.sections['10_7'].markers.push(portal('w'+i,11+i,i===1?18:19,'3_6',[30,11]));
 f.sections['10_7'].markers.push(L.regionalMarkerAnnotation('BPRE','10_7',L.regionalActorRecords.find(r=>r.section==='10_7'&&r.giftIds?.includes('tea'))));
 f.sections['10_14'].markers.push(L.regionalMarkerAnnotation('BPRE','10_14',{...L.regionalActorRecords.find(r=>r.section==='10_14'&&r.trainerId==='npc:kanto:rocket-game-corner:team-rocket-grunt-1'),trainerId:357}));
 f.sections['10_14'].markers.push(L.regionalMarkerAnnotation('BPRE','10_14',L.regionalActorRecords.find(r=>r.section==='10_14'&&r.npcId==='interaction:kanto:celadon-city:game-corner-poster')));
 for(const [id,w,h,n] of [['1_42',28,34,1],['1_43',32,22,2],['1_44',22,27,3],['1_45',24,26,4]]){f.directory.names[id]='Rocket Hideout · B'+n+'F';f.sections[id]=room(w,h)}
 f.directory.groups['Rocket Hideout']=['1_42','1_43','1_44','1_45'];
 f.directory.names['1_46']='Rocket Hideout · Elevator';f.directory.groups['Rocket Hideout'].push('1_46');f.sections['1_46']=room(5,7);
 f.sections['1_46'].markers.push({type:'background',key:'background0',x:0,z:2,kind:0,script:'unresolved',role:'Background interaction — role unverified'},{type:'warp',key:'w0',x:1,z:5,status:'unresolved'},{type:'warp',key:'w1',x:2,z:5,status:'unresolved'});
 f.sections['1_45'].markers.push(portal('w1',20,23,'1_46',[2,5]),portal('w2',21,23,'1_46',[2,5]));

 f.sections['1_45'].markers.push(L.regionalMarkerAnnotation('BPRE','1_45',L.regionalActorRecords.find(r=>r.section==='1_45'&&r.trainerId==='npc:kanto:rocket-game-corner:boss-giovanni-14')),{type:'object',key:'object3',x:3,z:2,script:'unresolved',graphics:92},{type:'object',key:'object1',x:20,z:5,script:'unresolved',graphics:92});
 for(const key of ['object4','object5'])f.sections['1_45'].markers.push(L.regionalMarkerAnnotation('BPRE','1_45',L.regionalActorRecords.find(r=>r.section==='1_45'&&r.key===key)));

 for(const [from,k,x,z,to,b,u,v] of [['10_14','w3',15,2,'1_42','w0',12,2],['1_42','w1',17,2,'1_43','w1',28,2],['1_43','w0',21,2,'1_44','w0',18,2],['1_44','w1',15,18,'1_45','w0',11,15]]){f.sections[from].markers.push(portal(k,x,z,to,[u,v]));f.sections[to].markers.push(portal(b,u,v,from,[x,z]))}
 f.sections['1_43'].markers.push(portal('w3',28,16,'1_46',[2,5]),portal('w4',29,16,'1_46',[2,5]));
 for(let i=0;i<3;i++)f.sections['1_42'].markers.push(portal('w'+(3+i),23+i,25,'1_46',[2,5]));

 f.directory.names['20_0']='Route 8 · West entrance';f.directory.groups['Route 8'].push('20_0');f.sections['20_0']=room(14,10);f.sections['20_0'].markers.push(portal('w2',11,5,'3_26',[7,10]),portal('w3',11,6,'3_26',[7,10]),L.regionalMarkerAnnotation('BPRE','20_0',L.regionalActorRecords.find(r=>r.section==='20_0'&&r.code==='BPRE'&&r.key==='object0')));f.sections['3_26'].markers.push(portal('w1',7,10,'20_0',[11,5]));
 f.directory.names['3_10']='Saffron City';f.directory.groups['Saffron City']=['3_10'];f.sections['3_10']=room(66,50);f.sections['3_10'].markers.push(portal('w10',58,27,'20_0',[1,5]));f.sections['20_0'].markers.push(portal('w0',1,4,'3_10',[58,27]),portal('w1',1,5,'3_10',[58,27]));
 f.directory.names['1_47']='Silph Co. · 1F';f.directory.groups['Silph Co.']=['1_47'];f.sections['1_47']=room(34,24);f.sections['1_47'].markers.push(portal('w1',8,20,'3_10',[33,30]),portal('w2',9,20,'3_10',[33,30]));f.sections['3_10'].markers.push(portal('w0',33,30,'1_47',[8,20]));
 f.directory.names['14_3']='Saffron City · Gym';f.directory.groups['Saffron City'].push('14_3');f.sections['14_3']=room(32,28);f.sections['3_10'].markers.push(portal('w3',46,12,'14_3',[14,23]));f.sections['14_3'].markers.push(portal('w0',13,23,'3_10',[46,12]),portal('w1',14,23,'3_10',[46,12]),portal('w2',15,23,'3_10',[46,12]),portal('w3',18,20,'14_3',[28,23]),portal('w32',28,23,'14_3',[18,20]),L.regionalMarkerAnnotation('BPRE','14_3',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='14_3'&&r.key==='object6')));{const gym=f.sections['14_3'];const pads=[['w3',18,20,'w32',28,23],['w4',0,4,'w22',20,7],['w5',0,7,'w20',18,15],['w6',0,12,'w30',28,15],['w7',0,15,'w11',8,7],['w8',0,20,'w28',28,7],['w9',0,23,'w19',16,7],['w10',8,4,'w18',16,4],['w12',8,12,'w17',12,7],['w13',8,15,'w15',8,23],['w14',8,20,'w26',20,23],['w16',12,4,'w24',20,15],['w21',20,4,'w23',20,12],['w25',20,20,'w27',28,4],['w29',28,12,'w31',28,20]];for(const [a,x,z,b,tx,tz] of pads.slice(1)){gym.markers.push(portal(a,x,z,'14_3',[tx,tz]),portal(b,tx,tz,'14_3',[x,z]));}const grid=Buffer.alloc(32*28);for(let z=0;z<28;z++)for(let x=0;x<32;x++)if((x<=8||x>=12&&x<=18||x>=20&&x<=28)&&(z>=4&&z<=7||z>=11&&z<=15||z>=20&&z<=23))grid[z*32+x]=3;gym.walkGrid=grid.toString('base64');}

 Object.assign(f.directory.names,{'1_58':'Silph Co. · Elevator','1_51':'Silph Co. · 5F','1_55':'Silph Co. · 9F'});f.directory.groups['Silph Co.'].push('1_58','1_51','1_55');f.sections['1_47'].markers.push(portal('w4',22,3,'1_58',[2,5]));f.sections['1_58']=room(5,7);f.sections['1_58'].markers.push({type:'background',key:'background0',x:0,z:2,script:'unresolved'},{type:'warp',key:'w0',x:2,z:5,status:'dynamic'});f.sections['1_51']=room(36,24);f.sections['1_51'].markers.push(portal('w6',22,3,'1_58',[2,5]),portal('w3',10,20,'1_55',[22,18]));f.sections['1_55']=room(36,24);f.sections['1_55'].markers.push(portal('w1',22,18,'1_51',[10,20]));
 f.directory.names['1_49']='Silph Co. · 3F';f.directory.groups['Silph Co.'].push('1_49');f.sections['1_49']=room(36,24);f.sections['1_49'].markers.push(portal('w9',22,3,'1_58',[2,5]));
 f.directory.names['1_53']='Silph Co. · 7F';f.directory.groups['Silph Co.'].push('1_53');f.sections['1_53']=room(36,24);f.sections['1_53'].markers.push(portal('w4',5,4,'1_49',[13,14])); f.directory.names['1_57']='Silph Co. · 11F';f.directory.groups['Silph Co.'].push('1_57');f.sections['1_57']=room(24,24);f.sections['1_57'].markers.push(portal('w1',2,5,'1_53',[5,8]));f.sections['1_57'].markers.push(portal('w2',13,3,'1_58',[2,5])); f.sections['1_57'].markers.push(...['object0','object2','object3','object5'].map(key=>L.regionalMarkerAnnotation('BPRE','1_57',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_57'&&r.key===key))),...[['background0',5,16],['background1',5,17],['background2',6,16],['background3',6,17]].map(([key,x,z])=>({type:'background',key,x,z,script:'unresolved'})));f.sections['1_53'].markers.push(portal('w1',5,8,'1_57',[2,5]));f.sections['1_53'].markers.push(L.regionalMarkerAnnotation('BPRE','1_53',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_53'&&r.key==='object0')));f.sections['1_49'].markers.push(portal('w2',13,14,'1_53',[5,4]),L.regionalMarkerAnnotation('BPRE','1_49',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_49'&&r.key==='object0')),...[['background2',21,12],['background3',21,13],['background6',20,12],['background7',20,13]].map(([key,x,z])=>({type:'background',key,x,z,script:'unresolved'})));
const card=L.regionalRecords.find(r=>r.code==='BPRE'&&r.id==='5f-card-key'&&r.area==='Silph Co.');f.sections['1_51'].markers.push(L.regionalMarkerAnnotation(card.code,card.section,{key:card.key,type:card.type,role:card.role,script:card.script,graphics:card.graphics,x:card.x,z:card.z,nativeItemName:card.originalName}));
 f.sections['3_26'].markers.push(portal('w0',13,4,'1_35',[6,8]));f.sections['1_35'].markers.push(portal('w1',6,8,'3_26',[13,4]));
 for(const [from,to,l,r] of [['1_35','1_34',['w3',7,4],['w0',76,3]],['1_34','1_33',['w1',3,4],['w3',7,4]],['1_33','3_25',['w1',6,8],['w0',7,14]]]){f.sections[from].markers.push(portal(...l,to,r.slice(1)));f.sections[to].markers.push(portal(...r,from,l.slice(1)));}
 if(blocked)delete f.sections['1_34'].walkGrid;
 for(const [from,to,l,r] of [['1_81','1_82',['w1',45,2],['w0',38,28]],['1_82','1_81',['w1',33,3],['w2',4,2]],['1_81','1_82',['w3',20,13],['w2',27,12]],['1_82','1_81',['w3',2,3],['w4',45,21]]]){f.sections[from].markers.push(portal(...l,to,r.slice(1)));f.sections[to].markers.push(portal(...r,from,l.slice(1)));}
 if(blocked)delete f.sections['1_82'].walkGrid;
 for(const [from,to,l,r] of [['1_30','1_31',['w3',7,4],['w0',4,3]],['1_31','1_32',['w1',3,60],['w3',7,4]],['1_32','3_24',['w1',6,8],['w0',19,13]]]){
  f.sections[from].markers.push(portal(...l,to,r.slice(1)));f.sections[to].markers.push(portal(...r,from,l.slice(1)));
 }
 for(let i=0;i<3;i++)f.sections['3_5'].markers.push(portal('w'+i,22+i,34,'1_4',[32,5]));
 f.sections['1_4'].markers.push(portal('w1',32,5,'3_5',[23,34]),portal('w2',32,14,'1_5',[19,1]));
 f.sections['3_5'].markers.push({type:'object',key:'object6',x:19,z:24,graphics:95,role:'Cut tree',script:'unresolved'},portal('w9',14,25,'9_6',[5,19]));
 for(let i=0;i<3;i++)f.sections['9_6'].markers.push(portal('w'+i,4+i,19,'3_5',[14,25]));
 f.sections['9_6'].markers.push(L.regionalMarkerAnnotation('BPRE','9_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='9_6'&&r.trainerId==='npc:kanto:vermilion-city:gym-leader-lt-surge')));
 f.sections['1_5'].markers.push(portal('w2',19,1,'1_4',[32,14]),portal('w0',3,8,'1_6',[2,2]));
 f.sections['1_6'].markers.push(portal('w0',2,2,'1_5',[3,8]),L.regionalMarkerAnnotation('BPRE','1_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_6'&&r.trainerId==='npc:kanto:s-s-anne:rival-gary-17')));
 f.sections['1_6'].markers.push(portal('w2',30,2,'1_11',[3,7]));
 f.sections['1_11'].markers.push(portal('w0',3,7,'1_6',[30,2]),L.regionalMarkerAnnotation('BPRE','1_11',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_11'&&r.giftIds?.includes('hm-cut-12'))),{type:'background',key:'b1',x:5,z:3});
 if(blocked)delete f.sections['1_31'].walkGrid;
 return f;
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch();
try{for(const width of [390,1280]){
 const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);let f=fixture(true);
 try{
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
   if(u.pathname==='/tunnel-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{width:100%;height:90vh;border:0}</style><iframe></iframe>'});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:[code]}});
   if(u.pathname==='/api/incremental-map/v1/current/'+code)return r.fulfill({json:{schema:1,region:code,release,payload:f.directory}});
   const id=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([\d_]+)$/)?.[1];
   if(id&&f.sections[id])return r.fulfill({json:{schema:1,region:code,release,sectionId:id,payload:{region:code,sectionId:id,section:f.sections[id],images:{},sprites:{}}}});return r.continue();
  });
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');
  await page.evaluate(route=>{
   const C=V5Challenge,A=V5StoryEvidence,R=V5RouteTools,ref=[...V5ChallengeReference.objectives,...V5ChallengeReference.storyReviewCandidates],run=C.newRun({name:'Synthetic tunnel review',id:'synthetic-tunnel',mode:'story',at:Date.now()-60000});let history=[],t=run.startedAt;
   const record=(id,kind)=>{const row=ref.find(x=>x.id===id),area=V5Routes.find(x=>x.id===row.areaId);for(const target of row.targets)history=A.record(history,run,area,R,C,{objective:JSON.stringify([area.id,...target]),kind,at:++t,confirmed:true,evidence:'Synthetic prior observation',result:'victory',stage:'story',actionCompleted:true});};
   record('kanto-brock-win','trainer-victory');record('bill-ticket','item-collected');record('kanto-misty-win','trainer-victory');record('cerulean-rocket','trainer-victory');
   V().drafts.challengeV5={run,area:route,quickStart:true};V().drafts.storyEvidenceV5=history;V().routeChecksV5={};save();go('Adventure','Playthrough');window.v5GuideShowNext();rerender();
  },F.routeId);
  const resume=page.getByRole('button',{name:'Continue',exact:true});if(await resume.count())await resume.click();
  await page.getByText(/Next: Go to Underground Route 5-6/).waitFor();
  await page.locator('[data-playthrough-open-area="'+F.tunnelId+'"]').click();
  await page.getByText(/Next: Go to Route 6/).waitFor();
  const frame=page.locator('.guide-map-frame iframe'),q=new URL(await frame.getAttribute('src'),origin).searchParams;
  const m=page.frameLocator('.guide-map-frame iframe'),path=x=>x.locator('[data-guide-reference-path]'),pin=x=>x.locator('[data-guide-objective-pin]');
  const through=async(m,blocked)=>{
   await m.getByText(/Passage 1 of 3/).waitFor();a.equal(await path(m).count(),1);await m.getByRole('button',{name:'Next guide stair: Underground Path · North–south tunnel',exact:true}).click();
   if(blocked)await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();else await m.getByText(/Passage 2 of 3/).waitFor();
   a.equal(await path(m).count(),blocked?0:1);a.equal(await pin(m).count(),1);
   await m.getByRole('button',{name:'Next guide stair: Underground Path · South entrance',exact:true}).click();await m.getByText(/Passage 3 of 3/).waitFor();a.equal(await path(m).count(),1);
   await m.getByRole('button',{name:'Next guide exit: Route 6',exact:true}).click();await m.getByRole('heading',{name:'Route 6 · 3_24'}).waitFor();a.equal(await path(m).count(),0);
  };
  const before=await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5]));await through(m,true);a.equal(await page.evaluate(()=>JSON.stringify([V().drafts.challengeV5,V().drafts.storyEvidenceV5,V().routeChecksV5])),before);
  // No silent route jump: the actual selected Route 6 handoff carries the
  // exact south tunnel exit, then shows the compatible boundary approach.
  const route6=page.locator('[data-playthrough-open-area="kanto:route-6"]');await route6.click();await page.getByText(/Next: Go to Vermilion City/).waitFor();
  const route6Query=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  a.equal(route6Query.get('arrivalFrom'),'Underground Route 5-6');a.equal(route6Query.get('arrivalGoal'),JSON.stringify(['kanto:underground-route-5-6','exits','handoff:kanto:route-6']));
  await m.getByText(/Head south through Route 6 to Vermilion City/).waitFor();
  a.equal(await m.locator('[data-guide-route6-arrival]').count(),1);a.equal(await m.locator('[data-guide-route6-south]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:vermilion-city"]').click();await page.getByText(/Next: Go to S.S. Anne/).waitFor();
  const cityQuery=new URL(await page.locator('.guide-map-frame iframe').getAttribute('src'),origin).searchParams;
  a.equal(cityQuery.get('arrivalChain'),'route6-tunnel');a.equal(cityQuery.get('arrivalFrom'),'Route 6');
  await m.getByText(/Go to the southern docks and show your S.S. Ticket/).waitFor();a.equal(await m.locator('[data-guide-vermilion-arrival]').count(),1);a.equal(await m.locator('[data-guide-vermilion-ticket]').count(),1);a.equal(await path(m).count(),1);
  a.match(await page.locator('.guide-step').innerText(),/boarding is available/);a.equal(await page.locator('[data-guide-confirm]').count(),0);
  // The selected advisory ship map starts at the original exterior and
  // keeps each walking leg separate; no new completion or boarding state.
  await page.locator('[data-playthrough-open-area="kanto:s-s-anne"]').click();await page.getByText(/Next:.*Gary/).waitFor();
  const shipQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(shipQuery.get('arrivalChain'),'vermilion-dock');
  await m.getByText(/Passage 1 of 3. Next room: S.S. Anne · 1F corridor/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: S.S. Anne · 1F corridor',exact:true}).click();await m.getByText(/Passage 2 of 3/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: S.S. Anne · 2F corridor',exact:true}).click();await m.getByText(/Original rival-event approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await pin(m).count(),1);a.equal(await m.locator('[data-guide-ship-rival-trigger]').count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next:.*Cut/).waitFor();
  await m.getByText(/Next room: S.S. Anne · Captain’s office/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);a.equal(await m.locator('[data-guide-ship-rival-trigger]').count(),0);
  await m.getByRole('button',{name:'Open S.S. Anne · Captain’s office',exact:true}).click();await m.getByText(/Next objective marker/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Vermilion City/).waitFor();
  await m.getByText(/Leave the captain’s office by the marked door/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: S.S. Anne · 2F corridor',exact:true}).click();await m.getByText(/Passage 2 of 4/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: S.S. Anne · 1F corridor',exact:true}).click();await m.getByText(/Passage 3 of 4/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: S.S. Anne · Exterior',exact:true}).click();await m.getByText(/Passage 4 of 4/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide exit: Vermilion City',exact:true}).click();await m.getByRole('heading',{name:'Vermilion City · 3_5'}).waitFor();a.equal(await path(m).count(),0);
  await page.locator('[data-playthrough-open-area="kanto:vermilion-city"]').click();await page.getByText(/Next:.*Surge/).waitFor();
  const gymQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(gymQuery.get('arrivalChain'),'ship-return');
  await m.getByText(/Original tree approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-ship-gym-tree]').count(),1);a.equal(await m.locator('[data-guide-ship-gym-arrival]').count(),1);
  await m.getByRole('button',{name:'Open Vermilion City · Gym',exact:true}).click();await m.getByText(/Solve the Gym’s two-switch trash-can puzzle/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 6/).waitFor();
  await m.getByText(/After defeating Lt. Surge, leave by the marked Gym doorway/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  const doors=m.getByRole('button',{name:'Open Vermilion City',exact:true});a.equal(await doors.count(),3);await doors.first().click();await m.getByText(/Use Cut again if the tree is present/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-surge-return-tree]').count(),1);a.equal(await m.locator('[data-guide-surge-return-north]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-6"]').click();await page.getByText(/Next: Go to Underground Route 5-6/).waitFor();
  const northQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(northQuery.get('arrivalChain'),'surge-north');
  await m.getByText(/Head north toward the Route 6 underground entrance/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route6-north-arrival]').count(),1);a.equal(await m.locator('[data-guide-route6-north-door]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:underground-route-5-6"]').click();await page.getByText(/Next: Go to Route 5/).waitFor();
  await m.getByText(/Passage 1 of 3/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · North–south tunnel',exact:true}).click();await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · North entrance',exact:true}).click();await m.getByText(/Passage 3 of 3/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-5"]').click();await page.getByText(/Next: Go to Cerulean City/).waitFor();
  await m.getByText(/Head north through Route 5 to Cerulean City/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route5-north-arrival]').count(),1);a.equal(await m.locator('[data-guide-route5-north-departure]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:cerulean-city"]').click();await page.getByText(/Next: Go to Route 9/).waitFor();
  const eastQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(eastQuery.get('arrivalChain'),'route5-return');a.equal(eastQuery.get('hasPrior'),'1');a.equal(eastQuery.has('fromGoal'),false);
  await m.getByText(/Original south-to-east approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-cerulean-east-arrival]').count(),1);a.equal(await m.locator('[data-guide-cerulean-east-departure]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-9"]').click();await page.getByText(/Next: Go to Route 10/).waitFor();
  const route9Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(route9Query.get('arrivalChain'),'cerulean-east');
  await m.getByText(/Original tree approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route9-cut-tree]').count(),1);a.equal(await m.locator('[data-guide-route9-east-boundary]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-10"]').click();await page.getByText(/Next: Go to Rock Tunnel/).waitFor();
  const route10Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(route10Query.get('arrivalChain'),'route9-east');
  await m.getByText(/Original north-mouth approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route10-west-arrival]').count(),1);a.equal(await m.locator('[data-guide-route10-north-mouth]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:rock-tunnel"]').click();
  await m.getByText(/Passage 1 of 5/).waitFor();a.equal(await path(m).count(),1);
  for(const [i,section] of [[2,'Rock Tunnel · B1F'],[3,'Rock Tunnel · 1F'],[4,'Rock Tunnel · B1F'],[5,'Rock Tunnel · 1F']]){
   await m.getByRole('button',{name:'Next guide stair: '+section,exact:true}).click();
   if(i%2===0){await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);}else{await m.getByText(new RegExp('Passage '+i+' of 5')).waitFor();a.equal(await path(m).count(),1);}
  }
  await m.getByRole('button',{name:'Next guide exit: Route 10',exact:true}).click();await m.getByRole('heading',{name:'Route 10 · 3_28'}).waitFor();a.equal(await path(m).count(),0);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 10/).waitFor();
  await page.locator('[data-playthrough-open-area="kanto:route-10"]').click();await page.getByText(/Next: Go to Lavender Town/).waitFor();
  const southQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(southQuery.get('arrivalChain'),'rock-south');
  await m.getByText(/Original southern exit and compatible south-boundary approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route10-south-arrival]').count(),1);a.equal(await m.locator('[data-guide-route10-south-departure]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();await page.getByText(/Next: Go to Route 8/).waitFor();
  const westQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(westQuery.get('arrivalChain'),'rock-lavender');
  await m.getByText(/Original north-to-west approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-lavender-north-arrival]').count(),1);a.equal(await m.locator('[data-guide-lavender-west-departure]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-8"]').click();await page.getByText(/Next: Go to Underground Route 7-8/).waitFor();
  const route8Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(route8Query.get('arrivalChain'),'lavender-west');
  await m.getByText(/Original underground entrance approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route8-east-arrival]').count(),1);a.equal(await m.locator('[data-guide-route8-west-door]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:underground-route-7-8"]').click();await page.getByText(/Next: Go to Route 7/).waitFor();
  await m.getByText(/Passage 1 of 3/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · East–west tunnel',exact:true}).click();await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · West entrance',exact:true}).click();await m.getByText(/Passage 3 of 3/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-7"]').click();await page.getByText(/Next: Go to Celadon City/).waitFor();
  await m.getByText(/Head west through Route 7 to Celadon City/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route7-west-arrival]').count(),1);a.equal(await m.locator('[data-guide-route7-west-departure]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:celadon-city"]').click();
  console.log('Celadon checkpoint',await page.locator('.guide-map-frame iframe').getAttribute('src'));
  await page.getByText(/Next:.*Erika/i).waitFor();
  const cornerQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(cornerQuery.get('arrivalChain'),'route7-return');
  await m.getByText(/Approach the original Celadon Gym entrance. Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:/Open .*Gym/}).click();await m.getByText(/Challenge Erika.*Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();console.log('Erika return checkpoint',await frame.getAttribute('src'));
  await page.getByText(/Next:.*Tea/i).waitFor();
  await m.getByText(/Leave the Gym by its marked front door. Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Celadon City',exact:true}).nth(1).click();
  await m.getByText(/Enter the front Condominiums door for Tea. Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:/Open .*Condominiums 1F/}).click();await m.getByText(/Speak to the Tea giver. Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Rocket Game Corner/).waitFor();
  console.log('Tea return checkpoint',await frame.getAttribute('src'));
  await m.getByText(/Leave the Condominiums through the front door. Original approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Celadon City',exact:true}).nth(1).click();await m.getByText(/Enter the street-level Game Corner. Original door approach shown/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:rocket-game-corner"]').click();
  console.log('Game Corner checkpoint',await frame.getAttribute('src'));
  await m.getByText(/Original approach shown; face north/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-navigation-arrival]').count(),1);a.equal(await pin(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();
  await page.getByText(/Next: Reveal Rocket Hideout stairs/).waitFor();
  const posterQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(posterQuery.get('originArea'),'Rocket Game Corner');a.equal(posterQuery.get('hasPrior'),'1');
  await m.getByText(/After the guard leaves, interact with the poster. Original one-tile approach shown/).waitFor();
  a.equal(await path(m).count(),1);a.equal(await pin(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Lift Key/).waitFor();const hideoutQuery=new URL(await frame.getAttribute('src'),origin).searchParams;
  await m.getByText(/After revealing the stairs, go down to Rocket Hideout B1F. Original staircase approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · B1F',exact:true}).click();await m.getByText(/Take the marked stairs down to Rocket Hideout · B2F. Original staircase approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · B2F',exact:true}).click();await m.getByText(/Take the marked stairs down to Rocket Hideout · B3F. Original staircase approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · B3F',exact:true}).click();await m.getByText(/Follow the documented spinner puzzle to the marked B4F staircase/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · B4F',exact:true}).click();await m.getByText(/The original key ball appears on B4F after the battle; published PokeMMO floor references differ/).waitFor();a.equal(await m.locator('select:has(option[value="1_45"]):visible').inputValue(),'1_45');a.equal(await path(m).count(),0);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Boss Giovanni/).waitFor();
  await m.getByText(/Return via the marked stairs to B3F. Original B4F approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await pin(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · B3F',exact:true}).click();await m.getByText(/Retrace the spinner puzzle to the marked B2F staircase/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Open Rocket Hideout · B2F',exact:true}).click();await m.getByText(/Follow the written spinner instructions to the marked lift doors/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-hideout-lift-door]').count(),2);
  await m.getByRole('button',{name:'Open Rocket Hideout · Elevator',exact:true}).first().click();await m.getByText(/Use the marked floor selector in-game, choose B4F/).waitFor();a.equal(await m.locator('[data-guide-hideout-lift-control]').count(),1);a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Preview B4F landing',exact:true}).click();await m.getByText(/B4F elevator landing preview. Defeat both marked original door guards/).waitFor();a.equal(await m.locator('[data-guide-hideout-lift-landing]').count(),1);a.equal(await m.locator('[data-guide-hideout-guard]').count(),2);a.equal(await m.locator('[data-guide-hideout-boss]').count(),0);a.equal(await pin(m).count(),0);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Both guards defeated · preview Giovanni',exact:true}).click();await m.getByText(/After both guards are defeated and the barrier is open, approach Giovanni/).waitFor();a.equal(await m.locator('[data-guide-hideout-boss]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Silph Scope/).waitFor();
  await m.getByText(/Collect the Silph Scope. If you fought Giovanni from the original square directly south of him, turn east/).waitFor();a.equal(await m.locator('[data-guide-hideout-scope][data-guide-same-interaction]').count(),1);a.equal(await path(m).count(),0);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Celadon City/).waitFor();
  await m.getByText(/After obtaining the Silph Scope, return south to the marked lift and select B1F. Original conditional return approach shown/).waitFor();a.equal(await m.locator('[data-guide-hideout-scope-lift]').count(),2);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Rocket Hideout · Elevator',exact:true}).first().click();await m.getByText(/Use the marked floor selector in-game, choose B1F/).waitFor();
  await m.getByRole('button',{name:'Preview B1F landing',exact:true}).click();await m.getByText(/B1F elevator landing preview. Head to the marked Game Corner stairs. Original approach shown/).waitFor();a.equal(await m.locator('[data-guide-hideout-b1-landing]').count(),1);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Celadon City · Game Corner',exact:true}).click();await m.getByText(/Leave Game Corner through the marked street door. Original exit approach shown/).waitFor();a.equal(await m.locator('[data-guide-hideout-street-exit]').count(),1);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Celadon City',exact:true}).first().click();await m.getByText(/Original Celadon street arrival reference. Confirm your arrival/).waitFor();a.equal(await m.locator('[data-guide-hideout-city-arrival]').count(),1);a.equal(await path(m).count(),0);
  await page.locator('[data-playthrough-open-area="kanto:celadon-city"]').click();await page.getByText(/Next: Go to Route 7/).waitFor();
  await m.getByText(/From the original Game Corner street entrance, head east toward Route 7. Original east boundary approach shown/).waitFor();a.equal(await m.locator('[data-guide-celadon-east-entry]').count(),1);a.equal(await m.locator('[data-guide-celadon-east-boundary]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-7"]').click();await page.getByText(/Next: Go to Underground Route 7-8/).waitFor();
  await m.getByText(/From Celadon, approach the southern Underground Path entrance. Original doorway approach shown/).waitFor();a.equal(await new URL(await frame.getAttribute('src'),origin).searchParams.get('arrivalChain'),'hideout-celadon-east');a.equal(await m.locator('[data-guide-route7-east-arrival]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:underground-route-7-8"]').click();await page.getByText(/Next: Go to Route 8/).waitFor();
  await m.getByText(/Passage 1 of 3/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · East–west tunnel',exact:true}).click();await m.getByText(/Exact walking path on this floor is unavailable/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Next guide stair: Underground Path · East entrance',exact:true}).click();await m.getByText(/Passage 3 of 3/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-8"]').click();await page.getByText(/Next: Go to Lavender Town/).waitFor();
  await m.getByText(/From the original east Underground Path doorway, head east toward Lavender Town. Original east boundary approach shown/).waitFor();a.equal(await m.locator('[data-guide-route8-east-return-entry]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();await page.getByText(/Next: Go to Pokémon Tower/).waitFor();
  await m.getByText(/From Route 8, approach the original Pokémon Tower entrance. Original doorway approach shown/).waitFor();a.equal(await new URL(await frame.getAttribute('src'),origin).searchParams.get('arrivalChain'),'hideout-route8-east');a.equal(await m.locator('[data-guide-lavender-tower-arrival]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:pokemon-tower"]').click();await page.getByText(/Next: Rival Gary/).waitFor();
  await m.getByText(/From the original Tower street entrance, take the northeast stairs to 2F. Original staircase approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Pokémon Tower · 2F',exact:true}).click();await m.getByText(/Head north toward Gary. Original rival-event approach shown/).waitFor();a.equal(await m.locator('[data-guide-tower-gary-trigger]').count(),2);a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Resolve Pokémon Tower Marowak ghost/).waitFor();
  await m.getByText(/After defeating Gary, take the western stairs to 3F. Original conditional staircase approach shown/).waitFor();a.equal(await path(m).count(),1);
  for(let n=3;n<=5;n++){await m.getByRole('button',{name:'Open Pokémon Tower · '+n+'F',exact:true}).click();await m.getByText(new RegExp('Take the marked stairs up to Pokémon Tower · '+(n+1)+'F')).waitFor();a.equal(await path(m).count(),1)}
  await m.getByRole('button',{name:'Open Pokémon Tower · 6F',exact:true}).click();await m.getByText(/Use the Silph Scope to resolve the ghost before going upstairs. Original encounter approach shown/).waitFor();a.equal(await m.locator('[data-guide-tower-ghost-trigger]').count(),2);a.equal(await path(m).count(),1);a.equal(await pin(m).count(),0);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Team Rocket Grunt 1/).waitFor();
  await m.getByText(/After resolving the ghost, take the adjacent marked staircase to 7F/).waitFor();a.equal(await pin(m).count(),1);a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Open Pokémon Tower · 7F',exact:true}).click();await m.getByText(/Approach the first Rocket guard. Original encounter approach shown/).waitFor();a.equal(await m.locator('[data-guide-tower-guard-sight]').count(),4);a.equal(await path(m).count(),1);
  for(let n=2;n<=3;n++){
   await page.locator('[data-guide-step-tap]').click();await page.getByText(new RegExp('Next: Team Rocket Grunt '+n)).waitFor();
   await m.getByText(new RegExp('Approach Rocket guard '+n+'. Original conditional encounter approach shown')).waitFor();a.equal(await m.locator('[data-guide-tower-guard-sight]').count(),4);a.equal(await m.locator('[data-guide-tower-prior-guard]').count(),1);a.equal(await path(m).count(),1);
  }
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Lavender Town/).waitFor();
  await m.getByText(/Speak to Mr. Fuji on 7F. Original conditional approach shown/).waitFor();a.equal(await m.locator('[data-guide-tower-fuji]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();await page.getByText(/Next: Poké Flute/).waitFor();
  await m.getByText(/Receive the Poké Flute from Mr. Fuji in the Volunteer Pokémon House. Original house approach shown/).waitFor();a.equal(await m.locator('[data-guide-fuji-house-arrival]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 12/).waitFor();
  await m.getByText(/After receiving the Poké Flute, leave Mr. Fuji’s house through the marked doorway. Original conditional exit approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Lavender Town',exact:true}).first().click();await m.getByText(/From the original house street doorway, head south toward Route 12. Original south boundary approach shown/).waitFor();a.equal(await m.locator('[data-guide-fuji-south-entry]').count(),1);a.equal(await m.locator('[data-guide-fuji-south-boundary]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-12"]').click();await page.getByText(/Next: Clear Route 12 Snorlax/).waitFor();
  await m.getByText(/From the north, enter the marked Route 12 gate. Original gate approach shown/).waitFor();a.equal(await m.locator('[data-guide-route12-north]').count(),1);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:/^(Open |Next guide (stair|exit): )Route 12 · North entrance 1F$/}).first().click();await m.getByText(/Cross the original gate to the marked southern doorway. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:/^Next guide stair: Route 12$/}).click();await m.getByText(/Continue south to the Route 12 Snorlax. Original encounter approach shown/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 13/).waitFor();
  await m.getByText(/After resolving the Route 12 Snorlax obstruction, continue south toward Route 13. Original conditional south boundary approach shown/).waitFor();
  a.equal(await m.locator('[data-guide-route12-cleared-origin]').count(),1);a.equal(await m.locator('[data-guide-route12-south-boundary]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-13"]').click();await page.getByText(/Next: Go to Route 14/).waitFor();
  await m.getByText(/From the original Route 12 connection, continue across Route 13 toward its west boundary to Route 14. Original coastal boundary approach shown/).waitFor();
  a.equal(await m.locator('[data-guide-route13-north]').count(),1);a.equal(await m.locator('[data-guide-route13-west]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-14"]').click();await page.getByText(/Next: Go to Route 15/).waitFor();
  await m.getByText(/From the original Route 13 east-side connection, continue toward the lower west road to Route 15. Original lower road approach shown/).waitFor();a.equal(await m.locator('[data-guide-route14-east]').count(),1);a.equal(await m.locator('[data-guide-route14-west]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-15"]').click();await page.getByText(/Next: Go to Fuchsia City/).waitFor();
  await m.getByText(/From the east, enter the marked Route 15 gate. Original gate approach shown/).waitFor();a.equal(await m.locator('[data-guide-route15-east]').count(),1);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15 · West entrance 1F',exact:true}).click();await m.getByText(/Cross the original gate to the marked western doorway. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15',exact:true}).click();await m.getByText(/Continue west from the original gate exit toward Fuchsia City. Original town boundary approach shown/).waitFor();a.equal(await m.locator('[data-guide-route15-west]').count(),1);a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:fuchsia-city"]').click();await page.getByText(/Next: .*Koga/).waitFor();
  await m.getByText(/From the original Route 15 connection, approach Fuchsia Gym. Original gym doorway approach shown/).waitFor();a.equal(await m.locator('[data-guide-fuchsia-east]').count(),1);a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Fuchsia City · Gym',exact:true}).click();await m.getByText(/In the original Fuchsia Gym, use the written invisible-wall puzzle directions to reach Koga/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Safari Zone/).waitFor();
  const safariQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(safariQuery.get('goal'),JSON.stringify(['kanto:fuchsia-city','exits','handoff:kanto:safari-zone']));a.equal(safariQuery.get('fromGoal'),JSON.stringify(['kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga']));
  await m.getByText(/Leave Fuchsia Gym by the marked doorway/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  const safariPrior=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City',exact:true}).click();await m.getByText(/Approach the Safari Zone entrance. Original street approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City · Safari Zone entrance',exact:true}).click();await m.getByText(/Pay the Safari admission fee before entering. Original fee approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-safari-fee]').count(),1);
  a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),safariPrior,'map opening never records Safari admission or receipt');
  await page.locator('[data-playthrough-open-area="kanto:safari-zone"]').click();await page.getByText(/Next:.*Gold Teeth/).waitFor();
  const goldQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(goldQuery.get('arrivalChain'),'koga-safari-admission-reference');a.equal(goldQuery.get('goal'),JSON.stringify(['kanto:safari-zone','items','gold-teeth-10']));
  await m.getByText(/Once admitted, start from the original center entrance/).waitFor();a.equal(await path(m).count(),1);
  for(const sector of ['East','North','West']){
   await m.getByRole('button',{name:'Next guide stair: Safari Zone · '+sector,exact:true}).click();
   if(sector!=='West'){await m.getByText(/Follow the marked passage to Safari Zone/).waitFor();a.equal(await path(m).count(),1)}
   else{await m.getByText(/Collect the Gold Teeth in the west sector. Original item approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await pin(m).count(),1)}
  }
  a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),safariPrior,'conditional sector map chain does not record admission or Gold Teeth');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next:.*Surf/).waitFor();
  const surfQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(surfQuery.get('fromGoal'),JSON.stringify(['kanto:safari-zone','items','gold-teeth-10']));a.equal(surfQuery.get('goal'),JSON.stringify(['kanto:safari-zone','items','hm-surf-12']));
  await m.getByText(/Next room: Safari Zone · Secret House/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Open Safari Zone · Secret House',exact:true}).click();await m.getByText(/Original-map reference walk; current position, facing, access and traversal unverified/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Fuchsia City/).waitFor();const afterSurf=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/If still in the Safari session, leave the Secret House. Original doorway approach shown/).waitFor();a.equal(await path(m).count(),1);
  for(const sector of ['West','North','East','Center']){
   await m.getByRole('button',{name:'Next guide stair: Safari Zone · '+sector,exact:true}).click();await m.getByText(/If still in the Safari session, follow the marked return passage. Original return approach shown/).waitFor();a.equal(await path(m).count(),1);
  }
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City · Safari Zone entrance',exact:true}).click();await m.getByText(/Follow the exit attendant instructions and leave through the marked city doorway/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City',exact:true}).click();await m.getByText(/Fuchsia City return reference/).waitFor();a.equal(await path(m).count(),0);
  a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSurf,'return map does not record travel or Warden reward');
  await page.locator('[data-playthrough-open-area="kanto:fuchsia-city"]').click();await page.getByText(/Next:.*Strength/).waitFor();
  const wardenQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(wardenQuery.get('arrivalChain'),'safari-warden-return');a.equal(wardenQuery.get('goal'),JSON.stringify(['kanto:fuchsia-city','items','strength']));
  await m.getByText(/After actually returning to Fuchsia, approach the Warden’s house from the original Safari entrance. Original street approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City · Warden’s house',exact:true}).click();await m.getByText(/Give the Gold Teeth to the Warden for HM04 Strength. Original Warden reference shown/).waitFor();a.equal(await path(m).count(),0);a.equal(await pin(m).count(),1);
  a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSurf,'Warden map does not award the Strength HM');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 15/).waitFor();
  const departureQuery=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(departureQuery.get('fromGoal'),JSON.stringify(['kanto:fuchsia-city','items','strength']));a.equal(departureQuery.get('goal'),JSON.stringify(['kanto:fuchsia-city','exits','handoff:kanto:route-15']));
  await m.getByText(/Leave the Warden’s house through the marked doorway. Exact original indoor walk unavailable/).waitFor();a.equal(await path(m).count(),0);
  await m.getByRole('button',{name:'Next guide stair: Fuchsia City',exact:true}).click();await m.getByText(/Leave Fuchsia City east toward Route 15. Original road approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-warden-east]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-15"]').click();await page.getByText(/Next: Go to Route 14/).waitFor();
  const eastReturn=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(eastReturn.get('arrivalChain'),'warden-route15-east');a.equal(eastReturn.get('goal'),JSON.stringify(['kanto:route-15','exits','handoff:kanto:route-14']));
  await m.getByText(/Enter the marked Route 15 gate from the west. Original gate approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15 · West entrance 1F',exact:true}).click();await m.getByText(/Cross the original gate to its eastern doorway. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15',exact:true}).click();await m.getByText(/Continue east toward Route 14 from the original gate exit. Original road approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route15-return-east]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-14"]').click();await page.getByText(/Next: Go to Route 13/).waitFor();
  const return14=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(return14.get('arrivalChain'),'warden-route14-east');a.equal(return14.get('goal'),JSON.stringify(['kanto:route-14','exits','handoff:kanto:route-13']));
  await m.getByText(/Continue from the original Route 15 connection toward Route 13. Original lower road return shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route14-return-east]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-13"]').click();await page.getByText(/Next: Go to Route 12/).waitFor();
  const return13=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(return13.get('arrivalChain'),'warden-route13-north');a.equal(return13.get('goal'),JSON.stringify(['kanto:route-13','exits','handoff:kanto:route-12']));
  await m.getByText(/Continue from the original Route 14 connection toward Route 12. Original coastal return shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route13-return-north]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-12"]').click();await page.getByText(/Next: Go to Lavender Town/).waitFor();
  const return12=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(return12.get('arrivalChain'),'warden-route12-north');a.equal(return12.get('goal'),JSON.stringify(['kanto:route-12','exits','handoff:kanto:lavender-town']));a.equal(return12.get('hasPrior'),'1');
  await m.getByText(/Return north toward the marked Route 12 gate after resolving Snorlax. Original conditional approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 12 · North entrance 1F',exact:true}).click();await m.getByText(/Cross the original gate to its northern doorway. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 12',exact:true}).click();await m.getByText(/Continue north toward Lavender Town from the original gate exit. Original road approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route12-return-north]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();await page.getByText(/Next: Go to Route 8/).waitFor();
  const returnTown=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(returnTown.get('arrivalChain'),'warden-lavender-west');a.equal(returnTown.get('goal'),JSON.stringify(['kanto:lavender-town','exits','handoff:kanto:route-8']));
  await m.getByText(/Continue from the original Route 12 connection toward Route 8. Original town return shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-lavender-return-west]').count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-8"]').click();await page.getByText(/Next:.*Tea/i).waitFor();
  const teaArrival=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Route8 Tea checkpoint',await frame.getAttribute('src'));a.equal(teaArrival.get('arrivalChain'),'warden-route8-tea');a.equal(teaArrival.get('goal'),JSON.stringify(['kanto:route-8','npcs','interaction:kanto:route-8:saffron-tea-guard']));
  await m.getByText(/Approach the marked Route 8 west gate. Original road approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route8-tea-east]').count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 8 · West entrance',exact:true}).click();await m.getByText(/Approach the original gate guard and deliver Tea. Original guard approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-route8-tea-guard]').count(),1);
  const beforeTea=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));a.equal(await page.locator('[data-playthrough-open-area="kanto:saffron-city"]').count(),0);
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Saffron City/).waitFor();const afterTea=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));a.notEqual(beforeTea,afterTea);
  const teaDeparture=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Tea departure checkpoint',await frame.getAttribute('src'));a.equal(teaDeparture.get('fromGoal'),JSON.stringify(['kanto:route-8','npcs','interaction:kanto:route-8:saffron-tea-guard']));a.equal(teaDeparture.get('goal'),JSON.stringify(['kanto:route-8','exits','handoff:kanto:saffron-city']));
  await m.getByText(/After delivering Tea, approach the marked western doorway to Saffron City. Original gate approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Saffron City',exact:true}).click();await m.getByText(/Original Saffron east gate arrival/).waitFor();a.equal(await m.locator('[data-guide-saffron-tea-arrival]').count(),1);a.equal(await path(m).count(),0);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterTea,'map navigation cannot record a gate crossing');
  a.equal(await page.locator('[data-playthrough-open-area="kanto:saffron-city"]').getAttribute('data-guide-arrival'),JSON.stringify(['kanto:route-8','exits','handoff:kanto:saffron-city']));
  await page.locator('[data-playthrough-open-area="kanto:saffron-city"]').click();await page.getByText(/Next: Go to Silph Co/).waitFor();const saffronQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Saffron Silph checkpoint',await frame.getAttribute('src'));a.equal(saffronQuery.get('arrivalChain'),'tea-saffron');a.equal(saffronQuery.get('goal'),JSON.stringify(['kanto:saffron-city','exits','handoff:kanto:silph-co']));
  await m.getByText(/From the original east gate, approach the marked Silph Co. entrance. Original street approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-saffron-silph-east]').count(),1);
  await m.getByRole('button',{name:'Next guide stair: Silph Co. · 1F',exact:true}).click();await m.getByText(/Original Silph Co. lobby arrival/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-lobby-arrival]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterTea,'city map does not mark building entry');
  a.equal(await page.locator('[data-playthrough-open-area="kanto:silph-co"]').getAttribute('data-guide-arrival'),JSON.stringify(['kanto:saffron-city','exits','handoff:kanto:silph-co']));
  await page.locator('[data-playthrough-open-area="kanto:silph-co"]').click();await page.getByText(/Next: Reach the southern 5F warp panel/).waitFor();const silphQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph lift checkpoint',await frame.getAttribute('src'));a.equal(silphQuery.get('arrivalChain'),'saffron-silph');a.equal(silphQuery.get('goal'),JSON.stringify(['kanto:silph-co','exits','silph-card-panel-out']));
  await m.getByText(/Approach the marked Silph Co. elevator. Original lobby approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-lift-door]').count(),1);
  await m.getByRole('button',{name:'Preview Silph elevator',exact:true}).click();await m.getByText(/Use the marked floor selector in game, choose 5F/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-lift-control]').count(),1);
  await m.getByRole('button',{name:'Preview 5F landing',exact:true}).click();await m.getByText(/After exiting on 5F, resolve the guarding Rocket and approach the southern panel. Original panel approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-5f-landing]').count(),1);a.equal(await m.locator('[data-guide-silph-5f-panel]').count(),1);
  await m.getByRole('button',{name:'Preview 9F panel exit',exact:true}).click();await m.getByText(/Original 9F panel arrival preview/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-9f-panel]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterTea,'elevator and panel previews cannot record either transfer');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Return to the Card Key corridor/).waitFor();
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Card Key/).waitFor();
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Return to the southern panel with the Card Key/).waitFor();
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Return to 5F and use the elevator/).waitFor();const returnLiftQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph return lift checkpoint',await frame.getAttribute('src'));a.equal(returnLiftQuery.get('storyScene'),'silph-return-lift');a.equal(returnLiftQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','exits','silph-card-exit-panel']));
  const afterCard=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));await m.getByText(/Use the same original 9F panel to return to 5F/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-9f-return]').count(),1);
  await m.getByRole('button',{name:'Preview 5F return',exact:true}).click();await m.getByText(/After returning to 5F with the Card Key, approach the marked elevator. Original return approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-return-panel]').count(),1);
  await m.getByRole('button',{name:'Preview Silph elevator',exact:true}).click();await m.getByText(/Use the marked floor selector in game, choose 3F/).waitFor();a.equal(await path(m).count(),0);await m.getByRole('button',{name:'Preview 3F landing',exact:true}).click();await m.getByText(/Original 3F elevator landing preview/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-3f-landing]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterCard,'previewing the return lift does not record actual travel');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Use the 3F central-room panel/).waitFor();const rivalQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph rival panel checkpoint',await frame.getAttribute('src'));a.equal(rivalQuery.get('storyScene'),'silph-rival-approach');a.equal(rivalQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','exits','silph-card-return-panel']));const afterReturn=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/After the marked elevator action, approach the Rocket guard on 3F. Original encounter approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-3f-guard-sight]').count(),3);
  await m.getByRole('button',{name:'Preview after defeating guard',exact:true}).click();await m.getByText(/After defeating the Rocket guard, approach the marked central door and use the Card Key in game. Original door approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-card-door]').count(),4);
  await m.getByRole('button',{name:'Preview after unlocking central door',exact:true}).click();await m.getByText(/After unlocking the central door, proceed to the marked panel from its original interior side. Original panel approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-rival-panel]').count(),1);
  await m.getByRole('button',{name:'Preview 7F panel exit',exact:true}).click();await m.getByText(/Original 7F panel arrival preview/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-7f-panel]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterReturn,'guard, lock and panel previews do not record any completion');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Rival Gary/).waitFor();const silphGaryQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph Gary checkpoint',await frame.getAttribute('src'));a.equal(silphGaryQuery.get('storyScene'),'silph-gary-approach');a.equal(silphGaryQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','exits','silph-rival-panel']));const afterRivalPanel=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/From the original 7F panel, approach Rival Gary. Original encounter approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-gary-trigger]').count(),2);a.equal(await m.locator('[data-guide-silph-gary-origin]').count(),1);a.equal(await m.locator('[data-guide-temporary-story-npc]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterRivalPanel,'Gary approach does not mark the battle');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Use the second 7F panel/).waitFor();const boardroomQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph boardroom checkpoint',await frame.getAttribute('src'));a.equal(boardroomQuery.get('storyScene'),'silph-boardroom-departure');a.equal(boardroomQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','trainers','npc:kanto:silph-co:7f-rival-gary']));const afterGary=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/After defeating Gary, approach the separate 11F panel. Original conditional approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-gary-return-origin]').count(),2);a.equal(await m.locator('[data-guide-silph-boardroom-panel]').count(),1);a.equal(await m.locator('[data-guide-temporary-story-npc]').count(),0);
  await m.getByRole('button',{name:'Preview 11F panel exit',exact:true}).click();await m.getByText(/Original 11F panel arrival preview/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-11f-panel]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterGary,'boardroom preview does not record any transfer or gift');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Boss Giovanni/).waitFor();const giovanniQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph Giovanni checkpoint',await frame.getAttribute('src'));a.equal(giovanniQuery.get('storyScene'),'silph-giovanni-approach');a.equal(giovanniQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','exits','silph-boardroom-panel']));const afterBoardroom=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/From the original 11F panel, approach the guarding Rocket. Original encounter approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-11f-guard-sight]').count(),5);
  await m.getByRole('button',{name:'Preview after defeating guard',exact:true}).click();await m.getByText(/After defeating the guarding Rocket, approach the marked boardroom door and use the Card Key in game. Original door approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-11f-door]').count(),4);
  await m.getByRole('button',{name:'Preview after unlocking boardroom',exact:true}).click();await m.getByText(/After unlocking the boardroom, the original Giovanni event starts immediately inside the door/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-giovanni-trigger]').count(),2);a.equal(await m.locator('[data-guide-temporary-story-npc]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterBoardroom,'Giovanni map does not mark victory');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Master Ball/).waitFor();const presidentQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph president checkpoint',await frame.getAttribute('src'));a.equal(presidentQuery.get('storyScene'),'silph-president-approach');a.equal(presidentQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','trainers','npc:kanto:silph-co:11f-boss-giovanni']));const afterGiovanni=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/After defeating Giovanni, approach the Silph president for the separate Master Ball gift. Original conditional approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-president]').count(),1);a.equal(await m.locator('[data-guide-silph-giovanni-return-origin]').count(),2);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterGiovanni,'president map does not mark the Master Ball');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Saffron City/).waitFor();const exitQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Silph exit checkpoint',await frame.getAttribute('src'));a.equal(exitQuery.get('storyScene'),'silph-exit');a.equal(exitQuery.get('fromGoal'),JSON.stringify(['kanto:silph-co','items','11f-master-ball']));const afterGift=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.getByText(/Return to the boardroom doorway. Original interior-side approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-exit-lock]').count(),4);a.equal(await m.locator('[data-guide-silph-exit-origin]').count(),1);
  await m.getByRole('button',{name:'Preview outside boardroom',exact:true}).click();await m.getByText(/After leaving the boardroom, approach the original 11F elevator. Original exterior-side approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-exit-lift]').count(),1);
  await m.getByRole('button',{name:'Preview Silph elevator',exact:true}).click();await m.getByText(/Choose 1F using the original floor selector/).waitFor();a.equal(await path(m).count(),0);a.equal(await m.locator('[data-guide-silph-lift-control]').count(),1);
  await m.getByRole('button',{name:'Preview 1F landing',exact:true}).click();await m.getByText(/After selecting 1F, leave through the original lobby exit to Saffron City. Original lobby return approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-silph-exit-door]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterGift,'all departure previews preserve story evidence');
  await page.locator('[data-playthrough-open-area="kanto:saffron-city"]').click();await page.getByText(/Next:.*Sabrina/).waitFor();const saffronGymQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Saffron gym return checkpoint',await frame.getAttribute('src'));a.equal(saffronGymQuery.get('arrivalChain'),'silph-saffron-exit');a.equal(saffronGymQuery.get('goal'),JSON.stringify(['kanto:saffron-city','trainers','npc:kanto:saffron-city:gym-leader-sabrina']));
  await m.getByText(/From the original Silph Co. doorway, approach Saffron Gym. Original street approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-saffron-return]').count(),1);
  await m.getByRole('button',{name:'Next guide stair: Saffron City · Gym',exact:true}).click();await m.getByText(/Approach the original first teleporter. Original entry approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-saffron-first-pad]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterGift,'Saffron preview does not mark Sabrina defeat');
  let saffronPadCount=0;while(await m.getByRole('button',{name:'Preview next teleporter landing',exact:true}).count()&&saffronPadCount<30){await m.getByRole('button',{name:'Preview next teleporter landing',exact:true}).click();saffronPadCount++;await m.locator('[data-guide-saffron-pad-origin="'+saffronPadCount+'"]').waitFor();}
  a.ok(saffronPadCount>=2&&saffronPadCount<30);await m.getByText(/Approach Sabrina from the final original teleporter/).waitFor();a.equal(await m.locator('[data-guide-saffron-sabrina]').count(),1);a.equal(await path(m).count(),1);await m.getByRole('button',{name:'Preview previous room',exact:true}).click();await m.getByRole('button',{name:'Preview next teleporter landing',exact:true}).waitFor();a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterGift,'puzzle previews do not mark Sabrina defeated');
  await page.locator('[data-guide-step-tap]').click();await page.getByText(/Next: Go to Route 8/).waitFor();const sabrinaExitQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Sabrina exit checkpoint',await frame.getAttribute('src'));a.equal(sabrinaExitQuery.get('storyScene'),'sabrina-departure');const afterSabrina=await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5));
  await m.locator('[data-guide-sabrina-return-origin="0"]').waitFor();let returnPads=0;while(await m.getByRole('button',{name:'Preview return teleporter landing',exact:true}).count()&&returnPads<30){await m.getByRole('button',{name:'Preview return teleporter landing',exact:true}).click();returnPads++;await m.locator('[data-guide-sabrina-return-origin="'+returnPads+'"]').waitFor();}
  a.equal(returnPads,saffronPadCount);await m.getByRole('button',{name:'Preview Saffron street',exact:true}).click();await m.getByText(/From the original gym doorway, approach the Saffron east gate toward Route 8. Original street approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-sabrina-east-exit]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSabrina,'return previews preserve exact manual Sabrina mark');
  await page.locator('[data-playthrough-open-area="kanto:route-8"]').click();await page.getByText(/Next: Go to Lavender Town/).waitFor();const sabrinaRoute8Query=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Sabrina Route8 checkpoint',await frame.getAttribute('src'));a.equal(sabrinaRoute8Query.get('arrivalChain'),'sabrina-route8-east');await m.getByText(/Return through the original gate toward Route 8. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 8',exact:true}).click();await m.getByText(/From the original Tea gate doorway, continue east toward Lavender Town. Original east boundary approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-sabrina-route8-boundary]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSabrina,'gate and road previews preserve marks');
  await page.locator('[data-playthrough-open-area="kanto:lavender-town"]').click();await page.getByText(/Next: Go to Route 12/).waitFor();const sabrinaLavenderQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Sabrina Lavender checkpoint',await frame.getAttribute('src'));a.equal(sabrinaLavenderQuery.get('arrivalChain'),'sabrina-lavender-south');
  await m.getByText(/From the original west boundary, head south through Lavender toward Route 12. Original south boundary approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-sabrina-lavender-west]').count(),1);a.equal(await m.locator('[data-guide-sabrina-lavender-south]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSabrina,'Lavender preview preserves marks');
  await page.locator('[data-playthrough-open-area="kanto:route-12"]').click();await page.getByText(/Next: Go to Route 13/).waitFor();const sabrinaCoastQuery=new URL(await frame.getAttribute('src'),origin).searchParams;console.log('Sabrina Route12 checkpoint',await frame.getAttribute('src'));a.equal(sabrinaCoastQuery.get('arrivalChain'),'sabrina-coast-1');
  await m.getByText(/Return south to the original Route 12 gate. Original gate approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-sabrina-route12-north]').count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 12 · North entrance 1F',exact:true}).click();await m.getByText(/Cross the original gate toward the south doorway. Original indoor passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 12',exact:true}).click();await m.getByText(/From the original gate exit, continue south past the previously resolved Snorlax obstruction toward Route 13. Original conditional south approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await m.locator('[data-guide-sabrina-route12-south]').count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSabrina,'second coastal passage preserves marks');
  await page.locator('[data-playthrough-open-area="kanto:route-13"]').click();await page.getByText(/Next: Go to Route 14/).waitFor();const sabrina13Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(sabrina13Query.get('arrivalChain'),'sabrina-coast-2');await m.getByText(/From the original Route 12 connection, continue across Route 13 toward its west boundary to Route 14. Original coastal boundary approach shown/).waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-14"]').click();await page.getByText(/Next: Go to Route 15/).waitFor();const sabrina14Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(sabrina14Query.get('arrivalChain'),'sabrina-coast-3');await m.locator('[data-guide-route14-west]').waitFor();a.equal(await path(m).count(),1);
  await page.locator('[data-playthrough-open-area="kanto:route-15"]').click();await page.getByText(/Next: Go to Fuchsia City/).waitFor();const sabrina15Query=new URL(await frame.getAttribute('src'),origin).searchParams;a.equal(sabrina15Query.get('arrivalChain'),'sabrina-coast-4');await m.getByText(/From the east, enter the marked Route 15 gate. Original gate approach shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15 · West entrance 1F',exact:true}).click();await m.getByText(/Cross the original gate to the marked western doorway. Original gate passage shown/).waitFor();a.equal(await path(m).count(),1);
  await m.getByRole('button',{name:'Next guide stair: Route 15',exact:true}).click();await m.getByText(/Continue west from the original gate exit toward Fuchsia City. Original town boundary approach shown/).waitFor();a.equal(await path(m).count(),1);a.equal(await page.evaluate(()=>JSON.stringify(V().drafts.storyEvidenceV5)),afterSabrina,'forward coastal previews preserve actual marks');



























  f=fixture(false);f.sections['1_44'].markers.find(m=>m.key==='w1').arrival[0]=10;
  const partialHideoutURL=new URL('/unova-local-review.html',origin);partialHideoutURL.search=hideoutQuery;
  await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,partialHideoutURL.href);const partialHideout=page.frameLocator('iframe');
  await partialHideout.getByText(/After revealing the stairs, go down to Rocket Hideout B1F. Original staircase approach shown/).waitFor();a.equal(await path(partialHideout).count(),1);
  await partialHideout.getByRole('button',{name:'Open Rocket Hideout · B1F',exact:true}).click();await partialHideout.getByText(/Take the marked stairs down to Rocket Hideout · B2F. Original staircase approach shown/).waitFor();
  await partialHideout.getByRole('button',{name:'Open Rocket Hideout · B2F',exact:true}).click();await partialHideout.getByText(/Take the marked stairs down to Rocket Hideout · B3F. Original staircase approach shown/).waitFor();
  await partialHideout.getByRole('button',{name:'Open Rocket Hideout · B3F',exact:true}).click();await partialHideout.getByText(/The next exact original staircase is unavailable/).waitFor();a.equal(await path(partialHideout).count(),0);a.equal(await pin(partialHideout).count(),0);a.equal(await partialHideout.locator('[data-guide-hideout-prefix-end]').count(),1);
  // Checkpoint is not a certified route through the gate. Missing exterior
  // terrain preserves the next reviewed door, not a false walking line.
  f=fixture(false);delete f.sections['1_4'].walkGrid;const shipURL=new URL('/unova-local-review.html',origin);shipURL.search=shipQuery;
  await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,shipURL.href);
  const partialShip=page.frameLocator('iframe');await partialShip.getByText(/Follow the original marked ship entrance or stairs/).waitFor();a.equal(await path(partialShip).count(),0);a.equal(await pin(partialShip).count(),1);
  // A later direct area selection or an incomplete original dock must not
  // fabricate boarding, a ticket cue, or a path.
  f=fixture(false);f.sections['3_5'].markers=f.sections['3_5'].markers.filter(m=>m.key!=='w2');const cityURL=new URL('/unova-local-review.html',origin);cityURL.search=cityQuery;
  await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,cityURL.href);
  const badCity=page.frameLocator('iframe');await badCity.getByText(/Exact ticket-check walking reference unavailable/).waitFor();a.equal(await badCity.locator('[data-guide-vermilion-arrival]').count(),1);a.equal(await badCity.locator('[data-guide-vermilion-ticket]').count(),0);a.equal(await path(badCity).count(),0);
  f=fixture(false);cityURL.searchParams.delete('arrivalChain');await page.locator('iframe').evaluate((el,url)=>el.src=url,cityURL.href);await badCity.getByRole('heading',{name:'Vermilion City · 3_5'}).waitFor();a.equal(await badCity.locator('[data-guide-vermilion-arrival]').count(),0);a.equal(await path(badCity).count(),0);
  f=fixture(false);delete f.sections['3_5'].walkGrid;const missing=new URL('/unova-local-review.html',origin);missing.search=route6Query;
  await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,missing.href);
  const bad=page.frameLocator('iframe');await bad.getByText(/Head south through Route 6 to Vermilion City/).waitFor();a.equal(await bad.locator('[data-guide-route6-arrival]').count(),1);a.equal(await path(bad).count(),0);

  f=fixture(false);const u=new URL('/unova-local-review.html',origin);u.search=q;await page.goto(origin+'/tunnel-host.html');await page.locator('iframe').evaluate((el,url)=>el.src=url,u.href);await through(page.frameLocator('iframe'),false);
  a.deepEqual(errors,[]);console.log(width+'px: real Guide Route 5 → tunnel → Route 6 → Vermilion ticket and ship exterior approach, partial floor and missing border proof passed');
 }finally{await ctx.close()}
}}finally{await browser.close();server.closeAllConnections();server.close()}})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
