/* Field-healer references; text/area only until a current map revision is reviewed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5FieldHealers=api;})(globalThis,function(){
  'use strict';
  const story='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
  const unova='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/';
  const reruns='https://forums.pokemmo.com/index.php?/topic/69442-money-guide-npc-re-match-guide/';
  const wisp='https://forums.pokemmo.com/index.php?/topic/166022-halloween-2023-wisp-locations-pumpking-guide-kanto-johto-hoenn-sinnoh-and-unova/';
  const source=(url,note)=>({url,note});
  const trainer=(id,areaId,label,location,trainerId,sources)=>({id,areaId,label,location,kind:'trainer',gate:'trainer-win',trainerId,sources});
  const add=(id,areaId,label,location,kind,gate,sources)=>({id,areaId,label,location,kind,gate,sources});
  const rows=[
    add('anne-cabin','kanto:s-s-anne','Cabin healer','Second cabin on the upper corridor, following the guide from the entrance','npc','story-window',[source(story+'#findComment-1940726','Healer reported during boarding; do not assume reusable access after the voyage.')]),
    add('tower-circle','kanto:pokemon-tower','Healing circle','Marked circle inside Pokémon Tower','tile','none',[source(wisp,'Guide confirms the healing circle; not an NPC and no current tile verified.')]),
    add('silph-healer','kanto:silph-co','Silph Co. healer','9F, southwest locked room','npc','card-key',[source(story+'#findComment-1940726','Walkthrough explicitly requires the Card Key, not a victory over the healer.')]),
    add('route26-house','johto:route-26','Route 26 rest-house healer','House along the route toward the League; same house as the fishing NPC','npc','none',[source(story+'#findComment-2245648','Talk to the woman in the house. Verify current access under the Johto route ID.')]),
    add('route111-house','hoenn:route-111','Route 111 old woman','Rest house north of the desert, near the Secret Power NPC','npc','none',[source(story,'The old woman offers healing; not the Winstrate household.')]),
    add('weather-bed','hoenn:weather-institute','Weather Institute bed','Ground floor, northwest side','bed','none',[source(story,'Walkthrough uses the bed before the upstairs Aqua battles.')]),
    add('eterna-cheryl','sinnoh:eterna-forest','Cheryl escort','Only while the story partner accompanies the player','escort','story-window',[source(story+'#findComment-2245648','Story partner appears in the forest; confirm actual heal behavior. Not a fixed farming stop.')]),
    add('valorous-officer','sinnoh:route-213','Hotel police officer','Hotel near the Valor Lakefront side; check linked interior before placing a pin','npc','none',[source('https://pokemmo.shoutwiki.com/wiki/Route_213','Community location report; verify exact hotel entry and recovery.')]),
    add('mansion-bed','sinnoh:pokemon-mansion','Pokémon Mansion bed','First room on the west side','bed','none',[source(story,'Route 212 mansion bed reported; no NPC battle indicated.')]),
    add('snowbound-lodge','sinnoh:route-216','Snowbound Lodge hiker','Inside the lodge on Route 216','npc','none',[source(wisp,'Guide identifies a hiker who heals the party.')]),
    add('route227-house','sinnoh:route-227','Route 227 old woman','House along the approach to Stark Mountain','npc','none',[source('https://forums.pokemmo.com/index.php?/topic/188112-supersstrings/&do=findComment&comment=2182536','Community report states HP healing; PP, status and revival unverified.')]),
    add('route3-aide','unova:route-3','School Nursery Aide','Inside the school building, not the Day Care counter','npc','check',[source('https://pokemmo.shoutwiki.com/wiki/Unova_Route_3','School healer reported; do not infer that outdoor Nursery Aide Autumn is the same NPC or that a fight is required.')]),
    trainer('nurse-shery','unova:pinwheel-forest','Nurse Shery','Outer Pinwheel Forest, entrance from Nacrene','npc:unova:pinwheel-forest:shery',[source(unova+'#findComment-1480302','Firsthand guide uses entrance nurse; confirm victory and current recovery.')]),
    trainer('doctor-jerry','unova:desert-resort','Doctor Jerry','Near the Desert Resort entrance; distinct from Route 4','npc:unova:desert-resort:doctor-jerry',[source(unova+'#findComment-1480302','Doctor battle is identified; confirm post-victory healing and repeat use.')]),
    add('route6-house','unova:route-6','Route 6 house healer','House east of the hiker, with the Shiny Stone gift NPC','npc','none',[source(unova+'#findComment-1631132','The other girl offers healing; no fight indicated.')]),
    trainer('doctor-wayne','unova:chargestone-cave','Doctor Wayne','B1F, near the wall with a hidden Revive','npc:unova:chargestone-cave:doctor-wayne',[source(unova+'#findComment-1480302','Guide locates the doctor battle.'),source(reruns+'#findComment-1395773','PokeMMO trainer identity confirmed; repeat healing/PP still needs review.')]),
    add('route7-house','unova:route-7','Route 7 house healer','House east of the second Backpacker on the story approach','npc','none',[source(story+'#findComment-1940726','Girl in the house offers healing without an indicated battle.')]),
    trainer('nurse-sachiko','unova:celestial-tower','Nurse Sachiko','Celestial Tower; candidate on 3F before stairs to 4F; verify floor in current PokeMMO',null,[source('https://forums.pokemmo.com/index.php?/topic/78268-pokemmo-money-2018/&do=findComment&comment=1571159','PokeMMO confirms trainer in the Tower, not the exact floor or present healing service.')]),
    trainer('doctor-hank','unova:twist-mountain','Doctor Hank','Interior; approach varies with the season','npc:unova:twist-mountain:doctor-hank',[source(unova+'#findComment-1631132','Doctor battle reported with different subsequent winter and non-winter directions.'),source(reruns+'#findComment-1395773','PokeMMO trainer identity.')]),
    trainer('doctor-logan','unova:victory-road','Doctor Logan','Inside Unova Victory Road; exact access point requires separate review','npc:unova:victory-road:doctor-logan',[source(unova+'#findComment-1480331','Guide locates the Doctor via nearby Calcium ledge.'),source(reruns+'#findComment-1395773','PokeMMO trainer identity.')]),
    add('castle-anthea','unova:n-s-castle','N’s Castle healer','Second side room reached after the northeast stairs','npc','story-window',[source(story+'#findComment-2245648','Healing reported during the N’s Castle story sequence; no general farming access.')])
  ];
  // No source in this batch is an authenticated current tile or verified reusable full-service stop.
  function list(areaId){
    return rows.filter(r=>areaId===undefined||r.areaId===areaId).map(r=>({...r,region:r.areaId.split(':')[0],precision:'area-reference',sources:r.sources.map(s=>({...s}))}));
  }
  // Adapter for a future reviewed map integration. Nothing is inferred from public guides or badges.
  function assess(h,{policy,scope,check,patch,resource}={}){
    if(policy!=='include-reviewed-field' || !['hp','pp','status','revive'].includes(resource))return 'excluded';
    if(!h||!rows.some(r=>r===h||r.id===h.id&&r.areaId===h.areaId&&r.gate===h.gate&&r.kind===h.kind))return 'review';
    if(h.gate==='story-window'||h.kind==='escort')return 'story-only';
    if(typeof scope!=='string'||!scope||typeof patch!=='string'||!patch||!check||check.scope!==scope||check.patch!==patch||check.healerId!==h.id||check.areaId!==h.areaId||check.currentAccess!==true)return 'review';
    if(h.gate==='trainer-win'&&check.trainerVictory!==true||h.gate==='card-key'&&check.cardKey!==true)return 'locked';
    if(check.geometryReviewed!==true||typeof check.mapRevision!=='string'||!check.mapRevision||check.mapRevision!==check.currentMapRevision||check.repeatable!==true||check.requiresBattleNow!==false||check.restores?.[resource]!==true)return 'review';
    return 'eligible';
  }
  return {list,assess};
});
