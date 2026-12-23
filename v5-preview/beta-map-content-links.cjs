'use strict';
// Source-backed candidates on existing, addressable native map records.
// No new coordinates are generated. The anchor/script/sprite must still match
// the reviewed metadata; the PokeMMO sources support the activity/landmark,
// not the exact current-client spawn or interaction tile.
const walkthrough='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
const early='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331';
// Mom’s outdoor Town Map scene has no reliable fixed marker and is deliberately not linked below.
const records=Object.freeze([
 {area:'Nuvema Town',key:'390:actor:0',script:2,sprite:147,anchor:[0,0,6,5],type:'actor',kind:'gift',id:'xtransceiver',name:'Mom',source:walkthrough,evidence:'Reviewed downstairs actor; Xtransceiver after the rival battles.'},
 {area:'Nuvema Town',key:'396:actor:0',script:2,sprite:105,anchor:[0,0,4,5],type:'actor',kind:'interaction',id:'interaction:unova:nuvema-town:juniper',name:'Professor Juniper',source:'https://www.pikammo.fr/Pokemmo/en/locations/nuvema-town',evidence:'Native conditional laboratory professor candidate; PokeMMO documents the Pokédex and regional seen-count rewards.'},
 {area:'Route 1',key:'317:actor:2',script:1,sprite:105,anchor:[24,22,20,20],type:'actor',kind:'gift',id:'juniper-pokeball',name:'Professor Juniper',source:walkthrough,evidence:'Native conditional professor candidate; PokeMMO catching tutorial gift reference.'},
 {area:'Accumula Town',key:'398:actor:2',script:9,sprite:105,anchor:[0,0,7,18],type:'actor',kind:'interaction',id:'interaction:unova:accumula-town:juniper-center-intro',name:'Professor Juniper',source:walkthrough,evidence:'Native conditional professor candidate inside the Pokémon Center; PokeMMO documents the introductory scene.'},
 {area:'Route 1',key:'317:actor:8',script:7273,sprite:110,anchor:[23,22,7,16],type:'actor',kind:'item',id:'west-max-ether',name:'Max Ether',source:early,evidence:'Western Surf-return pickup candidate. The native stationary pickup marker is the western one of two; the PokeMMO walkthrough lists Max Ether in the west.'},
 {area:'Route 1',key:'317:actor:9',script:7274,sprite:110,anchor:[23,23,23,23],type:'actor',kind:'item',id:'south-pearl',name:'Pearl',source:early,evidence:'Southern Surf-return pickup candidate. PokeMMO walkthrough lists Pearl in the south near the hidden mushroom.'},
 {area:'Route 1',key:'317:interactable:4',script:8123,anchor:[23,23,24,20],type:'interactable',kind:'hidden',id:'south-tinymushroom',name:'TinyMushroom',source:walkthrough,evidence:'Southern conditional interactable near the Pearl candidate. PokeMMO documents a hidden TinyMushroom in the trees near the Pearl; original game item differs. Exact MMO tile is not certified.'}
]);
const byKey=new Map(records.map(r=>[JSON.stringify([r.area,r.key]),r]));
function candidate(area,key,type,record){
 const r=byKey.get(JSON.stringify([area,key]));
 return r&&record?.kind===r.type&&type===r.type&&record.script===r.script&&(r.sprite===undefined||record.sprite===r.sprite)&&Array.isArray(record.anchor)&&record.anchor.length===4&&r.anchor.every((n,i)=>record.anchor[i]===n)?r:null;
}
function markerAnnotation(area,key,type,record){
 const r=candidate(area,key,type,record);if(!r)return {};
 const isItem=r.kind==='item'||r.kind==='hidden';
 return {label:r.name,referenceCandidate:true,referenceKind:r.kind,referenceSource:r.source,referenceEvidence:r.evidence,...(isItem?{nativeItemName:r.name,role:r.kind==='hidden'?'Hidden item interaction':'Item pickup',itemRefId:r.id}:{})};
}
const provisionalRoles=Object.create(null);
for(const r of records)if(r.kind==='gift'||r.kind==='interaction'){
 const area=provisionalRoles[r.area]??={};area[r.key]={script:r.script,kind:r.kind,id:r.id,name:r.name,evidence:r.evidence,source:r.source};
}
module.exports={records,candidate,markerAnnotation,provisionalRoles};
