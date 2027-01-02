/* Read-only browser mirror of the existing first-story reference JSON packs. */
const V5LeagueReference=(()=>{
'use strict';
// BEGIN GENERATED LEAGUE PACKS
const packs={
 "hoenn":{
  "schemaVersion":1,
  "referenceId":"hoenn-first-story-league",
  "region":"Hoenn",
  "scope":"first-story-only",
  "reviewedOn":"2026-12-03",
  "place":{
   "label":"Pokémon League (Hoenn)",
   "approachAreaId":"hoenn:ever-grande-city",
   "throughAreaId":"hoenn:victory-road",
   "canonicalLeagueAreaId":"hoenn:pokemon-league",
   "status":"building-supported; reference area only, walking access unverified",
   "sourceIds":["league-wiki","player-run"]
  },
  "sources":{
   "player-run":{"title":"Rated’s PokeMMO Hoenn Nuzlocke run","url":"https://forums.pokemmo.com/index.php?/topic/142732-my-pokemmo-nuzlocke-experience/","authority":"firsthand-public-playthrough","scope":"Hoenn first clear, chapters 9–10"},
   "story-guide":{"title":"PokeMMO Hoenn story team guide","url":"https://www.youtube.com/watch?v=vc60oSpqryw&t=1906s","authority":"public-player-guide","scope":"Chapter labels for the story League sequence beginning at 31:46; not a current client trace"},
   "league-wiki":{"title":"PokeMMO Wiki Elite Four, revision 67042","url":"https://pokemmo.shoutwiki.com/w/index.php?title=Elite_Four&oldid=67042","authority":"PokeMMO-community-reference","license":"CC BY 4.0 text unless otherwise noted","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","scope":"Badge threshold, consecutive victories, and loss restarting the League; not Hoenn-specific observation of disconnect or voluntary exit"},
   "wallace-wiki":{"title":"PokeMMO Wiki Wallace, revision 67099","url":"https://pokemmo.shoutwiki.com/w/index.php?title=Wallace&oldid=67099#First_battle","authority":"PokeMMO-community-reference","license":"CC BY 4.0 text unless otherwise noted","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","scope":"Six first-battle species cross-checked against firsthand run; no levels, moves, items, abilities or rewards imported"}
  },
  "observedSequence":[
   {"referenceKey":"sidney","name":"Sidney","role":"elite-four","specialty":"Dark","observedPosition":1,"teamCoverage":"not-reviewed","observedSpeciesUnordered":[],"sourceIds":["player-run","league-wiki"]},
   {"referenceKey":"phoebe","name":"Phoebe","role":"elite-four","specialty":"Ghost","observedPosition":2,"teamCoverage":"partial-player-observation","observedSpeciesUnordered":["Dusknoir"],"sourceIds":["player-run","league-wiki"]},
   {"referenceKey":"glacia","name":"Glacia","role":"elite-four","specialty":"Ice","observedPosition":3,"teamCoverage":"partial-player-observation","observedSpeciesUnordered":["Walrein"],"sourceIds":["player-run","league-wiki"]},
   {"referenceKey":"drake","name":"Drake","role":"elite-four","specialty":"Dragon","observedPosition":4,"teamCoverage":"not-reviewed","observedSpeciesUnordered":[],"sourceIds":["player-run","league-wiki"]},
   {"referenceKey":"wallace","name":"Wallace","role":"champion","specialty":"Water","observedPosition":5,"teamCoverage":"six-species-cross-checked","observedSpeciesUnordered":["Gyarados","Ludicolo","Milotic","Tentacruel","Wailord","Whiscash"],"sourceIds":["player-run","story-guide","wallace-wiki"]}
  ],
  "progression":{
   "entryBadges":{"value":8,"status":"source-listed","sourceIds":["league-wiki"]},
   "observedOrder":{"status":"corroborated-first-story-route","sourceIds":["player-run","story-guide","league-wiki"],"enforcement":"Do not infer that selecting a different first opponent is impossible without reviewing current room/guard behavior."},
   "loss":{"status":"wiki-listed-not-independently-reproduced-in-hoenn","reportsRestartFromFirstOpponent":true,"sourceIds":["league-wiki"]},
   "voluntaryExit":{"status":"unverified"},
   "disconnect":{"status":"unverified"},
   "betweenBattleHealing":{"status":"not-reviewed"},
   "completion":{"status":"source-supported-champion-victory","sourceIds":["player-run","league-wiki"],"exactPostBattleEvidence":null,"evidencePolicy":"Require reviewed outcomes for all five within one attempt and separate confirmation of the completion milestone. Do not count entry, a challenge line, or victories pooled across attempts."},
   "runtimePolicy":"reference-only-until-reviewed",
   "dialogueMappings":[]
  },
  "acceptance":[
   {"scenario":"First League visit","observe":"Record room order and the exact Hoenn area identity from a current first-story run; keep Victory Road/Wally and the outdoor approach separate from League trainers."},
   {"scenario":"Retry after loss","observe":"If a loss occurs naturally, record the post-loss area, first opponent on re-entry, and which earlier victories the game requires again. Do not reuse the previous attempt’s wins."},
   {"scenario":"Resume or leave","observe":"Distinguish normal logout and re-entry from voluntary abandonment. If evidence is unavailable, keep the run unresolved rather than declaring a reset."},
   {"scenario":"Champion finish","observe":"Capture the actual post-Wallace completion evidence or redacted visible transition. Only then consider a mapping for a split or story milestone; quote no private logs or assets in GitHub."}
  ]
 },
 "unova":{
  "schemaVersion":1,
  "region":"unova",
  "phase":"first-story-clear",
  "runtimeEnabled":false,
  "sources":{
   "zekrom":{"kind":"official-support","url":"https://support.pokemmo.com/knowledgebase/article/catching-zekrom","scope":"Story capture, ball restriction, and return after castle exit or loss"},
   "firsthand":{"kind":"firsthand-player-walkthrough","url":"https://www.youtube.com/watch?v=FQnWFZ_UYdY","scope":"PokeMMO Unova story run; Ghetsis chapter starts at 3:21:17"},
   "historical":{"kind":"historical-player-walkthrough","url":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132","scope":"League opponents and player-reported open battle order; castle story sequence"}
  },
  "areas":{
   "approach":"unova:victory-road",
   "league":"unova:pokemon-league",
   "castle":"unova:n-s-castle"
  },
  "eliteFour":{
   "areaId":"unova:pokemon-league",
   "objective":"win-all-four",
   "npcIds":["npc:unova:pokemon-league:elite-four-shauntal-1","npc:unova:pokemon-league:elite-four-grimsley-3","npc:unova:pokemon-league:elite-four-caitlin","npc:unova:pokemon-league:elite-four-marshal-2"],
   "order":{"status":"historically-reported-player-choice","imposedByReference":false,"sourceIds":["historical"]},
   "castleAccessAfterClear":{"sourceIds":["zekrom"],"completesStory":false}
  },
  "castleStory":[
   {"id":"n-castle-story-zekrom","kind":"temporary-capture","areaId":"unova:n-s-castle","speciesId":644,"required":true,"permanentlyRetained":false,"reclaimable":false,"credit":{"permanentOwned":false,"challengeCollection":false,"ranked":false},"sourceIds":["zekrom"]},
   {"id":"n-castle-n-victory","kind":"reviewed-trainer-victory","areaId":"unova:n-s-castle","npcId":"npc:unova:n-s-castle:n","requires":["n-castle-story-zekrom"],"required":true,"sourceIds":["historical","firsthand"]},
   {"id":"n-castle-ghetsis-victory","kind":"reviewed-trainer-victory","areaId":"unova:n-s-castle","npcId":"npc:unova:n-s-castle:team-plasma-leader-ghetsis","requires":["n-castle-n-victory"],"required":true,"sourceIds":["historical","firsthand"]}
  ],
  "captureRules":{
   "sourceIds":["zekrom"],
   "masterBallAllowed":false,
   "catchRateIncreased":true,
   "exactCatchRate":null,
   "ifOutOfBalls":"Complete the encounter to return to the Pokémon Center outside the castle; no automatic retry is inferred."
  },
  "returnAfterCastleLossOrExit":{
   "sourceIds":["zekrom"],
   "status":"officially-documented",
   "entryAreaId":"unova:pokemon-league",
   "service":"Speak to the Team Plasma Grunt in the Pokémon Center near the Elite Four entrance.",
   "freshEliteFourClearRequired":null,
   "resumeRoom":null,
   "restoresIndividualBattleCredit":null,
   "exactTile":null
  },
  "notFirstStoryObjective":{
   "alderBattle":true,
   "lastBattle":"n-castle-ghetsis-victory",
   "completionFlagOrDialogueId":null,
   "sourceIds":["historical","firsthand"]
  },
  "verificationNeeded":[
   "Current first-run Elite Four selection order and exact cross-room reset on defeat or voluntary exit.",
   "Behavior after a disconnect in the League or Castle, and checkpoint on re-entry.",
   "Full-party behavior during the temporary capture, exact dialogue IDs, and the final completion event after Ghetsis.",
   "Current version’s individual first-story rosters, moves, and held items; never copy rematch teams."
  ]
 }
};
// END GENERATED LEAGUE PACKS
const areas=new Map([[packs.hoenn.place.approachAreaId,'hoenn'],[packs.hoenn.place.throughAreaId,'hoenn'],...Object.values(packs.unova.areas).map(id=>[id,'unova'])]);
function lookup(id){const key=areas.get(id);return key?JSON.parse(JSON.stringify(packs[key])):null}
function navigation(id,routes){
 const q=lookup(id);if(!q||!Array.isArray(routes))return [];
 const find=areaId=>{const matches=routes.filter(r=>r?.id===areaId);return matches.length===1?matches[0]:null};
 if(!find(id))return [];
 const rows=[],targets=q.region==='Hoenn'?[q.place.throughAreaId,q.place.approachAreaId]:[q.areas.approach,q.areas.league,q.areas.castle];
 for(const areaId of targets){
  const r=find(areaId);if(!r)continue;
  rows.push({kind:'area',areaId,label:r.name||areaId,current:areaId===id});
 }
 if(q.region==='Hoenn')return rows;
 const trainers=[...q.eliteFour.npcIds.map(trainerId=>[q.areas.league,trainerId]),...q.castleStory.filter(x=>x.npcId).map(x=>[x.areaId,x.npcId])];
 for(const [areaId,trainerId] of trainers){
  const r=find(areaId),hits=(r?.trainers||[]).filter(t=>t?.id===trainerId);
  if(hits.length!==1||hits[0].stageUnresolved||hits[0].identityUnknown)continue;
  rows.push({kind:'trainer',areaId,trainerId,label:hits[0].name,key:JSON.stringify([areaId,'trainers',trainerId])});
 }
 return rows;
}
return {lookup,navigation};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5LeagueReference;
