/* Candidate field access facts, not automatic unlocks. Reviewed 2026-11-29.
Community references only; supplied forum threads returned access errors.
No copied guide prose, screenshots, or artwork. */
const V5HMReference=(function(){
const sources={
  "regionalStory": "https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/",
  "nov19": "https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706",
  "table": "https://pkmn.games/pokemmo/#",
  "cut": "https://pokemmo.wiki/guides/where-to-get-cut-in-pokemmo",
  "johto": "https://pokemmo.wiki/guides/pokemmo-johto-walkthrough",
  "waterfall": "https://pokemmo.shoutwiki.com/wiki/Cinnabar_Gym",
  "hm": "https://pokemmo.fandom.com/wiki/HM",
  "ocarina": "https://pokemmo.fandom.com/wiki/Move_Ocarina",
  "walkthrough": "https://forums.pokemmo.com/index.php?%2Ftopic%2F76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items%2F=&tab=comments",
  "smash": "https://pikammo.fr/Pokemmo/en/items/hm-rock-smash",
  "strength": "https://www.pikammo.fr/Pokemmo/en/locations/johto-route-42"
};
const entries=[
  {
    "region": "Kanto",
    "ability": "Flash",
    "location": "Route 2",
    "badge": "gym0",
    "badgeName": "Boulder",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Cut",
    "location": "S.S. Anne",
    "badge": "gym1",
    "badgeName": "Cascade",
    "status": "candidate",
    "note": "",
    "sources": [
      "table",
      "cut"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Fly",
    "location": "Route 16",
    "badge": "gym2",
    "badgeName": "Thunder",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Strength",
    "location": "Fuchsia City",
    "badge": "gym3",
    "badgeName": "Rainbow",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Surf",
    "location": "Safari Zone",
    "badge": "gym4",
    "badgeName": "Soul",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Rock Smash",
    "location": "Ember Spa (Kindle Road)",
    "badge": "gym5",
    "badgeName": "Marsh",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Kanto",
    "ability": "Waterfall",
    "location": "Icefall Cave",
    "badge": "gym6",
    "badgeName": "Volcano",
    "status": "conflict",
    "note": "Cinnabar Gym community wiki supports Volcano; another table lists Marsh. Verify field use.",
    "sources": [
      "table",
      "waterfall"
    ]
  },
  {
    "region": "Johto",
    "ability": "Rock Smash",
    "location": "Route 36",
    "badge": "gym0",
    "badgeName": "Zephyr",
    "status": "unverified",
    "note": "Badge and acquisition timing require review.",
    "sources": [
      "johto",
      "smash"
    ]
  },
  {
    "region": "Johto",
    "ability": "Cut",
    "location": "Ilex Forest",
    "badge": "gym1",
    "badgeName": "Hive",
    "status": "candidate",
    "note": "",
    "sources": [
      "johto",
      "cut"
    ]
  },
  {
    "region": "Johto",
    "ability": "Strength",
    "location": "Route 42",
    "badge": "gym2",
    "badgeName": "Plain",
    "status": "unverified",
    "note": "",
    "sources": [
      "johto",
      "strength"
    ]
  },
  {
    "region": "Johto",
    "ability": "Surf",
    "location": "Ecruteak City",
    "badge": "gym3",
    "badgeName": "Fog",
    "status": "unverified",
    "note": "",
    "sources": [
      "johto"
    ]
  },
  {
    "region": "Johto",
    "ability": "Fly",
    "location": "Cianwood City",
    "badge": "gym4",
    "badgeName": "Storm",
    "status": "unverified",
    "note": "",
    "sources": [
      "johto"
    ]
  },
  {
    "region": "Johto",
    "ability": "Whirlpool",
    "location": "Team Rocket HQ",
    "badge": "gym6",
    "badgeName": "Glacier",
    "status": "unverified",
    "note": "",
    "sources": [
      "johto"
    ]
  },
  {
    "region": "Johto",
    "ability": "Waterfall",
    "location": "Ice Path",
    "badge": "gym7",
    "badgeName": "Rising",
    "status": "unverified",
    "note": "",
    "sources": [
      "johto"
    ]
  },
  {
    "region": "Johto",
    "ability": "Rock Climb",
    "location": "Victory Road",
    "badge": null,
    "badgeName": "Earth (reported)",
    "status": "conflict",
    "note": "Earth is not a Johto badge in the current regional checklist; do not map to a badge index.",
    "sources": [
      "johto"
    ]
  },
  {
    "region": "Johto",
    "ability": "Flash",
    "location": "Sprout Tower 3F, from Elder Li after defeating him",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Acquisition is source-listed; confirm actual receipt separately from victory. Regional field-use badge remains unverified.",
    "sources": [
      "johto",
      "regionalStory"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Cut",
    "location": "Rustboro City",
    "badge": "gym0",
    "badgeName": "Stone",
    "status": "candidate",
    "note": "",
    "sources": [
      "table",
      "cut"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Flash",
    "location": "Granite Cave",
    "badge": "gym1",
    "badgeName": "Knuckle",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Rock Smash",
    "location": "Mauville City",
    "badge": "gym2",
    "badgeName": "Dynamo",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Strength",
    "location": "Rusturf Tunnel",
    "badge": "gym3",
    "badgeName": "Heat",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Surf",
    "location": "Petalburg City",
    "badge": "gym4",
    "badgeName": "Balance",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Fly",
    "location": "Route 119",
    "badge": "gym5",
    "badgeName": "Feather",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Dive",
    "location": "Mossdeep City",
    "badge": "gym6",
    "badgeName": "Mind",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Waterfall",
    "location": "Sootopolis City",
    "badge": "gym7",
    "badgeName": "Rain",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Rock Smash",
    "location": "Oreburgh Gate",
    "badge": "gym0",
    "badgeName": "Coal",
    "status": "candidate",
    "note": "Area naming differs between sources.",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Cut",
    "location": "Eterna City",
    "badge": "gym1",
    "badgeName": "Forest",
    "status": "candidate",
    "note": "",
    "sources": [
      "table",
      "cut"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Defog",
    "location": "Solaceon Ruins",
    "badge": "gym2",
    "badgeName": "Relic",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Fly",
    "location": "Veilstone City",
    "badge": "gym3",
    "badgeName": "Cobble",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Surf",
    "location": "Celestic Town",
    "badge": "gym4",
    "badgeName": "Fen",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Strength",
    "location": "Iron Island",
    "badge": "gym5",
    "badgeName": "Mine",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Rock Climb",
    "location": "Route 217",
    "badge": "gym6",
    "badgeName": "Icicle",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Sinnoh",
    "ability": "Waterfall",
    "location": "Sunyshore City",
    "badge": "gym7",
    "badgeName": "Beacon",
    "status": "candidate",
    "note": "",
    "sources": [
      "table"
    ]
  },
  {
    "region": "Unova",
    "ability": "Cut",
    "location": "Striaton City",
    "badge": "gym0",
    "badgeName": "Trio",
    "status": "conflict",
    "note": "Community table lists a badge despite the no-badge claim. Verify actual field use.",
    "sources": [
      "table",
      "cut",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Rock Smash",
    "location": "Pinwheel Forest area",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Check HM/TM classification, NPC and field-use gate.",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Fly",
    "location": "Driftveil City",
    "badge": "gym4",
    "badgeName": "Quake",
    "status": "conflict",
    "note": "",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Surf",
    "location": "Twist Mountain",
    "badge": "gym5",
    "badgeName": "Jet",
    "status": "conflict",
    "note": "",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Strength",
    "location": "Nimbasa City",
    "badge": null,
    "badgeName": "Freeze?",
    "status": "unverified",
    "note": "",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Waterfall",
    "location": "Route 18",
    "badge": null,
    "badgeName": "Freeze?",
    "status": "unverified",
    "note": "",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  },
  {
    "region": "Unova",
    "ability": "Dive",
    "location": "Undella Town",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "",
    "sources": [
      "table",
      "walkthrough",
      "hm",
      "ocarina"
    ]
  }
];
entries.push(...[
  {
    "region": "Kanto",
    "ability": "Defog",
    "location": "Pokémon Tower, Lavender Town, 1F",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Acquisition announced by staff November 19, 2026; exact tile, field-use gate and prerequisites unverified. Item ball.",
    "sources": [
      "nov19"
    ]
  },
  {
    "region": "Hoenn",
    "ability": "Defog",
    "location": "Rusturf Tunnel",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Acquisition announced by staff November 19, 2026; exact tile, field-use gate and prerequisites unverified. Item ball.",
    "sources": [
      "nov19"
    ]
  },
  {
    "region": "Johto",
    "ability": "Defog",
    "location": "Route 28",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Acquisition announced by staff November 19, 2026; exact tile, field-use gate and prerequisites unverified. Item ball.",
    "sources": [
      "nov19"
    ]
  },
  {
    "region": "Unova",
    "ability": "Defog",
    "location": "Celestial Tower rooftop",
    "badge": null,
    "badgeName": null,
    "status": "unverified",
    "note": "Acquisition announced by staff November 19, 2026; exact tile, field-use gate and prerequisites unverified. Item ball.",
    "sources": [
      "nov19"
    ]
  }
]);
function list(region){return entries.filter(x=>x.region===region)}
function draft(region,ability){const x=entries.find(x=>x.region===region&&x.ability===ability);if(!x)throw Error('Unknown reference');return {region,ability,badge:x.status==='candidate'?x.badge||'':'',story:'',note:[x.location||'Location unresolved',x.badgeName?'Reported badge: '+x.badgeName:'Badge unresolved','Reference status: '+x.status,x.note].filter(Boolean).join(' · ').slice(0,500),acquired:false,confirmed:false}}
return {sources,entries,list,draft};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5HMReference;
