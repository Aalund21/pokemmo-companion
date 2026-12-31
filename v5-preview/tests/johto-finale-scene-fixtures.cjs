'use strict';
// Independent synthetic protocol records from pinned public textual event
// identities, not production data or copied source artwork. The six maps are
// deliberately simple fixture cells; no real-world walk is claimed.
const league='johto:indigo-plateau',cave='johto:victory-road';
const cases=[
 ['179',cave,'rival-silver','Rival Silver',148,2,33,29,0,522,37,21,16581],
 ['301',league,'elite-four-will-1','Elite Four Will',360,2,6,10,15,0],
 ['302',league,'elite-four-koga-2','Elite Four Koga',361,2,6,11,15,0],
 ['303',league,'elite-four-bruno-3','Elite Four Bruno',362,2,6,10,15,0],
 ['304',league,'elite-four-karen-4','Elite Four Karen',363,2,6,10,15,0],
 ['305',league,'champion-lance-5','Champion Lance',364,0,6,6,15,0,5,10,16583]
].map(([section,route,id,name,graphics,script,x,z,movement,flag,tx,tz,variable])=>({
 section,route,id:'npc:'+route+':'+id,name,room:'johto-finale-'+id,area:route===league?'Indigo Plateau':'Victory Road',
 actor:{key:'o0',type:'object',graphics,script,x,z,movement,flag,...(movement===15?{nativeRecordedFacing:'south'}:{nativeRecordedFacing:'north'})},
 trigger:tx===undefined?null:{key:'c0',type:'coordinate',script:1,variable,value:0,x:tx,z:tz,width:3,length:1}
}));
const directory={unit:32,names:{124:'Victory Road · 1F',178:'Victory Road · 2F',179:'Victory Road · 3F',300:'Pokémon League · Entrance',301:'Pokémon League · Will’s room',302:'Pokémon League · Koga’s room',303:'Pokémon League · Bruno’s room',304:'Pokémon League · Karen’s room',305:'Pokémon League · Lance’s room',306:'Pokémon League · Hall of Fame'},groups:{'Victory Road':['124','178','179'],'Pokémon League':['300','301','302','303','304','305','306']}};
module.exports={league,cave,cases,directory};
