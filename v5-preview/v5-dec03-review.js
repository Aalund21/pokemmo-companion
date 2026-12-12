/* Redacted, manually reviewed evidence; never marks another character's progress. */
const V5Dec03Review=(function(){
'use strict';
const evidence={
  "date": "2026-12-03",
  "area": "unova:desert-resort",
  "items": [
    {
      "id": "stardust",
      "name": "Stardust",
      "quantity": 1,
      "clip": "C",
      "seconds": 24,
      "landmark": "Inside C-shaped rock recess approached from east; dowsing used"
    },
    {
      "id": "tm-sand-tomb",
      "name": "TM - Sand Tomb",
      "quantity": 1,
      "clip": "C",
      "seconds": 204,
      "landmark": "Southwest passage south of Jaden, west of low elongated red rock"
    },
    {
      "id": "ether",
      "name": "Ether",
      "quantity": 1,
      "clip": "C",
      "seconds": 290,
      "landmark": "Open sand east of circular blue-gray ruin near north shoreline; dowsing used"
    },
    {
      "id": "hyper-potion",
      "name": "Hyper Potion",
      "quantity": 1,
      "clip": "D",
      "seconds": 84,
      "landmark": "Northeast corner beside western face of eastern cliff, below shoreline; dowsing used"
    }
  ],
  "trainers": [
    {
      "trainerId": "npc:unova:desert-resort:pokemon-ranger-mylene",
      "name": "Pokémon Ranger Mylene",
      "team": [
        {
          "species": "Ducklett",
          "level": 24
        }
      ],
      "reward": 1344,
      "clip": "C",
      "seconds": 65,
      "stage": "unknown",
      "landmark": "East edge of reddish C-shaped rock near hidden Stardust niche"
    },
    {
      "trainerId": "npc:unova:desert-resort:pokemon-ranger-jaden",
      "name": "Pokémon Ranger Jaden",
      "team": [
        {
          "species": "Darumaka",
          "level": 23
        },
        {
          "species": "Blitzle",
          "level": 23
        }
      ],
      "reward": 1288,
      "clip": "C",
      "seconds": 178,
      "stage": "unknown",
      "landmark": "Southwest side of same reddish rock, adjacent to western cliff corridor"
    }
  ],
  "transitions": [
    {
      "clip": "C",
      "seconds": 335,
      "from": "Desert Resort (Inner)",
      "to": "Relic Castle (1F)",
      "landmark": "Southern opening of circular blue-gray ruin",
      "observed": true
    },
    {
      "clip": "C",
      "seconds": 360,
      "from": "Relic Castle (1F)",
      "to": "Desert Resort (Inner)",
      "landmark": "Return through same ruin",
      "observed": true
    }
  ],
  "castle": {
    "area": "unova:relic-castle",
    "floor": "1F",
    "clip": "C",
    "start": 335,
    "end": 360,
    "notes": [
      "Entrance at south side of room; walked on the west side of the rectangular central depression and returned through entrance.",
      "Raised or outlined sand feature around central opening visible; no drop or traversal through center observed.",
      "Small red object visible north of opening; identity and pickup not established.",
      "No fossil choice, lower-floor access or trainer battle verified in this segment."
    ]
  },
  "guideGroups": [
    {
      "ids": [
        "tm-sand-tomb",
        "heart-scale"
      ],
      "note": "TM pickup observed; Heart Scale remains unverified."
    },
    {
      "ids": [
        "ether",
        "super-potion"
      ],
      "note": "Ether pickup observed; Super Potion remains unverified."
    },
    {
      "ids": [
        "blackglasses",
        "soft-sand"
      ],
      "note": "Soft Sand dialogue observed, not gift receipt. Neither pickup confirmed in this segment."
    }
  ]
};
function forArea(route){
 if(!route||!Array.isArray(route.items)||!Array.isArray(route.trainers))return null;
 if(route.id===evidence.castle.area)return {date:evidence.date,items:[],trainers:[],groups:[],transitions:evidence.transitions,notes:evidence.castle.notes};
 if(route.id!==evidence.area)return null;
 const itemIds=new Set(route.items.map(x=>x.id)),trainerIds=new Set(route.trainers.map(x=>x.id));
 return {date:evidence.date,items:evidence.items.filter(x=>itemIds.has(x.id)),trainers:evidence.trainers.filter(x=>trainerIds.has(x.trainerId)),groups:evidence.guideGroups.map(g=>({...g,ids:g.ids.filter(id=>itemIds.has(id))})).filter(g=>g.ids.length>1),transitions:evidence.transitions,notes:['Winter clear weather observed; earlier footage showed sandstorm.','Recorded item quantity is an observation, not guaranteed availability for another character.']};
}
function trainerObservation(route,trainer){
 if(!trainer?.id||!Array.isArray(route?.trainers)||route.trainers.filter(x=>x.id===trainer.id).length!==1)return null;
 const q=forArea(route),rows=q?.trainers.filter(x=>x.trainerId===trainer.id&&x.name===trainer.name)||[];
 return rows.length===1?{...rows[0],date:q.date}:null;
}
function itemObservation(route,item){
 if(!item?.id||!Array.isArray(route?.items)||route.items.filter(x=>x.id===item.id).length!==1)return null;
 const q=forArea(route),rows=q?.items.filter(x=>x.id===item.id&&x.name===item.name)||[];
 return rows.length===1?{...rows[0],date:q.date}:null;
}
return {forArea,trainerObservation,itemObservation};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Dec03Review;
