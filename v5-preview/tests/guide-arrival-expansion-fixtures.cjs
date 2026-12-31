/* Source-linked original markers only. Walk grids are synthetic test fixtures, not live terrain. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const routes=new Map(fs.readdirSync(path.join(__dirname,'../routes')).filter(n=>n.endsWith('.json')).map(n=>{const r=require('../routes/'+n);return [r.id,r]}));
const cases=Object.freeze([
 {
  "src": "johto:route-29",
  "dst": "johto:route-46",
  "region": "Johto",
  "fromArea": "Route 29",
  "toArea": "Route 46",
  "from": "134",
  "to": "48",
  "labels": [
   "Route 29 · section 134",
   "Route 46"
  ],
  "goals": [
   [
    "items",
    "x-speed"
   ],
   [
    "items",
    "green"
   ],
   [
    "items",
    "yellow"
   ],
   [
    "trainers",
    "npc:johto:route-46:camper-ted"
   ],
   [
    "trainers",
    "npc:johto:route-46:picnicker-erin"
   ],
   [
    "trainers",
    "npc:johto:route-46:hiker-baily"
   ]
  ]
 },
 {
  "src": "sinnoh:oreburgh-gate",
  "dst": "sinnoh:oreburgh-city",
  "region": "Sinnoh",
  "fromArea": "Oreburgh Gate",
  "toArea": "Oreburgh City",
  "from": "258",
  "to": "45",
  "labels": [
   "Oreburgh Gate · 1F",
   "Oreburgh City"
  ],
  "goals": [
   [
    "items",
    "mine-dire"
   ],
   [
    "items",
    "mine-scale"
   ],
   [
    "items",
    "mine-pearl"
   ],
   [
    "items",
    "worker-super"
   ],
   [
    "items",
    "mine-shard"
   ]
  ]
 },
 {
  "src": "johto:route-31",
  "dst": "johto:violet-city",
  "region": "Johto",
  "fromArea": "Route 31",
  "toArea": "Violet City",
  "from": "97",
  "to": "73",
  "labels": [
   "Route 31 · Violet gatehouse",
   "Violet City"
  ],
  "goals": [
   [
    "items",
    "gym-ball"
   ],
   [
    "items",
    "yellow-apricorn"
   ]
  ]
 },
 {
  "src": "johto:slowpoke-well",
  "dst": "johto:azalea-town",
  "region": "Johto",
  "fromArea": "Slowpoke Well",
  "toArea": "Azalea Town",
  "from": "114",
  "to": "74",
  "labels": [
   "Slowpoke Well · Entrance",
   "Azalea Town"
  ],
  "goals": [
   [
    "items",
    "full-heal"
   ],
   [
    "items",
    "white-apricorn"
   ]
  ]
 },
 {
  "src": "johto:ilex-forest",
  "dst": "johto:route-34",
  "region": "Johto",
  "fromArea": "Ilex Forest",
  "toArea": "Route 34",
  "from": "117",
  "to": "171",
  "labels": [
   "Ilex Forest · section 117",
   "Route 34 · section 171"
  ],
  "goals": [
   [
    "items",
    "taunt"
   ]
  ]
 },
 {
  "src": "sinnoh:route-208",
  "dst": "sinnoh:mt-coronet",
  "region": "Sinnoh",
  "fromArea": "Route 208",
  "toArea": "Mt. Coronet",
  "from": "354",
  "to": "207",
  "labels": [
   "Route 208",
   "Mt. Coronet · 1F south"
  ],
  "goals": [
   [
    "items",
    "1f-1-energypowder-1"
   ],
   [
    "items",
    "1f-1-revive-2"
   ],
   [
    "items",
    "1f-1-stardust-3"
   ]
  ]
 },
 {
  "src": "johto:sprout-tower",
  "dst": "johto:violet-city",
  "region": "Johto",
  "fromArea": "Sprout Tower",
  "toArea": "Violet City",
  "from": "110",
  "to": "73",
  "labels": [
   "Sprout Tower · 1F",
   "Violet City"
  ],
  "goals": [
   [
    "items",
    "gym-ball"
   ],
   [
    "items",
    "yellow-apricorn"
   ]
  ]
 },
 {
  "src": "johto:burned-tower",
  "dst": "johto:ecruteak-city",
  "region": "Johto",
  "fromArea": "Burned Tower",
  "toArea": "Ecruteak City",
  "from": "7",
  "to": "78",
  "labels": [
   "Burned Tower · 1F",
   "Ecruteak City"
  ],
  "goals": [
   [
    "items",
    "ether"
   ],
   [
    "items",
    "hyper"
   ],
   [
    "items",
    "rare"
   ],
   [
    "items",
    "ultra"
   ]
  ]
 },
 {
  "src": "sinnoh:snowpoint-temple",
  "dst": "sinnoh:snowpoint-city",
  "region": "Sinnoh",
  "fromArea": "Snowpoint Temple",
  "toArea": "Snowpoint City",
  "from": "278",
  "to": "165",
  "labels": [
   "Snowpoint Temple · section 278",
   "Snowpoint City"
  ],
  "goals": [
   [
    "items",
    "ultra-ball"
   ],
   [
    "items",
    "rare-candy-gym"
   ]
  ]
 },
 {
  "src": "sinnoh:mt-coronet",
  "dst": "sinnoh:route-208",
  "region": "Sinnoh",
  "fromArea": "Mt. Coronet",
  "toArea": "Route 208",
  "from": "207",
  "to": "354",
  "labels": [
   "Mt. Coronet · 1F south",
   "Route 208"
  ],
  "goals": [
   [
    "items",
    "great"
   ],
   [
    "items",
    "tiny"
   ],
   [
    "items",
    "keystone"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:hiker-robert"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:black-belt-kyle"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:hiker-jonathan"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:aroma-lady-hannah"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:artist-william"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:fisherman-cody"
   ],
   [
    "trainers",
    "npc:sinnoh:route-208:hiker-alexander"
   ]
  ]
 }
]);
const release='a'.repeat(64),image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
function room(markers){const left=Math.floor((Math.min(...markers.map(m=>m.x))-2)/32),top=Math.floor((Math.min(...markers.map(m=>m.z))-2)/32),right=Math.ceil((Math.max(...markers.map(m=>m.x))+3)/32),bottom=Math.ceil((Math.max(...markers.map(m=>m.z))+3)/32),w=right-left,h=bottom-top;return {bounds:[left,top,right,bottom],complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x:left,z:top,w,h,image:'terrain'}],markers}}
function fixture(c,objective){
 const region=V.codes[c.region],source=routes.get(c.src),dest=routes.get(c.dst),key=JSON.stringify([c.src,'exits','handoff:'+c.dst]),targetKey=JSON.stringify([c.dst,...objective]);
 const arrival=Q.guideObjectiveDescriptor(read(c.fromArea,c.region),key),goal=Q.guideObjectiveDescriptor(read(c.toArea,c.region),targetKey);
 assert(arrival&&goal,c.src+' -> '+objective.join(':'));assert.equal(arrival.section,c.from);assert.equal(arrival.target,c.to);assert.equal(goal.section,c.to);
 const records=[...R.regionalRecords,...R.regionalActorRecords];const raw=records.filter(r=>r.code===region&&r.section===c.to&&r.key===goal.key);assert.equal(raw.length,1);
 const record=raw[0],actor=goal.expected==='interaction';
 const mark=extra=>R.regionalMarkerAnnotation(region,c.to,{...record,...(record.originalName?{nativeItemName:record.originalName}:{}),...(actor?{movement:15,nativeRecordedFacing:'south'}:{}),...extra});
 const target=mark();assert.equal(Q.guideObjectiveMarker(goal,c.to,[target]),target);if(actor)assert.equal(target.nativeFacingMode,'fixed movement type');
 const directory={unit:32,names:{[c.from]:c.labels[0],[c.to]:c.labels[1]},groups:{[c.fromArea]:[c.from],[c.toArea]:[c.to]}},sections={[c.from]:room([arrival.goal]),[c.to]:room([arrival.reciprocal,target])};
 const args={client:{async section(_,id){return {section:sections[id]}}},region,release,directory,targets:{arrival,goal},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName};
 return {source,dest,key,targetKey,arrival,goal,target,actor,mark,directory,sections,args};
}
module.exports={cases,fixture,release,image};
