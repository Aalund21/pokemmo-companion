/* Per-character advisory playthrough rules. No game access or inferred completion. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Challenge=a})(globalThis,function(){
'use strict';
const presets={rush:{trainers:'required',items:'required',avoid:true},story:{trainers:'required',items:'required',avoid:true},completion:{trainers:'all',items:'all',avoid:false},collector:{trainers:'required',items:'all',avoid:true},battles:{trainers:'all',items:'required',avoid:false}};
const label=v=>typeof v==='string'&&v.trim()&&v.length<=240&&!/[\x00-\x1f\x7f]/.test(v);
const time=(v,now)=>{const t=typeof v==='number'?v:Date.parse(v);if(!Number.isFinite(t)||t<=0||t>now)throw Error('Enter actual past or present time');return t};
function rules(input={}){
 const mode=input.mode??'story',p=mode==='custom'?input:presets[mode];
 if(!p||!['required','all'].includes(p.trainers)||!['required','all'].includes(p.items))throw Error('Choose valid playthrough settings');
 const catchMode=input.catchMode??'off',shinyMode=input.shinyMode??'off',progression=input.progression??'flexible';
 if(!['off','area','global-ot'].includes(catchMode)||!['off','area','team','both'].includes(shinyMode)||!['strict','return-later','flexible'].includes(progression))throw Error('Invalid challenge rules');
 return {mode,trainers:p.trainers,items:p.items,avoid:p.avoid===true,catchMode,shinyMode,progression,starterException:input.starterException===true,allowTrade:input.allowTrade===true,allowEvolution:input.allowEvolution===true};
}
function newRun(input,now=Date.now()){
 if(!label(input.id)||!label(input.name))throw Error('Name the run');
 return {id:input.id,name:input.name.trim(),startedAt:time(input.at,now),rules:rules(input),catches:[],exceptions:[],classifications:[],coverage:[],availability:[]};
}
function updateRules(run,input){return {...run,rules:rules(input)}}

function referencePack(){return typeof V5ChallengeReference!=='undefined'?V5ChallengeReference:typeof module==='object'&&module.exports&&typeof require==='function'?require('./v5-challenge-reference.js'):null}
// The bundled pack is static. Index it lazily so the browser can load it after this module.
const referenceAreaIndexes=new WeakMap();
function referenceAreaRows(pack,kind,areaId){
 if(!pack)return [];
 let byKind=referenceAreaIndexes.get(pack);
 if(!byKind){byKind=new Map();referenceAreaIndexes.set(pack,byKind)}
 let byArea=byKind.get(kind);
 if(!byArea){
  byArea=new Map();
  for(const row of pack[kind]||[]){
   let rows=byArea.get(row.areaId);
   if(!rows){rows=[];byArea.set(row.areaId,rows)}
   rows.push(row);
  }
  byKind.set(kind,byArea);
 }
 return byArea.get(areaId)||[];
}
function sourceObjectives(route){return referenceAreaRows(referencePack(),'objectives',route.id)}
function storyCandidates(route){return referenceAreaRows(referencePack(),'storyReviewCandidates',route.id)}
function sourceFor(route,kind,id){return sourceObjectives(route).filter(x=>x.targets.some(t=>t[0]===kind&&t[1]===id))}

// Advisory guide visits are deliberately separate from mandatory completion gates.
function storyGuideStages(route){
 const by=new Map();
 for(const x of storyCandidates(route)){
  const s=x.visitStage;if(!s||!label(s.id)||!label(s.label)||!Number.isInteger(s.order)||s.order<1)continue;
  const old=by.get(s.order);if(old&&(old.id!==s.id||old.label!==s.label))return [];
  by.set(s.order,{id:s.id,label:s.label,order:s.order});
 }
 const stages=[...by.values()].sort((a,b)=>a.order-b.order);
 return stages.every((s,i)=>s.order===i+1)&&new Set(stages.map(s=>s.id)).size===stages.length?[{id:'initial',label:'Initial visit',order:0},...stages]:[];
}
function storyGuideVisit(run,route,now=Date.now()){
 const stages=storyGuideStages(route),raw=run.storyGuideVisits??[],malformed=!Array.isArray(raw)||raw.some(x=>!x||typeof x!=='object'),records=malformed?[]:raw.filter(x=>x.areaId===route.id);
 let current=stages[0]||{id:'initial',label:'Initial visit',order:0},at=run.startedAt;
 if(malformed)return {current,at,next:null,valid:false,stages};
 for(const x of records){
  const next=stages[current.order+1];
  if(!next||x.runId!==run.id||x.stageId!==next.id||x.order!==next.order||x.confirmed!==true||!label(x.evidence)||!Number.isSafeInteger(x.at)||x.at<at||x.at>now)return {current,at,next:null,valid:false,stages};
  current=next;at=x.at;
 }
 return {current,at,next:stages[current.order+1]||null,valid:true,stages};
}
function recordStoryGuideVisit(run,route,input,now=Date.now()){
 const v=storyGuideVisit(run,route,now),at=time(input.at,now);
 if(!v.valid||!v.next||input.stage!==v.next.id||input.confirmed!==true||!label(input.evidence)||!Number.isSafeInteger(at)||at<v.at)throw Error('Confirm the next actual story visit with its observation time');
 return {...run,storyGuideVisits:[...(run.storyGuideVisits||[]),{runId:run.id,areaId:route.id,stageId:v.next.id,order:v.next.order,at,confirmed:true,evidence:input.evidence.trim()}]};
}
// Only exact later-visit bindings can be removed from the current visit's route.
function storyGuideTarget(run,route,kind,id,now=Date.now()){
 const key=JSON.stringify([route.id,kind,id]);
 if(sourceFor(route,kind,id).length||(run.classifications||[]).some(x=>x.key===key&&x.confirmed===true))return null;
 const refs=storyCandidates(route).filter(x=>x.targets.some(([k,t])=>k===kind&&t===id));
 if(!refs.length||refs.some(x=>!x.visitStage))return null;
 const stage=refs[0].visitStage;
 if(refs.some(x=>x.visitStage.id!==stage.id||x.visitStage.order!==stage.order))return {state:'visit-review',label:'Conflicting visit reference'};
 const visit=storyGuideVisit(run,route,now);
 if(!visit.valid||!visit.stages.some(s=>s.id===stage.id&&s.order===stage.order))return {state:'visit-review',label:stage.label};
 if(visit.current.order<stage.order)return {state:'future-stage',label:stage.label};
 const seen=(run.storyGuideVisits||[]).find(x=>x.areaId===route.id&&x.runId===run.id&&x.stageId===stage.id);
 return seen?{state:'active',label:stage.label,at:seen.at}:{state:'visit-review',label:stage.label};
}
// Starter selections have a separate advisory evidence identity; no catches or strict gates.
const starterGuideIds=new Set(['pallet-starter','elm-starter','birch-starter','sinnoh-starter','nuvema-starter']);
const otherGuideActions={
 "bell-tower-up-1f":['sequence-completed',"Climb from Bell Tower 1F"],
 "bell-tower-up-2f":['sequence-completed',"Climb from Bell Tower 2F"],
 "bell-tower-up-3f":['sequence-completed',"Cross the ramps on 3F"],
 "bell-tower-up-4f":['sequence-completed',"Take the northwest ladder on 4F"],
 "bell-tower-up-5f":['sequence-completed',"Cross the 5F jumping platforms"],
 "bell-tower-up-6f":['sequence-completed',"Take the southwest ladder on 6F"],
 "bell-tower-up-7f":['sequence-completed',"Reach the 8F warp-panel maze"],
 "bell-tower-8f-south-panel":['sequence-completed',"Enter the southern 8F warp panel"],
 "bell-tower-9f-west-panel":['sequence-completed',"Use the western warp panel on 9F"],
 "bell-tower-8f-central-panel":['sequence-completed',"Use the north-central warp panel on 8F"],
 "bell-tower-up-9f":['sequence-completed',"Take the final 9F ladder"],
 "bell-tower-up-10f":['sequence-completed',"Cross the last bridge to the roof"],
 'cold-storage-container-door':['sequence-completed','Cross the warehouse to the shipping container'],
 "dragonspiral-plasma-4f":['sequence-completed',"Reach 4F and clear the first Plasma group"],
 "dragonspiral-plasma-6f":['sequence-completed',"Reach 6F and clear the upper Plasma group"],
 "relic-plasma-b1f":['sequence-completed',"Reach B1F during the Relic Castle story return"],
 "relic-plasma-b2f":['sequence-completed',"Reach B2F and descend past Plasma"],
 "relic-plasma-b3f":['sequence-completed',"Reach B3F and descend past Plasma"],
 "relic-plasma-b4f":['sequence-completed',"Reach B4F and descend to the confrontation"],
 'sinnoh-grunt-chase':['sequence-completed','Follow the fleeing Galactic Grunt'],
 'sinnoh-psyduck-clear':['obstruction-cleared','Clear the Psyduck obstruction'],
 'sinnoh-canalave-barry':['guide-battle-won','Defeat Barry at Canalave bridge'],
 'sinnoh-north-coronet-cross':['sequence-completed','Reach the northern Mt. Coronet exit'],
 'sinnoh-hq-storage-key':['scene-completed','Obtain access to the Galactic Warehouse'],
 "warehouse-east-stairs":['sequence-completed',"Climb the eastern warehouse stairs"],
 "warehouse-up-b1f":['sequence-completed',"Climb to the HQ ground floor"],
 "warehouse-west-panel":['sequence-completed',"Take the western warp panel"],
 "warehouse-next-panel":['sequence-completed',"Use the next warp panel"],
 "warehouse-up-1f":['sequence-completed',"Climb the northwest stairs"],
 "warehouse-2f-west-panel":['sequence-completed',"Use the west panel on 2F"],
 "warehouse-down-2f":['sequence-completed',"Descend from the eastern side of 2F"],
 "warehouse-down-to-key":['sequence-completed',"Descend to the Galactic Key corridor"],
 "hq-enter-2f":['sequence-completed',"Climb the main HQ stairs"],
 "hq-meeting-panel":['sequence-completed',"Warp to the Galactic meeting hall"],
 "hq-hall-west-panel":['sequence-completed',"Leave the meeting hall by its west panel"],
 "hq-rest-room-stairs":['sequence-completed',"Climb to the upper HQ corridor"],
 "hq-3f-west-panel":['sequence-completed',"Take the western panel on 3F"],
 "hq-cyrus-stairs":['sequence-completed',"Climb to Cyrus’s office"],
 "hq-lab-panel":['sequence-completed',"Warp toward the captive Pokémon"],
 "hq-control-room-door":['sequence-completed',"Enter Saturn’s control room"],
 'sinnoh-hq-looker':['scene-completed','Reach Looker in Galactic HQ'],
 'sinnoh-hq-cyrus':['guide-battle-won','Defeat Cyrus in Galactic HQ and receive the Master Ball'],
 'sinnoh-hq-saturn':['sequence-completed','Defeat Saturn and release the captive Pokémon'],
 'sinnoh-coronet-summit':['sequence-completed','Reach Spear Pillar through Mt. Coronet'],
 'sinnoh-commander-pair':['guide-battle-won','Win the combined Mars and Jupiter battle'],
 'sinnoh-distortion-puzzle':['sequence-completed','Complete Distortion World’s platform and boulder puzzle'],
 'sinnoh-rowan-return':['dialogue-completed','Return to Rowan after Distortion World'],
 'sinnoh-victory-cross':['sequence-completed','Reach the north exit of Victory Road'],
 'sinnoh-barry-home':['dialogue-completed','Meet Barry upstairs at his house'],
 'sinnoh-lake-intro':['scene-completed','Witness the Lake Verity encounter'],
 'sinnoh-school-parcel':['delivery-completed','Deliver the Parcel to Barry'],
 'sinnoh-ravaged-cross':['sequence-completed','Reach the northern Ravaged Path exit'],
 'sinnoh-little-girl':['dialogue-completed','Speak with the girl on Route 205'],
 'sinnoh-windworks-door':['obstruction-cleared','Unlock and enter the Windworks building'],
 'sinnoh-forest-cross':['sequence-completed','Escort Cheryl to the forest exit'],
 'sinnoh-eterna-statue':['scene-completed','Visit the Eterna statue'],
 'sinnoh-hearthome-contest':['dialogue-completed','Meet Fantina in the Contest Hall'],
 'sinnoh-warehouse-fly':['sequence-completed','Collect HM Fly from the Galactic Warehouse'],
 'sinnoh-marsh-incident':['scene-completed','Witness the Great Marsh incident'],
 'hoenn-lilycove-center':['scene-completed','Register Lilycove Pokémon Center'],
 'hoenn-pyre-aqua':['sequence-completed','Clear the Mt. Pyre summit approach'],
 "silph-card-panel-out":['sequence-completed',"Reach the southern 5F warp panel"],
 "silph-card-panel-back":['sequence-completed',"Return to the Card Key corridor"],
 "silph-card-exit-panel":['sequence-completed',"Return to the southern panel with the Card Key"],
 "silph-card-return-panel":['sequence-completed',"Return to 5F and use the elevator"],
 "silph-rival-panel":['sequence-completed',"Use the 3F central-room panel"],
 "silph-boardroom-panel":['sequence-completed',"Use the second 7F panel"],
 "magma-hideout-first-door":['sequence-completed',"Reach the first lower chamber"],
 "magma-hideout-second-door":['sequence-completed',"Continue to the next southern chamber"],
 "magma-hideout-maxie-door":['sequence-completed',"Take the door toward Maxie"],
 'hoenn-magma-approach':['sequence-completed','Reach Maxie in the Magma Hideout'],
 'hoenn-slateport-theft':['scene-completed','Witness the submarine theft'],
 "aqua-hideout-down-1f":['sequence-completed',"Reach Aqua Hideout B1F"],
 "aqua-hideout-left-panel":['sequence-completed',"Use the left warp panel"],
 "aqua-hideout-southeast-panel":['sequence-completed',"Take the southeast warp panel"],
 "aqua-hideout-down-central":['sequence-completed',"Descend at the north-central stairs"],
 "aqua-hideout-northeast-panel":['sequence-completed',"Warp across the submarine floor"],
 "aqua-hideout-up-west":['sequence-completed',"Climb the northwest staircase"],
 "aqua-hideout-down-west":['sequence-completed',"Take the next staircase down"],
 "aqua-hideout-dock-panel":['sequence-completed',"Warp to the submarine dock"],
 'hoenn-aqua-approach':['sequence-completed','Reach Matt in the Aqua Hideout'],
 'hoenn-space-center':['sequence-completed','Resolve the Mossdeep Space Center battle'],
 "seafloor-enter-room1":['sequence-completed',"Enter the first Seafloor Cavern chamber"],
 "seafloor-rock-smash-room1":['sequence-completed',"Clear the first rock and boulder puzzle"],
 "seafloor-strength-room2":['sequence-completed',"Take the northwest passage from Room 2"],
 "seafloor-current-room6":['sequence-completed',"Navigate the water currents in Room 6"],
 "seafloor-north-room3":['sequence-completed',"Reach the final boulder chamber"],
 'hoenn-seafloor-approach':['sequence-completed','Reach Archie in Seafloor Cavern'],
 'hoenn-pacifidlog-center':['scene-completed','Register Pacifidlog Pokémon Center'],
 'hoenn-sootopolis-steven':['dialogue-completed','Meet Steven at Sootopolis'],
 'hoenn-victory-cross':['sequence-completed','Reach Victory Road north exit'],
 'hoenn-meteor-falls-scene':['scene-completed','Complete the Meteor Falls encounter'],
 'hoenn-fiery-cross':['sequence-completed','Reach the north exit of Fiery Path'],
 'hoenn-cable-car':['transport-arranged','Ride the cable car to Mt. Chimney'],
 'hoenn-home-clock':['scene-completed','Set the bedroom clock'],
 'hoenn-neighbor':['dialogue-completed','Meet the neighbor upstairs'],
 'hoenn-petalburg-father':['dialogue-completed','Speak to Norman on the first visit'],
 'hoenn-slateport-boat':['transport-arranged','Take Briney’s boat to Slateport'],
 'hoenn-shipyard':['dialogue-completed','Speak with Dock at the shipyard'],
 'hoenn-route110-rival':['guide-battle-won','Win the Route 110 rival battle'],
 'kanto-forest-north':['sequence-completed','Reach Viridian Forest’s north exit'],
 'nuvema-bianca-house':['dialogue-completed','Speak with Bianca at her house'],
 'nuvema-cheren-lab':['dialogue-completed','Meet Cheren outside Juniper’s lab'],
 'route1-bianca-check':['dialogue-completed','Complete Bianca’s Route 1 dialogue'],
 'accumula-center':['dialogue-completed','Complete Juniper’s Pokémon Center introduction'],
 'opelucid-legend-badge':['guide-battle-won','Win the Legend Badge'],
 "johto-radio-first-up-1":["sequence-completed","Climb the first Radio Tower staircase"],
 "johto-radio-first-up-2":["sequence-completed","Climb the western stairs from 2F"],
 "johto-radio-first-up-3":["sequence-completed","Take the west-side staircase to 4F"],
 "johto-radio-first-up-4":["sequence-completed","Climb to Petrel’s office"],
 "johto-tunnel-basement-stairs":["sequence-completed","Enter the underground basement"],
 "johto-tunnel-warehouse-door":["sequence-completed","Open the switch maze’s warehouse door"],
 "johto-radio-return-up-1":["sequence-completed","Return to the Radio Tower second floor"],
 "johto-radio-return-up-2":["sequence-completed","Return to the Radio Tower third floor"],
 "johto-radio-return-east":["sequence-completed","Use the Card Key and climb the eastern stairs"],
 "johto-radio-east-up-5":["sequence-completed","Climb the east staircase to Ariana"],
 "johto-ice-first-ladder":["sequence-completed","Descend Ice Path’s northeast ladder"],
 "johto-ice-boulder-ladder":["sequence-completed","Prepare the boulder puzzle and descend to B2F"],
 "johto-ice-center-ladder":["sequence-completed","Reach the central ladder on the lower ice"],
 "johto-ice-east-ladder":["sequence-completed","Climb the eastern ladder from B3F"],
 "johto-ice-return-b1":["sequence-completed","Return to the southern side of B1F"],
 "johto-ice-final-ladder":["sequence-completed","Climb to the Blackthorn-side exit level"],
 "dragonspiral-entry-stair":["sequence-completed","Climb from the tower entrance"],
 "dragonspiral-pillar-stair":["sequence-completed","Climb toward the fallen pillars"],
 "dragonspiral-jump-room":["sequence-completed","Cross the jumping-platform chamber"],
 "dragonspiral-ring-room":["sequence-completed","Cross the ring-shaped chamber"],
 "dragonspiral-summit-stair":["sequence-completed","Climb the rooftop staircase"],
 "relic-story-west-stair":["sequence-completed","Descend the western Relic Castle stair"],
 "castle-main-entrance":["sequence-completed","Enter the castle main hallway"],
 "castle-main-stair-1":["sequence-completed","Climb the first main-hall staircase"],
 "castle-main-stair-2":["sequence-completed","Climb the second main-hall staircase"],
 "castle-main-stair-3":["sequence-completed","Climb the final main-hall staircase"],
 "castle-throne-door":["sequence-completed","Enter the throne room"],
 "unova-vr-first-stair":["sequence-completed","Climb the first cave staircase"],
 "unova-vr-east-cave-stair":["sequence-completed","Climb the staircase in the eastern cave"],
 "unova-vr-dwayne-stair":["sequence-completed","Climb toward Ace Trainer Dwayne"],
 "unova-vr-west-cave-stair":["sequence-completed","Climb the far-west cave staircase"],
 "unova-vr-doctor-stair":["sequence-completed","Climb to Doctor Logan’s room"],
 "unova-vr-fifth-floor":["sequence-completed","Climb above Doctor Logan"],
 "unova-vr-sixth-floor":["sequence-completed","Climb to Ace Trainer David’s room"],
 "unova-vr-final-stair":["sequence-completed","Climb the last staircase to 7F"],
 "hoenn-vr-first-ladder":['sequence-completed',"Descend Victory Road’s northwest ladder"],
 "hoenn-vr-second-ladder":['sequence-completed',"Reach the ladder to B2F"],
 "hoenn-vr-waterfall-room":['sequence-completed',"Cross the underground waterfalls"],
 "hoenn-vr-final-ladder":['sequence-completed',"Climb the final ladder to 1F"],
 "sinnoh-vr-first-stairs":['sequence-completed',"Climb the western staircase to 2F"],
 "sinnoh-vr-boulder-stairs":['sequence-completed',"Clear the boulder corridor to Clayton’s stairs"],
 "sinnoh-vr-basement-room":['sequence-completed',"Reach the stairs to the water level"],
 "sinnoh-vr-waterfall-stairs":['sequence-completed',"Return from B1F after the waterfall"],
 'victory-road-ascent':['sequence-completed','Reach Victory Road’s upper exit'],
 'mistralton-jet-badge':['guide-battle-won','Win Skyla’s Jet Badge'],
 'icirrus-freeze-badge':['guide-battle-won','Win Brycen’s Freeze Badge'],
 'nimbasa-bolt-badge':['guide-battle-won','Win Elesa’s Bolt Badge'],
 'route5-drawbridge-open':['scene-completed','See the Driftveil Drawbridge lower'],
 'driftveil-quake-badge':['guide-battle-won','Win Clay’s Quake Badge'],
 'nacrene-basic-badge':['guide-battle-won','Win Lenora’s Basic Badge'],
 'castelia-insect-badge':['guide-battle-won','Win Burgh’s Insect Badge'],
 'veilstone-hq-resolution':['sequence-completed','Complete the entire Galactic HQ sequence and release the captive Pokémon'],
 'distortion-cyrus':['guide-battle-won','Defeat Cyrus in Distortion World'],
 'distortion-giratina':['guide-battle-won','Defeat Giratina in the Distortion World story encounter'],
 'nacrene-dark-stone':['story-stone-received','Receive the Dark Stone at Nacrene Museum'],
 'cold-storage-plasma':['sequence-completed','Complete the Cold Storage Plasma occupation resolution'],
 'relic-castle-confrontation':['scene-completed','Complete Relic Castle Alder and Ghetsis confrontation'],
 'johto-basement-key':['sequence-completed','Receive Basement Key'],
 'johto-rainbow-wing':['sequence-completed','Receive Rainbow Wing'],
 'johto-ice-kimono':['scene-completed','Help the Kimono Girl off the ice'],
 'johto-rising-badge':['dialogue-completed','Receive the Rising Badge'],
 'johto-kimono-sequence':['guide-battle-won','Win the complete Kimono Girl challenge'],
 'johto-tohjo-cross':['sequence-completed','Reach Tohjo Falls east exit'],
 'johto-rage-boss':['guide-battle-won','Resolve Red Gyarados story boss'],
 'rage-lance':['sequence-completed','Resolve Lake of Rage story and meet Lance'],
 'hq-passwords':['passwords-obtained','Obtain the required Rocket HQ passwords'],
 'hq-signal':['signal-disabled','Shut down Rocket HQ signal after resolving Electrodes'],
 'dragon-den-trial':['sequence-completed','Complete Dragon’s Den shrine trial'],
 'wellspring-rescue':['sequence-completed','Complete Wellspring stolen Pokémon rescue'],
 'johto-route29-rival':['guide-battle-won','Defeat the first rival on Route 29'],
 'johto-whitney-badge':['dialogue-completed','Receive Whitney’s Plain Badge'],
 'cherrygrove-tour':['scene-completed','Complete Guide Gent tour if undertaken'],
 'azalea-kurt':['dialogue-completed','Complete Kurt dialogue before well rescue'],
 'kanto-rock-tunnel-cross':['sequence-completed','Reach Rock Tunnel south exit'],
 'kanto-hideout-poster':['scene-completed','Reveal Rocket Hideout stairs'],
 'kanto-route12-snorlax':['obstruction-cleared','Clear Route 12 Snorlax'],
 'kanto-route8-tea':['delivery-completed','Give Tea to Saffron guard'],
 'kanto-seafoam-cross':['sequence-completed','Reach Seafoam Cinnabar-side exit'],
 "mansion-main-stairs":['sequence-completed',"Climb the mansion entrance staircase"],
 "mansion-north-stairs":['sequence-completed',"Climb the northern staircase"],
 "mansion-west-drop":['sequence-completed',"Use the western balcony drop"],
 "mansion-basement-stairs":['sequence-completed',"Descend to the basement"],
 "victory-road-first-ladder":['sequence-completed',"Clear the first boulder switch"],
 "victory-road-second-ladder":['sequence-completed',"Clear the southern switch on 2F"],
 "victory-road-boulder-drop":['sequence-completed',"Open the 3F barrier and drop the boulder"],
 "victory-road-return-ladder":['sequence-completed',"Clear the lower switch and climb back up"],
 "victory-road-final-ladder":['sequence-completed',"Descend the final ladder"],
 'kanto-victory-road-cross':['sequence-completed','Reach Victory Road north exit'],
 'tower-ghost':['obstruction-cleared','Resolve Pokémon Tower Marowak ghost'],
 'acuity-barry':['dialogue-completed','Complete post-Snowpoint Barry interaction at Lake Acuity'],
 'granite-letter':['delivery-completed','Deliver Devon letter to Steven'],
 'slateport-goods':['delivery-completed','Deliver goods to Captain Stern'],
 'origin-wallace':['dialogue-completed','Speak with Wallace about Sky Pillar'],
 'sootopolis-resolution':['scene-completed','Resolve Sootopolis legendary confrontation'],
 'radio-disguise':['disguise-obtained','Obtain Rocket disguise during takeover'],
 'opelucid-dialogue':['dialogue-completed','Complete Drayden house story dialogue'],
 'canalave-library-meeting':['scene-completed','Attend Canalave library story meeting'],
 'route-36-sudowoodo':['obstruction-cleared','Resolve Route 36 Sudowoodo obstruction'],
 'route16-snorlax-clearance':['obstruction-cleared','Resolve Route 16 Snorlax obstruction'],
 'fortree-gym-blocker':['obstruction-cleared','Resolve Fortree Gym approach obstruction'],
 'route6-clay-clearance':['obstruction-cleared','Resolve Chargestone entrance web'],
 'burned-tower-beasts':['scene-completed','Witness Burned Tower beasts scene'],
 "sky-pillar-exit-cave":['sequence-completed',"Follow the entrance cave to the island"],
 "sky-pillar-enter-tower":['sequence-completed',"Enter the tower after Wallace opens it"],
 "sky-pillar-up-1f":['sequence-completed',"Climb Sky Pillar 1F"],
 "sky-pillar-up-2f":['sequence-completed',"Reach the west staircase on 2F"],
 "sky-pillar-first-up-3f":['sequence-completed',"Climb from the main 3F corridor"],
 "sky-pillar-drop-4f":['sequence-completed',"Drop through the connecting cracked floor"],
 "sky-pillar-second-up-3f":['sequence-completed',"Climb the isolated staircase on 3F"],
 "sky-pillar-up-4f":['sequence-completed',"Climb the final staircase on 4F"],
 "sky-pillar-up-5f":['sequence-completed',"Reach the Sky Pillar rooftop"],
 'sky-pillar-rayquaza':['scene-completed','Complete Sky Pillar Rayquaza scene'],
 'celestial-bell':['scene-completed','Ring Celestial Tower summit bell'],
 'dragonspiral-n':['scene-completed','Witness Dragonspiral summit N scene'],
 'elm-egg-delivery':['delivery-completed','Deliver Mystery Egg to Elm'],
 'lighthouse-jasmine':['dialogue-completed','Speak with Jasmine about Ampharos'],
 'lighthouse-medicine-delivery':['delivery-completed','Deliver medicine to Jasmine'],
 'briney-transport':['transport-arranged','Arrange actual boat passage with Briney'],
 'oreburgh-mine-roark':['dialogue-completed','Complete Roark mine dialogue'],
 'sunyshore-lighthouse-volkner':['dialogue-completed','Complete Volkner lighthouse dialogue']
};
function guideActionOptions(route){
 return storyCandidates(route).filter(x=>x.classification==='unknown'&&(x.kind==='story-action'||x.kind==='battle'&&['distortion-cyrus','distortion-giratina'].includes(x.id))&&x.targets.length===0&&(starterGuideIds.has(x.id)&&!x.visitStage||Object.hasOwn(otherGuideActions,x.id))).map(x=>{
 const starter=starterGuideIds.has(x.id),[result,name]=starter?['starter-selected','Starter selected']:otherGuideActions[x.id];
 return {id:x.id,key:JSON.stringify([route.id,'guide-action',x.id]),scope:JSON.stringify(starter?['starter-selection-v1',route.id,x.id]:['guide-observation-v1',route.id,x.id,result,x.visitStage?.id||null]),name:name+' (walkthrough only)',note:x.firstVisitPuzzle||x.storyRouteDirections?guideStoryNote(x):x.note,result,visitStage:x.visitStage||null};
 });
}
function guideActionTiming(run,route,guide,now=Date.now()){
 if(!guide.visitStage)return {ready:true,from:run.startedAt};
 const visit=storyGuideVisit(run,route,now),s=guide.visitStage;
 const seen=visit.valid&&(run.storyGuideVisits||[]).find(x=>x.runId===run.id&&x.areaId===route.id&&x.stageId===s.id&&x.order===s.order);
 return seen&&visit.current.order>=s.order?{ready:true,from:seen.at}:{ready:false,from:null};
}
function guideActionTarget(route,key){
 const hits=guideActionOptions(route).filter(x=>x.key===key);return hits.length===1?hits[0]:null;
}
// Map-only aliases never mark a trainer defeated or alter story evidence.
const guideMapAliases=Object.freeze({
 "johto-tohjo-cross":["johto:tohjo-falls","johto-tohjo-east-exit","exits"],
 "victory-road-ascent":["unova:victory-road","unova-vr-ascent-reference","rooms"],
 "dragonspiral-entry-stair":["unova:dragonspiral-tower","dragonspiral-entry-stair","exits"],
 "dragonspiral-pillar-stair":["unova:dragonspiral-tower","dragonspiral-pillar-stair","exits"],
 "dragonspiral-jump-room":["unova:dragonspiral-tower","dragonspiral-jump-room","rooms"],
 "dragonspiral-ring-room":["unova:dragonspiral-tower","dragonspiral-ring-room","rooms"],
 "dragonspiral-summit-stair":["unova:dragonspiral-tower","dragonspiral-summit-stair","exits"],
 "relic-story-west-stair":["unova:relic-castle","relic-story-west-stair","exits"],
 "castle-main-entrance":["unova:n-s-castle","castle-main-entrance","exits"],
 "castle-main-stair-1":["unova:n-s-castle","castle-main-stair-1","exits"],
 "castle-main-stair-2":["unova:n-s-castle","castle-main-stair-2","exits"],
 "castle-main-stair-3":["unova:n-s-castle","castle-main-stair-3","exits"],
 "castle-throne-door":["unova:n-s-castle","castle-throne-door","exits"],
 "johto-radio-first-up-1":["johto:goldenrod-radio-tower","johto-radio-first-up-1","exits"],
 "johto-radio-first-up-2":["johto:goldenrod-radio-tower","johto-radio-first-up-2","exits"],
 "johto-radio-first-up-3":["johto:goldenrod-radio-tower","johto-radio-first-up-3","exits"],
 "johto-radio-first-up-4":["johto:goldenrod-radio-tower","johto-radio-first-up-4","exits"],
 "johto-tunnel-basement-stairs":["johto:goldenrod-tunnel","johto-tunnel-basement-stairs","exits"],
 "johto-tunnel-warehouse-door":["johto:goldenrod-tunnel","johto-tunnel-warehouse-door","exits"],
 "johto-radio-return-up-1":["johto:goldenrod-radio-tower","johto-radio-return-up-1","exits"],
 "johto-radio-return-up-2":["johto:goldenrod-radio-tower","johto-radio-return-up-2","exits"],
 "johto-radio-return-east":["johto:goldenrod-radio-tower","johto-radio-return-east","exits"],
 "johto-radio-east-up-5":["johto:goldenrod-radio-tower","johto-radio-east-up-5","exits"],
 "johto-ice-first-ladder":["johto:ice-path","johto-ice-first-ladder","exits"],
 "johto-ice-boulder-ladder":["johto:ice-path","johto-ice-boulder-ladder","exits"],
 "johto-ice-center-ladder":["johto:ice-path","johto-ice-center-ladder","exits"],
 "johto-ice-east-ladder":["johto:ice-path","johto-ice-east-ladder","exits"],
 "johto-ice-return-b1":["johto:ice-path","johto-ice-return-b1","exits"],
 "johto-ice-final-ladder":["johto:ice-path","johto-ice-final-ladder","exits"],
 "hoenn-vr-first-ladder":["hoenn:victory-road","hoenn-vr-first-ladder","exits"],
 "hoenn-vr-second-ladder":["hoenn:victory-road","hoenn-vr-second-ladder","exits"],
 "hoenn-vr-waterfall-room":["hoenn:victory-road","hoenn-vr-waterfall-room","rooms"],
 "hoenn-vr-final-ladder":["hoenn:victory-road","hoenn-vr-final-ladder","exits"],
 "sinnoh-vr-first-stairs":["sinnoh:victory-road","sinnoh-vr-first-stairs","exits"],
 "sinnoh-vr-boulder-stairs":["sinnoh:victory-road","sinnoh-vr-boulder-stairs","exits"],
 "sinnoh-vr-basement-room":["sinnoh:victory-road","sinnoh-vr-basement-room","rooms"],
 "sinnoh-vr-waterfall-stairs":["sinnoh:victory-road","sinnoh-vr-waterfall-stairs","exits"],

 "unova-vr-first-stair":["unova:victory-road","unova-vr-first-stair","exits"],
 "unova-vr-east-cave-stair":["unova:victory-road","unova-vr-east-cave-stair","exits"],
 "unova-vr-dwayne-stair":["unova:victory-road","unova-vr-dwayne-stair","exits"],
 "unova-vr-west-cave-stair":["unova:victory-road","unova-vr-west-cave-stair","exits"],
 "unova-vr-doctor-stair":["unova:victory-road","unova-vr-doctor-stair","exits"],
 "unova-vr-fifth-floor":["unova:victory-road","unova-vr-fifth-floor","exits"],
 "unova-vr-sixth-floor":["unova:victory-road","unova-vr-sixth-floor","exits"],
 "unova-vr-final-stair":["unova:victory-road","unova-vr-final-stair","exits"],

 "bell-tower-up-1f":["johto:bell-tower","bell-tower-up-1f","exits"],
 "bell-tower-up-2f":["johto:bell-tower","bell-tower-up-2f","exits"],
 "bell-tower-up-3f":["johto:bell-tower","bell-tower-up-3f","exits"],
 "bell-tower-up-4f":["johto:bell-tower","bell-tower-up-4f","exits"],
 "bell-tower-up-5f":["johto:bell-tower","bell-tower-up-5f","exits"],
 "bell-tower-up-6f":["johto:bell-tower","bell-tower-up-6f","exits"],
 "bell-tower-up-7f":["johto:bell-tower","bell-tower-up-7f","exits"],
 "bell-tower-8f-south-panel":["johto:bell-tower","bell-tower-8f-south-panel","exits"],
 "bell-tower-9f-west-panel":["johto:bell-tower","bell-tower-9f-west-panel","exits"],
 "bell-tower-8f-central-panel":["johto:bell-tower","bell-tower-8f-central-panel","exits"],
 "bell-tower-up-9f":["johto:bell-tower","bell-tower-up-9f","exits"],
 "bell-tower-up-10f":["johto:bell-tower","bell-tower-up-10f","exits"],
 "cold-storage-container-door":["unova:cold-storage","cold-storage-container-door","exits"],
 "dragonspiral-plasma-4f":["unova:dragonspiral-tower","plasma-4f-room","rooms"],
 "dragonspiral-plasma-6f":["unova:dragonspiral-tower","plasma-6f-room","rooms"],
 "relic-plasma-b1f":["unova:relic-castle","plasma-b1f-room","rooms"],
 "relic-plasma-b2f":["unova:relic-castle","plasma-b2f-room","rooms"],
 "relic-plasma-b3f":["unova:relic-castle","plasma-b3f-room","rooms"],
 "relic-plasma-b4f":["unova:relic-castle","plasma-b4f-room","rooms"],
 "sinnoh-coronet-summit":["sinnoh:mt-coronet","sinnoh-coronet-summit","rooms"],
 "sinnoh-distortion-puzzle":["sinnoh:distortion-world","sinnoh-distortion-puzzle","rooms"],
 "distortion-cyrus":["sinnoh:distortion-world","distortion-cyrus","rooms"],
 "distortion-giratina":["sinnoh:distortion-world","distortion-giratina","rooms"],
 "johto-rainbow-wing":["johto:goldenrod-radio-tower","johto-rainbow-wing","rooms"],
 "johto-rising-badge":["johto:dragon-s-den","johto-rising-badge","rooms"],
 "sinnoh-lake-intro":["sinnoh:lake-verity","sinnoh-lake-intro","rooms"],
 "hoenn-cable-car":["hoenn:route-112","interaction:hoenn:route-112:cable-car-attendant","npcs"],
 "warehouse-east-stairs":["sinnoh:galactic-warehouse","warehouse-east-stairs","exits"],
 "warehouse-up-b1f":["sinnoh:galactic-warehouse","warehouse-up-b1f","exits"],
 "warehouse-west-panel":["sinnoh:galactic-warehouse","warehouse-west-panel","exits"],
 "warehouse-next-panel":["sinnoh:galactic-warehouse","warehouse-next-panel","exits"],
 "warehouse-up-1f":["sinnoh:galactic-warehouse","warehouse-up-1f","exits"],
 "warehouse-2f-west-panel":["sinnoh:galactic-warehouse","warehouse-2f-west-panel","exits"],
 "warehouse-down-2f":["sinnoh:galactic-warehouse","warehouse-down-2f","exits"],
 "warehouse-down-to-key":["sinnoh:galactic-warehouse","warehouse-down-to-key","exits"],
 "hq-enter-2f":["sinnoh:team-galactic-hq","hq-enter-2f","exits"],
 "hq-meeting-panel":["sinnoh:team-galactic-hq","hq-meeting-panel","exits"],
 "hq-hall-west-panel":["sinnoh:team-galactic-hq","hq-hall-west-panel","exits"],
 "hq-rest-room-stairs":["sinnoh:team-galactic-hq","hq-rest-room-stairs","exits"],
 "hq-3f-west-panel":["sinnoh:team-galactic-hq","hq-3f-west-panel","exits"],
 "hq-cyrus-stairs":["sinnoh:team-galactic-hq","hq-cyrus-stairs","exits"],
 "hq-lab-panel":["sinnoh:team-galactic-hq","hq-lab-panel","exits"],
 "hq-control-room-door":["sinnoh:team-galactic-hq","hq-control-room-door","exits"],
 "sinnoh-hq-looker":["sinnoh:team-galactic-hq","interaction:sinnoh:team-galactic-hq:looker-hall","npcs"],
 "johto-kimono-sequence":["johto:ecruteak-city","npc:johto:ecruteak-city:kimono-girl-zuki","trainers"],
 "tower-ghost":["kanto:pokemon-tower","tower-ghost","exits"],
 "seafloor-enter-room1":["hoenn:seafloor-cavern","seafloor-enter-room1","exits"],
 "seafloor-rock-smash-room1":["hoenn:seafloor-cavern","seafloor-rock-smash-room1","exits"],
 "seafloor-strength-room2":["hoenn:seafloor-cavern","seafloor-strength-room2","exits"],
 "seafloor-current-room6":["hoenn:seafloor-cavern","seafloor-current-room6","exits"],
 "seafloor-north-room3":["hoenn:seafloor-cavern","seafloor-north-room3","exits"],
 "hoenn-seafloor-approach":["hoenn:seafloor-cavern","hoenn-seafloor-approach","exits"],

 "hoenn-pyre-aqua":["hoenn:mt-pyre","interaction:hoenn:mt-pyre:aqua-summit-approach","npcs"],
 "sinnoh-hq-saturn":["sinnoh:team-galactic-hq","interaction:sinnoh:team-galactic-hq:release-switch","npcs"],

 "route5-drawbridge-open":["unova:route-5","interaction:unova:route-5:elesa-drawbridge","npcs"],
 "cold-storage-plasma":["unova:cold-storage","interaction:unova:cold-storage:cheren-container","npcs"],
 "relic-castle-confrontation":["unova:relic-castle","interaction:unova:relic-castle:ghetsis-story-clue","npcs"],

 "sootopolis-resolution":["hoenn:sootopolis-city","interaction:hoenn:sootopolis-city:maxie-resolution","npcs"],
 "sinnoh-windworks-door":["sinnoh:valley-windworks","sinnoh-windworks-door","exits"],
 "sinnoh-marsh-incident":["sinnoh:pastoria-city","interaction:sinnoh:pastoria-city:marsh-incident-grunt","npcs"],
 "sinnoh-grunt-chase":["sinnoh:route-213","interaction:sinnoh:route-213:fleeing-grunt","npcs"],
 "sinnoh-canalave-barry":["sinnoh:canalave-city","interaction:sinnoh:canalave-city:barry-bridge","npcs"],
 "sinnoh-commander-pair":["sinnoh:spear-pillar","spear-commanders-scene","rooms"],
 "elm-starter":["johto:new-bark-town","interaction:johto:new-bark-town:elm-starter-machine","npcs"],

 "pallet-starter":["kanto:pallet-town","interaction:kanto:pallet-town:oak-starter-approach","npcs"],
 "sinnoh-starter":["sinnoh:route-201","interaction:sinnoh:route-201:rowan-starter-briefcase","npcs"],
 "hoenn-home-clock":["hoenn:littleroot-town","interaction:hoenn:littleroot-town:opening-wall-clock","npcs"],
 "hoenn-neighbor":["hoenn:littleroot-town","interaction:hoenn:littleroot-town:opening-rival-ball","npcs"],
 "burned-tower-beasts":["johto:burned-tower","interaction:johto:burned-tower:beasts-scene","npcs"],
 "hq-signal":["johto:team-rocket-hq","interaction:johto:team-rocket-hq:electrode-signal","npcs"],
 "hq-passwords":["johto:team-rocket-hq","interaction:johto:team-rocket-hq:password-grunts","npcs"],

 "hoenn-slateport-theft":["hoenn:slateport-city","interaction:hoenn:slateport-city:stern-submarine","npcs"],
 "hoenn-meteor-falls-scene":["hoenn:meteor-falls","interaction:hoenn:meteor-falls:cozmo-rescue","npcs"],
 "birch-starter":["hoenn:route-101","interaction:hoenn:route-101:birch-starter-bag","npcs"],

 "acuity-barry":["sinnoh:lake-acuity","interaction:sinnoh:lake-acuity:barry-lake-scene","npcs"],
 "sinnoh-hq-storage-key":["sinnoh:veilstone-city","interaction:sinnoh:veilstone-city:storage-key-grunt","npcs"],

 "fortree-gym-blocker":["hoenn:fortree-city","interaction:hoenn:fortree-city:kecleon-gym-blocker","npcs"],
 "hoenn-sootopolis-steven":["hoenn:sootopolis-city","interaction:hoenn:sootopolis-city:steven-origin","npcs"],
 "origin-wallace":["hoenn:cave-of-origin","interaction:hoenn:cave-of-origin:wallace-sky-pillar","npcs"],
 "sky-pillar-exit-cave":["hoenn:sky-pillar","sky-pillar-exit-cave","exits"],
 "sky-pillar-enter-tower":["hoenn:sky-pillar","sky-pillar-enter-tower","exits"],
 "sky-pillar-up-1f":["hoenn:sky-pillar","sky-pillar-up-1f","exits"],
 "sky-pillar-up-2f":["hoenn:sky-pillar","sky-pillar-up-2f","exits"],
 "sky-pillar-first-up-3f":["hoenn:sky-pillar","sky-pillar-first-up-3f","exits"],
 "sky-pillar-drop-4f":["hoenn:sky-pillar","sky-pillar-drop-4f","rooms"],
 "sky-pillar-second-up-3f":["hoenn:sky-pillar","sky-pillar-second-up-3f","exits"],
 "sky-pillar-up-4f":["hoenn:sky-pillar","sky-pillar-up-4f","exits"],
 "sky-pillar-up-5f":["hoenn:sky-pillar","sky-pillar-up-5f","exits"],
 "sky-pillar-rayquaza":["hoenn:sky-pillar","interaction:hoenn:sky-pillar:rayquaza-scene","npcs"],
 "sinnoh-psyduck-clear":["sinnoh:route-210","interaction:sinnoh:route-210:psyduck-roadblock","npcs"],

 "kanto-route12-snorlax":["kanto:route-12","interaction:kanto:route-12:snorlax-roadblock","npcs"],
 "route16-snorlax-clearance":["kanto:route-16","interaction:kanto:route-16:snorlax-roadblock","npcs"],
 "kanto-route8-tea":["kanto:route-8","interaction:kanto:route-8:saffron-tea-guard","npcs"],
 "route-36-sudowoodo":["johto:route-36","interaction:johto:route-36:sudowoodo-roadblock","npcs"],
 "johto-rage-boss":["johto:lake-of-rage","interaction:johto:lake-of-rage:red-gyarados-story","npcs"],
 "sinnoh-barry-home":["sinnoh:twinleaf-town","interaction:sinnoh:twinleaf-town:barry-home","npcs"],
 "sinnoh-school-parcel":["sinnoh:jubilife-city","interaction:sinnoh:jubilife-city:barry-school-parcel","npcs"],
 "oreburgh-mine-roark":["sinnoh:oreburgh-mine","interaction:sinnoh:oreburgh-mine:roark-mine-dialogue","npcs"],
 "sinnoh-little-girl":["sinnoh:route-205","interaction:sinnoh:route-205:windworks-little-girl","npcs"],
 "sinnoh-eterna-statue":["sinnoh:eterna-city","interaction:sinnoh:eterna-city:barry-statue-scene","npcs"],
 'nuvema-bianca-house':["unova:nuvema-town","interaction:unova:nuvema-town:bianca-house-dialogue","npcs"],
 'nuvema-cheren-lab':["unova:nuvema-town","interaction:unova:nuvema-town:cheren-lab-dialogue","npcs"],
 'route1-bianca-check':["unova:route-1","interaction:unova:route-1:bianca-encounter-dialogue","npcs"],
 'wellspring-rescue':["unova:wellspring-cave","interaction:unova:wellspring-cave:cheren-rescue-dialogue","npcs"],
 'opelucid-dialogue':["unova:opelucid-city","interaction:unova:opelucid-city:drayden-before-gym","npcs"],
 'dragonspiral-n':["unova:dragonspiral-tower","interaction:unova:dragonspiral-tower:n-roof-dialogue","npcs"],
 'nacrene-basic-badge':['unova:nacrene-city','npc:unova:nacrene-city:gym-leader-lenora'],
 'castelia-insect-badge':['unova:castelia-city','npc:unova:castelia-city:gym-leader-burgh'],
 'nimbasa-bolt-badge':['unova:nimbasa-city','npc:unova:nimbasa-city:gym-leader-elesa'],
 'driftveil-quake-badge':['unova:driftveil-city','npc:unova:driftveil-city:gym-leader-clay'],
 'mistralton-jet-badge':['unova:mistralton-city','npc:unova:mistralton-city:gym-leader-skyla'],
 'icirrus-freeze-badge':['unova:icirrus-city','npc:unova:icirrus-city:leader-brycen'],
 'opelucid-legend-badge':['unova:opelucid-city','npc:unova:opelucid-city:gym-leader-conditional'],
 'johto-whitney-badge':['johto:goldenrod-city','npc:johto:goldenrod-city:gym-leader-whitney'],
 'nacrene-dark-stone':['unova:nacrene-city','interaction:unova:nacrene-city:lenora-story-stone','npcs'],
 'accumula-center':["unova:accumula-town","interaction:unova:accumula-town:juniper-center-intro","npcs"],
 'celestial-bell':["unova:celestial-tower","interaction:unova:celestial-tower:skyla-rooftop-bell","npcs"],
 'briney-transport':["hoenn:route-104","interaction:hoenn:route-104:briney-dewford-boat","npcs"],
 'hoenn-slateport-boat':["hoenn:dewford-town","interaction:hoenn:dewford-town:briney-slateport-boat","npcs"],
 'hoenn-shipyard':["hoenn:slateport-city","interaction:hoenn:slateport-city:shipyard-story-assistant","npcs"],
 'slateport-goods':["hoenn:slateport-city","interaction:hoenn:slateport-city:stern-museum-devon-goods","npcs"],
 'lighthouse-jasmine':["johto:glitter-lighthouse","interaction:johto:glitter-lighthouse:jasmine-amphy","npcs"],
 'lighthouse-medicine-delivery':["johto:glitter-lighthouse","interaction:johto:glitter-lighthouse:jasmine-amphy","npcs"],
 'johto-ice-kimono':['johto:ice-path','interaction:johto:ice-path:kimono-girl','npcs'],
 'rage-lance':['johto:lake-of-rage','interaction:johto:lake-of-rage:lance-to-mahogany','npcs'],
 'canalave-library-meeting':["sinnoh:canalave-city","interaction:sinnoh:canalave-city:rowan","npcs"],
 'hoenn-lilycove-center':["hoenn:lilycove-city","map-service:bpee:13_6:object0","npcs"],
 'hoenn-pacifidlog-center':["hoenn:pacifidlog-town","map-service:bpee:7_0:object0","npcs"],
 'dragon-den-trial':["johto:dragon-s-den","dratini","items"],
 // Delivering the original Mystery Egg to Elm is not the later Togepi/Everstone reward.
 'elm-egg-delivery':["johto:new-bark-town","interaction:johto:new-bark-town:elm","npcs"],
 // Kurt's story dialogue precedes the Fast Ball reward after the rescue.
 'azalea-kurt':["johto:azalea-town","interaction:johto:azalea-town:kurt","npcs"],
 'granite-letter':["hoenn:granite-cave","steel-wing","items"],
 'sinnoh-rowan-return':["sinnoh:sandgem-town","rowan-dex","items"],
 'cherrygrove-tour':["johto:cherrygrove-city","shoes","items"],
 'sinnoh-hq-cyrus':["sinnoh:team-galactic-hq","master-ball","items"],
 "silph-card-panel-out":["kanto:silph-co","silph-card-panel-out","exits"],
 "silph-card-panel-back":["kanto:silph-co","silph-card-panel-back","exits"],
 "silph-card-exit-panel":["kanto:silph-co","silph-card-exit-panel","exits"],
 "silph-card-return-panel":["kanto:silph-co","silph-card-return-panel","exits"],
 "silph-rival-panel":["kanto:silph-co","silph-rival-panel","exits"],
 "silph-boardroom-panel":["kanto:silph-co","silph-boardroom-panel","exits"],
 "magma-hideout-first-door":["hoenn:magma-hideout","magma-hideout-first-door","exits"],
 "magma-hideout-second-door":["hoenn:magma-hideout","magma-hideout-second-door","exits"],
 "magma-hideout-maxie-door":["hoenn:magma-hideout","magma-hideout-maxie-door","exits"],
 'hoenn-magma-approach':["hoenn:magma-hideout","npc:hoenn:magma-hideout:maxie-18","trainers"],
 "aqua-hideout-down-1f":["hoenn:aqua-hideout","aqua-hideout-down-1f","exits"],
 "aqua-hideout-left-panel":["hoenn:aqua-hideout","aqua-hideout-left-panel","exits"],
 "aqua-hideout-southeast-panel":["hoenn:aqua-hideout","aqua-hideout-southeast-panel","exits"],
 "aqua-hideout-down-central":["hoenn:aqua-hideout","aqua-hideout-down-central","exits"],
 "aqua-hideout-northeast-panel":["hoenn:aqua-hideout","aqua-hideout-northeast-panel","exits"],
 "aqua-hideout-up-west":["hoenn:aqua-hideout","aqua-hideout-up-west","exits"],
 "aqua-hideout-down-west":["hoenn:aqua-hideout","aqua-hideout-down-west","exits"],
 "aqua-hideout-dock-panel":["hoenn:aqua-hideout","aqua-hideout-dock-panel","exits"],
 'hoenn-aqua-approach':["hoenn:aqua-hideout","npc:hoenn:aqua-hideout:aqua-admin-matt-9","trainers"],
 'johto-basement-key':["johto:goldenrod-radio-tower","npc:johto:goldenrod-radio-tower:executive-petrel-area","trainers"],
 'hoenn-route110-rival':['hoenn:route-110','itemfinder','items'],
 'hoenn-petalburg-father':["hoenn:petalburg-city","npc:hoenn:petalburg-city:gym-leader-norman","trainers"],
 'kanto-forest-north':["kanto:viridian-forest","kanto-forest-north","exits"],
 'kanto-rock-tunnel-cross':["kanto:rock-tunnel","kanto-rock-tunnel-cross","exits"],
 'kanto-seafoam-cross':["kanto:seafoam-islands","kanto-seafoam-cross","exits"],
 "mansion-main-stairs":["kanto:pokemon-mansion","mansion-main-stairs","exits"],
 "mansion-north-stairs":["kanto:pokemon-mansion","mansion-north-stairs","exits"],
 "mansion-west-drop":["kanto:pokemon-mansion","mansion-west-drop","rooms"],
 "mansion-basement-stairs":["kanto:pokemon-mansion","mansion-basement-stairs","exits"],
 "victory-road-first-ladder":["kanto:victory-road","victory-road-first-ladder","exits"],
 "victory-road-second-ladder":["kanto:victory-road","victory-road-second-ladder","exits"],
 "victory-road-boulder-drop":["kanto:victory-road","victory-road-boulder-drop","rooms"],
 "victory-road-return-ladder":["kanto:victory-road","victory-road-return-ladder","exits"],
 "victory-road-final-ladder":["kanto:victory-road","victory-road-final-ladder","exits"],
 'kanto-victory-road-cross':["kanto:victory-road","kanto-victory-road-cross","exits"],
 'hoenn-fiery-cross':["hoenn:fiery-path","hoenn-fiery-cross","exits"],
 'hoenn-victory-cross':["hoenn:victory-road","hoenn-victory-cross","exits"],
 'sinnoh-ravaged-cross':["sinnoh:ravaged-path","sinnoh-ravaged-cross","exits"],
 'sinnoh-forest-cross':["sinnoh:eterna-forest","sinnoh-forest-cross","exits"],
 'sinnoh-north-coronet-cross':["sinnoh:mt-coronet","sinnoh-north-coronet-cross","exits"],
 'sinnoh-victory-cross':["sinnoh:victory-road","sinnoh-victory-cross","exits"]
});
// A completed checkpoint is only a reference origin within the current
// visit. A later return, another area, a tie or an inconsistent visit can
// invalidate that origin without erasing completion credit. Do not silently
// fall back to an older objective or to the initial entrance on revisits.
function guideMapProgressContext(run,route,history,completedKeys,now=Date.now()){
 const validTime=x=>Number.isSafeInteger(x?.at)&&x.at>=run.startedAt&&x.at<=now;
 const events=Array.isArray(history)?history.filter(x=>x?.runId===run.id&&validTime(x)):[];
 const visits=Array.isArray(run.storyGuideVisits)?run.storyGuideVisits.filter(x=>x?.runId===run.id&&validTime(x)&&x.confirmed===true):[];
 const visit=storyGuideVisit(run,route,now);
 const hasPrior=completedKeys.size>0||events.some(x=>x.areaId===route.id)||visits.some(x=>x.areaId===route.id)||!visit.valid;
 const latest=events.reduce((t,x)=>Math.max(t,x.at),0),last=events.filter(x=>x.at===latest);
 const boundary=visits.reduce((t,x)=>Math.max(t,x.at),-1);
 const prior=visit.valid&&last.length===1&&last[0].areaId===route.id&&completedKeys.has(last[0].objective)&&latest>boundary?[last[0].objective]:[];
 return {prior,hasPrior};
}
// The Striaton badge is deliberately stored as a manual visit, not as
// a trainer victory. Only that exact most recent badge observation may
// supply the original Gym location for the next Fennel Cut instruction.
function guideStriatonGymMapPrior(run,route,goal,history,now=Date.now()){
 if(route?.id!=='unova:striaton-city'||route.region!=='Unova'||goal!==JSON.stringify([route.id,'items','fennel-cut'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return null;
 const visit=storyGuideVisit(run,route,now);if(!visit.valid||visit.current.id!=='after-gym'||visit.current.order!==1)return null;
 const records=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),latestVisit=records.filter(x=>x.at===Math.max(...records.map(x=>x.at))),badge=latestVisit[0];
 if(latestVisit.length!==1||badge.areaId!==route.id||badge.stageId!=='after-gym'||badge.order!==1||badge.confirmed!==true||badge.evidence!=='Player confirmed the gym badge in the area walkthrough.'||badge.at!==visit.at)return null;
 const key=JSON.stringify([route.id,'trainers','npc:unova:striaton-cheren']),events=history.filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===key),m=hits[0];
 if(hits.length!==1||events.some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>=badge.at)||events.filter(x=>x.at===Math.max(...events.map(x=>x.at))).length!==1||m.at!==Math.max(...events.map(x=>x.at))||m.areaId!==route.id||m.kind!=='trainer-victory'||m.source!=='manual-reviewed-observation'||!label(m.evidence))return null;
 return guideMapObjectiveKey(route,null,'after-gym');
}
 // A confirmed Balance Badge visit normally clears prior-room context.
 // Only the exact latest manually confirmed Facade reward, following
 // Norman's own victory, can retain the original Gym departure for Surf.
 // A confirmed Veilstone badge revisit must not erase the last observed
 // Gym victory when the next step is Rowan's assistant's warehouse scene.
 // The last actual Strength receipt permits a reference to the Canalave
 // dock and Gym entrance. It is not evidence of sailing or a player tile.
 function guideSinnohLateVeilstoneReference(run,route,goal,history,now=Date.now()){
  if(route?.id!=='sinnoh:veilstone-city'||route.region!=='Sinnoh'||goal!==JSON.stringify([route.id,'exits','handoff:sinnoh:route-214'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return false;
  const key=JSON.stringify(['sinnoh:sandgem-town','guide-action','sinnoh-rowan-return']),scope=JSON.stringify(['guide-observation-v1','sinnoh:sandgem-town','sinnoh-rowan-return','dialogue-completed',null]),marks=history.filter(x=>x?.runId===run.id),hits=marks.filter(x=>x.objective===key),m=hits[0],last=Math.max(...marks.map(x=>x.at));
  return hits.length===1&&marks.every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&marks.filter(x=>x.at===last).length===1&&m.at===last&&m.areaId==='sinnoh:sandgem-town'&&m.kind==='story-action'&&m.scope===scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence);
 }
 function guideSinnohRowanReturnReference(run,route,goal,history,now=Date.now()){
  if(route?.id!=='sinnoh:sandgem-town'||route.region!=='Sinnoh'||goal!==JSON.stringify([route.id,'items','rowan-dex'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return false;
  const key=JSON.stringify(['sinnoh:distortion-world','guide-action','distortion-giratina']),scope=JSON.stringify(['guide-observation-v1','sinnoh:distortion-world','distortion-giratina','guide-battle-won',null]),marks=history.filter(x=>x?.runId===run.id),hits=marks.filter(x=>x.objective===key),m=hits[0],last=Math.max(...marks.map(x=>x.at));
  return hits.length===1&&marks.every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&marks.filter(x=>x.at===last).length===1&&m.at===last&&m.areaId==='sinnoh:distortion-world'&&m.kind==='story-action'&&m.scope===scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence);
 }
 function guideSinnohIronReturnReference(run,route,goal,history,now=Date.now()){
  if(route?.id!=='sinnoh:canalave-city'||route.region!=='Sinnoh'||goal!==JSON.stringify([route.id,'trainers','npc:sinnoh:canalave-city:gym-leader-byron'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return false;
  const key=JSON.stringify(['sinnoh:iron-island','items','riley-hm-strength']),marks=history.filter(x=>x?.runId===run.id),hits=marks.filter(x=>x.objective===key),m=hits[0],last=Math.max(...marks.map(x=>x.at));
  return hits.length===1&&marks.every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&marks.filter(x=>x.at===last).length===1&&m.at===last&&m.areaId==='sinnoh:iron-island'&&m.kind==='item-collected'&&m.source==='manual-reviewed-observation'&&!!label(m.evidence);
 }
 function guideSinnohMayleneMapPrior(run,route,goal,history,now=Date.now()){
  if(route?.id!=='sinnoh:veilstone-city'||route.region!=='Sinnoh'||goal!==JSON.stringify([route.id,'rooms','veilstone-dex-grunts-scene'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return null;
  const visit=storyGuideVisit(run,route,now);if(!visit.valid||visit.current.id!=='after-veilstone-gym'||visit.current.order!==1)return null;
  const records=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),latest=records.filter(x=>x.at===Math.max(...records.map(x=>x.at))),badge=latest[0];
  if(latest.length!==1||badge.areaId!==route.id||badge.stageId!=='after-veilstone-gym'||badge.order!==1||badge.confirmed!==true||badge.at!==visit.at)return null;
  const key=JSON.stringify([route.id,'trainers','npc:sinnoh:veilstone-city:gym-leader-maylene']),marks=history.filter(x=>x?.runId===run.id),hits=marks.filter(x=>x.objective===key),m=hits[0];
  if(hits.length!==1||marks.some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>=badge.at)||marks.filter(x=>x.at===Math.max(...marks.map(x=>x.at))).length!==1||m.at!==Math.max(...marks.map(x=>x.at))||m.areaId!==route.id||m.kind!=='trainer-victory'||m.source!=='manual-reviewed-observation'||!label(m.evidence))return null;
  return guideMapObjectiveKey(route,key);
 }
 function guideHoennNormanMapPrior(run,route,goal,history,now=Date.now()){
  if(route?.id!=='hoenn:petalburg-city'||route.region!=='Hoenn'||goal!==JSON.stringify([route.id,'items','wally-surf'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return null;
  const visit=storyGuideVisit(run,route,now);if(!visit.valid||visit.current.id!=='after-norman'||visit.current.order!==1)return null;
  const visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),latest=visits.filter(x=>x.at===Math.max(...visits.map(x=>x.at))),badge=latest[0];
  if(latest.length!==1||badge.areaId!==route.id||badge.stageId!=='after-norman'||badge.order!==1||badge.confirmed!==true||badge.at!==visit.at)return null;
  const marks=history.filter(x=>x?.runId===run.id),battleKey=JSON.stringify([route.id,'trainers','npc:hoenn:petalburg-city:gym-leader-norman']),rewardKey=JSON.stringify([route.id,'items','norman-facade']),battle=marks.filter(x=>x.objective===battleKey),reward=marks.filter(x=>x.objective===rewardKey),b=battle[0],r=reward[0];
  if(battle.length!==1||reward.length!==1||marks.some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>=badge.at)||marks.filter(x=>x.at===Math.max(...marks.map(x=>x.at))).length!==1||r.at!==Math.max(...marks.map(x=>x.at))||b.at>=r.at||b.areaId!==route.id||r.areaId!==route.id||b.kind!=='trainer-victory'||r.kind!=='item-collected'||b.source!=='manual-reviewed-observation'||r.source!=='manual-reviewed-observation'||!label(b.evidence)||!label(r.evidence))return null;
  return guideMapObjectiveKey(route,rewardKey);
 }
 // The expressly confirmed return after the Space Center scene supplies
 // only its original door reference. Older or ambiguous history is not a
 // position signal; never reset the player's prior story progress.
 function guideHoennSpaceReturnArrival(run,route,goal,history,now=Date.now()){
  if(route?.id!=='hoenn:mossdeep-city'||route.region!=='Hoenn'||goal!==JSON.stringify([route.id,'items','dive'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return false;
  const visit=storyGuideVisit(run,route,now);if(!visit.valid||visit.current.id!=='after-space-center'||visit.current.order!==1)return false;
  const visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),latest=visits.filter(x=>x.at===Math.max(...visits.map(x=>x.at))),ret=latest[0];
  if(latest.length!==1||ret.areaId!==route.id||ret.stageId!=='after-space-center'||ret.order!==1||ret.confirmed!==true||ret.at!==visit.at)return false;
  const marks=history.filter(x=>x?.runId===run.id),key=JSON.stringify(['hoenn:mossdeep-space-center','guide-action','hoenn-space-center']),hits=marks.filter(x=>x.objective===key),m=hits[0];
  return hits.length===1&&marks.every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<ret.at)&&marks.filter(x=>x.at===Math.max(...marks.map(x=>x.at))).length===1&&m.at===Math.max(...marks.map(x=>x.at))&&m.areaId==='hoenn:mossdeep-space-center'&&m.kind==='story-action'&&m.source==='manual-reviewed-observation'&&!!label(m.evidence);
 }
 // The manual Twinleaf after-Rowan return supplies only an original
 // north-entrance reference; no actual tile or movement is inferred.
 function guideSinnohParcelReturnArrival(run,route,goal,history,now=Date.now()){
  if(route?.id!=='sinnoh:twinleaf-town'||route.region!=='Sinnoh'||goal!==JSON.stringify([route.id,'rooms','sinnoh-parcel'])||!Array.isArray(history)||!supportsUnovaGuideHandoffs(run))return false;
  const visit=storyGuideVisit(run,route,now);if(!visit.valid||visit.current.id!=='after-rowan'||visit.current.order!==1)return false;
  const visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),latest=visits.filter(x=>x.at===Math.max(...visits.map(x=>x.at))),ret=latest[0];
  if(latest.length!==1||ret.areaId!==route.id||ret.stageId!=='after-rowan'||ret.order!==1||ret.confirmed!==true||ret.at!==visit.at)return false;
  const marks=history.filter(x=>x?.runId===run.id),key=JSON.stringify(['sinnoh:sandgem-town','items','rowan-dex']),hits=marks.filter(x=>x.objective===key),m=hits[0];
  return hits.length===1&&marks.every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<ret.at)&&marks.filter(x=>x.at===Math.max(...marks.map(x=>x.at))).length===1&&m.at===Math.max(...marks.map(x=>x.at))&&m.areaId==='sinnoh:sandgem-town'&&m.kind==='item-collected'&&m.source==='manual-reviewed-observation'&&!!label(m.evidence);
 }
// Exact existing mandatory encounter/reward keys mapped to scene-only rooms.
const mandatoryRoomMap=Object.freeze({"sinnoh:jubilife-city|items|coupon-1":{"region":"Sinnoh","name":"Coupon 1","room":"jubilife-coupon-1","itemKind":"gift"},"sinnoh:jubilife-city|items|coupon-2":{"region":"Sinnoh","name":"Coupon 2","room":"jubilife-coupon-2","itemKind":"gift"},"sinnoh:jubilife-city|items|coupon-3":{"region":"Sinnoh","name":"Coupon 3","room":"jubilife-coupon-3","itemKind":"gift"},"sinnoh:jubilife-city|items|president-poketch":{"region":"Sinnoh","name":"Pokétch","room":"jubilife-poketch-president","itemKind":"gift"},"sinnoh:pokemon-league|trainers|npc:sinnoh:pokemon-league:rival-barry":{"region":"Sinnoh","name":"Rival Barry","room":"league-barry-scene"},"sinnoh:spear-pillar|trainers|npc:sinnoh:spear-pillar:galactic-grunt-1":{"region":"Sinnoh","name":"Galactic Grunt 1","room":"spear-grunts-scene"},"sinnoh:spear-pillar|trainers|npc:sinnoh:spear-pillar:galactic-grunt-2":{"region":"Sinnoh","name":"Galactic Grunt 2","room":"spear-grunts-scene"},"sinnoh:spear-pillar|trainers|npc:sinnoh:spear-pillar:commander-mars":{"region":"Sinnoh","name":"Commander Mars","room":"spear-commanders-scene"},"sinnoh:spear-pillar|trainers|npc:sinnoh:spear-pillar:commander-jupiter":{"region":"Sinnoh","name":"Commander Jupiter","room":"spear-commanders-scene"},"sinnoh:veilstone-city|trainers|npc:sinnoh:veilstone-city:galactic-grunt-1":{"region":"Sinnoh","name":"Team Galactic Grunt","room":"veilstone-dex-grunts-scene"},"sinnoh:veilstone-city|trainers|npc:sinnoh:veilstone-city:galactic-grunt-2":{"region":"Sinnoh","name":"Team Galactic Grunt","room":"veilstone-dex-grunts-scene"},"kanto:rocket-game-corner|items|silph-scope-18":{"region":"Kanto","name":"Silph Scope","room":"hideout-scope","itemKind":"reward"},"sinnoh:floaroma-meadow|items|works-key":{"region":"Sinnoh","name":"Works Key","room":"meadow-works-key","itemKind":"reward"},"sinnoh:floaroma-meadow|trainers|npc:sinnoh:floaroma-meadow:galactic-grunt-a":{"region":"Sinnoh","name":"Galactic Grunt A","room":"meadow-grunt-first"},"sinnoh:floaroma-meadow|trainers|npc:sinnoh:floaroma-meadow:galactic-grunt-b":{"region":"Sinnoh","name":"Galactic Grunt B","room":"meadow-grunt-second"},"johto:ecruteak-city|trainers|npc:johto:ecruteak-city:rocket-grunt":{"region":"Johto","name":"Rocket Grunt","room":"ecruteak-rocket-scene"},"hoenn:slateport-city|trainers|npc:hoenn:slateport-city:grunt-1":{"region":"Hoenn","name":"Team Aqua Grunt","room":"slateport-aqua-first"},"hoenn:slateport-city|trainers|npc:hoenn:slateport-city:grunt-2":{"region":"Hoenn","name":"Team Aqua Grunt","room":"slateport-aqua-second"},"hoenn:seafloor-cavern|trainers|npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room":{"region":"Hoenn","name":"Aqua Admin Archie","room":"seafloor-archie-scene"},"hoenn:route-119|trainers|npc:hoenn:route-119:rival-brendan-may":{"region":"Hoenn","name":"Rival Brendan / May","room":"route119-rival-scene"},"kanto:pokemon-tower|trainers|npc:kanto:pokemon-tower:rival-gary-area":{"region":"Kanto","name":"Rival Gary","room":"tower-gary-scene"},"kanto:rocket-game-corner|items|lift-key-14":{"region":"Kanto","name":"Lift Key","room":"hideout-lift-key-scene","itemKind":"reward"},"hoenn:rustboro-city|items|stone-letter":{"region":"Hoenn","name":"Letter","room":"devon-stone-rewards","itemKind":"gift"},"hoenn:rustboro-city|items|stone-pokenav":{"region":"Hoenn","name":"PokeNav","room":"devon-stone-rewards","itemKind":"gift"},"hoenn:route-119|items|fly":{"region":"Hoenn","name":"HM - Fly","room":"route119-fly-reward","itemKind":"gift"},"hoenn:lavaridge-town|items|go-goggles":{"region":"Hoenn","name":"Go-Goggles","room":"lavaridge-go-goggles","itemKind":"reward"},"hoenn:sootopolis-city|items|waterfall":{"region":"Hoenn","name":"HM - Waterfall","room":"wallace-waterfall","itemKind":"reward"},"hoenn:mt-chimney|items|meteorite":{"region":"Hoenn","name":"Meteorite","room":"chimney-meteorite","itemKind":"reward"},"hoenn:mt-chimney|trainers|npc:hoenn:mt-chimney:team-magma-grunt-a":{"region":"Hoenn","name":"Team Magma Grunt A","room":"chimney-grunts-scene"},"hoenn:mt-chimney|trainers|npc:hoenn:mt-chimney:team-magma-grunt-b":{"region":"Hoenn","name":"Team Magma Grunt B","room":"chimney-grunts-scene"},"johto:team-rocket-hq|trainers|npc:johto:team-rocket-hq:b1f-executive-ariana":{"region":"Johto","name":"Executive Ariana","room":"hq-ariana-scene"}});
function guideMapObjectiveKey(route,key,visit=null){
 if(!route?.id)return null;
 const scoped=(kind,id)=>Array.isArray(route[kind])&&route[kind].filter(x=>x.id===id).length===1?JSON.stringify([route.id,kind,id]):null;
 if(visit==='after-gym'&&route.id==='unova:striaton-city'&&key===null)return scoped('trainers','npc:unova:striaton-city:gym-leader-conditional');
 if(visit==='after-dreamyard'&&route.id==='unova:striaton-city'&&key===null)return scoped('items','fennel-cgear');
 if(typeof key!=='string'||key.length>500)return null;
 let row;try{row=JSON.parse(key)}catch{return null}
 if(!Array.isArray(row)||row.length!==3||row[0]!==route.id||JSON.stringify(row)!==key)return null;
 // The temporary Zekrom story capture is not a permanent catch or a
 // trainer victory. Only its original N interaction is a map reference.
 if(route.id==='unova:n-s-castle'&&route.region==='Unova'&&route.name==="N's Castle"&&row[1]==='story'&&row[2]==='n-castle-story-zekrom'&&route.trainers?.filter(t=>t.id==='npc:unova:n-s-castle:n'&&t.name==='N'&&!t.identityUnknown&&!t.stageUnresolved).length===1)return JSON.stringify([route.id,'npcs','interaction:unova:n-s-castle:n-zekrom-story']);
 const roomKey=row.join('|'),scene=Object.hasOwn(mandatoryRoomMap,roomKey)&&mandatoryRoomMap[roomKey];
 if(scene){
  const hits=Array.isArray(route[row[1]])?route[row[1]].filter(x=>x.id===row[2]):[];
  return scene.region===route.region&&hits.length===1&&hits[0].name===scene.name&&(!scene.itemKind||hits[0].kind===scene.itemKind)&&!hits[0].identityUnknown&&!hits[0].stageUnresolved?JSON.stringify([route.id,'rooms',scene.room]):null;
 }
 // Map-only link for this exact story reward; its existing collection key
 // and progression remain unchanged. No generic conversion of rewards.
 if(route.id==='hoenn:mt-pyre'&&route.region==='Hoenn'&&row[1]==='items'&&row[2]==='summit-magma-emblem-3'&&route.items?.filter(x=>x.id===row[2]).length===1&&route.items.some(x=>x.id===row[2]&&x.name==='Magma Emblem'&&x.kind==='reward'))return JSON.stringify([route.id,'npcs','interaction:hoenn:mt-pyre:summit-elder']);
 if(route.id==='kanto:route-25'&&route.region==='Kanto'&&row[1]==='items'&&row[2]==='ss-ticket'&&route.items?.filter(x=>x.id===row[2]).length===1&&route.items.some(x=>x.id===row[2]&&x.name==='S.S. Ticket'&&x.kind==='reward'))return JSON.stringify([route.id,'rooms','bill-ticket']);
 if(route.id==='sinnoh:twinleaf-town'&&route.region==='Sinnoh'&&row[1]==='items'&&row[2]==='parcel'&&route.items?.filter(x=>x.id===row[2]).length===1&&route.items.some(x=>x.id===row[2]&&x.name==='Parcel'&&x.kind==='gift'))return JSON.stringify([route.id,'rooms','sinnoh-parcel']);
 if(['items','trainers'].includes(row[1]))return scoped(row[1],row[2]);
 const alias=row[1]==='guide-action'&&Object.hasOwn(guideMapAliases,row[2])&&guideMapAliases[row[2]];
 if(!alias||alias[0]!==route.id||!guideActionTarget(route,key))return null;
 if(row[2]==='johto-tohjo-cross'&&(route.region!=='Johto'||route.name!=='Tohjo Falls'||route.source?.url!=='https://pokemmo.shoutwiki.com/wiki/Tohjo_Falls'||route.connections?.filter(c=>c.name==='Route 27').length!==1||!route.connections.some(c=>c.name==='Route 27'&&c.direction==='cave entrances'&&c.requires===null)))return null;
 const kind=alias[2]||'trainers';
 // Some exact source NPC roles live in the authenticated map registry, not
 // the route's completion checklist. The map must independently resolve
 // a unique canonical NPC and marker before opening its floor.
 return ['npcs','exits','rooms'].includes(kind)?JSON.stringify([route.id,kind,alias[1]]):scoped(kind,alias[1]);
}
// A live League attempt exposes its actual next opponent with a map-only
// target. Starting/restarting the attempt never selects a trainer or marks
// a win, and a stale opponent cannot override the step's exact key.
// Exact story-selected advisory door cues; never turn an unknown or gated
// connection into an unconditional travel/arrival record.
const guideAdvisoryDoorRules=Object.freeze([
 {"sourceId":"sinnoh:valor-lakefront","destId":"sinnoh:route-222","fromName":"Valor Lakefront","toName":"Route 222","region":"Sinnoh","edge":{"name":"Route 222","direction":"east","requires":null}},
 {"sourceId":"sinnoh:route-222","destId":"sinnoh:valor-lakefront","fromName":"Route 222","toName":"Valor Lakefront","region":"Sinnoh","edge":{"name":"Valor Lakefront","direction":"west","requires":null}},
 {"sourceId":"sinnoh:route-222","destId":"sinnoh:sunyshore-city","fromName":"Route 222","toName":"Sunyshore City","region":"Sinnoh","edge":{"name":"Sunyshore City","direction":"east","requires":null}},
 {"sourceId":"johto:route-46","destId":"johto:route-29","fromName":"Route 46","toName":"Route 29","region":"Johto","edge":{"name":"Route 29","direction":"south","requires":null},"reverse":{"name":"Route 46","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"johto:dragon-s-den","destId":"johto:blackthorn-city","fromName":"Dragon's Den","toName":"Blackthorn City","region":"Johto","edge":{"name":"Blackthorn City","direction":"entrance; after Clair battle","requires":null},"reverse":{"name":"Dragon's Den","direction":"behind gym; after Clair battle","requires":["Surf","Clair defeated"]},"missingNote":null},
 {"sourceId":"johto:ecruteak-city","destId":"johto:bellchime-trail","fromName":"Ecruteak City","toName":"Bellchime Trail","region":"Johto","edge":{"name":"Bellchime Trail","direction":"city approach","requires":null},"reverse":{"name":"Ecruteak City","direction":"city approach","requires":null},"missingNote":null},
 {"sourceId":"johto:bellchime-trail","destId":"johto:bell-tower","fromName":"Bellchime Trail","toName":"Bell Tower","region":"Johto","edge":{"name":"Bell Tower","direction":"tower approach","requires":null},"reverse":{"name":"Bellchime Trail","direction":"tower entrance","requires":null},"missingNote":null},
 {"sourceId":"johto:bellchime-trail","destId":"johto:ecruteak-city","fromName":"Bellchime Trail","toName":"Ecruteak City","region":"Johto","edge":{"name":"Ecruteak City","direction":"city approach","requires":null},"reverse":{"name":"Bellchime Trail","direction":"city approach","requires":null},"missingNote":null},
 {"sourceId":"johto:bell-tower","destId":"johto:bellchime-trail","fromName":"Bell Tower","toName":"Bellchime Trail","region":"Johto","edge":{"name":"Bellchime Trail","direction":"tower entrance","requires":null},"reverse":{"name":"Bell Tower","direction":"tower approach","requires":null},"missingNote":null},
 {"sourceId":"johto:goldenrod-radio-tower","destId":"johto:goldenrod-city","fromName":"Goldenrod Radio Tower","toName":"Goldenrod City","region":"Johto","edge":{"name":"Goldenrod City","direction":"entrance near Magnet Train","requires":null},"reverse":{"name":"Goldenrod Radio Tower","direction":"street approach","requires":null},"missingNote":null},
 {"sourceId":"johto:goldenrod-city","destId":"johto:goldenrod-tunnel","fromName":"Goldenrod City","toName":"Goldenrod Tunnel","region":"Johto","edge":{"name":"Goldenrod Tunnel","direction":"street approach","requires":null},"reverse":{"name":"Goldenrod City","direction":"two street entrances","requires":null},"missingNote":null},
 {"sourceId":"johto:goldenrod-tunnel","destId":"johto:goldenrod-city","fromName":"Goldenrod Tunnel","toName":"Goldenrod City","region":"Johto","edge":{"name":"Goldenrod City","direction":"two street entrances","requires":null},"reverse":{"name":"Goldenrod Tunnel","direction":"street approach","requires":null},"missingNote":null},
 {"sourceId":"johto:route-44","destId":"johto:ice-path","fromName":"Route 44","toName":"Ice Path","region":"Johto","edge":{"name":"Ice Path","direction":"east","requires":null},"reverse":{"name":"Route 44","direction":"entrance","requires":null},"missingNote":null},
 {"sourceId":"johto:ice-path","destId":"johto:blackthorn-city","fromName":"Ice Path","toName":"Blackthorn City","region":"Johto","edge":{"name":"Blackthorn City","direction":"exit","requires":null},"reverse":{"name":"Ice Path","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"johto:blackthorn-city","destId":"johto:dragon-s-den","fromName":"Blackthorn City","toName":"Dragon's Den","region":"Johto","edge":{"name":"Dragon's Den","direction":"behind gym; after Clair battle","requires":["Surf","Clair defeated"]},"reverse":{"name":"Blackthorn City","direction":"entrance; after Clair battle","requires":null},"missingNote":null},
 {"sourceId":"johto:team-rocket-hq","destId":"johto:mahogany-town","fromName":"Team Rocket HQ","toName":"Mahogany Town","region":"Johto","edge":{"name":"Mahogany Town","direction":"building entrance","requires":[]},"reverse":{"name":"Team Rocket HQ","direction":"shop stairs","requires":null},"missingNote":null},
 {"sourceId":"johto:mahogany-town","destId":"johto:route-43","fromName":"Mahogany Town","toName":"Route 43","region":"Johto","edge":{"name":"Route 43","direction":"north","requires":null},"reverse":{"name":"Mahogany Town","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"johto:route-43","destId":"johto:mahogany-town","fromName":"Route 43","toName":"Mahogany Town","region":"Johto","edge":{"name":"Mahogany Town","direction":"south","requires":null},"reverse":{"name":"Route 43","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"johto:mahogany-town","destId":"johto:team-rocket-hq","fromName":"Mahogany Town","toName":"Team Rocket HQ","region":"Johto","edge":{"name":"Team Rocket HQ","direction":"shop stairs","requires":null},"reverse":{"name":"Mahogany Town","direction":"building entrance","requires":[]},"missingNote":null},
 {"sourceId":"johto:route-38","destId":"johto:ecruteak-city","fromName":"Route 38","toName":"Ecruteak City","region":"Johto","edge":{"name":"Ecruteak City","direction":"east","requires":null},"reverse":{"name":"Route 38","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"johto:ecruteak-city","destId":"johto:route-42","fromName":"Ecruteak City","toName":"Route 42","region":"Johto","edge":{"name":"Route 42","direction":"east","requires":null},"reverse":{"name":"Ecruteak City","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"johto:olivine-city","destId":"johto:glitter-lighthouse","fromName":"Olivine City","toName":"Glitter Lighthouse","region":"Johto","edge":{"name":"Glitter Lighthouse","direction":"lighthouse entrance","requires":null},"reverse":{"name":"Olivine City","direction":"lighthouse entrance","requires":[]},"missingNote":null},
 {"sourceId":"johto:ecruteak-city","destId":"johto:route-38","fromName":"Ecruteak City","toName":"Route 38","region":"Johto","edge":{"name":"Route 38","direction":"west","requires":null},"reverse":{"name":"Ecruteak City","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"johto:goldenrod-city","destId":"johto:route-35","fromName":"Goldenrod City","toName":"Route 35","region":"Johto","edge":{"name":"Route 35","direction":"north","requires":null},"reverse":{"name":"Goldenrod City","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"johto:route-35","destId":"johto:national-park","fromName":"Route 35","toName":"National Park","region":"Johto","edge":{"name":"National Park","direction":"north","requires":null},"reverse":{"name":"Route 35","direction":"southern approach","requires":null},"missingNote":null},
 {"sourceId":"johto:national-park","destId":"johto:route-36","fromName":"National Park","toName":"Route 36","region":"Johto","edge":{"name":"Route 36","direction":"other gate","requires":null},"reverse":{"name":"National Park","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"johto:ilex-forest","destId":"johto:route-34","fromName":"Ilex Forest","toName":"Route 34","region":"Johto","edge":{"name":"Route 34","direction":"other end","requires":[]},"reverse":{"name":"Ilex Forest","direction":"south","requires":null},"missingNote":"through passage requires it"},
 {"sourceId":"johto:violet-city","destId":"johto:sprout-tower","fromName":"Violet City","toName":"Sprout Tower","region":"Johto","edge":{"name":"Sprout Tower","direction":"town entrance approach","requires":null},"reverse":{"name":"Violet City","direction":"entrance","requires":[]},"missingNote":"Sprout Tower"},
 {"sourceId":"johto:ecruteak-city","destId":"johto:burned-tower","fromName":"Ecruteak City","toName":"Burned Tower","region":"Johto","edge":{"name":"Burned Tower","direction":"NW entrance","requires":null},"reverse":null,"missingNote":null},
 {"sourceId":"johto:goldenrod-city","destId":"johto:goldenrod-radio-tower","fromName":"Goldenrod City","toName":"Goldenrod Radio Tower","region":"Johto","edge":{"name":"Goldenrod Radio Tower","direction":"street approach","requires":null},"reverse":{"name":"Goldenrod City","direction":"entrance near Magnet Train","requires":null},"missingNote":"Radio Tower"},
 {"sourceId":"hoenn:route-106","destId":"hoenn:granite-cave","fromName":"Route 106","toName":"Granite Cave","region":"Hoenn","edge":{"name":"Granite Cave","direction":"west","requires":null},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:sootopolis-city","destId":"hoenn:cave-of-origin","fromName":"Sootopolis City","toName":"Cave of Origin","region":"Hoenn","edge":{"name":"Cave of Origin","direction":"north","requires":null},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:cave-of-origin","destId":"hoenn:sootopolis-city","fromName":"Cave of Origin","toName":"Sootopolis City","region":"Hoenn","edge":{"name":"Sootopolis City","direction":"north","requires":null},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:lilycove-city","destId":"hoenn:aqua-hideout","fromName":"Lilycove City","toName":"Aqua Hideout","region":"Hoenn","edge":{"name":"Aqua Hideout","direction":"coastal approach","requires":["Surf","Slateport submarine theft witnessed"]},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:aqua-hideout","destId":"hoenn:lilycove-city","fromName":"Aqua Hideout","toName":"Lilycove City","region":"Hoenn","edge":{"name":"Lilycove City","direction":"harbor cave","requires":["Surf"]},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:dewford-town","destId":"hoenn:route-106","fromName":"Dewford Town","toName":"Route 106","region":"Hoenn","edge":{"name":"Route 106","direction":"north","requires":null},"reverse":{"name":"Dewford Town","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-106","destId":"hoenn:dewford-town","fromName":"Route 106","toName":"Dewford Town","region":"Hoenn","edge":{"name":"Dewford Town","direction":"south","requires":null},"reverse":{"name":"Route 106","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"hoenn:slateport-city","destId":"hoenn:route-109","fromName":"Slateport City","toName":"Route 109","region":"Hoenn","edge":{"name":"Route 109","direction":"south","requires":null},"reverse":{"name":"Slateport City","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:slateport-city","destId":"hoenn:route-110","fromName":"Slateport City","toName":"Route 110","region":"Hoenn","edge":{"name":"Route 110","direction":"north","requires":null},"reverse":{"name":"Slateport City","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-110","destId":"hoenn:slateport-city","fromName":"Route 110","toName":"Slateport City","region":"Hoenn","edge":{"name":"Slateport City","direction":"south","requires":null},"reverse":{"name":"Route 110","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-110","destId":"hoenn:mauville-city","fromName":"Route 110","toName":"Mauville City","region":"Hoenn","edge":{"name":"Mauville City","direction":"north","requires":null},"reverse":{"name":"Route 110","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"hoenn:mauville-city","destId":"hoenn:route-110","fromName":"Mauville City","toName":"Route 110","region":"Hoenn","edge":{"name":"Route 110","direction":"south","requires":null},"reverse":{"name":"Mauville City","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-114","destId":"hoenn:fallarbor-town","fromName":"Route 114","toName":"Fallarbor Town","region":"Hoenn","edge":{"name":"Fallarbor Town","direction":"east","requires":null},"reverse":{"name":"Route 114","direction":"west","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:route-115","destId":"hoenn:rustboro-city","fromName":"Route 115","toName":"Rustboro City","region":"Hoenn","edge":{"name":"Rustboro City","direction":"south","requires":null},"reverse":{"name":"Route 115","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:mauville-city","destId":"hoenn:route-117","fromName":"Mauville City","toName":"Route 117","region":"Hoenn","edge":{"name":"Route 117","direction":"west","requires":null},"reverse":{"name":"Mauville City","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-117","destId":"hoenn:mauville-city","fromName":"Route 117","toName":"Mauville City","region":"Hoenn","edge":{"name":"Mauville City","direction":"east","requires":null},"reverse":{"name":"Route 117","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-117","destId":"hoenn:verdanturf-town","fromName":"Route 117","toName":"Verdanturf Town","region":"Hoenn","edge":{"name":"Verdanturf Town","direction":"west","requires":null},"reverse":{"name":"Route 117","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:verdanturf-town","destId":"hoenn:route-117","fromName":"Verdanturf Town","toName":"Route 117","region":"Hoenn","edge":{"name":"Route 117","direction":"east","requires":null},"reverse":{"name":"Verdanturf Town","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-114","destId":"hoenn:meteor-falls","fromName":"Route 114","toName":"Meteor Falls","region":"Hoenn","edge":{"name":"Meteor Falls","direction":"west","requires":null},"reverse":{"name":"Route 114","direction":"cave entrance","requires":null},"missingNote":null},
 {"sourceId":"hoenn:meteor-falls","destId":"hoenn:route-115","fromName":"Meteor Falls","toName":"Route 115","region":"Hoenn","edge":{"name":"Route 115","direction":"cave exit","requires":null},"reverse":{"name":"Meteor Falls","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"hoenn:verdanturf-town","destId":"hoenn:rusturf-tunnel","fromName":"Verdanturf Town","toName":"Rusturf Tunnel","region":"Hoenn","edge":{"name":"Rusturf Tunnel","direction":"northwest cave entrance","requires":null},"reverse":{"name":"Verdanturf Town","direction":"Verdanturf side","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:route-112","destId":"hoenn:mt-chimney","fromName":"Route 112","toName":"Mt. Chimney","region":"Hoenn","edge":{"name":"Mt. Chimney","direction":"cable car station","requires":null},"reverse":{"name":"Route 112","direction":"cable car from base","requires":null},"missingNote":null},
 {"sourceId":"hoenn:mt-chimney","destId":"hoenn:jagged-pass","fromName":"Mt. Chimney","toName":"Jagged Pass","region":"Hoenn","edge":{"name":"Jagged Pass","direction":"south; descending trail","requires":["Mt. Chimney Maxie defeated"]},"reverse":{"name":"Mt. Chimney","direction":"north; uphill ledges","requires":["Acro Bike"]},"missingNote":null},
 {"sourceId":"hoenn:route-103","destId":"hoenn:route-110","fromName":"Route 103","toName":"Route 110","region":"Hoenn","edge":{"name":"Route 110","direction":"east","requires":["Surf"]},"reverse":{"name":"Route 103","direction":"west; eastern bank only","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:route-119","destId":"hoenn:fortree-city","fromName":"Route 119","toName":"Fortree City","region":"Hoenn","edge":{"name":"Fortree City","direction":"east","requires":null},"reverse":{"name":"Route 119","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:fortree-city","destId":"hoenn:route-119","fromName":"Fortree City","toName":"Route 119","region":"Hoenn","edge":{"name":"Route 119","direction":"west","requires":null},"reverse":{"name":"Fortree City","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:fortree-city","destId":"hoenn:route-120","fromName":"Fortree City","toName":"Route 120","region":"Hoenn","edge":{"name":"Route 120","direction":"east","requires":null},"reverse":{"name":"Fortree City","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-120","destId":"hoenn:fortree-city","fromName":"Route 120","toName":"Fortree City","region":"Hoenn","edge":{"name":"Fortree City","direction":"west","requires":null},"reverse":{"name":"Route 120","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-120","destId":"hoenn:route-121","fromName":"Route 120","toName":"Route 121","region":"Hoenn","edge":{"name":"Route 121","direction":"east","requires":null},"reverse":{"name":"Route 120","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-121","destId":"hoenn:route-120","fromName":"Route 121","toName":"Route 120","region":"Hoenn","edge":{"name":"Route 120","direction":"west","requires":null},"reverse":{"name":"Route 121","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-119","destId":"hoenn:weather-institute","fromName":"Route 119","toName":"Weather Institute","region":"Hoenn","edge":{"name":"Weather Institute","direction":"building entrance","requires":null},"reverse":{"name":"Route 119","direction":"entrance","requires":[]},"missingNote":null},
 {"sourceId":"hoenn:route-121","destId":"hoenn:lilycove-city","fromName":"Route 121","toName":"Lilycove City","region":"Hoenn","edge":{"name":"Lilycove City","direction":"east","requires":null},"reverse":{"name":"Route 121","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"hoenn:lilycove-city","destId":"hoenn:route-121","fromName":"Lilycove City","toName":"Route 121","region":"Hoenn","edge":{"name":"Route 121","direction":"west","requires":null},"reverse":{"name":"Lilycove City","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-121","destId":"hoenn:route-122","fromName":"Route 121","toName":"Route 122","region":"Hoenn","edge":{"name":"Route 122","direction":"south","requires":["Surf"]},"reverse":{"name":"Route 121","direction":"north","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-122","destId":"hoenn:route-121","fromName":"Route 122","toName":"Route 121","region":"Hoenn","edge":{"name":"Route 121","direction":"north","requires":["Surf"]},"reverse":{"name":"Route 122","direction":"south","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-122","destId":"hoenn:mt-pyre","fromName":"Route 122","toName":"Mt. Pyre","region":"Hoenn","edge":{"name":"Mt. Pyre","direction":"southern island entrance","requires":["Surf"]},"reverse":{"name":"Route 122","direction":"island approach","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:mt-pyre","destId":"hoenn:route-122","fromName":"Mt. Pyre","toName":"Route 122","region":"Hoenn","edge":{"name":"Route 122","direction":"island approach","requires":["Surf"]},"reverse":{"name":"Mt. Pyre","direction":"southern island entrance","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:jagged-pass","destId":"hoenn:magma-hideout","fromName":"Jagged Pass","toName":"Magma Hideout","region":"Hoenn","edge":{"name":"Magma Hideout","direction":"entrance on pass","requires":["Magma Emblem"]},"reverse":{"name":"Jagged Pass","direction":"hidden entrance","requires":null},"missingNote":null},
 {"sourceId":"hoenn:magma-hideout","destId":"hoenn:jagged-pass","fromName":"Magma Hideout","toName":"Jagged Pass","region":"Hoenn","edge":{"name":"Jagged Pass","direction":"hidden entrance","requires":null},"reverse":{"name":"Magma Hideout","direction":"entrance on pass","requires":["Magma Emblem"]},"missingNote":null},
 {"sourceId":"hoenn:lilycove-city","destId":"hoenn:route-124","fromName":"Lilycove City","toName":"Route 124","region":"Hoenn","edge":{"name":"Route 124","direction":"east","requires":["Surf","Lilycove Aqua Hideout cleared"]},"reverse":{"name":"Lilycove City","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-124","destId":"hoenn:lilycove-city","fromName":"Route 124","toName":"Lilycove City","region":"Hoenn","edge":{"name":"Lilycove City","direction":"west","requires":["Surf"]},"reverse":{"name":"Route 124","direction":"east","requires":["Surf","Lilycove Aqua Hideout cleared"]},"missingNote":null},
 {"sourceId":"hoenn:route-124","destId":"hoenn:mossdeep-city","fromName":"Route 124","toName":"Mossdeep City","region":"Hoenn","edge":{"name":"Mossdeep City","direction":"east","requires":["Surf"]},"reverse":{"name":"Route 124","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:mossdeep-city","destId":"hoenn:route-124","fromName":"Mossdeep City","toName":"Route 124","region":"Hoenn","edge":{"name":"Route 124","direction":"west","requires":["Surf"]},"reverse":{"name":"Mossdeep City","direction":"east","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:mossdeep-city","destId":"hoenn:route-127","fromName":"Mossdeep City","toName":"Route 127","region":"Hoenn","edge":{"name":"Route 127","direction":"south","requires":["Surf"]},"reverse":{"name":"Mossdeep City","direction":"north","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-127","destId":"hoenn:mossdeep-city","fromName":"Route 127","toName":"Mossdeep City","region":"Hoenn","edge":{"name":"Mossdeep City","direction":"north","requires":["Surf"]},"reverse":{"name":"Route 127","direction":"south","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-127","destId":"hoenn:route-128","fromName":"Route 127","toName":"Route 128","region":"Hoenn","edge":{"name":"Route 128","direction":"south","requires":["Surf"]},"reverse":{"name":"Route 127","direction":"north","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-128","destId":"hoenn:route-127","fromName":"Route 128","toName":"Route 127","region":"Hoenn","edge":{"name":"Route 127","direction":"north","requires":["Surf"]},"reverse":{"name":"Route 128","direction":"south","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-127","destId":"hoenn:route-126","fromName":"Route 127","toName":"Route 126","region":"Hoenn","edge":{"name":"Route 126","direction":"west","requires":["Surf"]},"reverse":{"name":"Route 127","direction":"east","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-126","destId":"hoenn:route-127","fromName":"Route 126","toName":"Route 127","region":"Hoenn","edge":{"name":"Route 127","direction":"east","requires":["Surf"]},"reverse":{"name":"Route 126","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-128","destId":"hoenn:route-129","fromName":"Route 128","toName":"Route 129","region":"Hoenn","edge":{"name":"Route 129","direction":"south","requires":["Surf"]},"reverse":{"name":"Route 128","direction":"north","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-129","destId":"hoenn:route-128","fromName":"Route 129","toName":"Route 128","region":"Hoenn","edge":{"name":"Route 128","direction":"north","requires":["Surf"]},"reverse":{"name":"Route 129","direction":"south","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-129","destId":"hoenn:route-130","fromName":"Route 129","toName":"Route 130","region":"Hoenn","edge":{"name":"Route 130","direction":"west","requires":["Surf"]},"reverse":{"name":"Route 129","direction":"east","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-130","destId":"hoenn:route-129","fromName":"Route 130","toName":"Route 129","region":"Hoenn","edge":{"name":"Route 129","direction":"east","requires":["Surf"]},"reverse":{"name":"Route 130","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-130","destId":"hoenn:route-131","fromName":"Route 130","toName":"Route 131","region":"Hoenn","edge":{"name":"Route 131","direction":"west","requires":["Surf"]},"reverse":{"name":"Route 130","direction":"east","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-131","destId":"hoenn:route-130","fromName":"Route 131","toName":"Route 130","region":"Hoenn","edge":{"name":"Route 130","direction":"east","requires":["Surf"]},"reverse":{"name":"Route 131","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-131","destId":"hoenn:pacifidlog-town","fromName":"Route 131","toName":"Pacifidlog Town","region":"Hoenn","edge":{"name":"Pacifidlog Town","direction":"west","requires":["Surf"]},"reverse":{"name":"Route 131","direction":"east","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:pacifidlog-town","destId":"hoenn:route-131","fromName":"Pacifidlog Town","toName":"Route 131","region":"Hoenn","edge":{"name":"Route 131","direction":"east","requires":["Surf"]},"reverse":{"name":"Pacifidlog Town","direction":"west","requires":["Surf"]},"missingNote":null},
 {"sourceId":"hoenn:route-128","destId":"hoenn:ever-grande-city","fromName":"Route 128","toName":"Ever Grande City","region":"Hoenn","edge":{"name":"Ever Grande City","direction":"east; ascent to southern Pokémon Center","requires":["Surf","Waterfall"]},"reverse":{"name":"Route 128","direction":"sea approach below waterfall","requires":["Surf","Waterfall"]},"missingNote":null},
 {"sourceId":"hoenn:ever-grande-city","destId":"hoenn:route-128","fromName":"Ever Grande City","toName":"Route 128","region":"Hoenn","edge":{"name":"Route 128","direction":"sea approach below waterfall","requires":["Surf","Waterfall"]},"reverse":{"name":"Ever Grande City","direction":"east; ascent to southern Pokémon Center","requires":["Surf","Waterfall"]},"missingNote":null},
 {"sourceId":"hoenn:mossdeep-city","destId":"hoenn:mossdeep-space-center","fromName":"Mossdeep City","toName":"Mossdeep Space Center","region":"Hoenn","edge":{"name":"Mossdeep Space Center","direction":"city building","requires":null},"reverse":{"name":"Mossdeep City","direction":"outside","requires":null},"missingNote":null},
 {"sourceId":"hoenn:mossdeep-space-center","destId":"hoenn:mossdeep-city","fromName":"Mossdeep Space Center","toName":"Mossdeep City","region":"Hoenn","edge":{"name":"Mossdeep City","direction":"outside","requires":null},"reverse":{"name":"Mossdeep Space Center","direction":"city building","requires":null},"missingNote":null},
 {"sourceId":"hoenn:route-128","destId":"hoenn:seafloor-cavern","fromName":"Route 128","toName":"Seafloor Cavern","region":"Hoenn","edge":{"name":"Seafloor Cavern","direction":"underwater near center","requires":["Surf","Dive"]},"reverse":{"name":"Route 128","direction":"underwater approach","requires":["Surf","Dive"]},"missingNote":null},
 {"sourceId":"hoenn:seafloor-cavern","destId":"hoenn:route-128","fromName":"Seafloor Cavern","toName":"Route 128","region":"Hoenn","edge":{"name":"Route 128","direction":"underwater approach","requires":["Surf","Dive"]},"reverse":{"name":"Seafloor Cavern","direction":"underwater near center","requires":["Surf","Dive"]},"missingNote":null},
 {"sourceId":"hoenn:route-126","destId":"hoenn:sootopolis-city","fromName":"Route 126","toName":"Sootopolis City","region":"Hoenn","edge":{"name":"Sootopolis City","direction":"underwater entrance","requires":["Surf","Dive"]},"reverse":{"name":"Route 126","direction":"underwater access","requires":["Surf","Dive"]},"missingNote":null},
 {"sourceId":"hoenn:sootopolis-city","destId":"hoenn:route-126","fromName":"Sootopolis City","toName":"Route 126","region":"Hoenn","edge":{"name":"Route 126","direction":"underwater access","requires":["Surf","Dive"]},"reverse":{"name":"Sootopolis City","direction":"underwater entrance","requires":["Surf","Dive"]},"missingNote":null},
 {"sourceId":"hoenn:route-131","destId":"hoenn:sky-pillar","fromName":"Route 131","toName":"Sky Pillar","region":"Hoenn","edge":{"name":"Sky Pillar","direction":"north; conventional story tower access","requires":["Surf","Wallace directed player to Sky Pillar"]},"reverse":{"name":"Route 131","direction":"cave approach","requires":null},"missingNote":null},
 {"sourceId":"hoenn:sky-pillar","destId":"hoenn:route-131","fromName":"Sky Pillar","toName":"Route 131","region":"Hoenn","edge":{"name":"Route 131","direction":"cave approach","requires":null},"reverse":{"name":"Sky Pillar","direction":"north; conventional story tower access","requires":["Surf","Wallace directed player to Sky Pillar"]},"missingNote":null},
 {"sourceId":"hoenn:ever-grande-city","destId":"hoenn:victory-road","fromName":"Ever Grande City","toName":"Victory Road","region":"Hoenn","edge":{"name":"Victory Road","direction":"between city halves","requires":null},"reverse":{"name":"Ever Grande City","direction":"south approach","requires":null},"missingNote":null},
 {"sourceId":"hoenn:victory-road","destId":"hoenn:pokemon-league","fromName":"Victory Road","toName":"Pokémon League","region":"Hoenn","edge":{"name":"Pokémon League","direction":"north exit","requires":null},"reverse":null,"missingNote":null},
 {"sourceId":"hoenn:pokemon-league","destId":"hoenn:ever-grande-city","fromName":"Pokémon League","toName":"Ever Grande City","region":"Hoenn","edge":{"name":"Ever Grande City","direction":"northern city approach","requires":null},"reverse":{"name":"Pokémon League","direction":"north building after Victory Road","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:twinleaf-town","destId":"sinnoh:route-201","fromName":"Twinleaf Town","toName":"Route 201","region":"Sinnoh","edge":{"name":"Route 201","direction":"north","requires":null},"reverse":{"name":"Twinleaf Town","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-201","destId":"sinnoh:twinleaf-town","fromName":"Route 201","toName":"Twinleaf Town","region":"Sinnoh","edge":{"name":"Twinleaf Town","direction":"south","requires":null},"reverse":{"name":"Route 201","direction":"north","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-201","destId":"sinnoh:verity-lakefront","fromName":"Route 201","toName":"Verity Lakefront","region":"Sinnoh","edge":{"name":"Verity Lakefront","direction":"west","requires":null},"reverse":{"name":"Route 201","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:verity-lakefront","destId":"sinnoh:route-201","fromName":"Verity Lakefront","toName":"Route 201","region":"Sinnoh","edge":{"name":"Route 201","direction":"east","requires":null},"reverse":{"name":"Verity Lakefront","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-201","destId":"sinnoh:sandgem-town","fromName":"Route 201","toName":"Sandgem Town","region":"Sinnoh","edge":{"name":"Sandgem Town","direction":"east","requires":null},"reverse":{"name":"Route 201","direction":"west","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:sandgem-town","destId":"sinnoh:route-201","fromName":"Sandgem Town","toName":"Route 201","region":"Sinnoh","edge":{"name":"Route 201","direction":"west","requires":[]},"reverse":{"name":"Sandgem Town","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:sandgem-town","destId":"sinnoh:route-202","fromName":"Sandgem Town","toName":"Route 202","region":"Sinnoh","edge":{"name":"Route 202","direction":"north","requires":[]},"reverse":{"name":"Sandgem Town","direction":"south","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:route-202","destId":"sinnoh:sandgem-town","fromName":"Route 202","toName":"Sandgem Town","region":"Sinnoh","edge":{"name":"Sandgem Town","direction":"south","requires":[]},"reverse":{"name":"Route 202","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:route-202","destId":"sinnoh:jubilife-city","fromName":"Route 202","toName":"Jubilife City","region":"Sinnoh","edge":{"name":"Jubilife City","direction":"north","requires":[]},"reverse":{"name":"Route 202","direction":"south","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:jubilife-city","destId":"sinnoh:route-202","fromName":"Jubilife City","toName":"Route 202","region":"Sinnoh","edge":{"name":"Route 202","direction":"south","requires":[]},"reverse":{"name":"Jubilife City","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:jubilife-city","destId":"sinnoh:route-203","fromName":"Jubilife City","toName":"Route 203","region":"Sinnoh","edge":{"name":"Route 203","direction":"east","requires":[]},"reverse":{"name":"Jubilife City","direction":"west","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:route-203","destId":"sinnoh:jubilife-city","fromName":"Route 203","toName":"Jubilife City","region":"Sinnoh","edge":{"name":"Jubilife City","direction":"west","requires":[]},"reverse":{"name":"Route 203","direction":"east","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:jubilife-city","destId":"sinnoh:route-204","fromName":"Jubilife City","toName":"Route 204","region":"Sinnoh","edge":{"name":"Route 204","direction":"north","requires":[]},"reverse":{"name":"Jubilife City","direction":"south","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:route-204","destId":"sinnoh:jubilife-city","fromName":"Route 204","toName":"Jubilife City","region":"Sinnoh","edge":{"name":"Jubilife City","direction":"south","requires":[]},"reverse":{"name":"Route 204","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:route-204","destId":"sinnoh:floaroma-town","fromName":"Route 204","toName":"Floaroma Town","region":"Sinnoh","edge":{"name":"Floaroma Town","direction":"north","requires":[]},"reverse":{"name":"Route 204","direction":"south","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:floaroma-town","destId":"sinnoh:route-204","fromName":"Floaroma Town","toName":"Route 204","region":"Sinnoh","edge":{"name":"Route 204","direction":"south","requires":null},"reverse":{"name":"Floaroma Town","direction":"north","requires":[]},"missingNote":null},
 {"sourceId":"sinnoh:floaroma-town","destId":"sinnoh:route-205","fromName":"Floaroma Town","toName":"Route 205","region":"Sinnoh","edge":{"name":"Route 205","direction":"east","requires":null},"reverse":{"name":"Floaroma Town","direction":"south approach","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-205","destId":"sinnoh:floaroma-town","fromName":"Route 205","toName":"Floaroma Town","region":"Sinnoh","edge":{"name":"Floaroma Town","direction":"south approach","requires":null},"reverse":{"name":"Route 205","direction":"east","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-205","destId":"sinnoh:valley-windworks","fromName":"Route 205","toName":"Valley Windworks","region":"Sinnoh","edge":{"name":"Valley Windworks","direction":"east branch","requires":null},"reverse":{"name":"Route 205","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:valley-windworks","destId":"sinnoh:route-205","fromName":"Valley Windworks","toName":"Route 205","region":"Sinnoh","edge":{"name":"Route 205","direction":"west","requires":null},"reverse":{"name":"Valley Windworks","direction":"east branch","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:route-205","destId":"sinnoh:eterna-city","fromName":"Route 205","toName":"Eterna City","region":"Sinnoh","edge":{"name":"Eterna City","direction":"north approach","requires":null},"reverse":{"name":"Route 205","direction":"west","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:eterna-city","destId":"sinnoh:route-205","fromName":"Eterna City","toName":"Route 205","region":"Sinnoh","edge":{"name":"Route 205","direction":"west","requires":null},"reverse":{"name":"Eterna City","direction":"north approach","requires":null},"missingNote":null},
 {"sourceId":"sinnoh:verity-lakefront","destId":"sinnoh:lake-verity","fromName":"Verity Lakefront","toName":"Lake Verity","region":"Sinnoh","edge":{"name":"Lake Verity","direction":"north approach","requires":null}},
 {"sourceId":"sinnoh:lake-verity","destId":"sinnoh:verity-lakefront","fromName":"Lake Verity","toName":"Verity Lakefront","region":"Sinnoh","edge":{"name":"Verity Lakefront","direction":"land entrance","requires":null}},
 {"sourceId":"sinnoh:route-204","destId":"sinnoh:ravaged-path","fromName":"Route 204","toName":"Ravaged Path","region":"Sinnoh","edge":{"name":"Ravaged Path","direction":"interior","requires":null}},
 {"sourceId":"sinnoh:ravaged-path","destId":"sinnoh:route-204","fromName":"Ravaged Path","toName":"Route 204","region":"Sinnoh","edge":{"name":"Route 204","direction":"south and north cave mouths","requires":null}},
 {"sourceId":"sinnoh:floaroma-town","destId":"sinnoh:floaroma-meadow","fromName":"Floaroma Town","toName":"Floaroma Meadow","region":"Sinnoh","edge":{"name":"Floaroma Meadow","direction":"northwest entrance after the Windworks guard","requires":["Valley Windworks exterior guard defeated"]}},
 {"sourceId":"sinnoh:floaroma-meadow","destId":"sinnoh:floaroma-town","fromName":"Floaroma Meadow","toName":"Floaroma Town","region":"Sinnoh","edge":{"name":"Floaroma Town","direction":"south","requires":[]}},
 {"sourceId":"sinnoh:route-205","destId":"sinnoh:eterna-forest","fromName":"Route 205","toName":"Eterna Forest","region":"Sinnoh","edge":{"name":"Eterna Forest","direction":"intermediate passage","requires":null}},
 {"sourceId":"sinnoh:eterna-forest","destId":"sinnoh:route-205","fromName":"Eterna Forest","toName":"Route 205","region":"Sinnoh","edge":{"name":"Route 205","direction":"two forest gates","requires":null}},
 {"sourceId":"sinnoh:eterna-city","destId":"sinnoh:route-206","fromName":"Eterna City","toName":"Route 206","region":"Sinnoh","edge":{"name":"Route 206","direction":"south","requires":null}},
 {"sourceId":"sinnoh:route-206","destId":"sinnoh:route-207","fromName":"Route 206","toName":"Route 207","region":"Sinnoh","edge":{"name":"Route 207","direction":"south","requires":null}},
 {"sourceId":"sinnoh:route-208","destId":"sinnoh:hearthome-city","fromName":"Route 208","toName":"Hearthome City","region":"Sinnoh","edge":{"name":"Hearthome City","direction":"east","requires":null}},
 {"sourceId":"sinnoh:hearthome-city","destId":"sinnoh:route-209","fromName":"Hearthome City","toName":"Route 209","region":"Sinnoh","edge":{"name":"Route 209","direction":"east","requires":null}},
 {"sourceId":"sinnoh:route-209","destId":"sinnoh:solaceon-town","fromName":"Route 209","toName":"Solaceon Town","region":"Sinnoh","edge":{"name":"Solaceon Town","direction":"north","requires":null}},
 {"sourceId":"sinnoh:solaceon-town","destId":"sinnoh:route-209","fromName":"Solaceon Town","toName":"Route 209","region":"Sinnoh","edge":{"name":"Route 209","direction":"south","requires":null}},
 {"sourceId":"sinnoh:solaceon-town","destId":"sinnoh:route-210","fromName":"Solaceon Town","toName":"Route 210","region":"Sinnoh","edge":{"name":"Route 210","direction":"north","requires":null}},
 {"sourceId":"sinnoh:route-210","destId":"sinnoh:solaceon-town","fromName":"Route 210","toName":"Solaceon Town","region":"Sinnoh","edge":{"name":"Solaceon Town","direction":"south","requires":null}},
 {"sourceId":"sinnoh:route-210","destId":"sinnoh:route-215","fromName":"Route 210","toName":"Route 215","region":"Sinnoh","edge":{"name":"Route 215","direction":"east","requires":null}},
 {"sourceId":"sinnoh:route-215","destId":"sinnoh:route-210","fromName":"Route 215","toName":"Route 210","region":"Sinnoh","edge":{"name":"Route 210","direction":"west","requires":null}},
 {"sourceId":"sinnoh:solaceon-town","destId":"sinnoh:solaceon-ruins","fromName":"Solaceon Town","toName":"Solaceon Ruins","region":"Sinnoh","edge":{"name":"Solaceon Ruins","direction":"east","requires":null}},
 {"sourceId":"sinnoh:route-215","destId":"sinnoh:veilstone-city","fromName":"Route 215","toName":"Veilstone City","region":"Sinnoh","edge":{"name":"Veilstone City","direction":"east","requires":null}},
 {"sourceId":"sinnoh:veilstone-city","destId":"sinnoh:route-214","fromName":"Veilstone City","toName":"Route 214","region":"Sinnoh","edge":{"name":"Route 214","direction":"south","requires":null}},
 {"sourceId":"sinnoh:route-214","destId":"sinnoh:valor-lakefront","fromName":"Route 214","toName":"Valor Lakefront","region":"Sinnoh","edge":{"name":"Valor Lakefront","direction":"south","requires":null}},
 {"sourceId":"sinnoh:valor-lakefront","destId":"sinnoh:route-214","fromName":"Valor Lakefront","toName":"Route 214","region":"Sinnoh","edge":{"name":"Route 214","direction":"north","requires":null}},
 {"sourceId":"sinnoh:valor-lakefront","destId":"sinnoh:route-213","fromName":"Valor Lakefront","toName":"Route 213","region":"Sinnoh","edge":{"name":"Route 213","direction":"south","requires":null}},
 {"sourceId":"sinnoh:route-213","destId":"sinnoh:valor-lakefront","fromName":"Route 213","toName":"Valor Lakefront","region":"Sinnoh","edge":{"name":"Valor Lakefront","direction":"north","requires":null}},
 {"sourceId":"sinnoh:route-213","destId":"sinnoh:pastoria-city","fromName":"Route 213","toName":"Pastoria City","region":"Sinnoh","edge":{"name":"Pastoria City","direction":"west","requires":null}},
 {"sourceId":"sinnoh:pastoria-city","destId":"sinnoh:route-213","fromName":"Pastoria City","toName":"Route 213","region":"Sinnoh","edge":{"name":"Route 213","direction":"east","requires":null}},
 {"sourceId":"sinnoh:route-210","destId":"sinnoh:celestic-town","fromName":"Route 210","toName":"Celestic Town","region":"Sinnoh","edge":{"name":"Celestic Town","direction":"west","requires":null}},
 {"sourceId":"sinnoh:route-218","destId":"sinnoh:canalave-city","fromName":"Route 218","toName":"Canalave City","region":"Sinnoh","edge":{"name":"Canalave City","direction":"west","requires":null}},
 {"sourceId":"sinnoh:valor-lakefront","destId":"sinnoh:lake-valor","fromName":"Valor Lakefront","toName":"Lake Valor","region":"Sinnoh","edge":{"name":"Lake Valor","direction":"entrance; story gated","requires":null}},
 {"sourceId":"sinnoh:route-211","destId":"sinnoh:mt-coronet","fromName":"Route 211","toName":"Mt. Coronet","region":"Sinnoh","edge":{"name":"Mt. Coronet","direction":"intermediate passage","requires":null}},
 {"sourceId":"sinnoh:mt-coronet","destId":"sinnoh:route-216","fromName":"Mt. Coronet","toName":"Route 216","region":"Sinnoh","edge":{"name":"Route 216","direction":"northern exit","requires":null}},
 {"sourceId":"sinnoh:route-216","destId":"sinnoh:route-217","fromName":"Route 216","toName":"Route 217","region":"Sinnoh","edge":{"name":"Route 217","direction":"north","requires":null}},
 {"sourceId":"sinnoh:route-217","destId":"sinnoh:route-216","fromName":"Route 217","toName":"Route 216","region":"Sinnoh","edge":{"name":"Route 216","direction":"south","requires":null}},
 {"sourceId":"sinnoh:acuity-lakefront","destId":"sinnoh:route-217","fromName":"Acuity Lakefront","toName":"Route 217","region":"Sinnoh","edge":{"name":"Route 217","direction":"south","requires":null}}
]);
// Index the exact reviewed identity once; keep the first-match contract for
// existing entries and fail closed on duplicate identities in the registry.
const advisoryDoorIdentity=(sourceId,destId,region,fromName,toName)=>JSON.stringify([sourceId,destId,region,fromName,toName]);
const guideAdvisoryDoorIndex=new Map();
for(const row of guideAdvisoryDoorRules){
 const key=advisoryDoorIdentity(row.sourceId,row.destId,row.region,row.fromName,row.toName);
 guideAdvisoryDoorIndex.set(key,guideAdvisoryDoorIndex.has(key)?null:row);
}
function guideAdvisoryDoorKey(route,target){
 const dest=target?.handoff;
 if(!route||!dest||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||route.region!==dest.region)return null;
 const s=guideAdvisoryDoorIndex.get(advisoryDoorIdentity(route.id,dest.id,route.region,route.name,dest.name));
 if(!s)return null;
 const edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)===route.region);
 const same=(a,b)=>a?.name===b?.name&&a?.direction===b?.direction&&JSON.stringify(a?.requires)===JSON.stringify(b?.requires)&&!a?.oneWay&&!a?.conditional&&a?.referenceOnly!==true;
 if(!s.edge||edges.length!==1||!same(edges[0],s.edge)||edges[0].referenceOnly===true)return null;
 if(s.reverse){
  const reverse=(dest.connections||[]).filter(e=>e.name===route.name&&(e.region||dest.region)===dest.region);
  if(reverse.length!==1||!same(reverse[0],s.reverse)||(s.missingNote!==null&&!(route.navigationNotes||[]).some(n=>typeof n==='string'&&n.includes(s.missingNote))))return null;
 }
 return JSON.stringify([route.id,'exits','handoff:'+dest.id]);
}
function billReturnBoundary(source,dest){
 const same=(r,id,region,name)=>r?.id===id&&r.region===region&&r.name===name;
 const exact=(rows,name,direction)=>{const a=(rows||[]).filter(x=>x.name===name);return a.length===1&&a[0].direction===direction&&a[0].requires===null&&!a[0].conditional&&!a[0].oneWay&&!a[0].referenceOnly};
 if(same(source,'kanto:route-25','Kanto','Route 25')&&same(dest,'kanto:route-24','Kanto','Route 24')&&exact(source.connections,'Route 24','west')&&exact(dest.connections,'Route 25','east'))return 'bill-return';
 if(same(source,'kanto:route-24','Kanto','Route 24')&&same(dest,'kanto:cerulean-city','Kanto','Cerulean City')&&exact(source.connections,'Cerulean City','south')&&exact(dest.connections,'Route 24','north'))return 'cerulean-return';
 return null;
}
function guideMapStepKey(route,target){
 if(!target||target.done)return null;
 if(route?.id==='sinnoh:victory-road'&&route.region==='Sinnoh'&&route.name==='Victory Road'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:pokemon-league'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Pokémon League'&&route.connections?.filter(e=>e.name==='Pokémon League'&&e.direction==='north exit'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:pokemon-league']);
 if(route?.id==='sinnoh:route-223'&&route.region==='Sinnoh'&&route.name==='Route 223'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:victory-road'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Victory Road'&&route.connections?.filter(e=>e.name==='Pokémon League'&&e.direction==='north'&&JSON.stringify(e.requires)==='["Surf","Waterfall"]'&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1&&target.handoff.connections?.filter(e=>e.name==='Route 223'&&e.direction==='southern approach'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:victory-road']);
 if(route?.id==='sinnoh:sunyshore-city'&&route.region==='Sinnoh'&&route.name==='Sunyshore City'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:route-223'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Route 223'&&route.connections?.filter(e=>e.name==='Route 223'&&e.direction==='north; beach'&&JSON.stringify(e.requires)==='["Surf"]'&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:route-223']);
 if(route?.region==='Sinnoh'&&!target.action&&target.handoff?.region==='Sinnoh'){
  if(route.id==='sinnoh:distortion-world'&&route.name==='Distortion World'&&!target.travelHandoff&&target.advisoryHandoff===true&&target.handoff.id==='sinnoh:sendoff-spring'&&target.handoff.name==='Sendoff Spring'&&route.connections?.filter(e=>e.name==='Sendoff Spring'&&e.direction==='one-way story exit portal after Giratina'&&JSON.stringify(e.requires)==='["Distortion World Giratina defeated"]'&&!e.referenceOnly&&!e.conditional).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:sendoff-spring']);
  if(target.travelHandoff===true&&route.id==='sinnoh:sendoff-spring'&&route.name==='Sendoff Spring'&&target.handoff.id==='sinnoh:sandgem-town'&&target.handoff.name==='Sandgem Town')return JSON.stringify([route.id,'exits','handoff:sinnoh:sandgem-town']);
  if(target.travelHandoff===true&&route.id==='sinnoh:sandgem-town'&&route.name==='Sandgem Town'&&target.handoff.id==='sinnoh:veilstone-city'&&target.handoff.name==='Veilstone City')return JSON.stringify([route.id,'exits','handoff:sinnoh:veilstone-city']);
 }
 if(route?.id==='sinnoh:spear-pillar'&&route.region==='Sinnoh'&&route.name==='Spear Pillar'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:distortion-world'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Distortion World'&&route.connections?.filter(e=>e.name==='Distortion World'&&e.direction==='Cynthia’s story portal after the commander battle'&&JSON.stringify(e.requires)==='["Spear Pillar commanders defeated"]'&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:distortion-world']);
 if(route?.id==='sinnoh:mt-coronet'&&route.region==='Sinnoh'&&route.name==='Mt. Coronet'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:spear-pillar'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Spear Pillar'&&route.connections?.filter(e=>e.name==='Spear Pillar'&&e.direction==='summit approach'&&JSON.stringify(e.requires)==='["Surf","Strength","Rock Climb","Galactic HQ cleared"]'&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:spear-pillar']);
 if(route?.region==='Sinnoh'&&!target.travelHandoff&&!target.action&&target.handoff?.region==='Sinnoh'&&((route.id==='sinnoh:oreburgh-city'&&route.name==='Oreburgh City'&&target.handoff.id==='sinnoh:route-207'&&target.handoff.name==='Route 207'&&route.connections?.filter(e=>e.name==='Route 207'&&e.direction==='north'&&Array.isArray(e.requires)&&!e.requires.length&&!e.referenceOnly&&!e.oneWay&&!e.conditional).length===1)||(route.id==='sinnoh:route-207'&&route.name==='Route 207'&&target.handoff.id==='sinnoh:oreburgh-city'&&target.handoff.name==='Oreburgh City'&&route.connections?.filter(e=>e.name==='Oreburgh City'&&e.direction==='south'&&Array.isArray(e.requires)&&!e.requires.length&&!e.referenceOnly&&!e.oneWay&&!e.conditional).length===1)))return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 if(route?.id==='sinnoh:team-galactic-hq'&&route.region==='Sinnoh'&&route.name==='Team Galactic HQ'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:veilstone-city'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Veilstone City'&&route.connections?.filter(e=>e.name==='Veilstone City'&&e.direction==='outside'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:veilstone-city']);
 if(route?.id==='sinnoh:veilstone-city'&&route.region==='Sinnoh'&&route.name==='Veilstone City'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:team-galactic-hq'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Team Galactic HQ'&&route.connections?.filter(e=>e.name==='Team Galactic HQ'&&e.direction==='secured HQ entrance'&&JSON.stringify(e.requires)==='["Galactic Key"]'&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:team-galactic-hq']);
 if(route?.id==='sinnoh:galactic-warehouse'&&route.region==='Sinnoh'&&route.name==='Galactic Warehouse'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:veilstone-city'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Veilstone City'&&route.connections?.filter(e=>e.name==='Veilstone City'&&e.direction==='outside'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:veilstone-city']);
 if(route?.id==='sinnoh:veilstone-city'&&route.region==='Sinnoh'&&route.name==='Veilstone City'&&!target.travelHandoff&&!target.action&&target.advisoryHandoff===true&&target.handoff?.id==='sinnoh:galactic-warehouse'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Galactic Warehouse'&&route.connections?.filter(e=>e.name==='Galactic Warehouse'&&e.direction==='warehouse entrance'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay).length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:galactic-warehouse']);
 if(route?.id==='sinnoh:acuity-lakefront'&&route.region==='Sinnoh'&&route.name==='Acuity Lakefront'&&!target.travelHandoff&&!target.action&&target.handoff?.id==='sinnoh:lake-acuity'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Lake Acuity'&&route.connections?.filter(e=>e.name==='Lake Acuity'&&e.direction==='north; elevated lake entrance after Icicle Badge'&&JSON.stringify(e.requires)==='["Rock Climb"]').length===1)return JSON.stringify([route.id,'exits','handoff:sinnoh:lake-acuity']);
 if(route?.id==='sinnoh:lake-acuity'&&route.region==='Sinnoh'&&route.name==='Lake Acuity'&&target.travelHandoff===true&&!target.action&&target.handoff?.id==='sinnoh:veilstone-city'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Veilstone City')return JSON.stringify([route.id,'exits','handoff:sinnoh:veilstone-city']);
 if(route?.id==='sinnoh:lake-verity'&&route.region==='Sinnoh'&&route.name==='Lake Verity'&&target.travelHandoff===true&&!target.action&&target.handoff?.id==='sinnoh:celestic-town'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Celestic Town')return JSON.stringify([route.id,'exits','handoff:sinnoh:celestic-town']);
 if(route?.id==='sinnoh:lake-valor'&&route.region==='Sinnoh'&&route.name==='Lake Valor'&&target.travelHandoff===true&&!target.action&&target.handoff?.id==='sinnoh:twinleaf-town'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Twinleaf Town')return JSON.stringify([route.id,'exits','handoff:sinnoh:twinleaf-town']);
 if(route?.id==='sinnoh:canalave-city'&&route.region==='Sinnoh'&&route.name==='Canalave City'&&target.travelHandoff===true&&!target.action&&target.handoff?.id==='sinnoh:pastoria-city'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Pastoria City')return JSON.stringify([route.id,'exits','handoff:sinnoh:pastoria-city']);
 // The Iron Island crossing is a passenger boat, not a land connection.
 // Keep the original dock interaction/return reference without certifying travel.
 if(route?.region==='Sinnoh'&&target.travelHandoff===true&&!target.action&&target.handoff?.region==='Sinnoh'){
  if(route.id==='sinnoh:canalave-city'&&route.name==='Canalave City'&&target.handoff.id==='sinnoh:iron-island'&&target.handoff.name==='Iron Island')return JSON.stringify([route.id,'npcs','interaction:sinnoh:canalave-city:eldritch']);
  if(route.id==='sinnoh:iron-island'&&route.name==='Iron Island'&&target.handoff.id==='sinnoh:canalave-city'&&target.handoff.name==='Canalave City')return JSON.stringify([route.id,'exits','handoff:sinnoh:canalave-city']);
 }
 // Fly is not a walking connection. Show the original ruin exit only
 // after the latest manual Surf gift; do not infer or automate flight.
 if(route?.id==='sinnoh:celestic-town'&&route.region==='Sinnoh'&&route.name==='Celestic Town'&&target.travelHandoff===true&&!target.action&&target.handoff?.id==='sinnoh:jubilife-city'&&target.handoff.region==='Sinnoh'&&target.handoff.name==='Jubilife City')return JSON.stringify([route.id,'exits','handoff:sinnoh:jubilife-city']);
 // A selected post-guard rescue is a conversation at the top of the
 // Tower, not a walking exit from 1F. Opening Lavender is still manual.
 if(route?.id==='kanto:pokemon-tower'&&route.region==='Kanto'&&route.name==='Pokémon Tower'&&target.scriptedHandoff==='tower-fuji'&&!target.action&&!target.travelHandoff&&target.handoff?.id==='kanto:lavender-town'&&target.handoff.region==='Kanto'&&target.handoff.name==='Lavender Town')return JSON.stringify([route.id,'rooms','tower-fuji-rescue-scene']);
 // Advisory road boundary after Bill: request the prior cottage map only.
 // The viewer still requires the exact last confirmed ticket objective,
 // reciprocal cottage doorway and compatible original boundary tiles.
 if(target.advisoryHandoff===true&&!target.travelHandoff&&!target.action&&billReturnBoundary(route,target.handoff))return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 if(route?.id==='kanto:celadon-city'&&route.region==='Kanto'&&route.name==='Celadon City'&&target.advisoryHandoff===true&&!target.travelHandoff&&!target.action&&target.handoff?.id==='kanto:rocket-game-corner'&&target.handoff.region==='Kanto'&&target.handoff.name==='Rocket Game Corner'&&guideMapNavigationHint({id:'reference',startedAt:0},route,target.handoff,JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]),0))return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 // The source catalog still marks the Route 13 direction unknown.
 // Allow only this exact advisory handoff to request a reviewed original
 // reference; the viewer checks compatible native boundary geometry.
 if(route?.id==='kanto:route-13'&&route.region==='Kanto'&&route.name==='Route 13'&&target.advisoryHandoff===true&&!target.action&&!target.travelHandoff&&target.handoff?.id==='kanto:route-14'&&target.handoff.name==='Route 14'&&target.handoff.region==='Kanto'&&guideMapNavigationHint({id:'reference',startedAt:0},route,target.handoff,JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]),0))return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 // Petalburg Woods has two different story exits to the same named
 // Route 104. Only the explicit first-story north return selects this
 // reviewed crossing. The later southbound passage remains separate.
 if(route?.id==='hoenn:petalburg-woods'&&target.handoff?.id==='hoenn:route-104'&&!target.travelHandoff&&!target.action)return target.scriptedHandoff==='hoenn-woods-north'?JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]):null;
 // The downhill Lavaridge approach has only a documented reverse
 // catalog edge. Preserve the exact selected south road reference.
 if(route?.region==='Hoenn'&&route.id==='hoenn:route-112'&&route.name==='Route 112'&&target.handoff?.id==='hoenn:lavaridge-town'&&target.handoff.name==='Lavaridge Town'&&target.handoff.region==='Hoenn'&&!target.travelHandoff&&!target.action){
  const reverse=(target.handoff.connections||[]).filter(e=>e.name==='Route 112'&&(e.region||'Hoenn')==='Hoenn');return target.scriptedHandoff==='hoenn-jagged-lavaridge'&&target.advisoryHandoff===true&&!(route.connections||[]).some(e=>e.name==='Lavaridge Town')&&reverse.length===1&&reverse[0].direction==='east'&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length&&!reverse[0].referenceOnly&&!reverse[0].conditional&&!reverse[0].oneWay?JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]):null;
 }
 if(route?.region==='Hoenn'&&route.id==='hoenn:route-112'&&route.name==='Route 112'&&target.handoff?.id==='hoenn:route-111'&&target.handoff.name==='Route 111'&&target.handoff.region==='Hoenn'&&target.scriptedHandoff==='hoenn-route112-south'&&!target.travelHandoff&&!target.action){
  const edges=(route.connections||[]).filter(e=>e.name==='Route 111'&&(e.region||'Hoenn')==='Hoenn');return edges.length===1&&edges[0].direction==='east; two sectors'&&Array.isArray(edges[0].requires)&&!edges[0].requires.length&&!edges[0].referenceOnly&&!edges[0].conditional&&!edges[0].oneWay?JSON.stringify([route.id,'exits','handoff:hoenn:route-111-south']):null;
 }
 // Route 111/112 and Fiery Path share the same named areas twice.
 // Only the explicit story phase selects a particular original exit.
 if(route?.region==='Hoenn'&&target.handoff?.region==='Hoenn'&&!target.travelHandoff&&!target.action){
  const phase={'hoenn:route-111>hoenn:route-112':'hoenn-route111-south','hoenn:route-112>hoenn:route-111':'hoenn-route112-north','hoenn:route-112>hoenn:fiery-path':'hoenn-fiery-south','hoenn:fiery-path>hoenn:route-112':'hoenn-fiery-north'}[route.id+'>'+target.handoff.id];
  if(phase){const dest=target.handoff,edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Hoenn');return target.scriptedHandoff===phase&&edges.length===1&&!edges[0].referenceOnly&&!edges[0].conditional&&!edges[0].oneWay&&Array.isArray(edges[0].requires)&&!edges[0].requires.length?JSON.stringify([route.id,'exits','handoff:'+dest.id]):null;}
 }
 // A cable car ride is an explicit transport action. The source
 // reference is the station, not a fictitious walking connection.
 if(route?.id==='hoenn:route-112'&&target.handoff?.id==='hoenn:mt-chimney'&&!target.travelHandoff&&!target.action){
  return target.scriptedHandoff==='hoenn-cable-summit'?guideAdvisoryDoorKey(route,target):null;
 }
 const advisoryDoor=guideAdvisoryDoorKey(route,target);if(advisoryDoor)return advisoryDoor;
 // Both alternatives are legitimate original reward balls; before the player
 // chooses, open their shared room rather than guessing which one to mark.
 if(route?.id==='kanto:saffron-city'&&route.region==='Kanto'&&Array.isArray(target.keys)&&target.keys.length===2&&Array.isArray(target.choiceActions)&&target.choiceActions.length){
  const ids=['dojo-hitmonlee','dojo-hitmonchan'],keys=ids.map(id=>JSON.stringify([route.id,'items',id]));
  if(new Set(target.keys).size===2&&keys.every(k=>target.keys.includes(k))&&new Set(target.choiceActions.map(a=>a.key)).size===target.choiceActions.length&&target.choiceActions.every(a=>keys.includes(a.key))&&ids.every(id=>route.items?.filter(x=>x.id===id&&x.choiceGroup==='saffron-dojo-gift'&&x.kind==='gift').length===1))return JSON.stringify([route.id,'rooms','dojo-choice']);
 }

 const key=target.keys?.length===1?target.keys[0]:null;
 if(target.action||target.visit)return guideMapObjectiveKey(route,key,target.visit);
 // An ordinary same-region handoff can request a map-only exit descriptor.
 // The map independently requires one reviewed reciprocal native portal, so
 // an unknown, gated, advisory, ambiguous or travel transition never gets a
 // guessed pin or path. No progress or availability inference is made.
 if(target.handoff&&!target.advisoryHandoff&&!target.travelHandoff&&['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(route.region)){
  const dest=target.handoff;
  if(dest.region!==route.region||typeof dest.id!=='string'||dest.id===route.id||typeof dest.name!=='string')return null;
  const edges=(route.connections||[]).filter(x=>x.name===dest.name&&(x.region||route.region)===route.region);
  if(edges.length!==1||edges[0].referenceOnly===true||!Array.isArray(edges[0].requires)||edges[0].requires.length)return null;
  if(route.region==='Unova'){
   return guideArrivalReferences?.unovaRoutePair(route,dest)?.key||null;
  }
  return JSON.stringify([route.id,'exits','handoff:'+dest.id]);
 }
 const e=target.leagueEvent;
 return e?.kind==='victory'&&typeof e.opponent==='string'&&key===JSON.stringify([route.id,'trainers',e.opponent])?guideMapObjectiveKey(route,key):null;
}
// Only documented entrance candidates can request a second map catalog.
const guideArrivalReferences=typeof module==='object'&&module.exports?require('./v5-guide-arrival-references.js'):globalThis.V5GuideArrivalReferences;
// Opening a suggested next area is a navigation hint, not completed travel.
// A departure is only a reference from the latest actual manual pickup in
// this run. It does not claim the player still stands at the collected item.
// A fee-gated Safari visit can show the original exit and admission
// approach after the latest manually recorded Koga victory. It cannot grant
// admission, advance the story or establish the user's present tile.
function guideKantoSafariDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga']);
 if(!run?.id||route?.id!=='kanto:fuchsia-city'||route.region!=='Kanto'||route.name!=='Fuchsia City'||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:safari-zone'||dest.region!=='Kanto'||dest.name!=='Safari Zone')return null;
 const edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto'),e=edges[0];
 if(edges.length!==1||e.direction!=='north entrance'||e.referenceOnly||e.oneWay||JSON.stringify(e.requires)!=='["Safari admission fee payable (per visit)"]')return null;
 if(guideMapObjectiveKey(route,key)!==key||!completedKeys?.has(key))return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1||prior[0]!==key)return null;
 const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===key),m=hits[0];
 if(hits.length!==1||m.areaId!==route.id||m.kind!=='trainer-victory'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||m.at>now)return null;
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:key};
}
function guideKantoTeaDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:route-8','guide-action','kanto-route8-tea']),priorKey=JSON.stringify(['kanto:route-8','npcs','interaction:kanto:route-8:saffron-tea-guard']);
 if(!run?.id||route?.id!=='kanto:route-8'||route.region!=='Kanto'||route.name!=='Route 8'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:saffron-city'||dest.region!=='Kanto'||dest.name!=='Saffron City')return null;
 const edge=(a,b,direction)=>{const rows=(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===direction&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)==='["Saffron guards given Tea"]'};
 if(!edge(route,dest,'west; guard gate')||!edge(dest,route,'east; Tea gate')||guideMapObjectiveKey(route,key)!==priorKey||!completedKeys?.has(key))return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1||prior[0]!==key)return null;
 const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===key),m=hits[0];
 if(hits.length!==1||m.areaId!==route.id||m.kind!=='story-action'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||m.at>now)return null;
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:priorKey};
}
function guideMapSaffronTeaArrivalHint(run,source,dest,history,key,now=Date.now()){
 const checked=guideKantoTeaDeparture(run,source,{handoff:dest,advisoryHandoff:true},history,new Set([JSON.stringify(['kanto:route-8','guide-action','kanto-route8-tea'])]),now);
 return checked&&checked.goal===key?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,saffronTeaArrival:true}:null;
}
function guideSaffronSilphKey(run,route,target,arrival,history,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:saffron-city','exits','handoff:kanto:silph-co']);
 if(!run?.id||route?.id!=='kanto:saffron-city'||route.region!=='Kanto'||route.name!=='Saffron City'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:silph-co'||dest.region!=='Kanto'||dest.name!=='Silph Co.'||arrival?.saffronTeaArrival!==true||arrival.navigationOnly!==true||arrival.fromArea!=='Route 8'||arrival.key!==JSON.stringify(['kanto:route-8','exits','handoff:kanto:saffron-city']))return null;
 const edge=(a,b,direction,requires)=>{const edges=(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)===a.region),e=edges[0];return edges.length===1&&e.direction===direction&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)===JSON.stringify(requires)};
 if(!edge(route,dest,'interior',['Mr. Fuji rescued'])||!edge(dest,route,'building entrance',[]))return null;
 // Require the exact prior manually recorded rescue battles. The Guide
 // card's selection alone cannot prove the story gate is open.
 const rows=(Array.isArray(history)?history:[]).filter(m=>m?.runId===run.id&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now);
 const tea=rows.filter(m=>m.areaId==='kanto:route-8'&&m.objective===JSON.stringify(['kanto:route-8','guide-action','kanto-route8-tea']));
 if(tea.length!==1||tea[0].kind!=='story-action'||tea[0].source!=='manual-reviewed-observation'||!label(tea[0].evidence))return null;
 if(![1,2,3].every(n=>{const matches=rows.filter(m=>m.areaId==='kanto:pokemon-tower'&&m.objective===JSON.stringify(['kanto:pokemon-tower','trainers','npc:kanto:pokemon-tower:team-rocket-grunt-'+n+'-7f']));return matches.length===1&&matches[0].kind==='trainer-victory'&&matches[0].source==='manual-reviewed-observation'&&label(matches[0].evidence)&&matches[0].at<tea[0].at}))return null;
 return key;
}
function guideMapSilphSaffronArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(via?.saffronTeaArrival!==true||via.source!=='kanto:route-8'||via.area!==source?.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const arrival=guideMapArrivalReference(run,source,routes,history,via,now),checked=guideSaffronSilphKey(run,source,{handoff:dest,advisoryHandoff:true},arrival,history,now);
 if(!checked||checked!==key)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,silphSaffronArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,saffronTeaArrival:true}};
}
function guideSilphCardProgress(run,route,target,history,completedKeys,now,returnComplete){
 const gary=returnComplete==='gary',boardroom=returnComplete==='boardroom',giovanni=returnComplete==='giovanni',president=returnComplete==='president',action=president?'11f-master-ball':giovanni?'npc:kanto:silph-co:11f-boss-giovanni':boardroom?'silph-boardroom-panel':gary?'npc:kanto:silph-co:7f-rival-gary':returnComplete?'silph-rival-panel':'silph-card-return-panel',kind=president?'items':gary||giovanni?'trainers':'guide-action';
 if(!run?.id||route?.id!=='kanto:silph-co'||route.region!=='Kanto'||route.name!=='Silph Co.'||!target||target.done||target.action?.kind!==(president?'items':(gary||giovanni)?'trainers':'guide')||target.action.key!==JSON.stringify([route.id,kind,action]))return false;
 const specs=[['guide-action','silph-card-panel-out','story-action'],['guide-action','silph-card-panel-back','story-action'],['items','5f-card-key','item-collected'],['guide-action','silph-card-exit-panel','story-action']];
 if(returnComplete)specs.push(['guide-action','silph-card-return-panel','story-action']);
 if(gary||boardroom||giovanni||president)specs.push(['guide-action','silph-rival-panel','story-action']);
 if(boardroom||giovanni||president)specs.push(['trainers','npc:kanto:silph-co:7f-rival-gary','trainer-victory']);
 if(giovanni||president)specs.push(['guide-action','silph-boardroom-panel','story-action']);
 if(president)specs.push(['trainers','npc:kanto:silph-co:11f-boss-giovanni','trainer-victory']);
 const keys=specs.map(([kind,id])=>JSON.stringify([route.id,kind,id])),{prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1||prior[0]!==keys.at(-1))return false;
 let t=run.startedAt-1;
 for(let i=0;i<keys.length;i++){const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===keys[i]),m=hits[0];if(hits.length!==1||m.areaId!==route.id||m.kind!==specs[i][2]||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<=t||m.at<run.startedAt||m.at>now||!completedKeys.has(keys[i]))return false;t=m.at;}
 return true;
}
function guideKantoSilphReturnTransfer(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,false)}
function guideKantoSilphRivalApproach(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,true)}
function guideKantoSilphGaryApproach(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,'gary')}
function guideKantoSilphBoardroomDeparture(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,'boardroom')}
function guideKantoSilphGiovanniApproach(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,'giovanni')}
function guideKantoSilphPresidentApproach(run,route,target,history,completedKeys,now=Date.now()){return guideSilphCardProgress(run,route,target,history,completedKeys,now,'president')}
function guideKantoSilphExit(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff;
 if(!run?.id||route?.id!=='kanto:silph-co'||route.region!=='Kanto'||route.name!=='Silph Co.'||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==false||dest?.id!=='kanto:saffron-city'||dest.region!=='Kanto'||dest.name!=='Saffron City')return null;
 const edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto');
 if(edges.length!==1||edges[0].direction!=='building entrance'||edges[0].referenceOnly||edges[0].oneWay||edges[0].conditional||JSON.stringify(edges[0].requires)!=='[]')return null;
 const boss=JSON.stringify([route.id,'trainers','npc:kanto:silph-co:11f-boss-giovanni']),gift=JSON.stringify([route.id,'items','11f-master-ball']),{prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1||![boss,gift].includes(prior[0]))return null;
 const marks=(history||[]).filter(m=>m?.runId===run.id&&m.objective===gift);
 if(prior[0]===gift){const m=marks[0];if(marks.length!==1||m.areaId!==route.id||m.kind!=='item-collected'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||m.at>now||!completedKeys.has(gift))return null;
  const b=history.find(x=>x.runId===run.id&&x.objective===boss);if(!b||b.at>=m.at)return null;
 }else if(marks.length||completedKeys.has(gift))return null;
 const before=(history||[]).filter(m=>!marks.includes(m));
 if(!guideKantoSilphPresidentApproach(run,route,{action:{kind:'items',key:gift}},before,completedKeys,now))return null;
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:prior[0]};
}
// Selected late-rival handoff is not an inferred gate approval or player position.
function guideKantoReceptionDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:route-22','trainers','npc:kanto:route-22:gary-late']);
 if(!run?.id||route?.id!=='kanto:route-22'||route.region!=='Kanto'||route.name!=='Route 22'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:route-23'||dest.region!=='Kanto'||dest.name!=='Route 23')return null;
 const edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto'),e=edges[0];if(edges.length!==1||e.direction!=='league reception gate'||e.referenceOnly||e.oneWay||e.conditional||JSON.stringify(e.requires)!=='["Brock defeated"]')return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);if(prior.length!==1||prior[0]!==key)return null;
 const exact=(area,id)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([area,'trainers',id])),m=hits[0];return hits.length===1&&m.areaId===area&&m.kind==='trainer-victory'&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now?m:null;};
 const rival=exact(route.id,'npc:kanto:route-22:gary-late'),giovanni=exact('kanto:viridian-city','npc:kanto:viridian-city:gym-leader-giovanni'),brock=exact('kanto:pewter-city','npc:kanto:pewter-city:gym-leader-brock');if(!rival||!giovanni||!brock||brock.at>=giovanni.at||giovanni.at>=rival.at)return null;
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:key};
}
function guideMapReceptionRoute23Hint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!source||!dest||key!==JSON.stringify(['kanto:route-22','exits','handoff:kanto:route-23']))return null;
 const keys=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective)),checked=guideKantoReceptionDeparture(run,source,{handoff:dest,advisoryHandoff:true},history,keys,now),back=(dest.connections||[]).filter(e=>e.name===source.name&&(e.region||dest.region)==='Kanto');return checked?.goal===key&&back.length===1&&back[0].direction==='south'&&!back[0].referenceOnly&&!back[0].oneWay&&!back[0].conditional&&back[0].requires===null?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,receptionRoute23Arrival:true}:null;
}
function guideMapRoute23VictoryHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-23'||dest?.id!=='kanto:victory-road'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),edge=(source.connections||[]).filter(e=>e.name===dest.name&&e.direction==='cave entrance'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional),back=(dest.connections||[]).filter(e=>e.name===source.name&&e.direction==='entrance'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional);if(prior?.receptionRoute23Arrival!==true||edge.length!==1||back.length!==1)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,route23VictoryArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,receptionRoute23Arrival:true}};
}
function guideMapVictoryRoute23Hint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:victory-road'||dest?.id!=='kanto:route-23'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;const a=(source.connections||[]).filter(e=>e.name===dest.name&&e.direction==='entrance'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional),b=(dest.connections||[]).filter(e=>e.name===source.name&&e.direction==='cave entrance'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional);if(a.length!==1||b.length!==1)return null;
 const completed=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective));
 if(!reviewedVictorySteps(run,source,history,completed,victoryGuideActions.length,now))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,victoryRoute23Arrival:true};
}
function guideMapRoute23IndigoHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-23'||dest?.id!=='kanto:indigo-plateau'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;const arrival=guideMapArrivalReference(run,source,routes,history,via,now),a=(source.connections||[]).filter(e=>e.name===dest.name&&e.direction==='north; beyond Victory Road'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional),b=(dest.connections||[]).filter(e=>e.name===source.name&&e.direction==='approach'&&e.requires===null&&!e.referenceOnly&&!e.oneWay&&!e.conditional);if(arrival?.victoryRoute23Arrival!==true||a.length!==1||b.length!==1)return null;return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,route23IndigoArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,victoryRoute23Arrival:true}};
}
// One exact ordered mark validator for every Victory Road puzzle handoff.
const victoryGuideActions=Object.freeze(['victory-road-first-ladder','victory-road-second-ladder','victory-road-boulder-drop','victory-road-return-ladder','victory-road-final-ladder','kanto-victory-road-cross']);
function reviewedVictorySteps(run,route,history,completedKeys,count,now){
 const keys=victoryGuideActions.slice(0,count).map(id=>JSON.stringify([route.id,'guide-action',id]));
 if(!run?.id||!completedKeys||!keys.length)return false;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1||prior[0]!==keys.at(-1))return false;
 let t=run.startedAt-1;
 for(const key of keys){
  const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===key),m=hits[0];
  if(hits.length!==1||m.areaId!==route.id||m.kind!=='story-action'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<=t||m.at<run.startedAt||m.at>now||!completedKeys.has(key))return false;
  t=m.at;
 }
 return true;
}
function guideKantoVictoryApproach(run,route,target,history,completedKeys,now,count){
 if(!run?.id||route?.id!=='kanto:victory-road'||route.region!=='Kanto'||route.name!=='Victory Road'||!target||target.done||target.action?.kind!=='guide'||target.action.key!==JSON.stringify([route.id,'guide-action',victoryGuideActions[count]]))return false;
 return reviewedVictorySteps(run,route,history,completedKeys,count,now);
}
function guideKantoVictorySecondApproach(run,route,target,history,completedKeys,now=Date.now()){return guideKantoVictoryApproach(run,route,target,history,completedKeys,now,1)}
function guideKantoVictoryDropApproach(run,route,target,history,completedKeys,now=Date.now()){return guideKantoVictoryApproach(run,route,target,history,completedKeys,now,2)}
function guideKantoVictoryReturnApproach(run,route,target,history,completedKeys,now=Date.now()){return guideKantoVictoryApproach(run,route,target,history,completedKeys,now,3)}
function guideKantoVictoryFinalApproach(run,route,target,history,completedKeys,now=Date.now()){return guideKantoVictoryApproach(run,route,target,history,completedKeys,now,4)}
function guideKantoGiovanniDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:viridian-city','trainers','npc:kanto:viridian-city:gym-leader-giovanni']);
 if(!run?.id||route?.id!=='kanto:viridian-city'||route.region!=='Kanto'||route.name!=='Viridian City'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff===true||dest?.id!=='kanto:route-22'||dest.region!=='Kanto'||dest.name!=='Route 22')return null;
 const a=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto'),e=a[0];if(a.length!==1||e.direction!=='west'||e.referenceOnly||e.oneWay||e.conditional||JSON.stringify(e.requires)!=='[]')return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);if(prior.length!==1||prior[0]!==key)return null;const exact=(area,id)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([area,'trainers',id])),m=hits[0];return hits.length===1&&m.areaId===area&&m.kind==='trainer-victory'&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now?m:null;};
 const giovanni=exact(route.id,'npc:kanto:viridian-city:gym-leader-giovanni'),blaine=exact('kanto:cinnabar-island','npc:kanto:cinnabar-island:gym-leader-blaine');if(!giovanni||!blaine||blaine.at>=giovanni.at)return null;return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:key};
}
function guideMapGiovanniRoute22Hint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!source||!dest||key!==JSON.stringify(['kanto:viridian-city','exits','handoff:kanto:route-22']))return null;
 const keys=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective)),checked=guideKantoGiovanniDeparture(run,source,{handoff:dest},history,keys,now),back=(dest.connections||[]).filter(e=>e.name===source.name&&(e.region||dest.region)==='Kanto');return checked?.goal===key&&back.length===1&&back[0].direction==='east'&&!back[0].referenceOnly&&!back[0].oneWay&&!back[0].conditional&&back[0].requires===null?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,giovanniRoute22Arrival:true}:null;
}
function guideKantoBlaineDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:cinnabar-island','trainers','npc:kanto:cinnabar-island:gym-leader-blaine']);
 if(!run?.id||route?.id!=='kanto:cinnabar-island'||route.region!=='Kanto'||route.name!=='Cinnabar Island'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:route-21'||dest.region!=='Kanto'||dest.name!=='Route 21')return null;
 const a=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto'),e=a[0];if(a.length!==1||e.direction!=='north'||e.referenceOnly||e.oneWay||e.conditional||JSON.stringify(e.requires)!=='["Surf"]')return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);if(prior.length!==1||prior[0]!==key)return null;
 const exact=(area,k,id,event)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([area,k,id])),m=hits[0];return hits.length===1&&m.areaId===area&&m.kind===event&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now?m:null;};const victory=exact(route.id,'trainers','npc:kanto:cinnabar-island:gym-leader-blaine','trainer-victory'),secret=exact('kanto:pokemon-mansion','items','secret-key-14','item-collected'),surf=exact('kanto:safari-zone','items','hm-surf-12','item-collected'),koga=exact('kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga','trainer-victory');if(!victory||!secret||!surf||!koga||[secret,surf,koga].some(m=>m.at>=victory.at))return null;
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:key};
}
function guideMapBlaineRoute21Hint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!source||!dest||key!==JSON.stringify(['kanto:cinnabar-island','exits','handoff:kanto:route-21']))return null;
 const keys=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective)),checked=guideKantoBlaineDeparture(run,source,{handoff:dest,advisoryHandoff:true},history,keys,now);
 const back=(dest.connections||[]).filter(e=>e.name===source.name&&(e.region||dest.region)==='Kanto');return checked?.goal===key&&back.length===1&&back[0].direction==='south'&&!back[0].referenceOnly&&!back[0].oneWay&&!back[0].conditional&&JSON.stringify(back[0].requires)==='["Surf"]'?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,blaineRoute21Arrival:true}:null;
}
function guideKantoSabrinaDeparture(run,route,target,history,completedKeys,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['kanto:saffron-city','trainers','npc:kanto:saffron-city:gym-leader-sabrina']);
 if(!run?.id||route?.id!=='kanto:saffron-city'||route.region!=='Kanto'||route.name!=='Saffron City'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='kanto:route-8'||dest.region!=='Kanto'||dest.name!=='Route 8')return null;
 const edges=(route.connections||[]).filter(e=>e.name===dest.name&&(e.region||route.region)==='Kanto'),e=edges[0];
 if(edges.length!==1||e.direction!=='east; Tea gate'||e.referenceOnly||e.oneWay||e.conditional||JSON.stringify(e.requires)!=='["Saffron guards given Tea"]')return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);if(prior.length!==1||prior[0]!==key)return null;
 const specs=[[route.id,key,'trainer-victory'],['kanto:silph-co',JSON.stringify(['kanto:silph-co','trainers','npc:kanto:silph-co:11f-boss-giovanni']),'trainer-victory'],['kanto:route-8',JSON.stringify(['kanto:route-8','guide-action','kanto-route8-tea']),'story-action']];
 let at=now+1;for(const [area,id,kind] of specs){const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===id),m=hits[0];if(hits.length!==1||m.areaId!==area||m.kind!==kind||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||m.at>=at)return null;at=m.at;}
 return {goal:JSON.stringify([route.id,'exits','handoff:'+dest.id]),prior:key};
}
function guideMapSabrinaRoute8Hint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!source||!dest||key!==JSON.stringify(['kanto:saffron-city','exits','handoff:kanto:route-8']))return null;
 const keys=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective));
 const checked=guideKantoSabrinaDeparture(run,source,{handoff:dest,advisoryHandoff:true},history,keys,now);
 return checked?.goal===key?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,sabrinaRoute8Arrival:true}:null;
}
function guideMapSabrinaLavenderHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-8'||source.region!=='Kanto'||dest?.id!=='kanto:lavender-town'||dest.region!=='Kanto'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.sabrinaRoute8Arrival!==true||via.navigationOnly!==true||via.source!=='kanto:saffron-city'||via.area!==source.id||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const edge=(a,b,direction)=>{const rows=(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),e=rows[0];return rows.length===1&&e.direction===direction&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)==='[]';};
 if(!edge(source,dest,'east')||!edge(dest,source,'west')||!guideMapArrivalReference(run,source,routes,history,via,now)?.sabrinaRoute8Arrival)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,sabrinaLavenderArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,sabrinaRoute8Arrival:true}};
}
// A separately selected return after Sabrina is not an initial Snorlax encounter.
function guideMapSabrinaCoastHint(run,source,dest,routes,history,via,key,now=Date.now()){
 const order=['kanto:lavender-town','kanto:route-12','kanto:route-13','kanto:route-14','kanto:route-15','kanto:fuchsia-city'],index=order.indexOf(source?.id);
 if(!run?.id||index<0||index>=order.length-1||dest?.id!==order[index+1]||source.region!=='Kanto'||dest.region!=='Kanto'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 if(index===0&&via.sabrinaLavenderArrival!==true||index>0&&(via.sabrinaCoastArrival!==true||via.source!==order[index-1]||via.coastIndex!==index))return null;
 const snorlax=JSON.stringify(['kanto:route-12','guide-action','kanto-route12-snorlax']),sabrina=JSON.stringify(['kanto:saffron-city','trainers','npc:kanto:saffron-city:gym-leader-sabrina']),marks=(history||[]).filter(m=>m?.runId===run.id&&m.objective===snorlax),wins=(history||[]).filter(m=>m?.runId===run.id&&m.objective===sabrina),m=marks[0],w=wins[0];
 if(marks.length!==1||wins.length!==1||m.areaId!=='kanto:route-12'||m.kind!=='story-action'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||w.areaId!=='kanto:saffron-city'||w.kind!=='trainer-victory'||w.source!=='manual-reviewed-observation'||!label(w.evidence)||!Number.isSafeInteger(w.at)||w.at<=m.at||w.at>via.at)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||index===0&&prior?.sabrinaLavenderArrival!==true||index>0&&prior?.sabrinaCoastArrival!==true)return null;
 const snapshot=(v,depth)=>{if(!v||depth>6)return null;const nested=v.via?snapshot(v.via,depth+1):null;if(v.via&&!nested)return null;return {runId:v.runId,source:v.source,area:v.area,key:v.key,at:v.at,navigationOnly:true,...(v.sabrinaCoastArrival===true?{sabrinaCoastArrival:true,coastIndex:v.coastIndex}:v.sabrinaLavenderArrival===true?{sabrinaLavenderArrival:true}:{sabrinaRoute8Arrival:true}),...(nested?{via:nested}:{})};};
 const checked=snapshot(via,0);return checked?{...next,sabrinaCoastArrival:true,coastIndex:index+1,via:checked}:null;
}
function guideMapSabrinaSeaHint(run,source,dest,routes,history,via,key,now=Date.now()){
 const order=['kanto:fuchsia-city','kanto:route-19','kanto:route-20','kanto:seafoam-islands'],i=order.indexOf(source?.id);
 if(!run?.id||i<0||i>=order.length-1||dest?.id!==order[i+1]||source.region!=='Kanto'||dest.region!=='Kanto'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 if(i===0&&(via.sabrinaCoastArrival!==true||via.coastIndex!==5)||i>0&&(via.sabrinaSeaArrival!==true||via.seaIndex!==i||via.source!==order[i-1]))return null;
 const sides=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=sides(source,dest),b=sides(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional;
 const directions=[['south','north',[],null],['west/south sea passage','east',['Surf'],['Surf']],['central cave entrances','island entrances',['Surf'],null]][i];
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!==directions[0]||b[0].direction!==directions[1]||JSON.stringify(a[0].requires)!==JSON.stringify(directions[2])||JSON.stringify(b[0].requires)!==JSON.stringify(directions[3]))return null;
 const exact=(area,kind,id,event)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([area,kind,id])),m=hits[0];return hits.length===1&&m.areaId===area&&m.kind===event&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=via.at?m:null;};
 if(!exact('kanto:safari-zone','items','hm-surf-12','item-collected')||!exact('kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga','trainer-victory'))return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now);if(i===0&&prior?.sabrinaCoastArrival!==true||i>0&&prior?.sabrinaSeaArrival!==true)return null;
 const snapshot=(v,depth)=>{if(!v||depth>10)return null;const nested=v.via?snapshot(v.via,depth+1):null;if(v.via&&!nested)return null;return {runId:v.runId,source:v.source,area:v.area,key:v.key,at:v.at,navigationOnly:true,...(v.sabrinaSeaArrival===true?{sabrinaSeaArrival:true,seaIndex:v.seaIndex}:v.sabrinaCoastArrival===true?{sabrinaCoastArrival:true,coastIndex:v.coastIndex}:v.sabrinaLavenderArrival===true?{sabrinaLavenderArrival:true}:{sabrinaRoute8Arrival:true}),...(nested?{via:nested}:{})};};
 const checked=snapshot(via,0);return checked?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,sabrinaSeaArrival:true,seaIndex:i+1,via:checked}:null;
}
// Crossing completion is an explicit observation at the Cinnabar-side
// exit. It does not infer a player tile, Surf use, or the boulder state.
function guideMapSeafoamWestHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:seafoam-islands'||source.name!=='Seafoam Islands'||source.region!=='Kanto'||dest?.id!=='kanto:route-20'||dest.name!=='Route 20'||dest.region!=='Kanto'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Number.isSafeInteger(now))return null;
 const edges=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=edges(source,dest),b=edges(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional;
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!=='island entrances'||a[0].requires!==null||b[0].direction!=='central cave entrances'||JSON.stringify(b[0].requires)!=='["Surf"]')return null;
 const events=(history||[]).filter(m=>m?.runId===run.id&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now),exact=(area,kind,id,event)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([area,kind,id])),m=hits[0];return hits.length===1&&events.includes(m)&&m.areaId===area&&m.kind===event&&m.source==='manual-reviewed-observation'&&label(m.evidence)?m:null;};
 const crossing=exact(source.id,'guide-action','kanto-seafoam-cross','story-action'),surf=exact('kanto:safari-zone','items','hm-surf-12','item-collected'),strength=exact('kanto:fuchsia-city','items','strength','item-collected'),koga=exact('kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga','trainer-victory');
 if(!crossing||!surf||!strength||!koga||[surf,strength,koga].some(m=>m.at>=crossing.at)||events.some(m=>m!==crossing&&m.at>=crossing.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,seafoamWestArrival:true,crossingAt:crossing.at};
}
function guideMapMansionKeyExitHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:pokemon-mansion'||source.region!=='Kanto'||source.name!=='Pokémon Mansion'||dest?.id!=='kanto:cinnabar-island'||dest.region!=='Kanto'||dest.name!=='Cinnabar Island'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const next=guideMapNavigationHint(run,source,dest,key,now);if(!next)return null;const events=(history||[]).filter(m=>m?.runId===run.id&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now),exact=(kind,id,event)=>{const hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===JSON.stringify([source.id,kind,id])),m=hits[0];return hits.length===1&&events.includes(m)&&m.areaId===source.id&&m.kind===event&&m.source==='manual-reviewed-observation'&&label(m.evidence)?m:null;};
 const stair=exact('guide-action','mansion-basement-stairs','story-action'),item=exact('items','secret-key-14','item-collected');if(!stair||!item||stair.at>=item.at||events.some(m=>m!==item&&m.at>=item.at))return null;
 return {...next,mansionKeyExitArrival:true,keyAt:item.at};
}
function guideMapSeafoamCinnabarHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-20'||source.name!=='Route 20'||source.region!=='Kanto'||dest?.id!=='kanto:cinnabar-island'||dest.name!=='Cinnabar Island'||dest.region!=='Kanto'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.seafoamWestArrival!==true||via.source!=='kanto:seafoam-islands'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const sides=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=sides(source,dest),b=sides(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional;
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!=='west'||b[0].direction!=='east'||JSON.stringify(a[0].requires)!=='["Surf"]'||JSON.stringify(b[0].requires)!=='["Surf"]'||guideMapArrivalReference(run,source,routes,history,via,now)?.seafoamWestArrival!==true)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,seafoamCinnabarArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,seafoamWestArrival:true,crossingAt:via.crossingAt}};
}
function guideMapBlainePalletHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-21'||source.region!=='Kanto'||source.name!=='Route 21'||dest?.id!=='kanto:pallet-town'||dest.region!=='Kanto'||dest.name!=='Pallet Town'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.blaineRoute21Arrival!==true||via.navigationOnly!==true||via.source!=='kanto:cinnabar-island'||via.area!==source.id||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const sides=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=sides(source,dest),b=sides(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)==='["Surf"]';
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!=='north'||b[0].direction!=='south'||guideMapArrivalReference(run,source,routes,history,via,now)?.blaineRoute21Arrival!==true)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,blainePalletArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,blaineRoute21Arrival:true}};
}
function guideMapBlaineRoute1Hint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:pallet-town'||source.region!=='Kanto'||source.name!=='Pallet Town'||dest?.id!=='kanto:route-1'||dest.region!=='Kanto'||dest.name!=='Route 1'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.blainePalletArrival!==true||via.navigationOnly!==true||via.source!=='kanto:route-21'||via.area!==source.id||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const sides=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=sides(source,dest),b=sides(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)==='[]';
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!=='north'||b[0].direction!=='south'||guideMapArrivalReference(run,source,routes,history,via,now)?.blainePalletArrival!==true)return null;
 const prior=via.via;return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,blaineRoute1Arrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,blainePalletArrival:true,via:{runId:prior.runId,source:prior.source,area:prior.area,key:prior.key,at:prior.at,navigationOnly:true,blaineRoute21Arrival:true}}};
}
function guideMapBlaineViridianHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-1'||source.region!=='Kanto'||source.name!=='Route 1'||dest?.id!=='kanto:viridian-city'||dest.region!=='Kanto'||dest.name!=='Viridian City'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.blaineRoute1Arrival!==true||via.navigationOnly!==true||via.source!=='kanto:pallet-town'||via.area!==source.id||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const sides=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)==='Kanto'),a=sides(source,dest),b=sides(dest,source),safe=e=>e&&!e.referenceOnly&&!e.oneWay&&!e.conditional&&JSON.stringify(e.requires)==='[]';
 if(a.length!==1||b.length!==1||!safe(a[0])||!safe(b[0])||a[0].direction!=='north'||b[0].direction!=='south'||guideMapArrivalReference(run,source,routes,history,via,now)?.blaineRoute1Arrival!==true)return null;
 const middle=via.via,prior=middle.via;return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,blaineViridianArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,blaineRoute1Arrival:true,via:{runId:middle.runId,source:middle.source,area:middle.area,key:middle.key,at:middle.at,navigationOnly:true,blainePalletArrival:true,via:{runId:prior.runId,source:prior.source,area:prior.area,key:prior.key,at:prior.at,navigationOnly:true,blaineRoute21Arrival:true}}}};
}
function guideSabrinaSeaKey(route,target,arrival){
 if(route?.id==='kanto:route-1'&&route.region==='Kanto'&&route.name==='Route 1'&&!target?.done&&!target?.action&&!target?.travelHandoff&&target?.handoff?.id==='kanto:viridian-city'&&target.handoff.name==='Viridian City'&&target.handoff.region==='Kanto'&&arrival?.blaineRoute1Arrival===true&&arrival.navigationOnly===true&&arrival.fromArea==='Pallet Town'){
  const key=JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]),e=(route.connections||[]).filter(e=>e.name===target.handoff.name&&(e.region||route.region)==='Kanto');if(e.length===1&&!e[0].conditional&&!e[0].referenceOnly&&!e[0].oneWay&&e[0].direction==='north'&&JSON.stringify(e[0].requires)==='[]')return key;
 }

 if(route?.id==='kanto:pallet-town'&&route.region==='Kanto'&&route.name==='Pallet Town'&&!target?.done&&!target?.action&&!target?.travelHandoff&&target?.handoff?.id==='kanto:route-1'&&target.handoff.name==='Route 1'&&target.handoff.region==='Kanto'&&arrival?.blainePalletArrival===true&&arrival.navigationOnly===true&&arrival.fromArea==='Route 21'){
  const key=JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]),e=(route.connections||[]).filter(e=>e.name===target.handoff.name&&(e.region||route.region)==='Kanto');if(e.length===1&&!e[0].conditional&&!e[0].referenceOnly&&!e[0].oneWay&&e[0].direction==='north'&&JSON.stringify(e[0].requires)==='[]')return key;
 }

 if(route?.id==='kanto:route-21'&&route.region==='Kanto'&&route.name==='Route 21'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&target.handoff?.id==='kanto:pallet-town'&&target.handoff.name==='Pallet Town'&&target.handoff.region==='Kanto'&&arrival?.blaineRoute21Arrival===true&&arrival.navigationOnly===true&&arrival.fromArea==='Cinnabar Island'){
  const e=(route.connections||[]).filter(e=>e.name===target.handoff.name&&(e.region||route.region)==='Kanto');if(e.length===1&&!e[0].conditional&&!e[0].referenceOnly&&!e[0].oneWay&&e[0].direction==='north'&&JSON.stringify(e[0].requires)==='["Surf"]')return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 }

 if(route?.id==='kanto:cinnabar-island'&&route.region==='Kanto'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&target.handoff?.id==='kanto:pokemon-mansion'&&target.handoff.name==='Pokémon Mansion'&&target.handoff.region==='Kanto'&&arrival?.seafoamCinnabarArrival===true&&arrival.navigationOnly===true&&arrival.fromArea==='Route 20'){
  const key=JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);if(guideMapNavigationHint({id:'reference',startedAt:0},route,target.handoff,key,0))return key;
 }

 if(route?.id==='kanto:route-20'&&route.region==='Kanto'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&target.handoff?.id==='kanto:cinnabar-island'&&target.handoff.name==='Cinnabar Island'&&target.handoff.region==='Kanto'&&arrival?.seafoamWestArrival===true&&arrival.navigationOnly===true&&arrival.fromArea==='Seafoam Islands'){
  const edges=(route.connections||[]).filter(e=>e.name===target.handoff.name&&(e.region||route.region)==='Kanto');if(edges.length===1&&!edges[0].conditional&&!edges[0].referenceOnly&&!edges[0].oneWay&&edges[0].direction==='west'&&JSON.stringify(edges[0].requires)==='["Surf"]')return JSON.stringify([route.id,'exits','handoff:'+target.handoff.id]);
 }

 const spec={'kanto:route-19':[1,'kanto:route-20','Route 20'],'kanto:route-20':[2,'kanto:seafoam-islands','Seafoam Islands']}[route?.id],dest=target?.handoff;
 if(!spec||route.region!=='Kanto'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!==spec[1]||dest.region!=='Kanto'||dest.name!==spec[2]||arrival?.sabrinaSeaArrival!==true||arrival.navigationOnly!==true||arrival.seaIndex!==spec[0])return null;
 const e=(route.connections||[]).filter(x=>x.name===dest.name&&(x.region||route.region)==='Kanto');if(e.length!==1||e[0].referenceOnly||e[0].oneWay||e[0].conditional||JSON.stringify(e[0].requires)!=='["Surf"]')return null;
 return JSON.stringify([route.id,'exits','handoff:'+dest.id]);
}
function guideMapSilphExitHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!source||!dest||key!==JSON.stringify(['kanto:silph-co','exits','handoff:kanto:saffron-city']))return null;
 const keys=new Set((history||[]).filter(m=>m?.runId===run.id&&m.areaId===source.id&&m.source==='manual-reviewed-observation').map(m=>m.objective));
 const checked=guideKantoSilphExit(run,source,{handoff:dest,advisoryHandoff:false},history,keys,now);
 return checked?.goal===key?{runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,silphExitArrival:true,prior:checked.prior}:null;
}
function guideMapDepartureReference(run,route,target,history,completedKeys,now=Date.now()){
 if(route?.region!=='Unova'||!target?.handoff)return null;
 const gate=guideArrivalReferences?.unovaRoutePair(route,target.handoff);
 if(!gate||guideMapStepKey(route,target)!==gate.key)return null;
 const {prior}=guideMapProgressContext(run,route,history,completedKeys,now);
 if(prior.length!==1)return null;
 const key=guideMapObjectiveKey(route,prior[0]);
 if(key!==prior[0]||!guideArrivalReferences?.gatePickupRecord(route.name,key,route.items))return null;
 const marks=history.filter(x=>x?.runId===run.id&&x.objective===key);
 const mark=marks[0];
 return marks.length===1&&mark.areaId===route.id&&mark.kind==='item-collected'&&mark.source==='manual-reviewed-observation'&&label(mark.evidence)&&mark.at>=run.startedAt&&mark.at<=now?key:null;
}
function guideMapArrivalHint(run,source,dest,key,now=Date.now()){
 if(!run?.id||!source?.id||!dest?.id||source.id===dest.id||source.region!==dest.region||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(source.region)||typeof key!=='string'||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 let row;try{row=JSON.parse(key)}catch{return null}
 if(!Array.isArray(row)||row.length!==3||JSON.stringify(row)!==key||row[0]!==source.id||row[1]!=='exits'||typeof row[2]!=='string')return null;
 if(source.region==='Unova'){
  const gate=guideArrivalReferences?.unovaHandoff(source.name,dest.name);
  if(gate?.source!==source.id||gate?.destination!==dest.id||row[2]!=='handoff:'+dest.id)return null;
 }else if(guideArrivalReferences?.destination(source.id,row[2])!==dest.id)return null;
 // The regular handoff must be unique and unconditional. For a recorded
 // guide crossing use the exact source action alias, not a loose area match.
 if(row[2].startsWith('handoff:')){
  if(guideMapStepKey(source,{handoff:dest})!==key)return null;
 }else if(guideMapObjectiveKey(source,JSON.stringify([source.id,'guide-action',row[2]]))!==key)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now};
}
// Ordinary user-selected handoffs may carry a tab-only reference to the
// destination entrance, even when no curated walking route exists yet.
// The map independently checks exact reciprocal native markers.
function guideMapNavigationHint(run,source,dest,key,now=Date.now()){
 const southAlias=source?.region==='Hoenn'&&source?.id==='hoenn:route-112'&&source.name==='Route 112'&&dest?.id==='hoenn:route-111'&&dest.name==='Route 111'&&key===JSON.stringify([source.id,'exits','handoff:hoenn:route-111-south']);
 if(!run?.id||!source?.id||!dest?.id||source.id===dest.id||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(source.region)||dest.region!==source.region||!Number.isSafeInteger(now)||now<run.startedAt||!southAlias&&key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const edges=(a,b)=>(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)===a.region);
 const safe=e=>e&&!e.referenceOnly&&!e.conditional&&!e.oneWay;
 const forward=edges(source,dest),reverse=edges(dest,source);
 if(source.region==='Hoenn'&&((source.id==='hoenn:route-104'&&source.name==='Route 104'&&dest.id==='hoenn:petalburg-woods'&&dest.name==='Petalburg Woods')||(source.id==='hoenn:petalburg-woods'&&source.name==='Petalburg Woods'&&dest.id==='hoenn:route-104'&&dest.name==='Route 104'))){
  const road=source.id==='hoenn:route-104'?forward:reverse,woods=source.id==='hoenn:petalburg-woods'?forward:reverse,plain=e=>safe(e)&&Array.isArray(e.requires)&&!e.requires.length;
  if(road.length===1&&road[0].direction==='between north and south sections'&&plain(road[0])&&woods.length===2&&woods.every(plain)&&woods.some(e=>e.direction==='north exit')&&woods.some(e=>e.direction==='south exit'))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
  return null;
 }
 if(source.region==='Hoenn'&&source.id==='hoenn:route-112'&&source.name==='Route 112'&&dest.id==='hoenn:lavaridge-town'&&dest.name==='Lavaridge Town'&&guideMapStepKey(source,{handoff:dest,advisoryHandoff:true,scriptedHandoff:'hoenn-jagged-lavaridge'})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Hoenn'&&source.id==='hoenn:lavaridge-town'&&source.name==='Lavaridge Town'&&dest.id==='hoenn:route-112'&&dest.name==='Route 112'&&guideMapStepKey(dest,{handoff:source,advisoryHandoff:true,scriptedHandoff:'hoenn-jagged-lavaridge'})===JSON.stringify([dest.id,'exits','handoff:'+source.id])&&forward.length===1&&safe(forward[0]))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 // Scripted one-way narrative handoff: preserve only the chosen map,
 // not an invented walk, arrival tile, or reverse connection.
 if(source.region==='Sinnoh'&&source.id==='sinnoh:route-223'&&source.name==='Route 223'&&dest.id==='sinnoh:victory-road'&&dest.name==='Victory Road'&&forward.length===0&&reverse.length===1&&safe(reverse[0])&&guideMapStepKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:distortion-world'&&source.name==='Distortion World'&&dest.id==='sinnoh:sendoff-spring'&&dest.name==='Sendoff Spring'&&forward.length===1&&!forward[0].referenceOnly&&!forward[0].conditional&&reverse.length===0&&forward[0].direction==='one-way story exit portal after Giratina'&&JSON.stringify(forward[0].requires)==='["Distortion World Giratina defeated"]')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:spear-pillar'&&source.name==='Spear Pillar'&&dest.id==='sinnoh:distortion-world'&&dest.name==='Distortion World'&&forward.length===1&&safe(forward[0])&&reverse.length===0&&forward[0].direction==='Cynthia’s story portal after the commander battle'&&JSON.stringify(forward[0].requires)==='["Spear Pillar commanders defeated"]')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(forward.length!==1||reverse.length!==1||!safe(forward[0])||!safe(reverse[0]))return null;
 if(southAlias&&guideMapStepKey(source,{handoff:dest,scriptedHandoff:'hoenn-route112-south'})===key&&reverse[0].direction==='west; two junctions'&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Hoenn'&&['hoenn:dewford-town>hoenn:route-106','hoenn:route-106>hoenn:dewford-town','hoenn:route-106>hoenn:granite-cave','hoenn:granite-cave>hoenn:route-106','hoenn:route-109>hoenn:slateport-city','hoenn:slateport-city>hoenn:route-109','hoenn:slateport-city>hoenn:route-110','hoenn:route-110>hoenn:slateport-city','hoenn:route-110>hoenn:mauville-city','hoenn:mauville-city>hoenn:route-110','hoenn:fallarbor-town>hoenn:route-114','hoenn:route-114>hoenn:fallarbor-town','hoenn:route-115>hoenn:rustboro-city','hoenn:rustboro-city>hoenn:route-115','hoenn:mauville-city>hoenn:route-117','hoenn:route-117>hoenn:mauville-city','hoenn:route-117>hoenn:verdanturf-town','hoenn:verdanturf-town>hoenn:route-117','hoenn:route-114>hoenn:meteor-falls','hoenn:meteor-falls>hoenn:route-115','hoenn:verdanturf-town>hoenn:rusturf-tunnel','hoenn:rusturf-tunnel>hoenn:verdanturf-town','hoenn:route-112>hoenn:mt-chimney','hoenn:route-103>hoenn:route-110','hoenn:route-119>hoenn:fortree-city','hoenn:fortree-city>hoenn:route-119','hoenn:fortree-city>hoenn:route-120','hoenn:route-120>hoenn:fortree-city','hoenn:route-120>hoenn:route-121','hoenn:route-121>hoenn:route-120','hoenn:route-119>hoenn:weather-institute','hoenn:weather-institute>hoenn:route-119','hoenn:route-121>hoenn:lilycove-city','hoenn:lilycove-city>hoenn:route-121'].includes(source.id+'>'+dest.id)&&((forward[0].requires===null&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)||(Array.isArray(forward[0].requires)&&!forward[0].requires.length&&reverse[0].requires===null&&guideAdvisoryDoorKey(dest,{handoff:source,advisoryHandoff:true})===JSON.stringify([dest.id,'exits','handoff:'+source.id]))))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:sunyshore-city'&&source.name==='Sunyshore City'&&dest.id==='sinnoh:route-223'&&dest.name==='Route 223'&&forward[0].direction==='north; beach'&&JSON.stringify(forward[0].requires)==='["Surf"]'&&reverse[0].direction==='south'&&JSON.stringify(reverse[0].requires)==='["Surf"]')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&['sinnoh:valor-lakefront>sinnoh:route-222','sinnoh:route-222>sinnoh:valor-lakefront','sinnoh:route-222>sinnoh:sunyshore-city'].includes(source.id+'>'+dest.id)&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key&&reverse[0].requires===null&&reverse[0].direction===(source.id==='sinnoh:route-222'&&dest.id==='sinnoh:valor-lakefront'?'east':'west'))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:mt-coronet'&&source.name==='Mt. Coronet'&&dest.id==='sinnoh:spear-pillar'&&dest.name==='Spear Pillar'&&forward[0].direction==='summit approach'&&JSON.stringify(forward[0].requires)==='["Surf","Strength","Rock Climb","Galactic HQ cleared"]'&&reverse[0].direction==='summit approach'&&reverse[0].requires===null)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:veilstone-city'&&source.name==='Veilstone City'&&dest.id==='sinnoh:team-galactic-hq'&&dest.name==='Team Galactic HQ'&&forward[0].direction==='secured HQ entrance'&&JSON.stringify(forward[0].requires)==='["Galactic Key"]'&&reverse[0].direction==='outside'&&reverse[0].requires===null)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:galactic-warehouse'&&source.name==='Galactic Warehouse'&&dest.id==='sinnoh:veilstone-city'&&dest.name==='Veilstone City'&&forward[0].direction==='outside'&&forward[0].requires===null&&reverse[0].direction==='warehouse entrance'&&reverse[0].requires===null)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:veilstone-city'&&source.name==='Veilstone City'&&dest.id==='sinnoh:galactic-warehouse'&&dest.name==='Galactic Warehouse'&&forward[0].direction==='warehouse entrance'&&forward[0].requires===null&&reverse[0].direction==='outside'&&reverse[0].requires===null)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:acuity-lakefront'&&source.name==='Acuity Lakefront'&&dest.id==='sinnoh:lake-acuity'&&dest.name==='Lake Acuity'&&forward[0].direction==='north; elevated lake entrance after Icicle Badge'&&reverse[0].direction==='lake approach after Icicle Badge'&&JSON.stringify(forward[0].requires)==='["Rock Climb"]'&&JSON.stringify(reverse[0].requires)==='["Rock Climb"]')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&['sinnoh:route-217>sinnoh:acuity-lakefront','sinnoh:acuity-lakefront>sinnoh:snowpoint-city','sinnoh:snowpoint-city>sinnoh:acuity-lakefront'].includes(source.id+'>'+dest.id)&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&((source.id==='sinnoh:route-217'&&source.name==='Route 217'&&dest.name==='Acuity Lakefront'&&forward[0].direction==='north'&&reverse[0].direction==='south'&&reverse[0].requires===null)||(source.id==='sinnoh:acuity-lakefront'&&source.name==='Acuity Lakefront'&&dest.name==='Snowpoint City'&&forward[0].direction==='east'&&reverse[0].direction==='west'&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length)||(source.id==='sinnoh:snowpoint-city'&&source.name==='Snowpoint City'&&dest.name==='Acuity Lakefront'&&forward[0].direction==='west'&&reverse[0].direction==='east'&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length)))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:celestic-town'&&source.name==='Celestic Town'&&dest.id==='sinnoh:route-211'&&dest.name==='Route 211'&&forward[0].direction==='west'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&reverse[0].direction==='east side'&&reverse[0].requires===null)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:jubilife-city'&&source.name==='Jubilife City'&&dest.id==='sinnoh:route-218'&&dest.name==='Route 218'&&forward[0].direction==='west'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&reverse[0].requires===null&&reverse[0].direction==='east')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&source.id==='sinnoh:solaceon-ruins'&&source.name==='Solaceon Ruins'&&dest.id==='sinnoh:solaceon-town'&&dest.name==='Solaceon Town'&&forward[0].direction==='west approach'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&reverse[0].requires===null&&guideAdvisoryDoorKey(dest,{handoff:source,advisoryHandoff:true})===JSON.stringify([dest.id,'exits','handoff:'+source.id]))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Sinnoh'&&['sinnoh:twinleaf-town>sinnoh:route-201','sinnoh:route-201>sinnoh:twinleaf-town','sinnoh:route-201>sinnoh:verity-lakefront','sinnoh:verity-lakefront>sinnoh:route-201','sinnoh:verity-lakefront>sinnoh:lake-verity','sinnoh:lake-verity>sinnoh:verity-lakefront','sinnoh:route-201>sinnoh:sandgem-town','sinnoh:sandgem-town>sinnoh:route-201','sinnoh:sandgem-town>sinnoh:route-202','sinnoh:route-202>sinnoh:sandgem-town','sinnoh:route-202>sinnoh:jubilife-city','sinnoh:jubilife-city>sinnoh:route-202','sinnoh:jubilife-city>sinnoh:route-203','sinnoh:route-203>sinnoh:jubilife-city','sinnoh:jubilife-city>sinnoh:route-204','sinnoh:route-204>sinnoh:jubilife-city','sinnoh:route-204>sinnoh:ravaged-path','sinnoh:ravaged-path>sinnoh:route-204','sinnoh:route-204>sinnoh:floaroma-town','sinnoh:floaroma-town>sinnoh:route-204','sinnoh:floaroma-town>sinnoh:floaroma-meadow','sinnoh:floaroma-meadow>sinnoh:floaroma-town','sinnoh:floaroma-town>sinnoh:route-205','sinnoh:route-205>sinnoh:floaroma-town','sinnoh:route-205>sinnoh:valley-windworks','sinnoh:valley-windworks>sinnoh:route-205','sinnoh:route-205>sinnoh:eterna-forest','sinnoh:eterna-forest>sinnoh:route-205','sinnoh:eterna-city>sinnoh:route-206','sinnoh:route-206>sinnoh:route-207','sinnoh:route-208>sinnoh:hearthome-city','sinnoh:hearthome-city>sinnoh:route-209','sinnoh:route-205>sinnoh:eterna-city','sinnoh:eterna-city>sinnoh:route-205','sinnoh:route-209>sinnoh:solaceon-town','sinnoh:solaceon-town>sinnoh:route-209','sinnoh:solaceon-town>sinnoh:route-210','sinnoh:route-210>sinnoh:solaceon-town','sinnoh:route-210>sinnoh:route-215','sinnoh:route-215>sinnoh:route-210','sinnoh:solaceon-town>sinnoh:solaceon-ruins','sinnoh:route-215>sinnoh:veilstone-city','sinnoh:veilstone-city>sinnoh:route-214','sinnoh:route-214>sinnoh:valor-lakefront','sinnoh:valor-lakefront>sinnoh:route-214','sinnoh:valor-lakefront>sinnoh:route-213','sinnoh:route-213>sinnoh:valor-lakefront','sinnoh:route-213>sinnoh:pastoria-city','sinnoh:pastoria-city>sinnoh:route-213','sinnoh:route-210>sinnoh:celestic-town','sinnoh:route-218>sinnoh:canalave-city','sinnoh:valor-lakefront>sinnoh:lake-valor','sinnoh:route-211>sinnoh:mt-coronet','sinnoh:mt-coronet>sinnoh:route-216','sinnoh:route-216>sinnoh:route-217','sinnoh:route-217>sinnoh:route-216','sinnoh:acuity-lakefront>sinnoh:route-217'].includes(source.id+'>'+dest.id)&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Hoenn'&&['hoenn:route-121>hoenn:route-122','hoenn:route-122>hoenn:route-121','hoenn:route-122>hoenn:mt-pyre','hoenn:mt-pyre>hoenn:route-122','hoenn:jagged-pass>hoenn:magma-hideout','hoenn:magma-hideout>hoenn:jagged-pass','hoenn:lilycove-city>hoenn:aqua-hideout','hoenn:aqua-hideout>hoenn:lilycove-city','hoenn:sootopolis-city>hoenn:cave-of-origin','hoenn:cave-of-origin>hoenn:sootopolis-city','hoenn:mossdeep-city>hoenn:mossdeep-space-center','hoenn:mossdeep-space-center>hoenn:mossdeep-city','hoenn:route-128>hoenn:seafloor-cavern','hoenn:seafloor-cavern>hoenn:route-128','hoenn:route-126>hoenn:sootopolis-city','hoenn:sootopolis-city>hoenn:route-126','hoenn:route-131>hoenn:sky-pillar','hoenn:ever-grande-city>hoenn:victory-road','hoenn:sky-pillar>hoenn:route-131','hoenn:lilycove-city>hoenn:route-124','hoenn:route-124>hoenn:lilycove-city','hoenn:route-124>hoenn:mossdeep-city','hoenn:mossdeep-city>hoenn:route-124','hoenn:mossdeep-city>hoenn:route-127','hoenn:route-127>hoenn:mossdeep-city','hoenn:route-127>hoenn:route-128','hoenn:route-128>hoenn:route-127','hoenn:route-127>hoenn:route-126','hoenn:route-126>hoenn:route-127','hoenn:route-128>hoenn:route-129','hoenn:route-129>hoenn:route-128','hoenn:route-129>hoenn:route-130','hoenn:route-130>hoenn:route-129','hoenn:route-130>hoenn:route-131','hoenn:route-131>hoenn:route-130','hoenn:route-131>hoenn:pacifidlog-town','hoenn:pacifidlog-town>hoenn:route-131','hoenn:route-128>hoenn:ever-grande-city','hoenn:ever-grande-city>hoenn:route-128'].includes(source.id+'>'+dest.id)&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Hoenn'&&source.id==='hoenn:route-103'&&dest.id==='hoenn:route-110'&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 if(source.region==='Hoenn'&&source.id==='hoenn:mt-chimney'&&dest.id==='hoenn:jagged-pass'&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
 // Explicitly selected map handoffs across these original story gates can
 // retain an entrance reference. Unknown requirements remain unknown, and
 // the hint neither opens a gate nor records physical travel.
 if(source.region==='Johto'&&['johto:goldenrod-city>johto:route-35','johto:route-35>johto:national-park','johto:national-park>johto:route-36','johto:ecruteak-city>johto:burned-tower','johto:ecruteak-city>johto:route-38','johto:olivine-city>johto:glitter-lighthouse','johto:route-38>johto:ecruteak-city','johto:ecruteak-city>johto:route-42','johto:mahogany-town>johto:route-43','johto:route-43>johto:mahogany-town','johto:mahogany-town>johto:team-rocket-hq','johto:team-rocket-hq>johto:mahogany-town','johto:route-44>johto:ice-path','johto:ice-path>johto:blackthorn-city','johto:blackthorn-city>johto:dragon-s-den','johto:goldenrod-radio-tower>johto:goldenrod-city','johto:goldenrod-city>johto:goldenrod-tunnel','johto:goldenrod-tunnel>johto:goldenrod-city','johto:dragon-s-den>johto:blackthorn-city','johto:ecruteak-city>johto:bellchime-trail','johto:bellchime-trail>johto:bell-tower','johto:bellchime-trail>johto:ecruteak-city','johto:bell-tower>johto:bellchime-trail','johto:route-46>johto:route-29'].includes(source.id+'>'+dest.id)&&guideAdvisoryDoorKey(source,{handoff:dest,advisoryHandoff:true})===key)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};

 const biancaKey=JSON.stringify([source.id,'trainers','npc:unova:castelia-city:rival-bianca']);
 const casteliaGate=guideCasteliaGateDeparture(source,{handoff:dest,advisoryHandoff:true},biancaKey);
 const cherenKey=JSON.stringify([source.id,'trainers','npc:unova:route-4:rival-cheren']);
 const nimbasaGate=guideNimbasaGateDeparture(source,{handoff:dest,advisoryHandoff:true},cherenKey);
 const elesaKey=JSON.stringify([source.id,'guide-action','nimbasa-bolt-badge']),westGate=guideNimbasaWestDeparture(source,{handoff:dest,advisoryHandoff:true},elesaKey);
 // An explicit player-selected navigation reference only. History below
 // requires the actual latest corresponding victory.
 if(casteliaGate||nimbasaGate||westGate)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,...(casteliaGate?{casteliaGate:true}:nimbasaGate?{nimbasaGate:true}:{nimbasaWest:true})};
 if(billReturnBoundary(source,dest)==='bill-return')return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,billReturn:true};
 if(source.id==='kanto:cerulean-city'&&source.region==='Kanto'&&source.name==='Cerulean City'&&dest.id==='kanto:route-5'&&dest.name==='Route 5'&&forward[0].direction==='south'&&reverse[0].direction==='north'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,ceruleanSouth:true};
 // A first-story ship return is an explicit reference only; the reverse
 // boarding gate is deliberately not relaxed into an unconditional edge.
 if(source.id==='kanto:s-s-anne'&&source.name==='S.S. Anne'&&source.region==='Kanto'&&dest.id==='kanto:vermilion-city'&&dest.name==='Vermilion City'&&forward[0].direction==='harbor'&&reverse[0].direction==='harbor'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&JSON.stringify(reverse[0].requires)===JSON.stringify(['S.S. Ticket acquired','S.S. Anne boarding available']))return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,shipGymArrival:true};
 if(source.id==='kanto:vermilion-city'&&source.name==='Vermilion City'&&source.region==='Kanto'&&dest.id==='kanto:route-6'&&dest.name==='Route 6'&&forward[0].direction==='north'&&reverse[0].direction==='south'&&Array.isArray(forward[0].requires)&&!forward[0].requires.length&&Array.isArray(reverse[0].requires)&&!reverse[0].requires.length)return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,vermilionNorth:true};
 if(!Array.isArray(reverse[0].requires)||reverse[0].requires.length)return null;
 const nuvema=source.id==='unova:nuvema-town'&&dest.id==='unova:route-1'&&forward[0].direction==='north'&&forward[0].requires===null;
 if(!nuvema&&(!Array.isArray(forward[0].requires)||forward[0].requires.length))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true};
}
// A second, explicit Guide handoff may retain the validated Ticket return
// reference. Do not reconstruct it from an arbitrary city selection or mark.
function guideMapCeruleanReturnHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(billReturnBoundary(source,dest)!=='cerulean-return'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||via?.billReturn!==true||via.ceruleanReturn||via.area!==source.id||via.source!=='kanto:route-25'||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now);
 if(prior?.fromArea!=='Route 25'||prior.navigationOnly!==true||prior.key!==JSON.stringify(['kanto:route-25','exits','handoff:kanto:route-24']))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,ceruleanReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,billReturn:true}};
}
// Preserve the explicit Route 6 handoff only when it follows the south
// Underground Path exit. This does not certify the road crossing or boarding.
function guideMapVermilionArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-6'||source.name!=='Route 6'||dest?.id!=='kanto:vermilion-city'||dest.name!=='Vermilion City'||via?.source!=='kanto:underground-route-5-6'||via.area!==source.id||via.vermilionArrival||via.ceruleanReturn||via.navigationOnly!==undefined&&via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const next=guideMapNavigationHint(run,source,dest,key,now),prior=guideMapArrivalReference(run,source,routes,history,via,now);
 if(!next||prior?.fromArea!=='Underground Route 5-6'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id]))return null;
 return {...next,vermilionArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,...(via.navigationOnly?{navigationOnly:true}:{})}};
}
function guideVermilionTicketKey(route,target,arrival){
 const dest=target?.handoff,edges=(route?.connections||[]).filter(e=>e.name==='S.S. Anne'&&(e.region||route.region)==='Kanto'),e=edges[0];
 return route?.id==='kanto:vermilion-city'&&route.region==='Kanto'&&route.name==='Vermilion City'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:s-s-anne'&&dest.name==='S.S. Anne'&&dest.region==='Kanto'&&edges.length===1&&e.direction==='harbor'&&!e.referenceOnly&&!e.conditional&&!e.oneWay&&JSON.stringify(e.requires)===JSON.stringify(['S.S. Ticket acquired','S.S. Anne boarding available'])&&arrival?.vermilionArrival===true&&arrival.fromArea==='Route 6'&&arrival.key===JSON.stringify(['kanto:route-6','exits','handoff:kanto:vermilion-city'])?JSON.stringify([route.id,'exits','handoff:kanto:s-s-anne']):null;
}
// Selecting the next ship map after the ticket-check approach requests an
// original exterior reference, not the fact of boarding or an arrival tile.
function guideMapShipBoardingHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||via?.vermilionArrival!==true||via.shipBoarding||source?.id!=='kanto:vermilion-city'||dest?.id!=='kanto:s-s-anne'||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const checked=guideMapArrivalReference(run,source,routes,history,via,now);
 const rows=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run.id&&x.areaId==='kanto:route-25'&&x.objective===JSON.stringify(['kanto:route-25','items','ss-ticket'])&&x.kind==='item-collected'&&x.source==='manual-reviewed-observation'&&label(x.evidence)&&x.at>=run.startedAt&&x.at<=via.at);
 if(rows.length!==1||key!==guideVermilionTicketKey(source,{advisoryHandoff:true,handoff:dest},checked))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,shipBoarding:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,vermilionArrival:true,via:via.via}};
}
// Carry the explicitly selected north tunnel return into Cerulean after
// Surge and Cut. Older Cerulean marks do not identify the current arrival.
function guideMapCeruleanEastHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-5'||source.name!=='Route 5'||dest?.id!=='kanto:cerulean-city'||dest.name!=='Cerulean City'||via?.source!=='kanto:underground-route-5-6'||via.area!==source.id||via.ceruleanEastReturn||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const next=guideMapNavigationHint(run,source,dest,key,now),prior=guideMapArrivalReference(run,source,routes,history,via,now);
 if(!next||prior?.fromArea!=='Underground Route 5-6'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id]))return null;
 const events=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now),latest=events.reduce((m,x)=>Math.max(m,x.at),-1),last=events.filter(x=>x.at===latest);
 const exact=(area,kind,id,event)=>events.filter(x=>x.areaId===area&&x.objective===JSON.stringify([area,kind,id])&&x.kind===event&&x.source==='manual-reviewed-observation'&&label(x.evidence));
 const cut=exact('kanto:s-s-anne','items','hm-cut-12','item-collected'),surge=exact('kanto:vermilion-city','trainers','npc:kanto:vermilion-city:gym-leader-lt-surge','trainer-victory');
 if(cut.length!==1||surge.length!==1||last.length!==1||last[0]!==surge[0]||cut[0].at>=surge[0].at||surge[0].at>via.at)return null;
 return {...next,ceruleanEastReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true}};
}
function guideCeruleanEastKey(route,target,arrival){
 const dest=target?.handoff,edges=(route?.connections||[]).filter(e=>e.name==='Route 9'&&(e.region||route.region)==='Kanto'),e=edges[0];
 return route?.id==='kanto:cerulean-city'&&route.region==='Kanto'&&route.name==='Cerulean City'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:route-9'&&dest.name==='Route 9'&&dest.region==='Kanto'&&edges.length===1&&e.direction==='east'&&!e.referenceOnly&&!e.conditional&&!e.oneWay&&JSON.stringify(e.requires)===JSON.stringify(['Cut'])&&arrival?.ceruleanEastReturn===true&&arrival.fromArea==='Route 5'&&arrival.key===JSON.stringify(['kanto:route-5','exits','handoff:kanto:cerulean-city'])?JSON.stringify([route.id,'exits','handoff:kanto:route-9']):null;
}
// Explicitly selecting the Cut-gated Route 9 reference does not certify
// tree removal or the city border crossing. Keep the selected approach.
function guideMapRoute9ArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||via?.ceruleanEastReturn!==true||source?.id!=='kanto:cerulean-city'||dest?.id!=='kanto:route-9'||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const checked=guideMapArrivalReference(run,source,routes,history,via,now);
 if(key!==guideCeruleanEastKey(source,{advisoryHandoff:true,handoff:dest},checked))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,route9Arrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,ceruleanEastReturn:true,via:via.via}};
}
function guideRoute9EastKey(route,target,arrival){
 const dest=target?.handoff,edges=(route?.connections||[]).filter(e=>e.name==='Route 10'&&(e.region||route.region)==='Kanto'),e=edges[0];
 return route?.id==='kanto:route-9'&&route.region==='Kanto'&&route.name==='Route 9'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:route-10'&&dest.name==='Route 10'&&dest.region==='Kanto'&&edges.length===1&&e.direction==='connection reported by Route 10 source'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay&&arrival?.route9Arrival===true&&arrival.fromArea==='Cerulean City'&&arrival.key===JSON.stringify(['kanto:cerulean-city','exits','handoff:kanto:route-9'])?JSON.stringify([route.id,'exits','handoff:kanto:route-10']):null;
}
// The Route 9 advisory continuation carries a map reference, never a
// completed Cut action, observation of travel, or unlocked cave route.
function guideMapRoute10ArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||via?.route9Arrival!==true||source?.id!=='kanto:route-9'||dest?.id!=='kanto:route-10'||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const checked=guideMapArrivalReference(run,source,routes,history,via,now);
 if(key!==guideRoute9EastKey(source,{advisoryHandoff:true,handoff:dest},checked))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,route10Arrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route9Arrival:true,via:via.via}};
}
function guideRoute10RockKey(route,target,arrival){
 const dest=target?.handoff,edges=(route?.connections||[]).filter(e=>e.name==='Rock Tunnel'&&(e.region||route.region)==='Kanto'),e=edges[0];
 return route?.id==='kanto:route-10'&&route.region==='Kanto'&&route.name==='Route 10'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:rock-tunnel'&&dest.name==='Rock Tunnel'&&dest.region==='Kanto'&&edges.length===1&&e.direction==='two mouths'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay&&arrival?.route10Arrival===true&&arrival.fromArea==='Route 9'&&arrival.key===JSON.stringify(['kanto:route-9','exits','handoff:kanto:route-10'])?JSON.stringify([route.id,'exits','handoff:kanto:rock-tunnel']):null;
}
// A completed Rock Tunnel crossing identifies the original southern mouth
// reference, not the player's observed tile. Require the exact latest manual
// story action before offering the advisory Route 10 departure to Lavender.
function guideRoute10SouthKey(run,route,target,arrival,history,now=Date.now()){
 if(!run?.id||!Number.isSafeInteger(now))return null;
 const dest=target?.handoff,edges=(route?.connections||[]).filter(e=>e.name==='Lavender Town'&&(e.region||route.region)==='Kanto'),e=edges[0],events=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run?.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now),latest=events.reduce((m,x)=>Math.max(m,x.at),-1),last=events.filter(x=>x.at===latest),mark=last[0];
 return route?.id==='kanto:route-10'&&route.region==='Kanto'&&route.name==='Route 10'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:lavender-town'&&dest.name==='Lavender Town'&&dest.region==='Kanto'&&edges.length===1&&e.direction==='south approach'&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay&&arrival?.fromArea==='Rock Tunnel'&&arrival.key===JSON.stringify(['kanto:rock-tunnel','exits','kanto-rock-tunnel-cross'])&&last.length===1&&mark.areaId==='kanto:rock-tunnel'&&mark.objective===JSON.stringify(['kanto:rock-tunnel','guide-action','kanto-rock-tunnel-cross'])&&mark.kind==='story-action'&&mark.source==='manual-reviewed-observation'&&label(mark.evidence)?JSON.stringify([route.id,'exits','handoff:'+dest.id]):null;
}
// Continue the selected advisory south Route 10 departure to Lavender.
// The latest marked Rock Tunnel crossing is required, not arbitrary travel.
function guideMapLavenderArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-10'||dest?.id!=='kanto:lavender-town'||!Number.isSafeInteger(now))return null;
 const checked=guideMapArrivalReference(run,source,routes,history,via,now);
 if(key!==guideRoute10SouthKey(run,source,{advisoryHandoff:true,handoff:dest},checked,history,now))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,lavenderArrival:true};
}
// Continue the explicitly selected Lavender west boundary, not arbitrary
// entry into Route 8 or an assumed Saffron gate clearance.
function guideMapRoute8ArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||via?.lavenderArrival!==true||source?.id!=='kanto:lavender-town'||dest?.id!=='kanto:route-8'||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const checked=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||checked?.lavenderArrival!==true||checked.fromArea!=='Route 10')return null;
 return {...next,route8Arrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,lavenderArrival:true}};
}
// Explicit west tunnel exit then Route 7→Celadon carries an original
// compatible city arrival reference, not proof of a border crossing.
function guideMapCeladonArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-7'||source.name!=='Route 7'||dest?.id!=='kanto:celadon-city'||dest.name!=='Celadon City'||via?.source!=='kanto:underground-route-7-8'||via.area!==source.id||via.celadonArrival||via.navigationOnly!==undefined&&via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const next=guideMapNavigationHint(run,source,dest,key,now),prior=guideMapArrivalReference(run,source,routes,history,via,now);
 if(!next||prior?.fromArea!=='Underground Route 7-8'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id]))return null;
 return {...next,celadonArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,...(via.navigationOnly?{navigationOnly:true}:{})}};
}
// Carry the selected original Hideout street return into Route 7 only
// while the exact Scope pickup remains the latest manual observation.
function guideMapRoute7EastArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:celadon-city'||source.name!=='Celadon City'||dest?.id!=='kanto:route-7'||dest.name!=='Route 7'||via?.source!=='kanto:rocket-game-corner'||via.area!==source.id||via.navigationOnly!==true||via.route7EastArrival||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 const events=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now),latest=events.reduce((m,x)=>Math.max(m,x.at),-1),last=events.filter(x=>x.at===latest),mark=last[0];
 if(!next||prior?.fromArea!=='Rocket Game Corner'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id])||last.length!==1||mark.areaId!==via.source||mark.objective!==JSON.stringify([via.source,'items','silph-scope-18'])||mark.kind!=='item-collected'||mark.source!=='manual-reviewed-observation'||!label(mark.evidence)||mark.at>via.at)return null;
 return {...next,route7EastArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true}};
}
function guideMapLavenderTowerArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-8'||source.name!=='Route 8'||dest?.id!=='kanto:lavender-town'||dest.name!=='Lavender Town'||via?.source!=='kanto:underground-route-7-8'||via.area!==source.id||via.navigationOnly!==undefined||via.lavenderTowerArrival||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 const events=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now),latest=events.reduce((m,x)=>Math.max(m,x.at),-1),last=events.filter(x=>x.at===latest),mark=last[0];
 if(!next||prior?.fromArea!=='Underground Route 7-8'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id])||last.length!==1||mark.areaId!=='kanto:rocket-game-corner'||mark.objective!==JSON.stringify(['kanto:rocket-game-corner','items','silph-scope-18'])||mark.kind!=='item-collected'||mark.source!=='manual-reviewed-observation'||!label(mark.evidence)||mark.at>via.at)return null;
 return {...next,lavenderTowerArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at}};
}
// A second selected coastal transition must retain the exact Route12
// obstruction mark and the previous Route13 arrival. The catalog's
// advisory direction is not converted into an actual access claim.
function guideMapRoute14WestArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-13'||source.name!=='Route 13'||dest?.id!=='kanto:route-14'||dest.name!=='Route 14'||via?.source!=='kanto:route-12'||via.area!==source.id||via.navigationOnly!==true||via.route14WestArrival||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||prior?.route13SouthArrival!==true||prior.fromArea!=='Route 12'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id]))return null;
 return {...next,route14WestArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true}};
}
function guideMapRoute15WestArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-14'||source.name!=='Route 14'||dest?.id!=='kanto:route-15'||dest.name!=='Route 15'||via?.source!=='kanto:route-13'||via.area!==source.id||via.navigationOnly!==true||via.route14WestArrival!==true||via.route15WestArrival||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now),before=via.via;
 if(!next||prior?.route14WestArrival!==true||prior.fromArea!=='Route 13'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id])||!before)return null;
 return {...next,route15WestArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route14WestArrival:true,via:{runId:before.runId,source:before.source,area:before.area,key:before.key,at:before.at,navigationOnly:true}}};
}
function guideMapFuchsiaArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-15'||source.name!=='Route 15'||dest?.id!=='kanto:fuchsia-city'||dest.name!=='Fuchsia City'||via?.source!=='kanto:route-14'||via.area!==source.id||via.navigationOnly!==true||via.route15WestArrival!==true||via.fuchsiaArrival||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now),before=via.via,first=before?.via;
 if(!next||prior?.route15WestArrival!==true||prior.fromArea!=='Route 14'||prior.key!==JSON.stringify([via.source,'exits','handoff:'+source.id])||!before||!first)return null;
 return {...next,fuchsiaArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route15WestArrival:true,via:{runId:before.runId,source:before.source,area:before.area,key:before.key,at:before.at,navigationOnly:true,route14WestArrival:true,via:{runId:first.runId,source:first.source,area:first.area,key:first.key,at:first.at,navigationOnly:true}}}};
}
// Opening the Safari map after Koga is a selected reference, not
// payment, admission or a player-position observation.
function guideMapSafariArrivalHint(run,source,dest,history,key,now=Date.now()){
 if(!Number.isSafeInteger(now)||!run?.id||now<run.startedAt||key!==JSON.stringify(['kanto:fuchsia-city','exits','handoff:kanto:safari-zone']))return null;
 const previous=JSON.stringify(['kanto:fuchsia-city','trainers','npc:kanto:fuchsia-city:gym-leader-koga']);
 const plan=guideKantoSafariDeparture(run,source,{handoff:dest,advisoryHandoff:true},history,new Set([previous]),now);
 const reverse=(dest?.connections||[]).filter(e=>e.name==='Fuchsia City'&&(e.region||dest.region)==='Kanto'),e=reverse[0];
 if(plan?.goal!==key||reverse.length!==1||e.direction!=='entrance'||e.referenceOnly||e.oneWay||e.conditional||JSON.stringify(e.requires)!=='[]')return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,safariArrival:true};
}
// The chosen return to Fuchsia is only a reference from the original
// Safari gate after separately observed Gold Teeth and Surf receipts.
function guideMapSafariReturnHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||!Number.isSafeInteger(now)||now<run.startedAt||source?.id!=='kanto:safari-zone'||source.region!=='Kanto'||source.name!=='Safari Zone'||dest?.id!=='kanto:fuchsia-city'||dest.region!=='Kanto'||dest.name!=='Fuchsia City'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const gold=JSON.stringify([source.id,'items','gold-teeth-10']),surf=JSON.stringify([source.id,'items','hm-surf-12']);
 if(guideMapObjectiveKey(source,gold)!==gold||guideMapObjectiveKey(source,surf)!==surf||guideMapStepKey(source,{handoff:dest})!==key)return null;
 const reverse=(dest.connections||[]).filter(e=>e.name===source.name&&(e.region||dest.region)==='Kanto'),e=reverse[0];
 if(reverse.length!==1||e.referenceOnly||e.oneWay||e.direction!=='north entrance'||JSON.stringify(e.requires)!=='["Safari admission fee payable (per visit)"]')return null;
 const {prior}=guideMapProgressContext(run,source,history,new Set([gold,surf]),now);
 if(prior.length!==1||prior[0]!==surf)return null;
 const marks=id=>(history||[]).filter(m=>m?.runId===run.id&&m.objective===id);
 const a=marks(gold),b=marks(surf),valid=m=>m.areaId===source.id&&m.kind==='item-collected'&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&Number.isSafeInteger(m.at)&&m.at>=run.startedAt&&m.at<=now;
 if(a.length!==1||b.length!==1||!valid(a[0])||!valid(b[0])||a[0].at>=b[0].at)return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,safariReturn:true};
}
function guideMapWardenEastArrivalHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:fuchsia-city'||source.name!=='Fuchsia City'||source.region!=='Kanto'||dest?.id!=='kanto:route-15'||dest.name!=='Route 15'||dest.region!=='Kanto')return null;
 const next=guideMapNavigationHint(run,source,dest,key,now),receipt=JSON.stringify([source.id,'items','strength']);
 if(!next||guideMapObjectiveKey(source,receipt)!==receipt)return null;
 const {prior}=guideMapProgressContext(run,source,history,new Set([receipt]),now),hits=(history||[]).filter(m=>m?.runId===run.id&&m.objective===receipt),m=hits[0];
 if(prior.length!==1||prior[0]!==receipt||hits.length!==1||m.areaId!==source.id||m.kind!=='item-collected'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||!Number.isSafeInteger(m.at)||m.at<run.startedAt||m.at>now)return null;
 return {...next,wardenEastArrival:true};
}
function guideMapRoute14EastReturnHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-15'||source.name!=='Route 15'||dest?.id!=='kanto:route-14'||dest.name!=='Route 14'||via?.wardenEastArrival!==true||via.source!=='kanto:fuchsia-city'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||prior?.wardenEastArrival!==true||prior.fromArea!=='Fuchsia City')return null;
 return {...next,route14EastReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,wardenEastArrival:true}};
}
function guideRoute13NorthReturnKey(route,target,arrival){
 const dest=target?.handoff,key=JSON.stringify([route?.id,'exits','handoff:'+dest?.id]);
 return route?.id==='kanto:route-13'&&route.region==='Kanto'&&route.name==='Route 13'&&target?.advisoryHandoff===true&&!target.done&&!target.action&&!target.travelHandoff&&dest?.id==='kanto:route-12'&&dest.name==='Route 12'&&dest.region==='Kanto'&&arrival?.route13NorthReturn===true&&arrival.navigationOnly===true&&arrival.fromArea==='Route 14'&&arrival.key===JSON.stringify(['kanto:route-14','exits','handoff:kanto:route-13'])&&guideMapNavigationHint({id:'reference',startedAt:0},route,dest,key,0)?key:null;
}
function guideMapRoute13NorthReturnHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-14'||source.name!=='Route 14'||dest?.id!=='kanto:route-13'||dest.name!=='Route 13'||via?.route14EastReturn!==true||via.source!=='kanto:route-15'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now||!via.via)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||prior?.route14EastReturn!==true||prior.fromArea!=='Route 15')return null;
 const first=via.via;
 return {...next,route13NorthReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route14EastReturn:true,via:{runId:first.runId,source:first.source,area:first.area,key:first.key,at:first.at,navigationOnly:true,wardenEastArrival:true}}};
}
function guideMapRoute12NorthReturnHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-13'||source.name!=='Route 13'||dest?.id!=='kanto:route-12'||dest.name!=='Route 12'||via?.route13NorthReturn!==true||via.source!=='kanto:route-14'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now||!via.via?.via)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 const events=(Array.isArray(history)?history:[]).filter(x=>x?.runId===run.id&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now),obstructions=events.filter(x=>x.areaId===dest.id&&x.objective===JSON.stringify([dest.id,'guide-action','kanto-route12-snorlax']));
 if(!next||prior?.route13NorthReturn!==true||prior.fromArea!=='Route 14'||obstructions.length!==1||obstructions[0].kind!=='story-action'||obstructions[0].source!=='manual-reviewed-observation'||!label(obstructions[0].evidence)||obstructions[0].at>=via.via.via.at)return null;
 const second=via.via,first=second.via;
 return {...next,route12NorthReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route13NorthReturn:true,via:{runId:second.runId,source:second.source,area:second.area,key:second.key,at:second.at,navigationOnly:true,route14EastReturn:true,via:{runId:first.runId,source:first.source,area:first.area,key:first.key,at:first.at,navigationOnly:true,wardenEastArrival:true}}}};
}
function guideMapLavenderCoastReturnHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:route-12'||source.name!=='Route 12'||dest?.id!=='kanto:lavender-town'||dest.name!=='Lavender Town'||via?.route12NorthReturn!==true||via.source!=='kanto:route-13'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now||!via.via?.via?.via)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||prior?.route12NorthReturn!==true||prior.fromArea!=='Route 13')return null;
 const a=via.via,b=a.via,c=b.via;
 return {...next,lavenderCoastReturn:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,route12NorthReturn:true,via:{runId:a.runId,source:a.source,area:a.area,key:a.key,at:a.at,navigationOnly:true,route13NorthReturn:true,via:{runId:b.runId,source:b.source,area:b.area,key:b.key,at:b.at,navigationOnly:true,route14EastReturn:true,via:{runId:c.runId,source:c.source,area:c.area,key:c.key,at:c.at,navigationOnly:true,wardenEastArrival:true}}}}};
}
function guideMapRoute8TeaArrivalHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='kanto:lavender-town'||source.name!=='Lavender Town'||dest?.id!=='kanto:route-8'||dest.name!=='Route 8'||via?.lavenderCoastReturn!==true||via.source!=='kanto:route-12'||via.area!==source.id||via.navigationOnly!==true||!Number.isSafeInteger(via.at)||via.at>now||!via.via?.via?.via?.via)return null;
 const prior=guideMapArrivalReference(run,source,routes,history,via,now),next=guideMapNavigationHint(run,source,dest,key,now);
 if(!next||prior?.lavenderCoastReturn!==true||prior.fromArea!=='Route 12')return null;
 const snapshot=(v,flag,previous)=>({runId:v.runId,source:v.source,area:v.area,key:v.key,at:v.at,navigationOnly:true,[flag]:true,...(previous?{via:previous}:{})});
 const a=via.via,b=a.via,c=b.via,d=c.via;
 return {...next,route8TeaArrival:true,via:snapshot(via,'lavenderCoastReturn',snapshot(a,'route12NorthReturn',snapshot(b,'route13NorthReturn',snapshot(c,'route14EastReturn',snapshot(d,'wardenEastArrival')))))};
}
// The original bridge surface has no measured arrival tile. Preserve the
// explicit selected route through the two named areas only after the
// current run's unique latest manual Dragon Skull observation.
// On a flexible completion run, optional city pages do not replace the
// explicitly chosen west departure when Lenora is the latest confirmed
// story action. This changes presentation, not any completion marks.
function guideNacreneWestHandoff(run,route,target,history,now=Date.now()){
 if(!run?.id||route?.id!=='unova:nacrene-city'||route.region!=='Unova'||target?.done||target?.travelHandoff||target?.advisoryHandoff||target?.handoff?.id!=='unova:pinwheel-forest'||target.handoff.region!=='Unova'||!Array.isArray(history))return false;
 const key=JSON.stringify([route.id,'guide-action','nacrene-basic-badge']),action=guideActionTarget(route,key),rows=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),marks=rows.filter(x=>x.objective===key),m=marks[0];
 if(!action||[...rows,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now))return false;
 return marks.length===1&&m.areaId===route.id&&m.kind==='story-action'&&m.source==='manual-reviewed-observation'&&m.scope===action.scope&&label(m.evidence)&&rows.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guidePinwheelBridgeHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:pinwheel-forest'||source.name!=='Pinwheel Forest'||source.region!=='Unova'||dest?.id!=='unova:skyarrow-bridge'||dest.name!=='Skyarrow Bridge'||dest.region!=='Unova'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edges=(a,b,direction,requires)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region);return rows.length===1&&rows[0].direction===direction&&JSON.stringify(rows[0].requires)===JSON.stringify(requires)&&!rows[0].referenceOnly&&!rows[0].conditional&&!rows[0].oneWay;};
 if(!edges(source,dest,'bridge side',[])||!edges(dest,source,'forest gate',null))return null;
 const events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),skull=JSON.stringify([source.id,'items','skull']),rows=events.filter(x=>x.objective===skull),m=rows[0];
 if([...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||rows.length!==1||m.areaId!==source.id||m.kind!=='item-collected'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,pinwheelBridgeArrival:true};
}
function guideSkyarrowCasteliaHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:skyarrow-bridge'||source.name!=='Skyarrow Bridge'||source.region!=='Unova'||dest?.id!=='unova:castelia-city'||dest.name!=='Castelia City'||dest.region!=='Unova'||via?.pinwheelBridgeArrival!==true||via.navigationOnly!==true||via.runId!==run.id||via.area!==source.id||via.source!=='unova:pinwheel-forest'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now||!Array.isArray(routes))return null;
 const from=(source.connections||[]).filter(x=>x.name===dest.name&&(x.region||source.region)===source.region),back=(dest.connections||[]).filter(x=>x.name===source.name&&(x.region||dest.region)===dest.region);
 if(from.length!==1||back.length!==1||from[0].direction!=='city gate'||back[0].direction!=='east'||from[0].requires!==null||back[0].requires!==null||[from[0],back[0]].some(x=>x.referenceOnly||x.conditional||x.oneWay))return null;
 const forest=routes.filter(r=>r.id===via.source);if(forest.length!==1||!guidePinwheelBridgeHint(run,forest[0],source,history,via.key,via.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,skyarrowCasteliaArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,pinwheelBridgeArrival:true}};
}
// Selected bridge travel is navigation-only after the recorded lowering
// scene. It neither marks the crossing nor manufactures access.
function guideColdStorageReturnCue(run,route,target,history,now=Date.now()){
 const dest=target?.handoff,key=JSON.stringify(['unova:cold-storage','guide-action','cold-storage-plasma']);
 if(!run?.id||route?.id!=='unova:cold-storage'||route.region!=='Unova'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:driftveil-city'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const action=guideActionTarget(route,key),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),marks=events.filter(x=>x.objective===key),m=marks[0];
 return !!action&&[...events,...visits].every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&marks.length===1&&m.areaId===route.id&&m.kind==='story-action'&&m.source==='manual-reviewed-observation'&&m.scope===action.scope&&!!label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guideDriftveilBridgeHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:route-5'||source.name!=='Route 5'||source.region!=='Unova'||dest?.id!=='unova:driftveil-drawbridge'||dest.name!=='Driftveil Drawbridge'||dest.region!=='Unova'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edge=(a,b,direction)=>{const h=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region);return h.length===1&&h[0].direction===direction&&h[0].requires===null&&!h[0].referenceOnly&&!h[0].conditional&&!h[0].oneWay;};
 if(!edge(source,dest,'west')||!edge(dest,source,'east side'))return null;
 const goal=JSON.stringify([source.id,'guide-action','route5-drawbridge-open']),action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),rows=events.filter(x=>x.objective===goal),m=rows[0];
 if(!action||[...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||rows.length!==1||m.areaId!==source.id||m.kind!=='story-action'||m.source!=='manual-reviewed-observation'||m.scope!==action.scope||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,driftveilBridgeArrival:true};
}
function guideDriftveilCityHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:driftveil-drawbridge'||source.name!=='Driftveil Drawbridge'||source.region!=='Unova'||dest?.id!=='unova:driftveil-city'||dest.name!=='Driftveil City'||dest.region!=='Unova'||via?.driftveilBridgeArrival!==true||via.navigationOnly!==true||via.runId!==run.id||via.area!==source.id||via.source!=='unova:route-5'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Number.isSafeInteger(now)||!Number.isSafeInteger(via.at)||via.at>now||!Array.isArray(routes))return null;
 const from=(source.connections||[]).filter(x=>x.name===dest.name&&(x.region||source.region)===source.region),back=(dest.connections||[]).filter(x=>x.name===source.name&&(x.region||dest.region)===dest.region);
 if(from.length!==1||back.length!==1||from[0].direction!=='west side'||back[0].direction!=='east'||from[0].requires!==null||back[0].requires!==null||[from[0],back[0]].some(x=>x.referenceOnly||x.conditional||x.oneWay))return null;
 const route=routes.filter(r=>r.id===via.source);if(route.length!==1||!guideDriftveilBridgeHint(run,route[0],source,history,via.key,via.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,driftveilCityArrival:true,via:{runId:via.runId,source:via.source,area:via.area,key:via.key,at:via.at,navigationOnly:true,driftveilBridgeArrival:true}};
}
// These standard-season native road references require the player's
// selected handoff and the actual prior manual story mark. They do not
// record that the route was walked, or certify an MMO location.
function guideDriftveilRoadHint(run,source,dest,routes,history,via,key,now=Date.now()){
 if(!run?.id||source?.region!=='Unova'||dest?.region!=='Unova'||!Array.isArray(routes)||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const specs=[['unova:driftveil-city','Driftveil City','unova:cold-storage','Cold Storage','south','north approach','cold'],['unova:cold-storage','Cold Storage','unova:driftveil-city','Driftveil City','north approach','south','return'],['unova:driftveil-city','Driftveil City','unova:route-6','Route 6','west','east','route6']],r=specs.find(x=>x[0]===source.id&&x[1]===source.name&&x[2]===dest.id&&x[3]===dest.name);if(!r)return null;
 const edge=(a,b,dir)=>{const x=(a.connections||[]).filter(e=>e.name===b.name&&(e.region||a.region)===a.region);return x.length===1&&x[0].direction===dir&&x[0].requires===null&&!x[0].referenceOnly&&!x[0].conditional&&!x[0].oneWay;};
 if(!edge(source,dest,r[4])||!edge(dest,source,r[5]))return null;
 const events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id);
 if([...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now))return null;
 let keepVia;
 if(r[6]==='cold'){
  if(via?.driftveilCityArrival!==true||via.navigationOnly!==true||via.runId!==run.id||via.area!==source.id||!Number.isSafeInteger(via.at)||via.at>now||events.some(x=>x.at>via.at)||visits.some(x=>x.at>=via.at))return null;
  const bridges=routes.filter(a=>a.id===via.source);if(bridges.length!==1||!guideDriftveilCityHint(run,bridges[0],source,routes,history,via.via,via.key,via.at))return null;
  keepVia=via;
 }else if(r[6]==='return'){
  if(!guideColdStorageReturnCue(run,source,{handoff:dest,advisoryHandoff:true},history,now))return null;
 }else{
  const fly=JSON.stringify([source.id,'items','fly']),rows=events.filter(e=>e.objective===fly),m=rows[0],items=(source.items||[]).filter(i=>i.id==='fly'&&i.kind==='gift'&&!i.repeat&&!i.reportedUnavailable);
  if(items.length!==1||rows.length!==1||m.areaId!==source.id||m.kind!=='item-collected'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 }
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,driftveilRoadArrival:r[6],...(keepVia?{via:keepVia}:{})};
}
// A selected Mistralton handoff follows a manually confirmed N victory,
// never the original southern staging actor or an inferred current tile.
function guideChargestoneExitHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:chargestone-cave'||source.name!=='Chargestone Cave'||source.region!=='Unova'||dest?.id!=='unova:mistralton-city'||dest.name!=='Mistralton City'||dest.region!=='Unova'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edge=(a,b,dir)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region);return rows.length===1&&rows[0].direction===dir&&rows[0].requires===null&&!rows[0].referenceOnly&&!rows[0].conditional&&!rows[0].oneWay;};
 if(!edge(source,dest,'north')||!edge(dest,source,'south'))return null;
 const id='npc:unova:chargestone-cave:n-fourth',trainer=(source.trainers||[]).filter(t=>t.id===id&&t.name==='N'&&!t.rematchListed&&!t.stageUnresolved&&!t.identityUnknown&&!t.reportedUnavailable),goal=JSON.stringify([source.id,'trainers',id]),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 if(trainer.length!==1||[...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||hits.length!==1||m.areaId!==source.id||m.kind!=='trainer-victory'||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,chargestoneExitArrival:true};
}
function guideCelestialReturnHint(run,source,dest,history,key,now=Date.now()){
 if(!run?.id||source?.id!=='unova:celestial-tower'||source.name!=='Celestial Tower'||source.region!=='Unova'||dest?.id!=='unova:route-7'||dest.name!=='Route 7'||dest.region!=='Unova'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id])||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edge=(a,b,dir)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region);return rows.length===1&&rows[0].direction===dir&&rows[0].requires===null&&!rows[0].referenceOnly&&!rows[0].conditional&&!rows[0].oneWay;};
 if(!edge(source,dest,'tower entrance')||!edge(dest,source,'northwest'))return null;
 const goal=JSON.stringify([source.id,'guide-action','celestial-bell']),action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 if(!action||[...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||hits.length!==1||m.areaId!==source.id||m.kind!=='story-action'||m.scope!==action.scope||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,celestialReturnArrival:true};
}
function guideSkylaDepartureCue(run,source,target,history,now=Date.now()){
 const dest=target?.handoff,goal=JSON.stringify(['unova:mistralton-city','guide-action','mistralton-jet-badge']);
 if(!run?.id||source?.id!=='unova:mistralton-city'||source.region!=='Unova'||source.name!=='Mistralton City'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:route-7'||dest.name!=='Route 7'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 return !!action&&[...events,...visits].every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&hits.length===1&&m.areaId===source.id&&m.kind==='story-action'&&m.scope===action.scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guideTwistDepartureCue(run,source,target,history,now=Date.now()){
 const dest=target?.handoff;if(!run?.id||source?.id!=='unova:twist-mountain'||source.region!=='Unova'||source.name!=='Twist Mountain'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:icirrus-city'||dest.name!=='Icirrus City'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id);if([...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now))return false;
 const mark=(kind,id,event)=>{const rows=events.filter(x=>x.objective===JSON.stringify([source.id,kind,id])),m=rows[0];return rows.length===1&&m.areaId===source.id&&m.kind===event&&m.source==='manual-reviewed-observation'&&label(m.evidence)?m:null;};
 const cheren=mark('trainers','npc:unova:twist-mountain:rival-cheren','trainer-victory'),surf=mark('items','surf','item-collected');
 return !!cheren&&!!surf&&cheren.at<surf.at&&events.filter(x=>x.at>=surf.at).length===1&&!visits.some(x=>x.at>=surf.at);
}
function guideBrycenDepartureCue(run,source,target,history,now=Date.now()){
 const dest=target?.handoff,goal=JSON.stringify(['unova:icirrus-city','guide-action','icirrus-freeze-badge']);
 if(!run?.id||source?.id!=='unova:icirrus-city'||source.region!=='Unova'||source.name!=='Icirrus City'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:dragonspiral-tower'||dest.name!=='Dragonspiral Tower'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 return !!action&&[...events,...visits].every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&hits.length===1&&m.areaId===source.id&&m.kind==='story-action'&&m.scope===action.scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guideDragonspiralArrivalHint(run,source,dest,history,key,now=Date.now()){
 if(!guideBrycenDepartureCue(run,source,{handoff:dest,advisoryHandoff:true},history,now)||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 const edge=(a,b,dir)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region);return rows.length===1&&rows[0].direction===dir&&rows[0].requires===null&&!rows[0].referenceOnly&&!rows[0].conditional&&!rows[0].oneWay;};
 if(!edge(source,dest,'north')||!edge(dest,source,'south entrance'))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,dragonspiralArrival:true};
}
function guideDragonspiralReturnCue(run,source,target,history,now=Date.now()){
 const dest=target?.handoff,goal=JSON.stringify(['unova:dragonspiral-tower','guide-action','dragonspiral-n']);
 if(!run?.id||source?.id!=='unova:dragonspiral-tower'||source.region!=='Unova'||source.name!=='Dragonspiral Tower'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:icirrus-city'||dest.name!=='Icirrus City'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 return !!action&&[...events,...visits].every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&hits.length===1&&m.areaId===source.id&&m.kind==='story-action'&&m.scope===action.scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
// Selected late-story departure references only. The travel transfer to
// Nimbasa does not establish a Fly landing or actual player location.
function guideRelicApproachCue(run,source,target,routes,history,now=Date.now()){
 const dest=target?.handoff,rows=[['unova:nimbasa-city','Nimbasa City','unova:route-4','Route 4','south','north','nimbasa'],['unova:route-4','Route 4','unova:desert-resort','Desert Resort','west','SE entrance','route4'],['unova:desert-resort','Desert Resort','unova:relic-castle','Relic Castle','north entrances and exit tower','entrance','desert'],['unova:desert-resort','Desert Resort','unova:route-4','Route 4','SE entrance','west','desert-return'],['unova:route-4','Route 4','unova:nimbasa-city','Nimbasa City','north','south','route4-return']],pair=rows.find(r=>source?.id===r[0]&&source.name===r[1]&&dest?.id===r[2]&&dest.name===r[3]);
 if(!pair||!run?.id||source.region!=='Unova'||dest.region!=='Unova'||target.done||target.travelHandoff||(pair[6]==='desert-return'?target.advisoryHandoff===true:target.advisoryHandoff!==true)||!Array.isArray(routes)||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edge=(a,b,dir)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===dir&&(e.requires===null||Array.isArray(e.requires)&&!e.requires.length)&&!e.referenceOnly&&!e.conditional&&!e.oneWay;};if(!edge(source,dest,pair[4])||!edge(dest,source,pair[5]))return null;
 const returning=pair[6].endsWith('-return'),tower=routes.filter(r=>r.id===(returning?'unova:relic-castle':'unova:dragonspiral-tower')&&r.name===(returning?'Relic Castle':'Dragonspiral Tower')&&r.region==='Unova');if(tower.length!==1)return null;
 const goal=JSON.stringify([tower[0].id,'guide-action',returning?'relic-castle-confrontation':'dragonspiral-n']),action=guideActionTarget(tower[0],goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 if(!action||[...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||hits.length!==1||m.areaId!==tower[0].id||m.kind!=='story-action'||m.scope!==action.scope||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return pair[6];
}
function guideLateUnovaRoadCue(run,source,target,routes,history,now=Date.now()){
 const dest=target?.handoff,rows=[['unova:route-8','Route 8','unova:tubeline-bridge','Tubeline Bridge','east','west','route8'],['unova:tubeline-bridge','Tubeline Bridge','unova:route-9','Route 9','east','west','bridge'],['unova:route-9','Route 9','unova:opelucid-city','Opelucid City','east','west','route9'],['unova:opelucid-city','Opelucid City','unova:route-10','Route 10','north','south','opelucid'],['unova:route-10','Route 10','unova:victory-road','Victory Road','north; Badge Check Gates','south entrance','route10']],pair=rows.find(r=>source?.id===r[0]&&source.name===r[1]&&dest?.id===r[2]&&dest.name===r[3]);
 if(!pair||!run?.id||source.region!=='Unova'||dest.region!=='Unova'||target.done||target.travelHandoff||target.advisoryHandoff!==true||!Array.isArray(routes)||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return null;
 const edge=(a,b,dir)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===dir&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay;};if(!edge(source,dest,pair[4])||!edge(dest,source,pair[5]))return null;
 const gym=pair[6]==='opelucid',race=pair[6]==='route10',origin=routes.filter(r=>r.id===(gym?'unova:opelucid-city':race?'unova:route-10':'unova:route-8')&&r.region==='Unova');if(origin.length!==1)return null;
 const kind=gym?'items':'trainers',id=gym?'master':race?'npc:unova:route-10:rival-cheren':'npc:unova:route-8:rival-bianca',expected=gym?'item-collected':'trainer-victory',goal=JSON.stringify([origin[0].id,kind,id]);if(!Array.isArray(origin[0][kind])||origin[0][kind].filter(x=>x.id===id).length!==1)return null;
 const events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 if([...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now)||hits.length!==1||m.areaId!==origin[0].id||m.kind!==expected||m.source!=='manual-reviewed-observation'||!label(m.evidence)||events.filter(x=>x.at>=m.at).length!==1||visits.some(x=>x.at>=m.at))return null;
 return pair[6];
}
function guideLateUnovaArrivalHint(run,source,dest,routes,history,key,now=Date.now()){
 const phase=guideLateUnovaRoadCue(run,source,{handoff:dest,advisoryHandoff:true},routes,history,now);
 if(!['route9','opelucid','route10'].includes(phase)||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,lateUnovaArrival:phase};
}
function guideRelicCastleArrivalHint(run,source,dest,routes,history,key,now=Date.now()){
 if(guideRelicApproachCue(run,source,{handoff:dest,advisoryHandoff:true},routes,history,now)!=='desert'||key!==JSON.stringify([source.id,'exits','handoff:'+dest.id]))return null;
 return {runId:run.id,source:source.id,area:dest.id,key,at:now,navigationOnly:true,relicCastleArrival:true};
}
function guideRelicReturnCue(run,source,target,history,now=Date.now()){
 const dest=target?.handoff,goal=JSON.stringify(['unova:relic-castle','guide-action','relic-castle-confrontation']);
 if(!run?.id||source?.id!=='unova:relic-castle'||source.region!=='Unova'||source.name!=='Relic Castle'||target?.done||target?.travelHandoff||target?.advisoryHandoff!==true||dest?.id!=='unova:desert-resort'||dest.name!=='Desert Resort'||dest.region!=='Unova'||!Array.isArray(history)||!Number.isSafeInteger(now)||now<run.startedAt)return false;
 const action=guideActionTarget(source,goal),events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),hits=events.filter(x=>x.objective===goal),m=hits[0];
 return !!action&&[...events,...visits].every(x=>Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now)&&hits.length===1&&m.areaId===source.id&&m.kind==='story-action'&&m.scope===action.scope&&m.source==='manual-reviewed-observation'&&!!label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guideMapArrivalReference(run,route,routes,history,hint,now=Date.now()){
 const validTime=x=>Number.isSafeInteger(x?.at)&&x.at>=run.startedAt&&x.at<=now;
 const events=Array.isArray(history)?history.filter(x=>x?.runId===run.id&&validTime(x)):[];
 const visits=Array.isArray(run.storyGuideVisits)?run.storyGuideVisits.filter(x=>x?.runId===run.id&&validTime(x)&&x.confirmed===true):[];
 if(!storyGuideVisit(run,route,now).valid)return null;
 const latest=events.reduce((t,x)=>Math.max(t,x.at),-1),boundary=visits.reduce((t,x)=>Math.max(t,x.at),-1);
 const lookup=id=>{const a=routes.filter(r=>r.id===id);return a.length===1?a[0]:null};
 if(hint?.runId===run.id&&hint.area===route.id&&validTime(hint)&&hint.at>=latest&&hint.at>boundary&&!events.some(x=>x.areaId===route.id&&x.at>=hint.at)){
  const source=lookup(hint.source);
  if(['route9','opelucid','route10'].includes(hint.lateUnovaArrival)){const checked=hint.navigationOnly===true&&guideLateUnovaArrivalHint(run,source,route,routes,history,hint.key,hint.at);return checked&&checked.lateUnovaArrival===hint.lateUnovaArrival?{fromArea:source.name,key:checked.key,navigationOnly:true,lateUnovaArrival:checked.lateUnovaArrival}:null;}
  if(hint.relicCastleArrival===true){const checked=hint.navigationOnly===true&&guideRelicCastleArrivalHint(run,source,route,routes,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,relicCastleArrival:true}:null;}
  if(hint.dragonspiralArrival===true){const checked=hint.navigationOnly===true&&guideDragonspiralArrivalHint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,dragonspiralArrival:true}:null;}
  if(hint.celestialReturnArrival===true){const checked=hint.navigationOnly===true&&guideCelestialReturnHint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,celestialReturnArrival:true}:null;}
  if(hint.chargestoneExitArrival===true){const checked=hint.navigationOnly===true&&guideChargestoneExitHint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,chargestoneExitArrival:true}:null;}
  if(['cold','return','route6'].includes(hint.driftveilRoadArrival)){const checked=hint.navigationOnly===true&&guideDriftveilRoadHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked&&checked.driftveilRoadArrival===hint.driftveilRoadArrival?{fromArea:source.name,key:checked.key,navigationOnly:true,driftveilRoadArrival:checked.driftveilRoadArrival}:null;}
  if(hint.driftveilBridgeArrival===true){const checked=hint.navigationOnly===true&&guideDriftveilBridgeHint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,driftveilBridgeArrival:true}:null;}
  if(hint.driftveilCityArrival===true){const checked=hint.navigationOnly===true&&guideDriftveilCityHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,driftveilCityArrival:true}:null;}
  if(hint.pinwheelBridgeArrival===true){const checked=hint.navigationOnly===true&&guidePinwheelBridgeHint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,pinwheelBridgeArrival:true}:null;}
  if(hint.skyarrowCasteliaArrival===true){const checked=hint.navigationOnly===true&&guideSkyarrowCasteliaHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,skyarrowCasteliaArrival:true}:null;}
  if(hint.route23IndigoArrival===true){const checked=hint.navigationOnly===true&&guideMapRoute23IndigoHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route23IndigoArrival:true}:null;}
  if(hint.victoryRoute23Arrival===true){const checked=hint.navigationOnly===true&&guideMapVictoryRoute23Hint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,victoryRoute23Arrival:true}:null;}
  if(hint.route23VictoryArrival===true){const checked=hint.navigationOnly===true&&guideMapRoute23VictoryHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route23VictoryArrival:true}:null;}
  if(hint.receptionRoute23Arrival===true){const checked=hint.navigationOnly===true&&guideMapReceptionRoute23Hint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,receptionRoute23Arrival:true}:null;}
  if(hint.giovanniRoute22Arrival===true){const checked=hint.navigationOnly===true&&guideMapGiovanniRoute22Hint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,giovanniRoute22Arrival:true}:null;}
  if(hint.blaineViridianArrival===true){const checked=hint.navigationOnly===true&&guideMapBlaineViridianHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,blaineViridianArrival:true}:null;}
  if(hint.blaineRoute1Arrival===true){const checked=hint.navigationOnly===true&&guideMapBlaineRoute1Hint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,blaineRoute1Arrival:true}:null;}
  if(hint.blainePalletArrival===true){const checked=hint.navigationOnly===true&&guideMapBlainePalletHint(run,source,route,routes,history,hint.via,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,blainePalletArrival:true}:null;}
  if(hint.blaineRoute21Arrival===true){const checked=hint.navigationOnly===true&&guideMapBlaineRoute21Hint(run,source,route,history,hint.key,hint.at);return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,blaineRoute21Arrival:true}:null;}
  if(hint.mansionKeyExitArrival===true){const checked=hint.navigationOnly===true&&guideMapMansionKeyExitHint(run,source,route,history,hint.key,hint.at);return checked&&checked.keyAt===hint.keyAt?{fromArea:source.name,key:checked.key,navigationOnly:true,mansionKeyExitArrival:true}:null;}
  if(hint.seafoamCinnabarArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSeafoamCinnabarHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,seafoamCinnabarArrival:true}:null;
  }
  if(hint.seafoamWestArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSeafoamWestHint(run,source,route,history,hint.key,hint.at);
   return checked&&checked.crossingAt===hint.crossingAt?{fromArea:source.name,key:checked.key,navigationOnly:true,seafoamWestArrival:true}:null;
  }
  if(hint.sabrinaSeaArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSabrinaSeaHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked&&checked.seaIndex===hint.seaIndex?{fromArea:source.name,key:checked.key,navigationOnly:true,sabrinaSeaArrival:true,seaIndex:checked.seaIndex}:null;
  }
  if(hint.sabrinaCoastArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSabrinaCoastHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked&&checked.coastIndex===hint.coastIndex?{fromArea:source.name,key:checked.key,navigationOnly:true,sabrinaCoastArrival:true,coastIndex:checked.coastIndex}:null;
  }
  if(hint.sabrinaLavenderArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSabrinaLavenderHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,sabrinaLavenderArrival:true}:null;
  }
  if(hint.sabrinaRoute8Arrival===true){
   const checked=hint.navigationOnly===true&&guideMapSabrinaRoute8Hint(run,source,route,history,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,sabrinaRoute8Arrival:true}:null;
  }
  if(hint.silphExitArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSilphExitHint(run,source,route,history,hint.key,hint.at);
   return checked&&checked.prior===hint.prior?{fromArea:source.name,key:checked.key,navigationOnly:true,silphExitArrival:true}:null;
  }
  if(hint.silphSaffronArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSilphSaffronArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,silphSaffronArrival:true}:null;
  }
  if(hint.saffronTeaArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSaffronTeaArrivalHint(run,source,route,history,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,saffronTeaArrival:true}:null;
  }
  if(hint.route8TeaArrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute8TeaArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route8TeaArrival:true}:null;
  }
  if(hint.lavenderCoastReturn===true){
   const checked=hint.navigationOnly===true&&guideMapLavenderCoastReturnHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,lavenderCoastReturn:true}:null;
  }
  if(hint.route12NorthReturn===true){
   const checked=hint.navigationOnly===true&&guideMapRoute12NorthReturnHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route12NorthReturn:true}:null;
  }
  if(hint.route13NorthReturn===true){
   const checked=hint.navigationOnly===true&&guideMapRoute13NorthReturnHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route13NorthReturn:true}:null;
  }
  if(hint.route14EastReturn===true){
   const checked=hint.navigationOnly===true&&guideMapRoute14EastReturnHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route14EastReturn:true}:null;
  }
  if(hint.wardenEastArrival===true){
   const checked=hint.navigationOnly===true&&guideMapWardenEastArrivalHint(run,source,route,history,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,wardenEastArrival:true}:null;
  }
  if(hint.safariReturn===true){
   const checked=hint.navigationOnly===true&&guideMapSafariReturnHint(run,source,route,history,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,safariReturn:true}:null;
  }
  if(hint.safariArrival===true){
   const checked=hint.navigationOnly===true&&guideMapSafariArrivalHint(run,source,route,history,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,safariArrival:true}:null;
  }
  if(hint.fuchsiaArrival===true){
   const checked=hint.navigationOnly===true&&guideMapFuchsiaArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,fuchsiaArrival:true}:null;
  }
  if(hint.route15WestArrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute15WestArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route15WestArrival:true}:null;
  }
  if(hint.route14WestArrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute14WestArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route14WestArrival:true}:null;
  }
  if(hint.lavenderTowerArrival===true){
   const checked=hint.navigationOnly===true&&guideMapLavenderTowerArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,lavenderTowerArrival:true}:null;
  }
  if(hint.route7EastArrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute7EastArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route7EastArrival:true}:null;
  }
  if(hint.celadonArrival===true){
   const checked=hint.navigationOnly===true&&guideMapCeladonArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,celadonArrival:true}:null;
  }
  if(hint.route8Arrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute8ArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route8Arrival:true}:null;
  }
  if(hint.lavenderArrival===true){
   const checked=hint.navigationOnly===true&&guideMapLavenderArrivalHint(run,source,route,routes,history,null,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,lavenderArrival:true}:null;
  }
  if(hint.route10Arrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute10ArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route10Arrival:true}:null;
  }
  if(hint.route9Arrival===true){
   const checked=hint.navigationOnly===true&&guideMapRoute9ArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,route9Arrival:true}:null;
  }
  if(hint.ceruleanEastReturn===true){
   const checked=hint.navigationOnly===true&&guideMapCeruleanEastHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,ceruleanEastReturn:true}:null;
  }
  if(hint.shipBoarding===true){
   const checked=hint.navigationOnly===true&&guideMapShipBoardingHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,shipBoarding:true}:null;
  }
  if(hint.vermilionArrival===true){
   const checked=hint.navigationOnly===true&&guideMapVermilionArrivalHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true,vermilionArrival:true}:null;
  }
  if(hint.ceruleanReturn===true){
   const checked=hint.navigationOnly===true&&guideMapCeruleanReturnHint(run,source,route,routes,history,hint.via,hint.key,hint.at);
   return checked?{fromArea:source.name,key:checked.key,navigationOnly:true}:null;
  }
  const valid=guideMapArrivalHint(run,source,route,hint.key,hint.at)||(hint.navigationOnly===true?guideMapNavigationHint(run,source,route,hint.key,hint.at):null);
  if(valid?.vermilionNorth===true){
   const marks=events.filter(x=>x.at===latest),mark=marks[0];
   return hint.vermilionNorth===true&&hint.navigationOnly===true&&latest>boundary&&marks.length===1&&mark.areaId===source.id&&mark.objective===JSON.stringify([source.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge'])&&mark.kind==='trainer-victory'&&mark.source==='manual-reviewed-observation'&&label(mark.evidence)?{fromArea:source.name,key:valid.key,navigationOnly:true,vermilionNorth:true}:null;
  }
  if(valid?.shipGymArrival===true){
   const marks=events.filter(x=>x.at===latest),mark=marks[0];
   return hint.shipGymArrival===true&&hint.navigationOnly===true&&latest>boundary&&marks.length===1&&mark.areaId===source.id&&mark.objective===JSON.stringify([source.id,'items','hm-cut-12'])&&mark.kind==='item-collected'&&mark.source==='manual-reviewed-observation'&&label(mark.evidence)?{fromArea:source.name,key:valid.key,navigationOnly:true,shipGymArrival:true}:null;
  }
  if(valid?.ceruleanSouth===true){
   const latestMarks=events.filter(x=>x.at===latest),last=latestMarks[0],objectives=[['kanto:route-25','items','ss-ticket','item-collected'],['kanto:cerulean-city','trainers','npc:kanto:cerulean-city:gym-leader-misty','trainer-victory'],['kanto:cerulean-city','trainers','npc:kanto:cerulean-city:team-rocket-grunt','trainer-victory']];
   const records=objectives.map(([area,kind,id,event])=>events.filter(x=>x.areaId===area&&x.objective===JSON.stringify([area,kind,id])&&x.kind===event&&x.source==='manual-reviewed-observation'&&label(x.evidence)));
   return hint.ceruleanSouth===true&&hint.navigationOnly===true&&latestMarks.length===1&&latest>boundary&&records.every(a=>a.length===1)&&records.slice(1).some(a=>a[0]===last)?{fromArea:source.name,key:valid.key,navigationOnly:true}:null;
  }
  if(valid?.billReturn===true){
   const last=events.filter(x=>x.at===latest),mark=last[0],objective=JSON.stringify(['kanto:route-25','items','ss-ticket']);
   if(hint.billReturn===true&&last.length===1&&latest>boundary&&mark.areaId===source.id&&mark.objective===objective&&mark.kind==='item-collected'&&mark.source==='manual-reviewed-observation'&&label(mark.evidence))return {fromArea:source.name,key:valid.key,navigationOnly:true};
   return null;
  }
  if(valid?.casteliaGate===true||valid?.nimbasaGate===true||valid?.nimbasaWest===true){
   const castelia=valid.casteliaGate===true,west=valid.nimbasaWest===true,objective=JSON.stringify([source.id,west?'guide-action':'trainers',west?'nimbasa-bolt-badge':castelia?'npc:unova:castelia-city:rival-bianca':'npc:unova:route-4:rival-cheren']),last=events.filter(x=>x.at===latest),mark=last[0];
   if(hint[castelia?'casteliaGate':west?'nimbasaWest':'nimbasaGate']===true&&last.length===1&&latest>boundary&&mark.areaId===source.id&&mark.objective===objective&&mark.kind===(west?'story-action':'trainer-victory')&&mark.source==='manual-reviewed-observation'&&label(mark.evidence))return {fromArea:castelia?'Castelia Gate':'Nimbasa Gate',key:valid.key,navigationOnly:true};
   return null;
  }
  if(valid?.navigationOnly===true&&source?.id==='kanto:route-12'&&route.id==='kanto:route-13'&&valid.key===JSON.stringify([source.id,'exits','handoff:'+route.id])){
   const marks=events.filter(x=>x.areaId===source.id&&x.objective===JSON.stringify([source.id,'guide-action','kanto-route12-snorlax'])&&x.kind==='story-action'&&x.source==='manual-reviewed-observation'&&label(x.evidence)),last=events.filter(x=>x.at===latest);
   if(marks.length===1&&last.length===1&&last[0]===marks[0]&&latest>boundary)return {fromArea:source.name,key:valid.key,navigationOnly:true,route13SouthArrival:true};
  }
  if(valid?.navigationOnly===true&&source?.id==='kanto:lavender-town'&&route.id==='kanto:route-12'&&valid.key===JSON.stringify([source.id,'exits','handoff:'+route.id])){
   const marks=events.filter(x=>x.areaId===source.id&&x.objective===JSON.stringify([source.id,'items','poke-flute'])&&x.kind==='item-collected'&&x.source==='manual-reviewed-observation'&&label(x.evidence)),last=events.filter(x=>x.at===latest);
   if(marks.length===1&&last.length===1&&last[0]===marks[0]&&latest>boundary)return {fromArea:source.name,key:valid.key,navigationOnly:true,fujiSouthArrival:true};
  }
  if(valid?.navigationOnly===true&&source?.id==='kanto:pokemon-tower'&&route.id==='kanto:lavender-town'&&valid.key===JSON.stringify([source.id,'exits','handoff:'+route.id])){
   const marks=[1,2,3].map(n=>events.filter(x=>x.areaId===source.id&&x.objective===JSON.stringify([source.id,'trainers','npc:kanto:pokemon-tower:team-rocket-grunt-'+n+'-7f'])&&x.kind==='trainer-victory'&&x.source==='manual-reviewed-observation'&&label(x.evidence)));
   const last=events.filter(x=>x.at===latest);
   if(marks.every(a=>a.length===1)&&marks[0][0].at<marks[1][0].at&&marks[1][0].at<marks[2][0].at&&last.length===1&&last[0]===marks[2][0]&&latest>boundary)return {fromArea:source.name,key:valid.key,navigationOnly:true,towerFujiArrival:true};
  }
  if(valid)return {fromArea:source.name,key:valid.key,...(valid.navigationOnly?{navigationOnly:true}:{})};
 }
 // A reviewed crossing may survive reloading the Guide. An ordinary last
 // battle, stale crossing, wrong run or later visit cannot imply arrival.
 const marks=events.filter(x=>x.at===latest);
 if(latest<=boundary||marks.length!==1||marks[0].areaId===route.id)return null;
 const source=lookup(marks[0].areaId),key=guideMapObjectiveKey(source,marks[0].objective);
 const valid=guideMapArrivalHint(run,source,route,key,latest);
 return valid?{fromArea:source.name,key:valid.key}:null;
}
// Reviewed story objectives may occur in a neighboring reference map group.
// Keep the player's current Guide area and evidence keys unchanged.
const guideCrossAreaScenes=Object.freeze({
 'sinnoh:veilstone-city|veilstone-hq-resolution':{region:'Sinnoh',area:'Galactic HQ',route:'sinnoh:team-galactic-hq',npc:'interaction:sinnoh:team-galactic-hq:release-switch'},
 'johto:route-29|johto-route29-rival':{region:'Johto',area:'Cherrygrove City',route:'johto:cherrygrove-city',room:'johto-route29-rival'},
 "unova:route-6|route6-clay-clearance":{region:"Unova",area:"Chargestone Cave",route:"unova:chargestone-cave",npc:"interaction:unova:chargestone-cave:clay-web-clearance"},
 'sinnoh:veilstone-city|sinnoh-warehouse-fly':{region:'Sinnoh',area:'Galactic Warehouse',route:'sinnoh:galactic-warehouse',item:'hm-fly'},
 'hoenn:mossdeep-space-center|hoenn-space-center':{region:'Hoenn',area:'Mossdeep City',route:'hoenn:mossdeep-city',npc:'interaction:hoenn:mossdeep-city:steven-space-center'},
 'sinnoh:hearthome-city|sinnoh-hearthome-contest':{region:'Sinnoh',area:'Contest Hall',route:'sinnoh:hearthome-city',npc:'interaction:sinnoh:hearthome-city:fantina-contest'},
 'sinnoh:sunyshore-city|sunyshore-lighthouse-volkner':{region:'Sinnoh',area:'Vista Lighthouse',route:'sinnoh:sunyshore-city',npc:'interaction:sinnoh:sunyshore-city:volkner-lighthouse'},
 'kanto:rocket-game-corner|kanto-hideout-poster':{region:'Kanto',area:'Celadon City',route:'kanto:celadon-city',npc:'interaction:kanto:celadon-city:game-corner-poster'},
 'johto:goldenrod-city|radio-disguise':{region:'Johto',area:'Goldenrod Tunnel',route:'johto:goldenrod-tunnel',npc:'interaction:johto:goldenrod-tunnel:rocket-uniform-grunt'}
});
function guideMapStepLocation(route,target){
 if(!route?.id||!target||target.done)return null;
 const key=target.keys?.length===1?target.keys[0]:null;
 // The exact seven-badge costume scene belongs to the underground map,
 // not the city surface. Its confirmation key remains Goldenrod's story action.
 if(route.id==='johto:goldenrod-city'&&route.region==='Johto'&&route.name==='Goldenrod City'&&key===JSON.stringify([route.id,'guide-action','radio-disguise'])&&target.action?.key===key&&target.action.kind==='guide'&&guideActionTarget(route,key)&&route.connections?.filter(c=>c.name==='Goldenrod Tunnel'&&c.direction==='street approach'&&c.requires===null).length===1)
  return {area:'Goldenrod Tunnel',goal:JSON.stringify(['johto:goldenrod-tunnel','npcs','interaction:johto:goldenrod-tunnel:rocket-uniform-grunt']),crossArea:true};

 // The exact Route 24 rival checkpoint has its original scene in neighboring Cerulean City.
 if(route.id==='kanto:route-24'&&route.region==='Kanto'&&key===JSON.stringify([route.id,'trainers','npc:kanto:route-24:rival-gary'])&&target.action?.key===key&&target.action.kind==='trainers'){
  const hits=route.trainers?.filter(t=>t.id==='npc:kanto:route-24:rival-gary')||[];
  return hits.length===1&&hits[0].name==='Rival Gary'&&!hits[0].identityUnknown&&!hits[0].stageUnresolved?{area:'Cerulean City',goal:JSON.stringify(['kanto:cerulean-city','rooms','route24-rival-scene']),crossArea:true}:null;
 }

 // Jupiter's building has a reviewed entrance, but the upper floors are incomplete.
 if(route.id==='sinnoh:eterna-city'&&route.region==='Sinnoh'&&target.action?.kind==='trainers'&&target.action.key===key&&key===JSON.stringify([route.id,'trainers','npc:sinnoh:eterna-city:commander-jupiter'])){
  const rows=route.trainers?.filter(t=>t.id==='npc:sinnoh:eterna-city:commander-jupiter')||[],t=rows[0];return rows.length===1&&t.name==='Commander Jupiter'&&t.rematchListed===false&&!t.identityUnknown&&!t.stageUnresolved&&!t.reportedUnavailable?{area:'T.G. Eterna Building',goal:key,crossArea:true}:null;
 }
 // The northern Castelia Gate is a separate native map group. Keep the rival's original story key.
 if(route.id==='unova:castelia-city'&&route.region==='Unova'&&target.action?.kind==='trainers'&&target.action.key===key&&key===JSON.stringify([route.id,'trainers','npc:unova:castelia-city:rival-bianca'])){
  const rows=route.trainers?.filter(t=>t.id==='npc:unova:castelia-city:rival-bianca')||[],t=rows[0];return rows.length===1&&t.name==='Rival Bianca'&&t.note==='After Insect Badge'&&t.rematchListed===false&&!t.identityUnknown&&!t.stageUnresolved&&!t.reportedUnavailable?{area:'Castelia Gate',goal:key,crossArea:true}:null;
 }
 // The Musical Theater floor is separately named in the original map catalog;
 // the two exact source-listed gifts retain their Nimbasa completion identity.
 if(route.id==='unova:nimbasa-city'&&route.region==='Unova'&&route.name==='Nimbasa City'&&target.action?.kind==='items'&&target.action.key===key){
  const expected={prop:['Prop Case','Musical theater'],echo:['TM - Echoed Voice','Theater employee east of desk']};
  for(const [id,[name,location]] of Object.entries(expected))if(key===JSON.stringify([route.id,'items',id])){
   const hits=(route.items||[]).filter(i=>i.id===id),i=hits[0];
   return hits.length===1&&i.name===name&&i.kind==='gift'&&i.location===location&&!i.repeat&&!i.choiceGroup&&!i.identityUnknown&&!i.stageUnresolved&&i.reportedUnavailable!==true?{area:'Musical Theater',goal:key,crossArea:true}:null;
  }
 }
 // All five chamber pickups retain their Mistralton Cave completion keys.
 // Open the separate chamber map only for an exact actionable canonical item.
 if(route.id==='unova:mistralton-cave'&&route.region==='Unova'&&route.name==='Mistralton Cave'&&target.action?.kind==='items'&&target.action.key===key){
  const entries=(route.items||[]).filter(i=>JSON.stringify([route.id,'items',i.id])===key);
  const item=entries[0],expected={revive:['Revive','item'],dusk:['Dusk Stone','item'],rare:['Rare Candy','item'],carbos:['Carbos','hidden'],'great-guidance':['Great Ball','hidden']};
  const spec=item&&Object.hasOwn(expected,item.id)&&expected[item.id];
  if(spec)return entries.length===1&&item.name===spec[0]&&item.kind===spec[1]&&item.floor==='Guidance Chamber'&&!item.repeat&&!item.choiceGroup&&!item.identityUnknown&&!item.stageUnresolved&&!item.derived&&item.reportedUnavailable!==true&&![...(route.trainers||[]),...(route.npcs||[])].some(x=>x?.id===item.id)?{area:'Guidance Chamber',goal:key,crossArea:true}:null;
 }
 const action=target.action?.kind==='guide'&&target.action.key===key?guideActionTarget(route,key):null;
 const cross=action&&guideCrossAreaScenes[route.id+'|'+action.id];
 if(cross&&cross.region===route.region)return {area:cross.area,goal:JSON.stringify(cross.item?[cross.route,'items',cross.item]:cross.room?[cross.route,'rooms',cross.room]:[cross.route,'npcs',cross.npc]),crossArea:true};
 // The Space Center is a separate Guide area but native map floors
 // belong to Mossdeep City. Preserve the logical handoff key for navigation.
 if(route.id==='hoenn:mossdeep-space-center'&&route.region==='Hoenn'&&route.name==='Mossdeep Space Center'&&target.handoff?.id==='hoenn:mossdeep-city'&&guideAdvisoryDoorKey(route,target)===JSON.stringify([route.id,'exits','handoff:hoenn:mossdeep-city']))return {area:'Mossdeep City',goal:JSON.stringify(['hoenn:mossdeep-city','exits','hoenn-space-center-return']),crossArea:true};
 // Unova handoff pins already use nextExit; the key is only for the
 // tab-scoped arrival hint, not a redundant NPC-reference request.
 if(route.region==='Unova'&&target.handoff&&!target.advisoryHandoff&&!target.travelHandoff)return null;
 const goal=guideMapStepKey(route,target);return goal?{area:route.name,goal,crossArea:false}:null;
}
// A completed step may use a separately named original map. Resolve the
// same exact cross-area target that was displayed for that recorded step;
// do not substitute a preceding display row, a nearest room or an arbitrary
// route. Callers supply only guideMapProgressContext's last completed key.
// After the moving Bianca battle, the next advisory handoff must keep
// the physical gate visible. Unknown access stays advisory; only the
// native reciprocal exit is referenced by the map viewer.
function guideCasteliaGateDeparture(route,target,priorKey){
 const dest=target?.handoff,scene=guideMapPriorLocation(route,priorKey);
 if(route?.id!=='unova:castelia-city'||route.region!=='Unova'||route.name!=='Castelia City'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='unova:route-4'||dest.region!=='Unova'||dest.name!=='Route 4'||priorKey!==JSON.stringify([route.id,'trainers','npc:unova:castelia-city:rival-bianca'])||scene?.area!=='Castelia Gate')return null;
 const edge=(a,b,direction)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===direction&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay;};
 return edge(route,dest,'north')&&edge(dest,route,'south')?{area:scene.area,goal:scene.goal,exit:dest.name}:null;
}
// The reviewed Route 4 storyline sends Cheren's player north through
// Nimbasa Gate. Keep the connection advisory (requirements are unknown).
function guideNimbasaGateDeparture(route,target,priorKey){
 const dest=target?.handoff,key=JSON.stringify(['unova:route-4','trainers','npc:unova:route-4:rival-cheren']);
 if(route?.id!=='unova:route-4'||route.region!=='Unova'||route.name!=='Route 4'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='unova:nimbasa-city'||dest.region!=='Unova'||dest.name!=='Nimbasa City'||priorKey!==key)return null;
 const trainers=(route.trainers||[]).filter(t=>t.id==='npc:unova:route-4:rival-cheren'),t=trainers[0];
 if(trainers.length!==1||t.name!=='Rival Cheren'||t.rematchListed!==false||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable)return null;
 const edge=(a,b,direction)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===direction&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay;};
 return edge(route,dest,'north')&&edge(dest,route,'south')?{area:route.name,goal:key,exit:dest.name}:null;
}
// The story guide explicitly sends players from Elesa's gym to the
// northwest gate for Route 5. Native gate identity is independently
// resolved by matching both portals, not by assuming a numbered floor.
function guideNimbasaWestDeparture(route,target,priorKey){
 const dest=target?.handoff,key=JSON.stringify(['unova:nimbasa-city','guide-action','nimbasa-bolt-badge']);
 if(route?.id!=='unova:nimbasa-city'||route.region!=='Unova'||route.name!=='Nimbasa City'||!target||target.done||target.action||target.travelHandoff||target.advisoryHandoff!==true||dest?.id!=='unova:route-5'||dest.region!=='Unova'||dest.name!=='Route 5'||priorKey!==key||!guideActionTarget(route,key))return null;
 const trainers=(route.trainers||[]).filter(t=>t.id==='npc:unova:nimbasa-city:gym-leader-elesa'),t=trainers[0];
 if(trainers.length!==1||t.name!=='Gym Leader Elesa'||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable)return null;
 const edge=(a,b,direction)=>{const rows=(a.connections||[]).filter(x=>x.name===b.name&&(x.region||a.region)===a.region),e=rows[0];return rows.length===1&&e.direction===direction&&e.requires===null&&!e.referenceOnly&&!e.conditional&&!e.oneWay;};
 const goal=guideMapObjectiveKey(route,key);
 return goal===JSON.stringify([route.id,'trainers','npc:unova:nimbasa-city:gym-leader-elesa'])&&edge(route,dest,'west')&&edge(dest,route,'east')?{area:route.name,goal,exit:dest.name}:null;
}
function guideMapPriorLocation(route,key){
 if(!route?.id||typeof key!=='string'||key.length>1000)return null;
 let parts;try{parts=JSON.parse(key)}catch{return null}
 if(!Array.isArray(parts)||parts.length!==3||parts[0]!==route.id||typeof parts[2]!=='string'||!parts[2]||!['guide-action','trainers','items'].includes(parts[1]))return null;
 const kind=parts[1]==='guide-action'?'guide':parts[1];
 const location=guideMapStepLocation(route,{keys:[key],action:{kind,key}});
 return location?.crossArea===true?location:null;
}
// An ordinary Unova departure may start inside a separately named
// building, but never use a different canonical route as a guessed origin.
function guideMapDeparturePriorLocation(route,key){
 if(route?.region!=='Unova')return null;
 const loc=guideMapPriorLocation(route,key);
 if(!loc||loc.area===route.name)return null;
 const parts=JSON.parse(loc.goal);
 return parts[0]===route.id?loc:null;
}
function storyGuideStatus(run,route,history,now=Date.now()){
 const visit=storyGuideVisit(run,route,now),candidates=storyCandidates(route);
 return candidates.map(x=>{
  const stage=x.visitStage,seen=stage&&visit.valid?(run.storyGuideVisits||[]).find(y=>y.areaId===route.id&&y.stageId===stage.id&&y.runId===run.id):null;
  const from=stage?seen?.at:run.startedAt;
  let state='reference-review',matched=0;
  if(stage&&!visit.valid)state='visit-review';
  else if(stage&&(!seen||visit.current.order<stage.order))state='later-visit';
  else if(guideActionTarget(route,JSON.stringify([route.id,'guide-action',x.id]))){
   const q=guideActionTarget(route,JSON.stringify([route.id,'guide-action',x.id]));
   const hits=(Array.isArray(history)?history:[]).filter(y=>y&&y.runId===run.id&&y.areaId===route.id&&y.objective===q.key&&y.kind==='story-action'&&y.scope===q.scope&&y.source==='manual-reviewed-observation'&&label(y.evidence)&&Number.isSafeInteger(y.at)&&y.at>=from&&y.at<=now);
   return {id:x.id,state:hits.length===1?'observed':hits.length>1?'reference-review':'awaiting-observation',matched:hits.length===1?1:0,total:1};
  }
  else if(x.targets.length){
   const exact=x.targets.every(([k,id])=>Array.isArray(route[k])&&route[k].filter(y=>y?.id===id).length===1&&route[k].some(y=>y?.id===id&&!y.identityUnknown&&!y.stageUnresolved&&!y.repeat));
   if(exact){
    matched=x.targets.filter(([k,id])=>{
     const key=JSON.stringify([route.id,k,id]),kind=k==='items'?'item-collected':'trainer-victory';
     const evidence=(Array.isArray(history)?history:[]).filter(y=>y&&y.runId===run.id&&y.areaId===route.id&&y.objective===key&&y.kind===kind&&['manual-reviewed-observation','reviewed-league-attempt'].includes(y.source)&&label(y.evidence)&&Number.isSafeInteger(y.at)&&y.at>=from&&y.at<=now);
     return evidence.length===1;
    }).length;
    state=matched===x.targets.length?'observed':matched?'partly-observed':'awaiting-observation';
   }
  }
  return {id:x.id,state,matched,total:x.targets.length};
 });
}

// Advisory display only. Never feeds objective completion, routing or access.
function storySequenceEvidence(run,region,routes,history,summary,readiness,now=Date.now()){
 const p=referencePack(),plan=storyReferencePlan(region,routes),areas=new Map(routes.map(r=>[r.id,r])),refs=new Map([...(p?.objectives||[]),...(p?.storyReviewCandidates||[])].map(x=>[x.id,x])),gyms=new Map((summary?.region===region?summary.gyms||[]:[]).map(x=>[x.id,x]));
 const evidence=Array.isArray(history)?history.filter(y=>y&&y.runId===run.id&&Number.isSafeInteger(y.at)&&y.at>=run.startedAt&&y.at<=now&&label(y.evidence)&&['manual-reviewed-observation','reviewed-league-attempt'].includes(y.source)):[];
 const observed=new Map(),reviewStatusByArea=new Map();
 for(const row of plan){
  const x=refs.get(row.id),r=areas.get(row.areaId);
  let state='needs-evidence';
  if(!r)state='reference-review';
  else if(row.kind==='gym')state=gyms.get(row.id)?.recorded===true?'character-badge-recorded':'needs-evidence';
  else if(row.kind==='review'){
   let statuses=reviewStatusByArea.get(r.id);
   if(!statuses){statuses=storyGuideStatus(run,r,evidence,now);reviewStatusByArea.set(r.id,statuses)}
   state=statuses.find(y=>y.id===row.id)?.state||'reference-review';
  }
  else if(x?.targets.length){
   const exact=x.targets.every(([k,id])=>r[k]?.filter(t=>t?.id===id).length===1&&r[k].some(t=>t.id===id&&!t.repeat&&!t.stageUnresolved&&!t.identityUnknown));
   if(!exact)state='reference-review';
   else{
    const counts=x.targets.map(([k,id])=>evidence.filter(y=>y.areaId===r.id&&y.objective===JSON.stringify([r.id,k,id])&&y.kind===(k==='items'?'item-collected':'trainer-victory')).length);
    const done=counts.filter(n=>n===1).length;
    state=counts.some(n=>n>1)?'reference-review':x.kind==='choose-one'?(done===1?'observed':done>1?'reference-review':'needs-evidence'):done===counts.length?'observed':done?'partly-observed':'needs-evidence';
   }
  }else if(x?.classification==='mandatory'){
   const key=JSON.stringify([r.id,'story',x.id]),scope=JSON.stringify([x.kind,[]]);
   const hits=evidence.filter(y=>y.areaId===r.id&&y.objective===key&&y.kind==='story-action'&&(y.scope===scope||y.scope===undefined));
   state=hits.length===1?'observed':hits.length>1?'reference-review':'needs-evidence';
  }else state='reference-review';
  observed.set(row.id,state);
 }
 const requirement=q=>{
  let recorded=false;
  if(q.kind==='field'){
   const hits=(readiness?.region===region?readiness.field||[]:[]).filter(x=>String(x.ability).toLowerCase()===String(q.value).toLowerCase());
   recorded=hits.length===1&&hits[0].state==='confirmed-available';
  }else if(q.kind==='badge')recorded=gyms.get(region.toLowerCase()+'-'+q.value)?.recorded===true;
  else if(q.kind==='badge-count')recorded=[...gyms.values()].filter(x=>x.recorded===true).length>=q.value;
  else if(q.kind==='league-stage'&&q.value==='elite-four'&&region==='Unova')recorded=readiness?.region===region&&readiness.finale?.region===region&&readiness.finale.rows?.[0]?.name==='Consecutive Elite Four segment'&&readiness.finale.rows[0].state==='done';
  return {kind:q.kind,value:q.value,note:q.note,state:recorded?'recorded':'review-needed'};
 };
 return plan.map(row=>({...row,evidenceState:observed.get(row.id),previous:row.previous.map(x=>({...x,state:observed.get(x.id)||'reference-review'})),requirementStates:(p?.storyRequirements||[]).filter(x=>x.objectiveId===row.id).map(requirement)}));
}

// Map handoffs are advisory; they neither record progress nor grant access.
const unovaHandoffs={
 'unova:nuvema-town':[['unova:route-1','north',['nuvema-dex']]],
 'unova:route-1':[['unova:accumula-town','north',['nuvema-dex']]],
 'unova:accumula-town':[['unova:route-2','west',['accumula-n']]],
 'unova:route-2':[['unova:striaton-city','north',['route2-bianca']]],
 'unova:striaton-city':[
  ['unova:route-3','northwest',['striaton-cut','dreamyard-story-grunts'],['after-gym','after-dreamyard'],'If you haven’t visited Fennel since the rescue, stop at her house for the C-Gear. Then take the Route 3 exit.'],
  ['unova:dreamyard','east',['striaton-cut'],['after-gym'],'Bring a Pokémon that can use Cut and take the Dreamyard exit.']
 ],
 'unova:dreamyard':[['unova:striaton-city','west',['dreamyard-story-grunts'],['initial'],'Return to Striaton and check in with Fennel upstairs.']],
 'unova:route-3':[
  ['unova:nacrene-city','west',['route3-cheren','wellspring-rescue'],['initial'],'Back at the Route 3 junction, take the branch toward Nacrene City.'],
  ['unova:wellspring-cave','northwest',['route3-cheren'],['initial'],'Follow the cave branch at the Route 3 junction to meet Cheren.']
 ],
 'unova:wellspring-cave':[['unova:route-3','entrance',['wellspring-rescue'],['initial'],'Leave by the cave entrance and return to the Route 3 junction. Save the deeper cave for a Surf return.']],
 'unova:nacrene-city':[['unova:pinwheel-forest','west',['nacrene-n','nacrene-basic-badge'],['initial'],'After the theft scene, leave west for Pinwheel Forest.']],
 'unova:pinwheel-forest':[['unova:skyarrow-bridge','bridge side',['pinwheel-skull'],['initial'],'Return the Dragon Skull to Lenora, then take the gate toward Skyarrow Bridge.']],
 'unova:skyarrow-bridge':[['unova:castelia-city','city gate',['pinwheel-skull'],['initial'],'Cross the bridge and leave through the Castelia gate.',true]],
 'unova:castelia-city':[['unova:route-4','north',['castelia-plasma','castelia-insect-badge','castelia-bianca'],['initial'],'After Bianca, use the north exit to Route 4.',true]],
 'unova:route-4':[
  ['unova:desert-resort','west',['dragonspiral-n'],['initial'],'Follow the western branch of Route 4 into Desert Resort.',true,'relic-castle-confrontation'],
  ['unova:nimbasa-city','north',['relic-castle-confrontation'],['initial'],'Leave the desert and return north to Nimbasa for onward travel to Nacrene.',true,'nacrene-dark-stone'],
  ['unova:nimbasa-city','north',['castelia-insect-badge','route4-cheren'],['initial'],'Stay on the northbound route toward Nimbasa after Cheren. Desert Resort is a detour.',true]],
 'unova:nimbasa-city':[
  ['unova:route-4','south',['dragonspiral-n'],['initial'],'Head south to Route 4 and the Desert Resort junction.',true,'relic-castle-confrontation'],
  ['unova:route-5','west',['nimbasa-plasma-rescue','nimbasa-bicycle','nimbasa-n','nimbasa-bolt-badge'],['initial'],'After Elesa, leave Nimbasa through the northwest gate toward Route 5.',true]],
 'unova:route-5':[['unova:driftveil-drawbridge','west',['route5-cheren','route5-drawbridge-open'],['initial'],'When Elesa has arranged the crossing and the bridge is down, leave Route 5 to the west.',true]],
 'unova:driftveil-drawbridge':[['unova:driftveil-city','west side',['route5-drawbridge-open'],['initial'],'Cross west into Driftveil City and continue through Clay’s arrival dialogue.',true]],
 'unova:driftveil-city':[
  ['unova:route-6','west',['cold-storage-plasma','driftveil-quake-badge','driftveil-bianca','driftveil-fly'],['initial'],'After Bianca gives you Fly, take the northwest road out onto Route 6 on foot.',true],
  ['unova:cold-storage','south',['route5-drawbridge-open'],['initial'],'After meeting Clay, take the south exit to Cold Storage to find Team Plasma.',true,'cold-storage-plasma']
 ],
 'unova:cold-storage':[['unova:driftveil-city','north approach',['cold-storage-plasma'],['initial'],'After the cargo-container rescue, leave the warehouse and return north to Driftveil Gym.',true]],
 'unova:route-6':[['unova:chargestone-cave','northwest',['driftveil-quake-badge','route6-clay-clearance'],['initial'],'Enter Chargestone Cave after Clay clears the web. The Surf branch to Mistralton Cave is separate.',true]],
 'unova:chargestone-cave':[['unova:mistralton-city','north',['chargestone-n'],['initial'],'After beating N, leave by the cave exit toward Mistralton City.',true]],
 'unova:mistralton-city':[
  ['unova:route-7','north',['mistralton-jet-badge'],['initial'],'After Skyla, head northeast from the Pokémon Center toward Route 7 again.',true],
  ['unova:route-7','north',['chargestone-n'],['initial'],'Meet Juniper and Skyla in town, then head northeast to Route 7 toward Celestial Tower.',true,'celestial-bell']
 ],
 'unova:route-7':[
  ['unova:twist-mountain','northeast',['mistralton-jet-badge'],['initial'],'Take the northeast branch toward Twist Mountain, not the tower.',true],
  ['unova:mistralton-city','south',['celestial-bell'],['initial'],'Return south to Mistralton City for Skyla’s gym.',true,'mistralton-jet-badge'],
  ['unova:celestial-tower','northwest',['chargestone-n'],['initial'],'Follow Route 7 north to the tower entrance.',true,'celestial-bell']
 ],
 'unova:celestial-tower':[['unova:route-7','tower entrance',['celestial-bell'],['initial'],'Walk down from the summit and leave the tower for Route 7. Fly to Mistralton is an alternative if available.',true]],
 'unova:twist-mountain':[['unova:icirrus-city','eastern exit',['twist-cheren','twist-surf'],['initial'],'Follow the traversable quarry tunnels to the eastern exit. Seasonal paths differ; the next map opens when you reach Icirrus.',true]],
 'unova:icirrus-city':[
  ['unova:route-8','east',['nacrene-dark-stone'],['initial'],'With the Dark Stone received, leave Icirrus east onto Route 8.',true],
  ['unova:dragonspiral-tower','north',['icirrus-freeze-badge'],['initial'],'After Brycen, head north to Dragonspiral Tower for the Plasma story.',true,'dragonspiral-n']],
 'unova:dragonspiral-tower':[['unova:icirrus-city','south entrance',['dragonspiral-n'],['initial'],'After N’s scene, leave the tower for Icirrus. Relic Castle in the Desert Resort is the next story destination; return by available travel routes.',true]],
 'unova:desert-resort':[
  ['unova:route-4','SE entrance',['relic-castle-confrontation'],['initial'],'Leave the desert toward Route 4. Return to Nimbasa for travel to Nacrene.'],
  ['unova:relic-castle','north entrances and exit tower',['dragonspiral-n'],['initial'],'Head north through the desert to Relic Castle’s main entrance.',true,'relic-castle-confrontation']
 ],
 'unova:relic-castle':[['unova:desert-resort','entrance',['relic-castle-confrontation'],['initial'],'Ascend from the confrontation and leave through the castle entrance.',true]],
 'unova:route-8':[['unova:tubeline-bridge','east',['nacrene-dark-stone','route8-bianca'],['initial'],'After Bianca, continue east to Tubeline Bridge.',true]],
 'unova:tubeline-bridge':[['unova:route-9','east',['route8-bianca'],['initial'],'Cross the bridge east to Route 9.',true]],
 'unova:route-9':[['unova:opelucid-city','east',['route8-bianca'],['initial'],'Continue east to Opelucid. The mall and cave are separate detours.',true]],
 'unova:opelucid-city':[['unova:route-10','north',['opelucid-dialogue','opelucid-legend-badge','opelucid-master-ball'],['initial'],'After the gym and Juniper’s gift, take the north road to Route 10.',true]],
 'unova:route-10':[['unova:victory-road','north; Badge Check Gates',['opelucid-legend-badge','route10-cheren'],['initial'],'After Cheren, continue through the eight badge checks toward Victory Road.',true]],
 'unova:victory-road':[['unova:pokemon-league','upper exit',['route10-cheren','victory-road-ascent'],['initial'],'Leave through the upper exit toward the Pokémon League.',true]],
 'unova:pokemon-league':[['unova:n-s-castle','story access',['unova-first-elite-four'],['initial'],'After the four consecutive wins, follow the story scene into N’s Castle, not a Champion rematch. If you left or lost in the castle, the Team Plasma Grunt in the League Pokémon Center can arrange a return. Review your actual progress before continuing.',true]]
};
// Long-distance travel opens a reference map only. It is not a direct exit
// or a walking line. A recorded Fly gift is not proof of field availability.
const unovaStoryTransfers={
 'unova:icirrus-city':[['unova:nimbasa-city',['dragonspiral-n','driftveil-fly'],'relic-castle-confrontation','Travel to Nimbasa (Fly if usable, otherwise retrace the accessible route). Then head south toward Desert Resort.']],
 'unova:nimbasa-city':[['unova:nacrene-city',['relic-castle-confrontation','driftveil-fly'],'nacrene-dark-stone','Travel to Nacrene (Fly if usable, otherwise use accessible roads and bridges). Go to the Museum for the Dark Stone.']],
 'unova:nacrene-city':[['unova:icirrus-city',['nacrene-dark-stone','driftveil-fly'],'route8-bianca','Travel back to Icirrus (Fly if usable, otherwise retrace the accessible route). Route 8 is next.']],
 'unova:n-s-castle':[['unova:nuvema-town',['unova-first-elite-four','n-castle-story-zekrom','castle-n-battle','castle-ghetsis-battle'],'nuvema-looker-dialogue','Let the ending play. When the game returns you to your room at home in Nuvema, go downstairs.']]
};
// Kanto's eastbound opening uses existing route edges and recorded story evidence.
// These are map handoffs, never proof of field access or walking coordinates.
function kantoGuideHandoff(route,routes,observed){
 const has=(...ids)=>ids.every(id=>observed.has(id));
 const bill=has('bill-ticket'),misty=has('kanto-misty-win'),rocket=has('cerulean-rocket'),cut=has('ss-anne-cut');
 const bridge=has('kanto-route24-rival','kanto-nugget-cale','kanto-nugget-ali','kanto-nugget-timmy','kanto-nugget-reli','kanto-nugget-ethan','kanto-nugget-rocket');
 const early=has('mt-moon-fossil-choice')||bill||misty;
 const surge=has('kanto-surge-win'),crossed=has('kanto-rock-tunnel-cross')||has('celadon-tea')||has('hideout-scope')||has('tower-fuji-flute'),scope=has('hideout-scope'),rescued=has('tower-rocket-rescue'),flute=has('tower-fuji-flute');
 let choice=null;
 if(surge){
  const coastal=has('kanto-route12-snorlax'),fuchsia=has('kanto-koga-win','safari-teeth','safari-surf','fuchsia-strength'),tea=has('kanto-route8-tea'),silph=has('silph-giovanni'),sabrina=has('kanto-sabrina-win');
  if(flute){
   const sea=has('kanto-seafoam-cross')||has('mansion-secret-key')||has('kanto-blaine-win'),blaine=has('kanto-blaine-win'),giovanni=has('kanto-giovanni-win'),rival=has('kanto-route22-rival'),victory=has('kanto-victory-road-cross');
   if(sabrina){
    switch(route.id){
     case 'kanto:saffron-city':if(!sea)choice=['kanto:route-8','east; Tea gate','Leave east through the cleared Saffron gate for Lavender.',true];break;
     case 'kanto:route-8':if(!sea)choice=['kanto:lavender-town','east','Continue east to Lavender.'];break;
     case 'kanto:lavender-town':if(!sea)choice=['kanto:route-12','south','Return south along the coastal road toward Fuchsia.'];break;
     case 'kanto:route-12':if(!sea&&coastal)choice=['kanto:route-13','south','Follow the cleared Route 12 junction south.'];break;
     case 'kanto:route-13':if(!sea)choice=['kanto:route-14','Unknown','Follow the coastal road to Route 14.',true];break;
     case 'kanto:route-14':if(!sea)choice=['kanto:route-15','west','Follow the ordinary lower road west.'];break;
     case 'kanto:route-15':if(!sea)choice=['kanto:fuchsia-city','west','Return to Fuchsia City.'];break;
     case 'kanto:fuchsia-city':if(!sea&&fuchsia)choice=['kanto:route-19','south','Leave Fuchsia south for the beach. Verify usable Surf before entering the water.'];break;
     case 'kanto:route-19':if(!sea&&fuchsia)choice=['kanto:route-20','west/south sea passage','With Surf usable, follow the coastline toward Route 20.',true];break;
     case 'kanto:route-20':
      if(!sea&&fuchsia)choice=['kanto:seafoam-islands','central cave entrances','Enter the Fuchsia-side Seafoam cave from the water. Usable Surf and Strength are needed for the crossing.',true];
      else if(sea&&!blaine)choice=['kanto:cinnabar-island','west','From the Cinnabar-side cave mouth, Surf west toward Cinnabar.',true];break;
     case 'kanto:seafoam-islands':if(sea)choice=['kanto:route-20','island entrances','Exit on the Cinnabar side, not the eastern entrance you came from.',true];break;
     case 'kanto:cinnabar-island':
      if(blaine)choice=['kanto:route-21','north','After Blaine, go north by Surf toward Pallet. If you accepted Bill’s trip, complete the island visit or return before leaving Cinnabar.',true];
      else if(!has('mansion-secret-key'))choice=['kanto:pokemon-mansion','interior','Enter the Mansion and retrieve the Secret Key before the Gym.'];break;
     case 'kanto:pokemon-mansion':if(has('mansion-secret-key'))choice=['kanto:cinnabar-island','entrance','Return outside with the Secret Key and head into Blaine’s Gym. '+storyRouteNote(referencePack()?.objectives.find(x=>x.id==='mansion-secret-key'))];break;
     case 'kanto:route-21':if(blaine)choice=['kanto:pallet-town','north','Surf north to Pallet Town.',true];break;
     case 'kanto:pallet-town':if(blaine)choice=['kanto:route-1','north','Leave Pallet north toward Viridian.'];break;
     case 'kanto:route-1':if(blaine)choice=['kanto:viridian-city','north','Follow Route 1 north to Viridian City.'];break;
     case 'kanto:viridian-city':if(giovanni)choice=['kanto:route-22','west','With all eight badges, exit Viridian west to the League approach.'];break;
     case 'kanto:route-22':if(giovanni&&rival&&has('kanto-brock-win'))choice=['kanto:route-23','league reception gate','After the late rival victory, enter the League reception gate and follow Route 23’s badge checks.',true];break;
     case 'kanto:route-23':if(giovanni&&rival)choice=victory?['kanto:indigo-plateau','north; beyond Victory Road','From the northern side of Victory Road, follow Route 23 to Indigo Plateau.',true]:['kanto:victory-road','cave entrance','Show all eight badges and use Surf on the badge-check approach. Enter Victory Road with Strength available.',true];break;
     case 'kanto:victory-road':if(victory)choice=['kanto:route-23','entrance','Leave the cave through the northern exit toward the last segment of Route 23, not the southern entrance.',true];break;
    }
   }else switch(route.id){
    case 'kanto:lavender-town':
     choice=fuchsia?['kanto:route-8','west','Head west toward Saffron.']:['kanto:route-12','south','Leave Lavender south along the coastal bridges; clear the Route 12 Snorlax before crossing its junction.'];break;
    case 'kanto:route-12':
     if(coastal)choice=fuchsia?['kanto:lavender-town','north','Return north across the cleared junction into Lavender.']:['kanto:route-13','south','After resolving the Route 12 Snorlax, follow the coastal road south.'];break;
    case 'kanto:route-13':choice=fuchsia?['kanto:route-12','Unknown','Follow the coastal road back to Route 12.',true]:['kanto:route-14','Unknown','Follow the ordinary coastal walking route toward Route 14.',true];break;
    case 'kanto:route-14':choice=fuchsia?['kanto:route-13','north','Return north on the lower road.']:['kanto:route-15','west','Follow the ordinary lower road west; Cut is not required for this through-route.'];break;
    case 'kanto:route-15':choice=fuchsia?['kanto:route-14','east','Return east along the lower road without ascending the one-way ledge.']:['kanto:fuchsia-city','west','Continue west into Fuchsia City.'];break;
    case 'kanto:fuchsia-city':
     if(fuchsia)choice=['kanto:route-15','east','Return east toward Lavender via the coastal routes.'];
     else if(!has('safari-teeth','safari-surf'))choice=['kanto:safari-zone','north entrance','Pay the Safari admission fee for this visit. Enter to obtain Gold Teeth and Surf; previous visits do not grant free entry.',true];break;
    case 'kanto:safari-zone':if(has('safari-teeth','safari-surf'))choice=['kanto:fuchsia-city','entrance','Leave the Safari session and return to Fuchsia. Bring the Gold Teeth to the Warden separately.'];break;
    case 'kanto:route-8':
     if(fuchsia&&tea)choice=['kanto:saffron-city','west; guard gate','After actual Tea delivery and guard clearance, enter Saffron through the western gate.',true];break;
    case 'kanto:saffron-city':if(!silph)choice=['kanto:silph-co','interior','Enter Silph Co. after the Tower rescue. Check that the guard has moved.',true];break;
    case 'kanto:silph-co':if(silph)choice=['kanto:saffron-city','building entrance','Speak to the president for the Master Ball if desired, then leave the building and head to Sabrina’s Gym.'];break;
   }
  }else switch(route.id){
   case 'kanto:vermilion-city': if(!crossed)choice=['kanto:route-6','north','Return north toward Cerulean using the Route 5–6 Underground Path. Diglett’s Cave and the Route 2 Flash aide are optional; do not go through Route 11/12 past Snorlax.'];break;
   case 'kanto:route-6':if(!crossed)choice=['kanto:underground-route-5-6','north approach','Use the stairs to the Underground Path, bypassing Saffron.'];break;
   case 'kanto:underground-route-5-6':if(!crossed)choice=['kanto:route-5','north','Follow the tunnel north to Route 5.'];break;
   case 'kanto:route-5':if(!crossed)choice=['kanto:cerulean-city','north','Continue north into Cerulean City.'];break;
   case 'kanto:cerulean-city':if(!crossed)choice=['kanto:route-9','east','With field Cut available, clear the small tree on the eastern approach. Continue onto Route 9.',true];break;
   case 'kanto:route-9':if(!crossed)choice=['kanto:route-10','connection reported by Route 10 source','Continue east to northern Route 10 and the Rock Tunnel approach.',true];break;
   case 'kanto:route-10':
    choice=crossed?['kanto:lavender-town','south approach','From the southern Rock Tunnel mouth follow Route 10 south to Lavender Town.',true]:['kanto:rock-tunnel','two mouths','Enter the northern Rock Tunnel mouth near the Pokémon Center. Flash is optional visibility assistance.',true];break;
   case 'kanto:rock-tunnel':if(crossed)choice=['kanto:route-10','north and south cave mouths','Leave via the southern cave mouth, not the entrance you came from.',true];break;
   case 'kanto:lavender-town':
    if(!scope)choice=['kanto:route-8','west','Before attempting the upper tower ghost, travel west to Celadon for the Silph Scope.'];
    else if(!rescued)choice=['kanto:pokemon-tower','interior','Enter Pokémon Tower. Use the scope during the upper-floor ghost encounter.'];break;
   case 'kanto:route-8':choice=scope?['kanto:lavender-town','east','Return east to Lavender Town.']:['kanto:underground-route-7-8','northwest entrance','Enter the northwest stair building for the Route 8–7 Underground Path; Tea is not needed for this bypass.'];break;
   case 'kanto:underground-route-7-8':choice=scope?['kanto:route-8','east','Follow the tunnel east and ascend to Route 8.']:['kanto:route-7','west','Follow the tunnel west and ascend to Route 7.'];break;
   case 'kanto:route-7':choice=scope?['kanto:underground-route-7-8','southern entrance','Enter the Underground Path using the southern entrance.']:['kanto:celadon-city','west','Continue west into Celadon City.'];break;
   case 'kanto:celadon-city':
    if(scope&&has('kanto-erika-win')&&has('celadon-tea'))choice=['kanto:route-7','east','Return east toward Lavender via the Route 7–8 tunnel.'];
    else if(!scope)choice=['kanto:rocket-game-corner','interior','Enter the street-level Game Corner. The poster and basement access are separate steps.'];break;
   case 'kanto:rocket-game-corner':if(scope)choice=['kanto:celadon-city','street entrance','Leave the hideout and return to Celadon. '+storyRouteNote(referencePack()?.objectives.find(x=>x.id==='hideout-scope'))];break;
   case 'kanto:pokemon-tower':if(rescued)choice=['kanto:lavender-town','entrance',flute?'Return to Lavender Town.':'Speak to Mr. Fuji on 7F after the three Rocket victories. Follow his dialogue to the Volunteer Pokémon House, then receive the Poké Flute separately.'];else if(!scope)choice=['kanto:lavender-town','entrance','Leave the tower to obtain the Silph Scope in Celadon.'];break;
  }
 }else
 switch(route.id){
  case 'kanto:pallet-town':
   if(has('pallet-dex')||has('pallet-starter')&&!has('viridian-parcel'))choice=['kanto:route-1','north','Leave Pallet north via Route 1.'];
   break;
  case 'kanto:route-1':
   if(has('viridian-parcel')&&!has('pallet-dex'))choice=['kanto:pallet-town','south','Carry Oak’s Parcel south back to Pallet and visit the lab.'];
   else if(has('pallet-starter')||has('pallet-dex'))choice=['kanto:viridian-city','north','Follow Route 1 north into Viridian City.'];
   break;
  case 'kanto:viridian-city':
   if(has('pallet-dex'))choice=['kanto:route-2','north','After receiving the Pokédex, leave Viridian north to Route 2.'];
   else if(has('viridian-parcel'))choice=['kanto:route-1','south','Return south to Route 1 to deliver the parcel to Oak.'];
   break;
  case 'kanto:route-2':
   if(has('kanto-forest-north')||has('kanto-brock-win'))choice=['kanto:pewter-city','north','From the forest’s northern exit continue north to Pewter City.'];
   else if(has('pallet-dex'))choice=['kanto:viridian-forest','western path','Follow the western passage through the south entrance to Viridian Forest.'];
   break;
  case 'kanto:viridian-forest':
   if(has('kanto-forest-north'))choice=['kanto:route-2','north exit','Leave by the northern gate to Route 2. Do not return through the south entrance.'];
   break;
  case 'kanto:pewter-city':
   if(has('kanto-brock-win'))choice=['kanto:route-3','east','After Brock, exit Pewter east and continue along Route 3.'];
   break;
  case 'kanto:route-3':
   if(has('kanto-brock-win'))choice=['kanto:mt-moon','east approach','Follow Route 3 east to the Pokémon Center on the western Route 4 approach. Enter Mt. Moon from that side; this is an advisory approach, not a verified direct map crossing.',true];
   break;
  case 'kanto:mt-moon':
   if(has('mt-moon-fossil-choice')&&!bill&&!misty)choice=['kanto:route-4','western and eastern cave mouths','Leave through Mt. Moon’s eastern exit, not the entrance you came from.',true];break;
  case 'kanto:route-4':
   if(early)choice=['kanto:cerulean-city','east','Follow Route 4 east toward Cerulean City. The ledge is one-way; do not try to retrace it to Mt. Moon.',true];break;
  case 'kanto:cerulean-city':
   if(bill&&misty&&rocket)choice=['kanto:route-5','south','After the Rocket encounter, head south toward Route 5.'];
   else if(early&&!bill)choice=['kanto:route-24','north','Head north to Gary and Nugget Bridge. You may defeat Misty before or after visiting Bill.',true];
   break;
  case 'kanto:route-24':
   if(bill)choice=['kanto:cerulean-city','south','Return south from the bridge into Cerulean. Use the accessible return path.',true];
   else if(bridge)choice=['kanto:route-25','east','After the bridge battles, continue east toward Bill on Route 25.',true];
   break;
  case 'kanto:route-25':
   if(bill)choice=['kanto:route-24','west','Leave Bill’s house with the S.S. Ticket and return west to Route 24.',true];
   break;
  case 'kanto:route-5':
   if(bill&&misty&&rocket)choice=['kanto:underground-route-5-6','SE entrance','Enter the small building on the southeast side and take the stairs into the Underground Path. This bypasses Saffron.'];
   break;
  case 'kanto:underground-route-5-6':
   if(bill&&misty&&rocket)choice=['kanto:route-6','south','Follow the tunnel south and take the staircase at the far end.'];
   break;
  case 'kanto:route-6':
   if(bill&&misty&&rocket)choice=['kanto:vermilion-city','south','Leave the underground exit building and head south through Route 6 to Vermilion.'];
   break;
  case 'kanto:vermilion-city':
   if(bill&&misty&&rocket&&!cut)choice=['kanto:s-s-anne','harbor','Go to the southern docks and show the ticket to the ship attendant. Open the ship map only after boarding is available; this is not the inter-region ferry.',true];
   break;
  case 'kanto:s-s-anne':
   if(cut)choice=['kanto:vermilion-city','harbor','Finish any desired cabin pickups before leaving. Return to Vermilion, then use Cut at the Gym if available. Do not assume you can reboard later.'];
   break;
 }
 if(!choice)return null;
 const [id,direction,note,referenceOnly]=choice,dest=routes.find(x=>x.id===id&&x.region==='Kanto');
 if(!dest)return null;
 const edges=route.connections?.filter(x=>x.name===dest.name&&(x.region||route.region)==='Kanto'&&(route.id!=='kanto:viridian-forest'||x.direction===direction))??[];
 if(edges.length!==1||edges[0].direction!==direction||edges[0].referenceOnly===true)return null;
 const ship=route.id==='kanto:vermilion-city'&&id==='kanto:s-s-anne'&&bill&&Array.isArray(edges[0].requires)&&edges[0].requires.length===2&&edges[0].requires.includes('S.S. Ticket acquired')&&edges[0].requires.includes('S.S. Anne boarding available');
 const cutApproach=route.id==='kanto:cerulean-city'&&id==='kanto:route-9'&&cut&&surge&&Array.isArray(edges[0].requires)&&edges[0].requires.length===1&&edges[0].requires[0]==='Cut';
 const exactReq=value=>Array.isArray(edges[0].requires)&&edges[0].requires.length===1&&edges[0].requires[0]===value;
 const safari=route.id==='kanto:fuchsia-city'&&id==='kanto:safari-zone'&&exactReq('Safari admission fee payable (per visit)');
 const guard=route.id==='kanto:route-8'&&id==='kanto:saffron-city'&&has('kanto-route8-tea')&&exactReq('Saffron guards given Tea');
 const silphEntry=route.id==='kanto:saffron-city'&&id==='kanto:silph-co'&&has('tower-rocket-rescue')&&exactReq('Mr. Fuji rescued');
 const uncertainCoast=route.id==='kanto:route-13'&&direction==='Unknown'&&Array.isArray(edges[0].requires)&&!edges[0].requires.length;
 const returnGuard=route.id==='kanto:saffron-city'&&id==='kanto:route-8'&&has('kanto-route8-tea')&&exactReq('Saffron guards given Tea');
 const surfEdges=new Set(['kanto:route-19>kanto:route-20','kanto:route-20>kanto:seafoam-islands','kanto:route-20>kanto:cinnabar-island','kanto:cinnabar-island>kanto:route-21','kanto:route-21>kanto:pallet-town']);
 const surf=surfEdges.has(route.id+'>'+id)&&has('safari-surf','kanto-koga-win')&&exactReq('Surf');
 const reception=route.id==='kanto:route-22'&&id==='kanto:route-23'&&has('kanto-brock-win','kanto-route22-rival')&&exactReq('Brock defeated');
 const advisory=referenceOnly===true&&(edges[0].requires===null||ship||cutApproach||safari||guard||silphEntry||uncertainCoast||returnGuard||surf||reception);
 if(!advisory&&(!Array.isArray(edges[0].requires)||edges[0].requires.length))return null;
 return {area:dest,advisory,...(route.id==='kanto:pokemon-tower'&&id==='kanto:lavender-town'&&rescued&&!flute?{scriptedHandoff:'tower-fuji'}:{}),note:note+' Open the next map when you get there.'};
}
function johtoGuideHandoff(route,routes,observed){
 const has=(...ids)=>ids.every(id=>observed.has(id));
 const starter=has('elm-starter'),egg=has('route-30-egg'),delivered=has('elm-egg-delivery'),rival=has('johto-route29-rival'),sprout=has('sprout-elder','sprout-flash'),violet=has('johto-falkner-win','johto-violet-egg'),well=has('slowpoke-rocket'),bugsy=has('johto-bugsy-win'),cut=has('ilex-cut'),squirt=has('goldenrod-squirt'),tree=has('route-36-sudowoodo'),burned=has('burned-tower-silver','burned-tower-beasts');
 const morty=has('johto-morty-win'),asked=has('lighthouse-jasmine'),medicine=has('cianwood-medicine'),chuck=has('johto-chuck-win'),healed=has('lighthouse-medicine-delivery'),jasmine=has('johto-jasmine-win'),strength=has('route42-strength'),lance=has('rage-lance'),hq=has('hq-signal','hq-whirlpool'),pryce=has('johto-pryce-win');
 let choice=null;
 if(morty){
  const disguised=has('radio-disguise'),basement=has('johto-basement-key'),card=has('johto-tunnel-card'),radio=has('radio-archer','johto-rainbow-wing'),clair=has('johto-clair-win'),den=has('dragon-den-trial','johto-rising-badge'),master=has('johto-elm-master'),bell=has('ecruteak-clear-bell'),hooh=has('bell-tower-ho-oh'),falls=has('johto-tohjo-cross'),late=has('johto-league-rival');
  if(pryce){
   // The return from Blackthorn follows the one-way Route 45–46 descent.
   switch(route.id){
    case 'johto:mahogany-town':if(radio)choice=['johto:route-44','east','After defeating Archer and receiving the Rainbow Wing, take the eastern Route 44 exit.',true];else choice=['johto:route-42','west','Return west toward Ecruteak and Goldenrod for the Radio Tower takeover.',true];break;
    case 'johto:route-42':choice=radio?['johto:mahogany-town','east','Continue east toward Mahogany.',true]:['johto:ecruteak-city','west','Travel west toward Ecruteak via the accessible surface route.',true];break;
    case 'johto:ecruteak-city':
     if(hooh)choice=['johto:route-37','south','Return south toward New Bark Town for the League approach.',true];
     else if(den&&master&&bell)choice=['johto:bellchime-trail','city approach','With the Clear Bell and Rainbow Wing, walk toward the Bell Tower entrance.',true];
     else if(den&&master)break;
     else if(radio)choice=['johto:route-42','east','Leave east toward Mahogany and Route 44.',true];
     else choice=['johto:route-37','south','Head south toward Goldenrod and the Radio Tower.',true];break;
    case 'johto:route-37':choice=(radio&&!hooh)?['johto:ecruteak-city','north','Use the western path north toward Ecruteak.',true]:['johto:route-36','south','Return south toward Route 36.',true];break;
    case 'johto:route-36':
     if(den||hooh)choice=hooh?['johto:violet-city','east','Travel east to Violet on the way back to New Bark.',true]:['johto:route-37','north','Continue north to Ecruteak for the Kimono challenge.',true];
     else choice=radio?['johto:route-37','north','Return north to Ecruteak.',true]:['johto:national-park','west','Take the west gate to the National Park.',true];break;
    case 'johto:national-park':choice=radio?['johto:route-36','other gate','Return through the gate to Route 36.',true]:['johto:route-35','southern approach','Leave park south to Route 35.',true];break;
    case 'johto:route-35':choice=radio?['johto:national-park','north','Use the park route toward Route 36.',true]:['johto:goldenrod-city','south','Continue south to Goldenrod City.',true];break;
    case 'johto:goldenrod-city':
     if(radio)choice=['johto:route-35','north','After the takeover, head north toward Mahogany.',true];
     else if(disguised&&basement&&!card)choice=['johto:goldenrod-tunnel','street approach','Return to the underground entrance with the Basement Key.',true];
     else if(disguised)choice=['johto:goldenrod-radio-tower','street approach','Enter the Radio Tower with the disguise or the Card Key during the takeover.',true];break;
    case 'johto:goldenrod-radio-tower':if(radio||basement&&!card)choice=['johto:goldenrod-city','entrance near Magnet Train',radio?'Return to Goldenrod streets.':'Leave with the Basement Key and head to the underground.',true];break;
    case 'johto:goldenrod-tunnel':if(card)choice=['johto:goldenrod-city','two street entrances','Return upstairs with the Card Key and head back to the tower.',true];break;
    case 'johto:route-44':if(radio)choice=['johto:ice-path','east','Follow Route 44 east into Ice Path.',true];break;
    case 'johto:ice-path':if(has('johto-waterfall','johto-ice-kimono'))choice=['johto:blackthorn-city','exit','Leave the cave toward Blackthorn after helping the Kimono Girl.',true];break;
    case 'johto:blackthorn-city':
     if(den)choice=['johto:route-45','south; exit only reported','Descend south from Blackthorn; do not assume the ledges work in reverse.',true];
     else if(clair)choice=['johto:dragon-s-den','behind gym; after Clair battle','With Surf and Whirlpool available, enter Dragon’s Den behind the Gym after Clair.',true];break;
    case 'johto:dragon-s-den':if(den)choice=['johto:blackthorn-city','entrance; after Clair battle','Leave the den with the actual Rising Badge.',true];break;
    case 'johto:route-45':if(den)choice=['johto:route-46','southwest; descent','Follow the southwest descent toward Route 46.',true];break;
    case 'johto:route-46':if(den)choice=['johto:route-29','south','Continue south down the one-way ledges to Route 29.',true];break;
    case 'johto:route-29':if(den)choice=master&&!hooh?['johto:cherrygrove-city','west','Head west toward Ecruteak.']:['johto:new-bark-town','east','Go east to New Bark Town.'];break;
    case 'johto:new-bark-town':if(hooh)choice=['johto:route-27','east','With all badges and the Ho-Oh story resolved, Surf east toward Tohjo Falls.',true];else if(master)choice=['johto:route-29','west','Leave Elm’s lab west toward Ecruteak.'];break;
    case 'johto:cherrygrove-city':if(master)choice=hooh?['johto:route-29','east','Return east toward New Bark.']:['johto:route-30','north','Travel north toward Violet City.'];break;
    case 'johto:route-30':if(master)choice=hooh?['johto:cherrygrove-city','south','Return south to Cherrygrove.']:['johto:route-31','north','Continue north to Route 31.'];break;
    case 'johto:route-31':if(master)choice=hooh?['johto:route-30','south','Return south toward Cherrygrove.']:['johto:violet-city','west','Continue west into Violet City.'];break;
    case 'johto:violet-city':if(master)choice=hooh?['johto:route-31','east','Continue east toward New Bark.']:['johto:route-36','west','Leave Violet west toward Route 36 and Ecruteak.'];break;
    case 'johto:bellchime-trail':choice=hooh?['johto:ecruteak-city','city approach','Return to Ecruteak City.',true]:['johto:bell-tower','tower approach','Enter Bell Tower and ascend toward the rooftop.',true];break;
    case 'johto:bell-tower':if(hooh)choice=['johto:bellchime-trail','tower entrance','After completing the whole boss battle, leave the tower.',true];break;
    case 'johto:route-27':if(hooh)choice=falls?['johto:route-26','east','From the east cave mouth, travel east toward Route 26.',true]:['johto:tohjo-falls','north; cave entrance','Enter Tohjo Falls from the New Bark side.',true];break;
    case 'johto:tohjo-falls':if(falls)choice=['johto:route-27','cave entrances','Leave through the eastern cave exit.',true];break;
    case 'johto:route-26':if(falls)choice=['johto:pokemon-league-reception-gate','north','Head north to the League Reception Gate.',true];break;
    case 'johto:pokemon-league-reception-gate':if(den&&hooh&&falls)choice=['johto:victory-road','north','Present the eight Johto badges and enter the north hall. Mt. Silver is a separate postgame branch.',true];break;
    case 'johto:victory-road':if(late)choice=['johto:indigo-plateau','exit','After the late rival victory, leave through the League exit.',true];break;
   }
  }else switch(route.id){
   case 'johto:ecruteak-city':choice=jasmine?['johto:route-42','east','Leave east toward Mahogany and obtain Strength on the route.',true]:['johto:route-38','west','Head west toward Olivine City.',true];break;
   case 'johto:route-38':choice=jasmine?['johto:ecruteak-city','east','Return east to Ecruteak.',true]:['johto:route-39','west','Continue west toward Route 39.',true];break;
   case 'johto:route-39':choice=jasmine?['johto:route-38','north','Return north toward Route 38.',true]:['johto:olivine-city','south','Continue south into Olivine City.',true];break;
   case 'johto:olivine-city':
    if(jasmine)choice=['johto:route-39','north','Return north toward Ecruteak, then east toward Mahogany.',true];
    else if(!asked||medicine&&chuck&&!healed)choice=['johto:glitter-lighthouse','lighthouse entrance',asked?'Return to the lighthouse with the SecretPotion and confirm the actual return visit.':'Enter the lighthouse and ascend to Jasmine.',true];
    else if(asked&&!medicine&&!healed)choice=['johto:route-40','west','Head west toward the beach and the sea route to Cianwood.',true];break;
   case 'johto:glitter-lighthouse':if(asked&&(!medicine||healed))choice=['johto:olivine-city','lighthouse entrance',healed?'Return outside and enter Jasmine’s Gym.':'Leave the lighthouse for Cianwood’s pharmacy.'];break;
   case 'johto:route-40':choice=medicine&&chuck?['johto:olivine-city','east','Return east into Olivine.',true]:['johto:route-41','south','With Surf actually usable, head south into the sea route.',true];break;
   case 'johto:route-41':choice=medicine&&chuck?['johto:route-40','north','Surf north back toward Olivine.',true]:['johto:cianwood-city','west','Surf west to Cianwood City; Whirlpool is only for the island entrances.',true];break;
   case 'johto:cianwood-city':if(medicine&&chuck)choice=['johto:route-41','east','Return east by Surf toward Olivine, or use Fly if actually usable and the destination unlocked.',true];break;
   case 'johto:route-42':if(strength)choice=['johto:mahogany-town','east','Use the accessible eastbound surface route with Surf where needed. Mt. Mortar branches are separate.',true];break;
   case 'johto:mahogany-town':
    if(!lance)choice=['johto:route-43','north','Head north to Lake of Rage.',true];
    else if(!hq)choice=['johto:team-rocket-hq','shop stairs','After meeting Lance, enter the Souvenir Shop and go down the revealed hideout stairs.',true];break;
   case 'johto:route-43':choice=lance?['johto:mahogany-town','south','Return south to Mahogany to meet Lance at the shop.',true]:['johto:lake-of-rage','north','Head north using the grass route if avoiding the toll gate.',true];break;
   case 'johto:lake-of-rage':if(lance)choice=['johto:route-43','south','After resolving the story boss and speaking with Lance, return south.',true];break;
   case 'johto:team-rocket-hq':if(hq)choice=['johto:mahogany-town','building entrance','After signal shutdown and receiving Whirlpool, return outside and challenge Pryce.'];break;
  }
 }else switch(route.id){
  case 'johto:new-bark-town':if(starter&&(!egg||delivered))choice=['johto:route-29','west','Leave New Bark west toward Cherrygrove.'];break;
  case 'johto:route-29':
   if(egg&&!delivered&&rival)choice=['johto:new-bark-town','east','Return east to Elm’s lab and deliver the Mystery Egg.'];
   else if(starter&&(!egg||delivered))choice=['johto:cherrygrove-city','west','Continue west to Cherrygrove City.'];break;
  case 'johto:cherrygrove-city':
   if(egg&&!delivered)choice=['johto:route-29','east','Return east toward New Bark. The first rival battle triggers on this return around the Route 29 boundary.'];
   else if(starter)choice=['johto:route-30','north','Leave north toward Mr. Pokémon’s house. Complete the Guide Gent tutorial and collect the offered navigation gifts if not already done.'];break;
  case 'johto:route-30':
   if(egg&&!delivered)choice=['johto:cherrygrove-city','south','Carry the egg south to Cherrygrove, then return to Elm.'];
   else if(delivered)choice=['johto:route-31','north','Use the west branch opened after the egg delivery and continue north to Route 31.'];break;
  case 'johto:route-31':if(delivered)choice=['johto:violet-city','west','Head west through the gate to Violet City. Dark Cave is a separate detour.'];break;
  case 'johto:violet-city':
   if(delivered&&!sprout)choice=['johto:sprout-tower','town entrance approach','Enter Sprout Tower in the northern part of town and ascend to Elder Li.',true];
   else if(violet)choice=['johto:route-32','south','After Falkner and receiving the Mart Egg, leave south to Route 32.'];break;
  case 'johto:sprout-tower':if(sprout)choice=['johto:violet-city','entrance','Return to Violet City with Flash and head to the Gym.'];break;
  case 'johto:route-32':if(violet)choice=['johto:union-cave','south','Take the ordinary southern route to Union Cave.'];break;
  case 'johto:union-cave':if(violet)choice=['johto:route-33','opposite exit','Cross the main cave passage to Route 33. Optional Surf branches are not required.'];break;
  case 'johto:route-33':if(violet)choice=['johto:azalea-town','west','Continue west into Azalea Town.'];break;
  case 'johto:azalea-town':
   if(has('azalea-kurt')&&!well)choice=['johto:slowpoke-well','northeast','After speaking with Kurt, enter the well northeast of town when the entrance is clear.'];
   else if(well&&bugsy&&has('azalea-silver'))choice=['johto:ilex-forest','west','After Bugsy and the separate rival battle, enter Ilex Forest.'];break;
  case 'johto:slowpoke-well':if(well)choice=['johto:azalea-town','entrance','After rescuing the Slowpoke, return to Azalea.'];break;
  case 'johto:ilex-forest':if(cut)choice=['johto:route-34','other end','After returning both Farfetch’d and obtaining Cut, use field Cut if available and continue through the forest to Route 34.',true];break;
  case 'johto:route-34':if(cut)choice=['johto:goldenrod-city','north','Follow Route 34 north into Goldenrod.',true];break;
  case 'johto:goldenrod-city':if(squirt)choice=['johto:route-35','north','With the SquirtBottle, leave Goldenrod north.',true];break;
  case 'johto:route-35':if(squirt)choice=['johto:national-park','north','Take the National Park entrance, not the Cut-gated shortcut.',true];break;
  case 'johto:national-park':if(squirt)choice=['johto:route-36','other gate','Cross the park to the other gate leading to Route 36.',true];break;
  case 'johto:route-36':if(tree)choice=['johto:route-37','north','After resolving Sudowoodo, continue north toward Ecruteak.',true];break;
  case 'johto:route-37':if(tree)choice=['johto:ecruteak-city','north','Use the northbound western path; do not try to climb the one-way east ledges.',true];break;
  case 'johto:ecruteak-city':if(has('ecruteak-rocket','ecruteak-surf')&&!burned)choice=['johto:burned-tower','NW entrance','Enter Burned Tower in northwest Ecruteak before challenging Morty.',true];break;
  case 'johto:burned-tower':if(burned)choice=['johto:ecruteak-city','entrance','Return to Ecruteak after the basement scene and challenge Morty.'];break;
 }
 if(!choice)return null;
 const [id,direction,note,referenceOnly]=choice,dest=routes.find(x=>x.id===id&&x.region==='Johto');
 if(!dest)return null;
 const edges=route.connections?.filter(x=>x.name===dest.name&&(x.region||route.region)==='Johto')??[];
 if(edges.length!==1||edges[0].direction!==direction||edges[0].referenceOnly===true)return null;
 const unrestricted=Array.isArray(edges[0].requires)&&!edges[0].requires.length;
 const surfEdges=new Set(['johto:route-40>johto:route-41','johto:route-41>johto:route-40','johto:route-41>johto:cianwood-city','johto:cianwood-city>johto:route-41']);
 const surf=morty&&has('ecruteak-surf')&&(surfEdges.has(route.id+'>'+id)||route.id==='johto:new-bark-town'&&id==='johto:route-27'&&has('bell-tower-ho-oh'))&&Array.isArray(edges[0].requires)&&edges[0].requires.length===1&&edges[0].requires[0]==='Surf';
 const dragon=route.id==='johto:blackthorn-city'&&id==='johto:dragon-s-den'&&has('johto-clair-win','ecruteak-surf','hq-whirlpool')&&Array.isArray(edges[0].requires)&&edges[0].requires.length===2&&edges[0].requires.includes('Surf')&&edges[0].requires.includes('Clair defeated');
 const league=route.id==='johto:pokemon-league-reception-gate'&&id==='johto:victory-road'&&has('johto-rising-badge','bell-tower-ho-oh')&&Array.isArray(edges[0].requires)&&edges[0].requires.length===1&&edges[0].requires[0]==='Johto eight badges';
 const advisory=referenceOnly===true&&(edges[0].requires===null||route.id==='johto:ilex-forest'&&id==='johto:route-34'&&cut&&unrestricted||surf||dragon||league);
 if(!advisory&&!unrestricted)return null;
 return {area:dest,advisory,note:note+' Open the next map when you get there.'};
}
// Hoenn's conventional first-story corridor. Repeated areas change
// direction only from this run's actual observed storyline outcomes.
function hoennGuideHandoff(route,routes,observed){
 const has=(...ids)=>ids.every(x=>observed.has(x)),starter=has('birch-starter'),rival=has('route103-rival'),dex=has('birch-dex','hoenn-birch-balls','hoenn-running-shoes'),father=has('hoenn-petalburg-father'),woods=has('petalburg-woods-aqua'),rox=has('hoenn-roxanne-win','hoenn-rustboro-cut'),goods=has('rusturf-aqua-grunt','rusturf-devon-goods'),letter=has('devon-letter','hoenn-devon-pokenav','hoenn-devon-ball'),boat=has('briney-transport'),brawly=has('hoenn-brawly-win'),steven=has('granite-letter'),slate=has('hoenn-slateport-boat');
 const wattson=has('hoenn-wattson-win'),meteor=has('hoenn-meteor-falls-scene'),strength=has('hoenn-rusturf-strength'),cable=has('hoenn-cable-car'),maxie=has('chimney-maxie','chimney-meteorite'),flannery=has('hoenn-flannery-win','hoenn-go-goggles'),norman=has('hoenn-norman-win','hoenn-norman-facade'),surf=has('petalburg-surf'),weather=has('weather-shelly'),fly=has('route119-rival','hoenn-route119-fly'),scope=has('route120-scope'),winona=has('hoenn-winona-win');
 const lily=has('hoenn-lilycove-center'),emblem=has('pyre-magma-emblem'),magma=has('magma-maxie'),theft=has('hoenn-slateport-theft'),aqua=has('aqua-matt'),tate=has('hoenn-tate-liza'),space=has('hoenn-space-center'),dive=has('mossdeep-dive'),archie=has('seafloor-archie'),pacif=has('hoenn-pacifidlog-center'),wallace=has('origin-wallace'),ray=has('sky-pillar-rayquaza'),juan=has('hoenn-juan-win','hoenn-waterfall'),victory=has('hoenn-victory-cross','hoenn-victory-wally');
 let choice;
 if(winona)switch(route.id){
 case 'hoenn:fortree-city':choice=['route-120','east','After Winona, head east toward Lilycove.'];break;
 case 'hoenn:route-120':choice=['route-121','east','Follow the eastward route toward Lilycove.'];break;
 case 'hoenn:route-121':choice=lily?['route-122','south','Surf south from the dock toward Mt. Pyre.']:['lilycove-city','east','Visit and register Lilycove before the Mt. Pyre detour.'];break;
 case 'hoenn:lilycove-city':
  if(aqua)choice=['route-124','east','With the Aqua Hideout cleared, Surf east toward Mossdeep.'];
  else if(theft)choice=['aqua-hideout','coastal approach','Enter the coastal Aqua Hideout after witnessing the submarine theft.'];
  else if(lily&&!emblem)choice=['route-121','west','Return west to the Route 121 dock.'];break;
 case 'hoenn:route-122':if(!emblem)choice=['mt-pyre','southern island entrance','Surf around Mt. Pyre to its south entrance.'];else return travel('lavaridge-town','Return to land and Fly to Lavaridge after the summit scene.');break;
 case 'hoenn:mt-pyre':if(emblem)choice=['route-122','island approach','Leave Mt. Pyre and return to a safe field position for Fly.'];break;
 case 'hoenn:lavaridge-town':if(emblem&&!magma)choice=['route-112','east','Head east to the cable car station.'];break;
 case 'hoenn:route-112':if(emblem&&!magma)choice=['mt-chimney','cable car station','Ride the cable car again to the summit after obtaining the Magma Emblem.'];break;
 case 'hoenn:mt-chimney':if(emblem&&!magma)choice=['jagged-pass','south; descending trail','Descend Jagged Pass and look for the hideout opening.'];break;
 case 'hoenn:jagged-pass':
  if(magma&&!theft)return travel('slateport-city','Leave the hideout to a safe field position and Fly to Slateport Harbor.');
  if(emblem&&!magma)choice=['magma-hideout','entrance on pass','Use the Magma Emblem story opening to enter the hideout.'];break;
 case 'hoenn:magma-hideout':if(magma)choice=['jagged-pass','hidden entrance','Exit the hideout through the passage back to Jagged Pass.'];break;
 case 'hoenn:slateport-city':if(theft)return travel('lilycove-city','After the submarine theft, Fly to Lilycove and head to the coastal hideout.');break;
 case 'hoenn:aqua-hideout':if(aqua)choice=['lilycove-city','harbor cave','Return through the teleporters and Surf out of the harbor cave.'];break;
 case 'hoenn:route-124':if(aqua)choice=['mossdeep-city','east','Surf east to Mossdeep City.'];break;
 case 'hoenn:mossdeep-city':
  if(tate&&!space)choice=['mossdeep-space-center','city building','Enter the Space Center after Tate and Liza.'];
  else if(dive)choice=['route-127','south','Surf south from Mossdeep.'];break;
 case 'hoenn:mossdeep-space-center':if(space)choice=['mossdeep-city','outside','Leave the Space Center and visit Steven’s house.'];break;
 case 'hoenn:route-127':if(dive)choice=archie&&pacif&&!juan?['route-126','west','Approach Sootopolis from Route 126.']:['route-128','south','Surf south to Route 128.'];break;
 case 'hoenn:route-128':
  if(juan)choice=['ever-grande-city','east; ascent to southern Pokémon Center','Surf east and ascend the waterfall with all eight badges.'];
  else if(archie)choice=['route-129','south','Surf south toward Pacifidlog to register its Fly destination.'];
  else if(dive)choice=['seafloor-cavern','underwater near center','Dive near the shallow water ring, enter the submerged cave and surface inside.'];break;
 case 'hoenn:seafloor-cavern':if(archie)choice=['route-128','underwater approach','Leave via the underwater approach and surface on Route 128.'];break;
 case 'hoenn:route-129':if(archie)choice=['route-130','west','Surf west to Route 130.'];break;
 case 'hoenn:route-130':if(archie)choice=['route-131','west','Continue west to Route 131.'];break;
 case 'hoenn:route-131':
  if(ray)return travel('sootopolis-city','Leave the tower, reach a safe field position and Fly to Sootopolis.');
  if(wallace)choice=['sky-pillar','north; conventional story tower access','With Wallace’s direction, find the opening in the northern rocks and enter Sky Pillar.'];
  else if(archie)choice=['pacifidlog-town','west','Continue west to Pacifidlog.'];break;
 case 'hoenn:pacifidlog-town':
  if(wallace&&!ray)choice=['route-131','east','Surf east toward Sky Pillar.'];
  else if(pacif&&!wallace)return travel('mossdeep-city','Fly to Mossdeep, then Surf toward Sootopolis.');break;
 case 'hoenn:route-126':if(dive&&archie)choice=['sootopolis-city','underwater entrance','Dive at the south side of the island, enter the underwater passage and surface in Sootopolis.'];break;
 case 'hoenn:sootopolis-city':
  if(juan)return travel('mossdeep-city','Fly to Mossdeep for the League approach.');
  if(wallace&&!ray)return travel('pacifidlog-town','Fly to the registered Pacifidlog Pokémon Center for Sky Pillar.');
  if(has('hoenn-sootopolis-steven')&&!wallace)choice=['cave-of-origin','north','Follow Steven to the Cave of Origin.'];break;
 case 'hoenn:cave-of-origin':if(wallace)choice=['sootopolis-city','north','Leave the cave after speaking to Wallace.'];break;
 case 'hoenn:sky-pillar':if(ray)choice=['route-131','cave approach','Return to the exterior after awakening Rayquaza.'];break;
 case 'hoenn:ever-grande-city':if(juan&&!victory)choice=['victory-road','between city halves','Enter Victory Road from the south Pokémon Center and reach the north exit.'];break;
 case 'hoenn:victory-road':if(victory)choice=['pokemon-league','north exit','Use the actual northern exit to the Pokémon League building.'];break;
 case 'hoenn:pokemon-league':if(victory)choice=['ever-grande-city','northern city approach','Open the north-building trainer reference for the League attempt; do not return to the southern route.'];break;
 }
 if(wattson&&!winona)switch(route.id){
 case 'hoenn:mauville-city':choice=surf?['route-118','east','Leave east and use Surf to cross the river.']:flannery?['route-117','west','Return west toward Verdanturf and Petalburg.']:['route-111','north','Head north with Rock Smash actually usable.'];break;
 case 'hoenn:route-111':choice=flannery?['mauville-city','south','Return south to Mauville.']:['route-112','west; two junctions',meteor?'Return to the cable car station.':'Use the southern westbound junction toward Fiery Path.'];break;
 case 'hoenn:route-112':
  if(flannery)choice=['route-111','east; two sectors','Continue east after leaving Lavaridge.'];
  else if(maxie)return reverse('lavaridge-town','east','Follow the downhill route west into Lavaridge.');
  else if(cable)choice=['mt-chimney','cable car station','After taking the cable car, open the summit map.'];
  else if(!meteor&&has('hoenn-fiery-cross'))choice=['route-111','east; two sectors','From the northern Route 112 section, continue east to Route 111.'];
  else if(!meteor)choice=['fiery-path','north/south entrances','Enter Fiery Path from the south and leave its north entrance.'];break;
 case 'hoenn:fiery-path':if(has('hoenn-fiery-cross'))choice=['route-112','north and south entrances','Leave by the northern exit onto Route 112.'];break;
 case 'hoenn:route-113':if(!meteor)choice=['fallarbor-town','west','Continue west through the ash-covered route.'];break;
 case 'hoenn:fallarbor-town':if(!meteor)choice=['route-114','west','Head west toward Meteor Falls.'];break;
 case 'hoenn:route-114':if(!meteor)choice=['meteor-falls','west','Enter Meteor Falls from the Fallarbor side.'];break;
 case 'hoenn:meteor-falls':if(meteor)choice=['route-115','cave exit','Leave by the south Route 115 exit.'];break;
 case 'hoenn:route-115':if(meteor)choice=['rustboro-city','south','Head south into Rustboro.'];break;
 case 'hoenn:rustboro-city':if(flannery)choice=['route-104','south','Head south toward Petalburg, through the woods.'];else if(meteor)choice=['route-116','east','Go east to the tunnel for the later Rock Smash crossing.'];break;
 case 'hoenn:route-116':choice=flannery?['rustboro-city','west','Return west to Rustboro.']:['rusturf-tunnel','east','Enter Rusturf Tunnel from the Rustboro side.'];break;
 case 'hoenn:rusturf-tunnel':if(strength)choice=flannery?['route-116','Rustboro side','Return west through the cleared passage.']:['verdanturf-town','Verdanturf side','Continue east through the cleared tunnel to Verdanturf.'];break;
 case 'hoenn:verdanturf-town':choice=flannery?['rusturf-tunnel','northwest cave entrance','Enter the previously cleared tunnel.']:['route-117','east','Continue east to Mauville.'];break;
 case 'hoenn:route-117':choice=flannery?['verdanturf-town','west','Head west to Verdanturf.']:['mauville-city','east','Return east to Mauville.'];break;
 case 'hoenn:mt-chimney':if(maxie)choice=['jagged-pass','south; descending trail','After Maxie and the Meteorite, descend south into Jagged Pass.'];break;
 case 'hoenn:jagged-pass':if(maxie)choice=['route-112','south; downhill','Follow the downhill trail onto Route 112.'];break;
 case 'hoenn:lavaridge-town':if(flannery)choice=['route-112','east','Leave east toward Mauville and the cleared Rusturf crossing.'];break;
 case 'hoenn:route-104':if(flannery&&!surf)choice=['petalburg-city','east','From the northern section, walk south through Petalburg Woods to southern Route 104, then follow the east route to Petalburg.'];break;
 case 'hoenn:petalburg-city':if(surf)choice=['route-102','east','With Surf collected, head east toward Oldale.'];break;
 case 'hoenn:route-102':if(surf)choice=['oldale-town','east','Return east to Oldale.'];break;
 case 'hoenn:oldale-town':if(surf)choice=['route-103','north','Head north to the river crossing.'];break;
 case 'hoenn:route-103':if(surf)choice=['route-110','east','Use Surf east across Route 103 to Route 110.'];break;
 case 'hoenn:route-110':if(surf)choice=['mauville-city','north','Follow the land path north into Mauville.'];break;
 case 'hoenn:route-118':if(surf)choice=['route-119','north','After crossing the river with Surf, head north to Route 119.'];break;
 case 'hoenn:route-119':if(!weather)choice=['weather-institute','building entrance','Enter the institute to resolve the Aqua occupation.'];else if(fly)choice=['fortree-city','east','Continue toward Fortree after the rival fight.'];break;
 case 'hoenn:weather-institute':if(weather)choice=['route-119','entrance','Leave the institute and cross the bridge toward the rival.'];break;
 case 'hoenn:fortree-city':if(fly&&!scope)choice=['route-120','east','Go east to meet Steven and receive the Devon Scope.'];break;
 case 'hoenn:route-120':if(scope&&!winona)choice=['fortree-city','west','Return west to clear the invisible gym obstruction.'];break;
 }
 // At the northern Route 111 approach after Fiery Path, the same area ID
 // spans both junctions. Confirm the actual passage to distinguish them.
 if(route.id==='hoenn:route-111'&&wattson&&!meteor&&has('hoenn-fiery-cross'))choice=['route-113','north','Use the northern junction and head toward Fallarbor.'];
 if(!wattson)switch(route.id){
 case 'hoenn:littleroot-town':if(dex||!starter&&has('hoenn-home-clock','hoenn-neighbor'))choice=['route-101','north','Head north to Route 101.'];break;
 case 'hoenn:route-101':if(starter)choice=rival&&!dex?['littleroot-town','south','Return to Birch’s laboratory.']:['oldale-town','north','Continue north to Oldale.'];break;
 case 'hoenn:oldale-town':if(starter)choice=dex?['route-102','west','Go west toward Petalburg.']:rival?['route-101','south','Return south to Littleroot.']:['route-103','north','Head north to meet your rival.'];break;
 case 'hoenn:route-103':if(rival)choice=['oldale-town','south','Return south after the rival battle.'];break;
 case 'hoenn:route-102':if(dex)choice=['petalburg-city','west','Follow the westbound path to Petalburg.'];break;
 case 'hoenn:petalburg-city':if(father)choice=['route-104','west','Leave west toward Petalburg Woods.'];break;
 case 'hoenn:route-104':if(letter&&boat)return travel('dewford-town','Board Briney’s actual boat from the southern house to Dewford.');else if(!letter&&father&&!woods)choice=['petalburg-woods','between north and south sections','Head north into Petalburg Woods.'];else if(!letter&&woods)choice=['rustboro-city','north','Cross the northern section toward Rustboro.'];break;
 case 'hoenn:petalburg-woods':if(woods)choice=['route-104',letter?'south exit':'north exit',letter?'Use the southern exit to Briney’s house.':'Use the northern exit toward Rustboro.'];break;
 case 'hoenn:rustboro-city':if(letter)choice=['route-104','south','Return south through the woods for Briney.'];else if(rox&&!goods)choice=['route-116','east','Head east to Rusturf Tunnel to recover the Devon Goods.'];break;
 case 'hoenn:route-116':if(rox)choice=goods?['rustboro-city','west','Return west with the Devon Goods.']:['rusturf-tunnel','east','Enter Rusturf Tunnel from Route 116; do not cross to Verdanturf.'];break;
 case 'hoenn:rusturf-tunnel':if(goods)choice=['route-116','Rustboro side','Leave by the same Rustboro-side entrance with the recovered goods.'];break;
 case 'hoenn:dewford-town':if(steven&&slate)return travel('route-109','Use Briney’s actual boat passage to Route 109.');else if(brawly&&!steven)choice=['route-106','north','Head north toward Granite Cave.'];break;
 case 'hoenn:route-106':if(brawly)choice=steven?['dewford-town','south','Return to Briney in Dewford.']:['granite-cave','west','Enter Granite Cave on the west side.'];break;
 case 'hoenn:granite-cave':if(steven)choice=['route-106','entrance','Return to the cave entrance after the delivery.'];break;
 case 'hoenn:route-109':if(slate)choice=['slateport-city','north','Walk north from the beach to Slateport.'];break;
 case 'hoenn:slateport-city':if(has('hoenn-shipyard','slateport-aqua','slateport-goods'))choice=['route-110','north','Follow the northern land route toward Mauville.'];break;
 case 'hoenn:route-110':if(has('hoenn-route110-rival','hoenn-itemfinder'))choice=['mauville-city','north','Continue north to Mauville.'];break;
 }
 function reverse(id,dir,note){
  const area=routes.find(x=>x.id==='hoenn:'+id&&x.region==='Hoenn'),edges=(area?.connections||[]).filter(x=>x.name===route.name&&x.direction===dir&&(x.region||area.region)==='Hoenn');
  return edges.length===1&&edges[0].referenceOnly!==true&&Array.isArray(edges[0].requires)&&!edges[0].requires.length?{area,advisory:true,...(route.id==='hoenn:route-112'&&id==='lavaridge-town'?{scriptedHandoff:'hoenn-jagged-lavaridge'}:{}),note:note+' Open the next map when you get there.'}:null;
 }
 function travel(id,note){const area=routes.find(x=>x.id==='hoenn:'+id&&x.region==='Hoenn');return area?{area,advisory:true,travel:true,note:note+' Open the destination map when you get there.'}:null;}
 if(!choice)return null;
 const [id,dir,note]=choice,area=routes.find(x=>x.id==='hoenn:'+id&&x.region==='Hoenn');
 if(!area)return null;
 const matches=(route.connections||[]).filter(x=>x.name===area.name&&(x.region||route.region)==='Hoenn'&&x.direction===dir);
 if(matches.length!==1||matches[0].referenceOnly===true)return null;
 const field=matches[0].requires,special=Array.isArray(field)&&field.length===1&&(
  route.id==='hoenn:mt-chimney'&&id==='jagged-pass'&&maxie&&field[0]==='Mt. Chimney Maxie defeated'||
  route.id==='hoenn:route-103'&&id==='route-110'&&surf&&field[0]==='Surf')||
 Array.isArray(field)&&field.length>0&&winona&&field.every(x=>x==='Surf'&&surf||x==='Dive'&&dive||x==='Waterfall'&&juan||x==='Magma Emblem'&&emblem||x==='Lilycove Aqua Hideout cleared'&&aqua||x==='Slateport submarine theft witnessed'&&theft||x==='Wallace directed player to Sky Pillar'&&wallace||x==='Mt. Chimney Maxie defeated'&&maxie);
 if(field!==null&&(!Array.isArray(field)||field.length)&&!special)return null;
 return {area,advisory:matches[0].requires===null||special,...(route.id==='hoenn:petalburg-woods'&&id==='route-104'?{scriptedHandoff:dir==='north exit'?'hoenn-woods-north':'hoenn-woods-south'}:route.id==='hoenn:route-111'&&id==='route-112'&&!flannery&&(!has('hoenn-fiery-cross')||meteor)?{scriptedHandoff:'hoenn-route111-south'}:route.id==='hoenn:route-112'&&id==='route-111'&&flannery?{scriptedHandoff:'hoenn-route112-south'}:route.id==='hoenn:route-112'&&id==='route-111'&&!flannery&&!meteor&&has('hoenn-fiery-cross')?{scriptedHandoff:'hoenn-route112-north'}:route.id==='hoenn:route-112'&&id==='fiery-path'&&!has('hoenn-fiery-cross')?{scriptedHandoff:'hoenn-fiery-south'}:route.id==='hoenn:fiery-path'&&id==='route-112'&&has('hoenn-fiery-cross')?{scriptedHandoff:'hoenn-fiery-north'}:route.id==='hoenn:route-112'&&id==='mt-chimney'&&cable?{scriptedHandoff:'hoenn-cable-summit'}:{}),note:note+' Open the next map when you get there.'};
}
function guideHoennReturnVisit(run,route,plan,now=Date.now()){
 if(!['hoenn:rustboro-city','hoenn:petalburg-city','hoenn:mossdeep-city'].includes(route.id)||!supportsUnovaGuideHandoffs(run))return null;
 const v=storyGuideVisit(run,route,now),has=id=>plan.some(x=>x.id===id&&x.evidenceState==='observed');
 return v.valid&&(v.next?.id==='devon-return'&&has('rusturf-aqua-grunt')&&has('rusturf-devon-goods')||v.next?.id==='after-norman'&&has('hoenn-norman-win')&&has('hoenn-norman-facade')||v.next?.id==='after-space-center'&&has('hoenn-space-center')&&has('hoenn-tate-liza'))?v.next:null;
}
function guideSinnohReturnVisit(run,route,plan,now=Date.now()){
 if(route.region!=='Sinnoh'||!supportsUnovaGuideHandoffs(run))return null;
 const v=storyGuideVisit(run,route,now),has=id=>plan.some(x=>x.id===id&&x.evidenceState==='observed');
 const after={'sinnoh:twinleaf-town':['after-rowan','rowan-dex'],'sinnoh:jubilife-city':['after-first-gym','sinnoh-roark-win'],'sinnoh:veilstone-city':['after-veilstone-gym','sinnoh-maylene-win'],'sinnoh:route-210':['psyduck-clearance','sinnoh-secret-potion']};
 const q=after[route.id];
 return q&&v.valid&&v.next?.id===q[0]&&has(q[1])?v.next:null;
}
function sinnohGuideHandoff(route,routes,observed){
 const has=(...ids)=>ids.every(id=>observed.has(id));
 const starter=has('sinnoh-starter','sinnoh-initial-rival'),shoes=has('sinnoh-running-shoes'),lake=has('sinnoh-lake-intro'),dex=has('rowan-dex'),parcel=has('sinnoh-parcel'),poketch=has('jubilife-poketch'),roark=has('sinnoh-roark-win'),galactic=has('jubilife-galactic'),guard=has('sinnoh-windworks-guard'),works=has('floaroma-meadow-works-key'),mars=has('windworks-mars'),forest=has('sinnoh-forest-cross'),bike=has('eterna-bicycle'),fantina=has('sinnoh-fantina-win'),defog=has('sinnoh-defog'),fly=has('sinnoh-warehouse-fly'),wake=has('sinnoh-marsh-incident');
 const medicine=has('sinnoh-secret-potion'),charm=has('route210-charm'),surf=has('celestic-surf'),strength=has('iron-island-strength'),library=has('canalave-library-meeting'),saturn=has('valor-saturn'),verity=has('verity-mars'),candice=has('sinnoh-candice-win'),acuity=has('acuity-barry'),key=has('sinnoh-galactic-key'),hq=has('sinnoh-hq-saturn'),summit=has('sinnoh-coronet-summit'),pair=has('sinnoh-commander-pair'),giratina=has('distortion-giratina'),rowan=has('sinnoh-rowan-return'),waterfall=has('sunyshore-waterfall'),victory=has('sinnoh-victory-cross');
 function travel(id,note){const area=routes.find(x=>x.id==='sinnoh:'+id&&x.region==='Sinnoh');return area?{area,advisory:true,travel:true,note:note+' Open the destination map when you get there.'}:null;}
 let choice;
 switch(route.id){
 case 'sinnoh:twinleaf-town':if(saturn&&!verity)choice=['route-201','north','Head north for the Lake Verity rescue.'];break;
 case 'sinnoh:route-201':if(saturn&&!verity)choice=['verity-lakefront','west','Go west to the lakefront.'];break;
 case 'sinnoh:verity-lakefront':if(saturn&&!verity)choice=['lake-verity','north approach','Enter the lake to rescue the captured Pokémon.'];break;
 case 'sinnoh:lake-verity':if(verity)return travel('celestic-town','Fly to Celestic Town after the lake rescue.');break;
 case 'sinnoh:sandgem-town':if(rowan)return travel('veilstone-city','Fly to Veilstone to reach Sunyshore.');break;
 case 'sinnoh:jubilife-city':if(surf&&!library)choice=['route-218','west','Leave west and Surf across Route 218.'];break;
 case 'sinnoh:oreburgh-city':if(hq)choice=['route-207','north','Head north toward the summit route.'];break;
 case 'sinnoh:mt-coronet':if(summit)choice=['spear-pillar','summit approach','Leave the summit passage into Spear Pillar.'];else if(verity&&!candice&&!hq&&has('sinnoh-north-coronet-cross'))choice=['route-216','northern exit','Leave the north cave exit toward Route 216.'];break;
 case 'sinnoh:solaceon-town':if(medicine&&!surf)choice=['route-210','north','Return north to the Psyduck.'];break;
 case 'sinnoh:route-210':if(charm&&!surf)choice=['celestic-town','west','Continue through the northern route west into Celestic.'];break;
 case 'sinnoh:route-213':if(wake&&has('sinnoh-grunt-chase')&&!medicine||library&&!saturn)choice=['valor-lakefront','north','Follow the escaping Grunt north.'];break;
 case 'sinnoh:valor-lakefront':
  if(rowan)choice=['route-222','east','Head east onto Route 222.'];
  else if(library&&!saturn)choice=['lake-valor','entrance; story gated','Enter Lake Valor after the library meeting.'];
  else if(medicine&&!surf)return travel('solaceon-town','Fly to Solaceon with Cynthia’s medicine.');
  break;
 case 'sinnoh:celestic-town':if(verity)choice=['route-211','west','Go west toward the northern Mt. Coronet passage.'];else if(surf&&!library)return travel('jubilife-city','Fly to Jubilife with Surf and head toward Canalave.');break;
 case 'sinnoh:route-218':if(surf)choice=['canalave-city','west','Surf west to Canalave.'];break;
 case 'sinnoh:canalave-city':
  if(library)return travel('pastoria-city','Fly to Pastoria to investigate Lake Valor.');
  if(has('sinnoh-canalave-barry')&&!strength)return travel('iron-island','Take the sailor’s boat to Iron Island.');
  break;
 case 'sinnoh:iron-island':if(strength)return travel('canalave-city','Return to Canalave after obtaining Strength.');break;
 case 'sinnoh:pastoria-city':if(library&&!saturn)choice=['route-213','east','Go east toward Valor Lakefront and Lake Valor.'];break;
 case 'sinnoh:lake-valor':if(saturn)return travel('twinleaf-town','Fly to Twinleaf to investigate Lake Verity.');break;
 case 'sinnoh:route-211':if(verity&&!candice)choice=['mt-coronet','intermediate passage','Enter Mt. Coronet from the Celestic side.'];break;
 case 'sinnoh:route-216':if(has('sinnoh-north-coronet-cross'))choice=['route-217','north','Follow the snowy path north.'];break;
 case 'sinnoh:route-217':if(has('route217-rock-climb'))choice=['acuity-lakefront','north','Head north to Acuity Lakefront.'];break;
 case 'sinnoh:acuity-lakefront':choice=candice?['lake-acuity','north; elevated lake entrance after Icicle Badge','Use Rock Climb to reach Lake Acuity.']:['snowpoint-city','east','Continue east to Snowpoint City.'];break;
 case 'sinnoh:snowpoint-city':if(candice)choice=['acuity-lakefront','west','Return west to the elevated lake entrance.'];break;
 case 'sinnoh:lake-acuity':if(acuity)return travel('veilstone-city','Fly to Veilstone after Barry’s story dialogue.');break;
 case 'sinnoh:veilstone-city':
  if(hq&&!rowan)return travel('oreburgh-city','Fly to Oreburgh for the Mt. Coronet summit route.');
  if(acuity&&!key&&has('sinnoh-hq-storage-key'))choice=['galactic-warehouse','warehouse entrance','Enter the warehouse from the northwest.'];
  else if(key&&!hq)choice=['team-galactic-hq','secured HQ entrance','Enter the main HQ using the Galactic Key.'];
  break;
 case 'sinnoh:galactic-warehouse':if(key)choice=['veilstone-city','outside','Exit the warehouse with the Galactic Key.'];break;
 case 'sinnoh:team-galactic-hq':if(hq)choice=['veilstone-city','outside','Leave the HQ after freeing the lake Pokémon.'];break;
 case 'sinnoh:spear-pillar':if(pair)choice=['distortion-world','Cynthia’s story portal after the commander battle','Follow Cynthia through the story portal.'];break;
 case 'sinnoh:distortion-world':if(giratina)choice=['sendoff-spring','one-way story exit portal after Giratina','Use the one-way exit portal to Sendoff Spring.'];break;
 case 'sinnoh:sendoff-spring':if(giratina)return travel('sandgem-town','Fly to Sandgem to report to Rowan.');break;
 case 'sinnoh:route-222':if(rowan)choice=['sunyshore-city','east','Follow the coastal route east to Sunyshore.'];break;
 case 'sinnoh:sunyshore-city':if(waterfall)choice=['route-223','north; beach','Surf north along Route 223.'];break;
 case 'sinnoh:route-223':if(waterfall){
  const area=routes.find(x=>x.id==='sinnoh:victory-road'),back=(area?.connections||[]).filter(x=>x.name===route.name&&x.direction==='southern approach');
  if(back.length===1&&back[0].referenceOnly!==true&&back[0].requires===null)return {area,advisory:true,note:'Reach the waterfall and enter Victory Road at the north end of Route 223. Open the next map when you get there.'};
 }break;
 case 'sinnoh:victory-road':if(victory)choice=['pokemon-league','north exit','Leave the north end and ascend to the League building.'];break;
 }
 if(!choice)switch(route.id){
 case 'sinnoh:twinleaf-town':if(has('sinnoh-barry-home')&&(!starter||shoes&&!dex||parcel))choice=['route-201','north','Leave town northbound.'];break;
 case 'sinnoh:route-201':if(starter)choice=!shoes||dex&&!parcel?['twinleaf-town','south','Return home to Mom.']:!lake?['verity-lakefront','west','Head west to the lakefront.']:['sandgem-town','east','Head east to Rowan’s laboratory.'];break;
 case 'sinnoh:verity-lakefront':choice=lake?['route-201','east','Return east to Route 201.']:['lake-verity','north approach','Enter Lake Verity.'];break;
 case 'sinnoh:lake-verity':if(lake)choice=['verity-lakefront','land entrance','Return to the lakefront after the encounter.'];break;
 case 'sinnoh:sandgem-town':if(dex)choice=parcel?['route-202','north','Continue north toward Jubilife.']:['route-201','west','Return west to Twinleaf with the Pokédex.'];break;
 case 'sinnoh:route-202':if(parcel)choice=['jubilife-city','north','Follow Route 202 north.'];break;
 case 'sinnoh:jubilife-city':if(galactic)choice=['route-204','north','Head north after dealing with Galactic.'];else if(poketch&&!roark)choice=['route-203','east','Take the east exit toward Oreburgh.'];break;
 case 'sinnoh:route-203':if(roark)choice=['jubilife-city','west','Return west with the Coal Badge.'];else if(has('barry-route203'))choice=['oreburgh-gate','east','Continue east into Oreburgh Gate.'];break;
 case 'sinnoh:oreburgh-gate':if(has('oreburgh-gate-rock-smash'))choice=roark?['route-203','west','Exit west toward Jubilife.']:['oreburgh-city','east','Leave the gate on the east side.'];break;
 case 'sinnoh:oreburgh-city':if(roark)choice=['oreburgh-gate','west','Return west toward Jubilife.'];else if(!has('oreburgh-mine-roark'))choice=['oreburgh-mine','south','Head south to the mine and find Roark.'];break;
 case 'sinnoh:oreburgh-mine':if(has('oreburgh-mine-roark'))choice=['oreburgh-city','entrance','Return to the city and challenge the Gym.'];break;
 case 'sinnoh:route-204':if(galactic)choice=has('sinnoh-ravaged-cross')?['floaroma-town','north','Leave the north cave mouth and head north.']:['ravaged-path','interior','Enter Ravaged Path and use Rock Smash.'];break;
 case 'sinnoh:ravaged-path':if(has('sinnoh-ravaged-cross'))choice=['route-204','south and north cave mouths','Leave by the northern cave mouth.'];break;
 case 'sinnoh:floaroma-town':choice=guard&&!works?['floaroma-meadow','northwest entrance after the Windworks guard','Head northwest into the meadow to recover the Works Key.']:['route-205','east','Follow the eastward path to Route 205.'];break;
 case 'sinnoh:route-205':if(forest)choice=['eterna-city','north approach','From the north forest gate continue east toward Eterna.'];else if(mars)choice=['eterna-forest','intermediate passage','Head north into Eterna Forest.'];else if(works||!guard&&has('sinnoh-little-girl'))choice=['valley-windworks','east branch','Head east to the Windworks.'];else if(guard)choice=['floaroma-town','south approach','Return west to Floaroma and enter the meadow.'];break;
 case 'sinnoh:valley-windworks':if(mars||guard&&!works)choice=['route-205','west',mars?'Leave the Windworks and head north from Route 205.':'Return toward Floaroma for the Works Key.'];break;
 case 'sinnoh:floaroma-meadow':if(works)choice=['floaroma-town','south','Return south with the key.'];break;
 case 'sinnoh:eterna-forest':if(forest)choice=['route-205','two forest gates','Leave the northeast gate onto Route 205.'];break;
 case 'sinnoh:eterna-city':if(bike)choice=['route-206','south','Use the Bicycle to enter the southbound Cycling Road.'];break;
 case 'sinnoh:route-206':if(bike)choice=['route-207','south','Ride south along Cycling Road.'];break;
 case 'sinnoh:route-207':if(bike)choice=['mt-coronet','east','Head east into Mt. Coronet.'];break;
 case 'sinnoh:mt-coronet':if(bike)choice=['route-208','southeastern approach','Cross the southern passage and exit toward Hearthome.'];break;
 case 'sinnoh:route-208':if(bike)choice=['hearthome-city','east','Follow Route 208 east.'];break;
 case 'sinnoh:hearthome-city':if(fantina)choice=['route-209','east','Exit east toward Solaceon.'];break;
 case 'sinnoh:route-209':if(has('sinnoh-route209-rival'))choice=['solaceon-town','north','Continue north to Solaceon.'];break;
 case 'sinnoh:solaceon-town':if(fantina)choice=defog?['route-210','north','Head north to Route 210.']:['solaceon-ruins','east','Enter the ruins for Defog.'];break;
 case 'sinnoh:solaceon-ruins':if(defog)choice=['solaceon-town','west approach','Return west into town.'];break;
 case 'sinnoh:route-210':if(defog)choice=['route-215','east','Take the eastern route to Veilstone; leave the Psyduck for the later return.'];break;
 case 'sinnoh:route-215':if(defog)choice=['veilstone-city','east','Continue east into Veilstone.'];break;
 case 'sinnoh:veilstone-city':if(fly)choice=['route-214','south','Head south toward Valor Lakefront.'];break;
 case 'sinnoh:route-214':if(fly)choice=['valor-lakefront','south','Continue south to the lakefront.'];break;
 case 'sinnoh:valor-lakefront':if(fly&&!wake)choice=['route-213','south','Continue south through the resort approach.'];break;
 case 'sinnoh:route-213':if(fly&&!wake)choice=['pastoria-city','west','Follow Route 213 west into Pastoria.'];break;
 case 'sinnoh:pastoria-city':if(wake)choice=['route-213','east','Chase the grunt east from Pastoria.'];break;
 }
 if(!choice)return null;
 const [id,dir,note]=choice,area=routes.find(x=>x.id==='sinnoh:'+id&&x.region==='Sinnoh');
 if(!area)return null;
 const matches=(route.connections||[]).filter(x=>x.name===area.name&&(x.region||route.region)==='Sinnoh'&&x.direction===dir);
 if(matches.length!==1||matches[0].referenceOnly===true)return null;
 const field=matches[0].requires;
 const special=route.id==='sinnoh:mt-coronet'&&id==='spear-pillar'&&summit&&hq&&surf&&strength&&candice&&Array.isArray(field)&&field.length===4&&['Surf','Strength','Rock Climb','Galactic HQ cleared'].every(x=>field.includes(x))||Array.isArray(field)&&field.length===1&&(route.id==='sinnoh:floaroma-town'&&id==='floaroma-meadow'&&guard&&field[0]==='Valley Windworks exterior guard defeated'||id==='lake-acuity'&&candice&&has('route217-rock-climb')&&field[0]==='Rock Climb'||id==='team-galactic-hq'&&key&&field[0]==='Galactic Key'||id==='distortion-world'&&pair&&field[0]==='Spear Pillar commanders defeated'||id==='sendoff-spring'&&giratina&&field[0]==='Distortion World Giratina defeated'||id==='route-223'&&waterfall&&surf&&field[0]==='Surf');
 if(field!==null&&(!Array.isArray(field)||field.length)&&!special)return null;
 return {area,advisory:field===null||special,note:note+' Open the next map when you get there.'};
}
const supportsUnovaGuideHandoffs=run=>['story','rush','completion','collector'].includes(run.rules.mode);
function guideStoryHandoff(run,route,routes,plan,exitBlock,now=Date.now()){
 if(!['Unova','Kanto','Johto','Hoenn','Sinnoh'].includes(route.region)||!supportsUnovaGuideHandoffs(run)||policy(run)!=='flexible')return null;
 // The Hoenn roster is stored on the two-part Ever Grande City. Its
 // southern arrival must reach Victory Road before the League attempt.
 // Do not weaken general atlas exit gates or any other area's League gate.
 if(exitBlock&&!(route.id==='hoenn:ever-grande-city'&&exitBlock==='Complete one reviewed consecutive League attempt (or verify the missing roster)'&&
  ['hoenn-juan-win','hoenn-waterfall'].every(id=>plan.some(x=>x.id===id&&x.evidenceState==='observed'))&&
  !plan.some(x=>x.id==='hoenn-victory-cross'&&x.evidenceState==='observed')))return null;
 const visit=storyGuideVisit(run,route,now);
 if(!visit.valid)return null;
 const observed=new Set(plan.filter(x=>x.evidenceState==='observed').map(x=>x.id));
 if(route.region==='Kanto')return kantoGuideHandoff(route,routes,observed);
 if(route.region==='Johto')return johtoGuideHandoff(route,routes,observed);
 if(route.region==='Hoenn')return hoennGuideHandoff(route,routes,observed);
 if(route.region==='Sinnoh')return sinnohGuideHandoff(route,routes,observed);
 const transfer=unovaStoryTransfers[route.id]?.find(([,after,until])=>(!until||!observed.has(until))&&after.every(x=>observed.has(x)));
 if(transfer){
  const [id,,,note]=transfer,area=routes.find(x=>x.id===id&&x.region===route.region);
  return area?{area,advisory:true,travel:true,note:note+' Open the destination map when you get there.'}:null;
 }
 // Do not return to an earlier story exit on a later visit.
 if(route.id==='unova:nuvema-town'&&observed.has('castle-ghetsis-battle'))return null;
 if((route.id==='unova:nacrene-city'||route.id==='unova:nimbasa-city')&&observed.has('relic-castle-confrontation'))return null;
 if(route.id==='unova:route-4'&&observed.has('nacrene-dark-stone'))return null;
 const next=unovaHandoffs[route.id]?.find(([, , after, stages=['initial'], , , until])=>stages.includes(visit.current.id)&&(!until||!observed.has(until))&&after.every(x=>observed.has(x)));
 if(!next)return null;
 const [id,direction,,,note,referenceOnly]=next,dest=routes.find(x=>x.id===id&&x.region===route.region);
 if(!dest)return null;
 const edges=route.connections?.filter(x=>x.name===dest.name&&(x.region||route.region)===route.region)??[];
 if(edges.length!==1||edges[0].direction!==direction||edges[0].referenceOnly===true)return null;
 // Nuvema’s north exit is player-confirmed and has an exact verified map
 // marker; the older route record deliberately keeps its field list unknown.
 const confirmedOpeningExit=route.id==='unova:nuvema-town'&&id==='unova:route-1'&&direction==='north'&&edges[0].requires===null;
 // These individually sourced handoffs may open a reference map, even
 // when field requirements are unknown. Never use them to place a pin.
 const advisory=referenceOnly===true&&edges[0].requires===null;
 if(!advisory&&!confirmedOpeningExit&&(!Array.isArray(edges[0].requires)||edges[0].requires.length))return null;
 // Preserve the same written seasonal route after Surf has been confirmed.
 // Never select a season or infer the player's location from profile state.
 const seasonal=route.id==='unova:twist-mountain'&&id==='unova:icirrus-city'?storyRouteNote(storyCandidates(route).find(x=>x.id==='twist-surf')):'';
 return {area:dest,advisory,note:(seasonal||note||'Take the '+direction+' exit to '+dest.name+'.')+' Open the next map when you get there.'};
}
function guideJohtoReturnVisit(run,route,plan,now=Date.now()){
 if(!['johto:glitter-lighthouse','johto:goldenrod-city','johto:ecruteak-city'].includes(route.id)||!supportsUnovaGuideHandoffs(run))return null;
 const v=storyGuideVisit(run,route,now),has=id=>plan.some(x=>x.id===id&&x.evidenceState==='observed');
 if(!v.valid||!v.next)return null;
 if(route.id==='johto:glitter-lighthouse'&&v.next.id==='medicine-return'&&has('lighthouse-jasmine')&&has('cianwood-medicine')&&has('johto-chuck-win'))return v.next;
 if(route.id==='johto:goldenrod-city'&&v.next.id==='rocket-takeover'&&['johto-falkner-win','johto-bugsy-win','johto-whitney-badge','johto-morty-win','johto-chuck-win','johto-jasmine-win','johto-pryce-win'].every(has))return v.next;
 if(route.id==='johto:ecruteak-city'&&v.next.id==='kimono-finale'&&has('johto-rising-badge')&&has('johto-elm-master'))return v.next;
 return null;
}
function guidePalletParcelVisit(run,route,plan,now=Date.now()){
 if(route.id!=='kanto:pallet-town'||!supportsUnovaGuideHandoffs(run))return null;
 const v=storyGuideVisit(run,route,now);
 return v.valid&&v.next?.id==='parcel-return'&&plan.some(x=>x.id==='viridian-parcel'&&x.evidenceState==='observed')?v.next:null;
}
function guideStriatonGymVisit(run,route,plan,now=Date.now()){
 if(route.id!=='unova:striaton-city'||!supportsUnovaGuideHandoffs(run))return null;
 const v=storyGuideVisit(run,route,now);
 return v.valid&&v.next?.id==='after-gym'&&plan.some(x=>x.id==='striaton-cheren'&&x.evidenceState==='observed')?v.next:null;
}

// Source-listed Fennel return is advisory, not a confirmed access gate.
// Only the latest two manually confirmed rescue battles in this run unlock
// this visit reference. Opening a map does not confirm the visit or gift.
function guideStriatonReturnVisit(run,route,history,now=Date.now()){
 if(!run?.id||!['story','completion'].includes(run.rules?.mode)||route?.id!=='unova:striaton-city'||route.region!=='Unova'||!Array.isArray(history))return null;
 const v=storyGuideVisit(run,route,now);if(!v.valid||v.current.id!=='after-gym'||v.next?.id!=='after-dreamyard')return null;
 const events=history.filter(x=>x?.runId===run.id);if(events.some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now))return null;
 const specs=[[route.id,'items','fennel-cut','item-collected'],...['1','2'].map(i=>['unova:dreamyard','trainers','npc:unova:dreamyard:grunt-'+i,'trainer-victory'])];
 const rows=specs.map(([area,kind,id,event])=>events.filter(x=>x.areaId===area&&x.objective===JSON.stringify([area,kind,id])&&x.kind===event&&x.source==='manual-reviewed-observation'&&label(x.evidence)));
 if(rows.some(x=>x.length!==1))return null;const [cut,first,last]=rows.map(x=>x[0]);if(cut.at<=v.at||first.at<=cut.at||last.at<=first.at||events.filter(x=>x.at>=last.at).length!==1||run.storyGuideVisits?.some(x=>x.runId===run.id&&x.at>=last.at))return null;
 return v.next;
}
// A manually confirmed visit to Fennel can be an original-map origin for
// the next road. It is not evidence that the C-Gear item was collected.
// Only the unique latest manual rescue can establish a cave return
// reference. No position or rescue completion is inferred from opening maps.
function guideWellspringReturn(run,route,target,history,now=Date.now()){
 if(!run?.id||!route||route.region!=='Unova'||target?.done||target?.travelHandoff||target?.advisoryHandoff||!target?.handoff||!Array.isArray(history))return false;
 if(!(route.id==='unova:wellspring-cave'&&route.name==='Wellspring Cave'&&target.handoff.id==='unova:route-3'&&target.handoff.name==='Route 3'||route.id==='unova:route-3'&&route.name==='Route 3'&&target.handoff.id==='unova:nacrene-city'&&target.handoff.name==='Nacrene City')||target.handoff.region!=='Unova')return false;
 const events=history.filter(x=>x?.runId===run.id),visits=(run.storyGuideVisits||[]).filter(x=>x?.runId===run.id),key=JSON.stringify(['unova:wellspring-cave','guide-action','wellspring-rescue']),scope=JSON.stringify(['guide-observation-v1','unova:wellspring-cave','wellspring-rescue','sequence-completed',null]);
 if([...events,...visits].some(x=>!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now))return false;
 const marks=events.filter(x=>x.objective===key),m=marks[0];
 return marks.length===1&&m.areaId==='unova:wellspring-cave'&&m.kind==='story-action'&&m.scope===scope&&m.source==='manual-reviewed-observation'&&label(m.evidence)&&events.filter(x=>x.at>=m.at).length===1&&!visits.some(x=>x.at>=m.at);
}
function guideStriatonReturnMapPrior(run,route,target,history,now=Date.now()){
 if(route?.id!=='unova:striaton-city'||route.region!=='Unova'||target?.done||target?.travelHandoff||target?.handoff?.id!=='unova:route-3'||target.handoff.region!=='Unova'||target.handoff.name!=='Route 3'||!Array.isArray(run?.storyGuideVisits)||!Array.isArray(history))return null;
 const v=storyGuideVisit(run,route,now);if(!v.valid||v.current.id!=='after-dreamyard'||v.current.order!==2)return null;
 const records=run.storyGuideVisits.filter(x=>x?.runId===run.id),latest=records.filter(x=>x.at===Math.max(...records.map(x=>x.at))),visit=latest[0];
 if(latest.length!==1||visit.areaId!==route.id||visit.stageId!=='after-dreamyard'||visit.order!==2||visit.at!==v.at||visit.confirmed!==true||visit.evidence!=='Player confirmed return upstairs to Fennel after the Dreamyard rescue.')return null;
 const before={...run,storyGuideVisits:run.storyGuideVisits.filter(x=>x!==visit)};
 if(!guideStriatonReturnVisit(before,route,history,visit.at-1))return null;
 return guideMapObjectiveKey(route,null,'after-dreamyard');
}
// First-visit puzzle instructions are shared with Wiki. They do not establish tiles or progress.
function storyRouteNote(x){
 const d=x?.storyRouteDirections;
 return d?d.phase+'. '+d.steps.join(' ')+' '+d.limit:'';
}
function guideStoryNote(x){
 const base=x.note||'Existing badge checklist reference, not an enforced gym order.',p=x.firstVisitPuzzle;
 const directions=storyRouteNote(x);
 return p?(x.note?x.note+' ':'')+'Historical first visit (not gameplay verified; N/E/S/W = map directions): '+p.steps.join(' '):directions?base+' '+directions:base;
}
function storyReferencePlan(region,routes){
 const p=referencePack(),key=String(region||'').toLowerCase(),areas=new Map(routes.map(r=>[r.id,r])),rows=new Map();
 for(const [kind,entries] of [['existing',p?.objectives||[]],['review',p?.storyReviewCandidates||[]],['gym',p?.gymMilestones||[]]])for(const x of entries){
 if(x.areaId.split(':')[0]!==key)continue;
 const route=areas.get(x.areaId),missing=(x.targets||[]).filter(([k,id])=>!route?.[k]?.some(t=>t.id===id));
 rows.set(x.id,{id:x.id,kind,areaId:x.areaId,area:route?.name||x.areaId,available:!!route,missing:missing.length,note:guideStoryNote(x),classification:x.classification||'badge-reference',proposedClassification:x.proposedClassification||null,visitStage:x.visitStage||null,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean),previous:[],requirements:[]});
 }
 for(const e of p?.storySequence||[])if(rows.has(e.after)&&rows.has(e.before))rows.get(e.after).previous.push({id:e.before,areaId:rows.get(e.before).areaId});
 for(const e of p?.storyRequirements||[])if(rows.has(e.objectiveId))rows.get(e.objectiveId).requirements.push(e.note);
 // Stable topological display order only. Unlinked references are retained separately.
 const connected=new Set(),outgoing=new Map(),pending=new Map();
 for(const row of rows.values())for(const prior of row.previous){
  connected.add(prior.id);connected.add(row.id);
  const next=outgoing.get(prior.id)||[];if(!next.includes(row.id))next.push(row.id);outgoing.set(prior.id,next);
 }
 for(const row of rows.values())pending.set(row.id,new Set(row.previous.map(x=>x.id)).size);
 const ordered=[],emitted=new Set();
 while(ordered.length<connected.size){
  const row=[...rows.values()].find(x=>connected.has(x.id)&&!emitted.has(x.id)&&pending.get(x.id)===0);
  if(!row)break;
  ordered.push(row);emitted.add(row.id);
  for(const next of outgoing.get(row.id)||[])pending.set(next,pending.get(next)-1);
 }
 const valid=ordered.length===connected.size;
 const orderedRows=valid?ordered:[...rows.values()].filter(x=>connected.has(x.id));
 return [...orderedRows.map(x=>({...x,sequenceStatus:valid?'guide-order':'order-review'})),...[...rows.values()].filter(x=>!connected.has(x.id)).map(x=>({...x,sequenceStatus:'unsequenced'}))];
}

// Advisory revisit queue: recorded run evidence only, not badge checklists or assumed access.
function storyGuideReturns(run,routes,history,currentId='',now=Date.now()){
 const p=referencePack(),areas=new Map(routes.map(r=>[r.id,r])),refs=new Map([...(p?.objectives||[]),...(p?.storyReviewCandidates||[]),...(p?.gymMilestones||[])].map(x=>[x.id,x]));
 const valid=Array.isArray(history)?history.filter(x=>{
  if(!x||x.runId!==run.id||!areas.has(x.areaId)||!Number.isSafeInteger(x.at)||x.at<run.startedAt||x.at>now||!label(x.evidence)||!['manual-reviewed-observation','reviewed-league-attempt'].includes(x.source))return false;
  try{
   const k=JSON.parse(x.objective),r=areas.get(x.areaId);
   if(!Array.isArray(k)||k.length!==3||k[0]!==r.id||typeof k[2]!=='string'||JSON.stringify(k)!==x.objective)return false;
   if(k[1]==='guide-action'){
    const q=guideActionTarget(r,x.objective),timing=q&&guideActionTiming(run,r,q,now);
    return !!q&&x.kind==='story-action'&&x.source==='manual-reviewed-observation'&&x.scope===q.scope&&timing.ready&&x.at>=timing.from;
   }
   if(k[1]==='story'){
    const q=refs.get(k[2]);
    return x.kind==='story-action'&&q?.areaId===r.id&&q.classification==='mandatory'&&unboundStory(run,r).some(y=>y.key===x.objective&&(x.scope===y.scope||(!q.targets.length&&x.scope===undefined)));
   }
   if(!['trainers','items'].includes(k[1])||({trainers:'trainer-victory',items:'item-collected'})[k[1]]!==x.kind||!Array.isArray(r[k[1]]))return false;
   const hits=r[k[1]].filter(y=>y?.id===k[2]);
   return hits.length===1&&!hits[0].repeat&&!hits[0].identityUnknown&&!hits[0].stageUnresolved;
  }catch{return false}
 }):[];
 const counts=new Map();for(const x of valid)counts.set(x.objective,(counts.get(x.objective)||0)+1);
 const visited=new Set(valid.filter(x=>counts.get(x.objective)===1).map(x=>x.areaId)),visits=Array.isArray(run.storyGuideVisits)?run.storyGuideVisits.filter(Boolean):[];
 for(const x of visits)if(x.runId===run.id&&x.confirmed===true&&label(x.evidence)&&Number.isSafeInteger(x.at)&&x.at>=run.startedAt&&x.at<=now&&areas.has(x.areaId)&&storyGuideVisit(run,areas.get(x.areaId),now).valid)visited.add(x.areaId);
 const observed=x=>{
  const r=areas.get(x?.areaId);if(!r||!x?.targets)return false;
  if(x.visitStage||guideActionTarget(r,JSON.stringify([r.id,'guide-action',x.id])))return storyGuideStatus(run,r,valid,now).find(y=>y.id===x.id)?.state==='observed';
  if(!x.targets.length){
   if(x.classification!=='mandatory')return false;
   const key=JSON.stringify([r.id,'story',x.id]),scope=JSON.stringify([x.kind,[]]);
   return valid.filter(y=>y.objective===key&&y.kind==='story-action'&&(y.scope===scope||y.scope===undefined)).length===1;
  }
  if(x.kind==='choose-one')return false;
  return x.targets.every(([kind,id])=>r[kind]?.filter(t=>t.id===id&&!t.repeat&&!t.stageUnresolved&&!t.identityUnknown).length===1&&valid.filter(y=>y.objective===JSON.stringify([r.id,kind,id])).length===1);
 };
 const by=new Map();
 for(const x of p?.storyReviewCandidates||[]){
  const r=areas.get(x.areaId);if(!x.visitStage||!r||!visited.has(r.id)||r.id===currentId)continue;
  const v=storyGuideVisit(run,r,now),s=x.visitStage,k=JSON.stringify([r.id,s.id]);
  if(v.valid&&v.current.order>=s.order)continue;
  const g=by.get(k)||{areaId:r.id,area:r.name,region:r.region,stage:s.id,label:s.label,order:s.order,referenceIds:[],previous:[],requirements:[],state:'waiting',visitValid:v.valid,next:v.next?.id===s.id};
  g.referenceIds.push(x.id);by.set(k,g);
 }
 for(const g of by.values()){
  const ids=new Set(g.referenceIds),prior=new Set();
  for(const e of p?.storySequence||[])if(ids.has(e.after)&&!ids.has(e.before))prior.add(e.before);
  g.previous=[...prior].map(id=>{const x=refs.get(id);return {id,areaId:x?.areaId||null,observed:observed(x)}});
  g.requirements=(p?.storyRequirements||[]).filter(x=>ids.has(x.objectiveId)).map(x=>x.note);
  g.state=!g.visitValid?'visit-review':!g.next?'waiting-earlier-visit':g.previous.length&&g.previous.every(x=>x.observed)?'review-return':'waiting-evidence';
 }
 const rank={'review-return':0,'visit-review':1,'waiting-evidence':2,'waiting-earlier-visit':3};
 return [...by.values()].sort((a,b)=>rank[a.state]-rank[b.state]||a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.order-b.order);
}

function regionalGuideProgress(run,region,routes,history,definition,checks={},now=Date.now()){
 const key=String(region||'').toLowerCase(),rows=storyReferencePlan(region,routes),areas=new Map(routes.filter(r=>r.id.split(':')[0]===key).map(r=>[r.id,r])),states=new Map(),cache=new Map(),counts={'observed':0,'partly-observed':0,'awaiting-observation':0,'later-visit':0,'reference-review':0,'visit-review':0};
 for(const x of rows.filter(x=>x.kind==='review')){
  const route=areas.get(x.areaId);
  if(route&&!cache.has(route.id))cache.set(route.id,new Map(storyGuideStatus(run,route,history,now).map(y=>[y.id,y])));
  const s=cache.get(x.areaId)?.get(x.id)||{id:x.id,state:'reference-review',matched:0,total:0};
  states.set(x.id,s);counts[s.state]++;
 }
 const title=Object.keys(definition||{}).length?String(region||''):'';
 const gyms=rows.filter(x=>x.kind==='gym').map(x=>{
  const ref=(referencePack()?.gymMilestones||[]).find(y=>y.id===x.id),i=Number(ref?.check?.slice(3));
  const name=Number.isInteger(i)?definition?.gyms?.[i]:null;
  return {...x,name:name||x.id,recorded:!!name&&checks[title+':'+ref.check]===true};
 });
 const total=Object.values(counts).reduce((a,b)=>a+b,0);
 return {region,counts,total,observed:counts.observed,states:[...states.values()],gyms,badges:gyms.filter(x=>x.recorded).length,existing:rows.filter(x=>x.kind==='existing').length};
}

function regionalGuideReadiness(region,summary,hmReference,access,travel,travelDraft,capRecord,finale){
 const field=(hmReference?.entries||[]).filter(x=>x.region===region).map(x=>{
  const matches=(access?.status||[]).filter(y=>y.region===region&&String(y.ability).toLowerCase()===String(x.ability).toLowerCase());
  const observed=matches.length===1?matches[0]:null;
  return {ability:x.ability,location:x.location,badgeName:x.badgeName,referenceStatus:x.status,note:x.note,state:observed?.available===true?'confirmed-available':observed?'confirmation-pending':'not-reviewed',missing:observed?.missing||[],sources:(x.sources||[]).map(id=>hmReference.sources?.[id]).filter(Boolean)};
 });
 const badgeCount=summary?.region===region?summary.badges:null,port=travel?.ports?.[region]||null;
 let plan=null,cap=null;
 if(travelDraft?.current===region){try{plan=travel.plan(travelDraft)}catch{plan={state:'review-needed',method:null,steps:['Review saved travel inputs.']}}}
 if(capRecord){try{cap=travel.levelCap(region,capRecord)}catch{cap={cap:null,source:'Saved cap requires review'}}}
 const destinations=[region.toLowerCase()+':victory-road',...(region==='Unova'?['unova:pokemon-league','unova:n-s-castle']:region==='Kanto'||region==='Johto'?[region.toLowerCase()+':indigo-plateau']:region==='Hoenn'?['hoenn:ever-grande-city']:region==='Sinnoh'?['sinnoh:pokemon-league']:[])];
 return {region,field,port,plan,cap,badgeMismatch:Number.isInteger(capRecord?.badges)&&badgeCount!==null&&capRecord.badges!==badgeCount,firstTravelBadgeThreshold:badgeCount===null?'unknown':badgeCount>=4?'four-recorded':'fewer-than-four-recorded',finale:finale?.region===region?finale:null,destinations};
}
function sourceNotes(route){const p=referencePack();return p?{objectives:sourceObjectives(route).map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)})),encounters:referenceAreaRows(p,'encounters',route.id).map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)})),shiny:p.shiny.map(x=>({...x,sources:x.sourceIds.map(id=>p.sources[id]).filter(Boolean)}))}:{objectives:[],encounters:[],shiny:[]}}
function chooseObjective(run,route,checks,tools,input){
 const hit=tools.checkpoint([route],input.key),group=hit?.entry?.choiceGroup;
 if(input.confirmed!==true||!hit||!group||hit.route.id!==route.id||!['items','trainers'].includes(hit.kind))throw Error('Choose exact reviewed alternative');
 const status=tools.completion(route,hit.kind,hit.entry,checks);
 if(status.done||status.excluded||status.conflict)throw Error('Choice already completed, excluded or conflicting');
 const key=JSON.stringify([route.id,group]),old=run.choices||[];
 return {...run,choices:[...old.filter(x=>x.group!==key),{group:key,key:input.key}]};
}
function unboundStory(run,route){
 return sourceObjectives(route).filter(x=>{
 if(x.classification!=='mandatory')return false;
 const bound=x.targets.filter(([k,id])=>route[k]?.some(e=>e.id===id)).length;
 return x.kind==='choose-one'?bound===0:bound<x.targets.length||!x.targets.length;
 }).map(x=>{
 const missing=x.targets.filter(([k,id])=>!route[k]?.some(e=>e.id===id)),scope=JSON.stringify([x.kind,missing.map(t=>JSON.stringify(t)).sort()]);
 const key=JSON.stringify([route.id,'story',x.id]),done=(run.storyReviews||[]).some(y=>y.key===key&&y.confirmed===true&&label(y.evidence)&&Number.isFinite(y.at)&&y.at>=run.startedAt&&(y.scope===scope||(!x.targets.length&&y.scope===undefined)));
 const name=x.id.replace(/-/g,' ')+(missing.length?' — unmapped: '+missing.map(([k,id])=>id.split(':').pop()).join(', '):'');
 return {key,name,scope,kind:'story',classification:'required',required:true,wanted:true,state:done?'done':'story-review',note:x.note};
 });
}
function reviewStory(run,route,input,now=Date.now()){
 const row=unboundStory(run,route).find(x=>x.key===input.key),at=time(input.at,now);
 if(!row||input.confirmed!==true||at<run.startedAt||!label(input.evidence))throw Error('Confirm actual completed story action, not merely area entry');
 const old=run.storyReviews||[];
 return {...run,storyReviews:[...old.filter(x=>x.key!==row.key),{key:row.key,scope:row.scope,at,confirmed:true,evidence:input.evidence.trim()}]};
}

function objectiveClass(route,kind,x,records=[]){
 const key=JSON.stringify([route.id,kind,x.id]),hits=records.filter(r=>r.key===key&&r.confirmed===true&&label(r.evidence)&&['required','optional'].includes(r.status));
 const sourced=sourceFor(route,kind,x.id);
 if(sourced.some(y=>y.classification==='mandatory'))return 'required';
 if(hits.length===1)return hits[0].status;
 if(sourced.length&&sourced.every(y=>y.classification==='optional'))return 'optional';
 return 'unknown';
}
function classify(run,route,kind,id,input){
 if(input.status==='optional'&&sourceFor(route,kind,id).some(x=>x.classification==='mandatory'))throw Error('Sourced mandatory objective cannot be downgraded');
 if(!['items','trainers'].includes(kind)||!route[kind]?.some(x=>x.id===id&&!(kind==='items'&&x.reportedUnavailable===true))||input.confirmed!==true||!['required','optional'].includes(input.status)||!label(input.evidence))throw Error('Review exact objective and its required/optional evidence');
 const key=JSON.stringify([route.id,kind,id]);return {...run,classifications:[...run.classifications.filter(x=>x.key!==key),{key,status:input.status,evidence:input.evidence.trim(),confirmed:true}]};
}
function areaObjectives(run,route,checks,tools,access=null){
 const p=run.rules,rows=[],validChoices=new Map();
 for(const kind of ['trainers','items'])for(const x of route[kind]||[]){
 if(!x.choiceGroup||x.repeat||x.identityUnknown||x.stageUnresolved||kind==='items'&&x.reportedUnavailable===true)continue;
 const key=JSON.stringify([route.id,kind,x.id]),group=JSON.stringify([route.id,x.choiceGroup]);
 if((run.choices||[]).some(y=>y.group===group&&y.key===key)&&(p[kind]==='all'||objectiveClass(route,kind,x,run.classifications)==='required')){
 const c=tools.completion(route,kind,x,checks);
 if(!c.excluded&&!c.conflict)validChoices.set(group,key);
 }
 }
 for(const kind of ['trainers','items'])for(const x of route[kind]||[]){
 const key=JSON.stringify([route.id,kind,x.id]);
 if(kind==='items'&&x.reportedUnavailable===true){rows.push({key,kind,name:x.name,classification:'historical',state:'reported-unavailable',required:false,wanted:false,access:'Reported absent in a prior PokeMMO review',choiceGroup:null,source:x.availabilityNote||'',recorded:checks[key]===true});continue}
 const classification=objectiveClass(route,kind,x,run.classifications),c=tools.completion(route,kind,x,checks),wanted=p[kind]==='all'||classification==='required';
 const gate=access===null?{status:'Not evaluated',allowed:false}:tools.objectiveAccess({valid:true,key,kind,route,entry:x},access);
 let state=c.conflict?'choice-conflict':c.done?'done':c.excluded?'alternative-excluded':x.repeat?'repeatable':x.identityUnknown||x.stageUnresolved?'identity-review':!wanted?(classification==='unknown'?'classification-review':'skipped-optional'):x.choiceGroup&&validChoices.get(JSON.stringify([route.id,x.choiceGroup]))!==key?(validChoices.has(JSON.stringify([route.id,x.choiceGroup]))?'choice-pending':'choice-review'):!gate.allowed?'access-review':'selected';
 const visit=!x.repeat&&!x.identityUnknown&&!x.stageUnresolved&&!x.choiceGroup?storyGuideTarget(run,route,kind,x.id):null;
 if(!['choice-conflict','alternative-excluded'].includes(state)&&visit){
  if(visit.state==='future-stage')state='future-stage';
  else if(visit.state==='visit-review')state='visit-review';
  else if(c.done&&Array.isArray(run.storyVisitEvidence)){
   const observations=run.storyVisitEvidence.filter(y=>y.key===key&&y.at>=visit.at);
   if(observations.length!==1)state='visit-evidence-review';
  }
 }
 if(state==='access-review'&&classification==='optional'&&policy(run)!=='strict'&&deferredHere(run,route.id,key))state='deferred';
 rows.push({key,kind,name:x.name,classification,state,required:classification==='required',wanted,access:gate.status,choiceGroup:x.choiceGroup??null,source:sourceFor(route,kind,x.id).map(y=>y.note).join(' · '),...(visit?{visit:visit.label}:{})});
 }
 rows.push(...unboundStory(run,route));
 return {rows,selected:rows.filter(x=>x.state==='selected'),unresolved:rows.filter(x=>['classification-review','identity-review','choice-review','choice-conflict','access-review','story-review','visit-review','visit-evidence-review'].includes(x.state))};
}
// Display canonical acquisition context without changing access, objective status,
// or quantity of completion credit. Common and alternative field requirements
// remain distinct; an uncertainty flag is not proof of access.
function guideObjectiveNote(entry,kind,fallback=''){
 const parts=[entry?.floor,entry?.location,entry?.note].filter(Boolean);
 if(kind==='items'&&entry){
  const text=parts.join(' · '),clean=x=>String(x).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const plain=clean(text),literal=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const q=entry.quantity;
  if(Number.isSafeInteger(q)&&q>1){
   const name=typeof entry.name==='string'?clean(entry.name):'';
   const listed=new RegExp('(?:\\b(?:listed )?quantity\\s*[:=]\\s*'+q+'\\b|(?:×|\\bx)\\s*'+q+'\\b'+(name?'|\\b'+q+'\\s+(?:×\\s*)?'+literal(name)+'(?:s)?\\b':'')+')','i');
   if(!listed.test(plain))parts.push('Listed quantity: '+q);
  }
  const valid=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.trim().length>0);
  const common=valid(entry.requires)?[...new Set(entry.requires.map(x=>x.trim()))]:[];
  const alt=entry.alternativeRequires,hasAlt=alt!==undefined;
  const validAlt=Array.isArray(alt)&&alt.length>0&&alt.every(a=>valid(a)&&a.length>0);
  const options=(validAlt?alt:[[]]).map(a=>[...new Set([...common,...a.map(x=>x.trim())])]).filter(a=>a.length);
  const field=options.map(a=>a.join(' + ')).join(' OR ');
  // Do not suppress an actual requirement just because a landmark happens
  // to contain the move name (for example "Rock Climb path").
  if(field&&!plain.includes(clean('Listed field access: '+field))&&!plain.includes(clean('Requires '+field))&&!plain.includes(clean('Requires: '+field)))parts.push('Listed field access: '+field);
  const uncertain=entry.requirementsUnknown===true||hasAlt&&(!validAlt||!valid(entry.requires));
  if(uncertain&&!/\b(?:requirements?|field access)\b[^.;·]{0,55}\b(?:unknown|unverified|not (?:established|confirmed|verified|known))\b/i.test(text))parts.push(field?'Additional requirements unverified':'Requirements unverified');
 }
 return parts.join(' · ')||fallback;
}
// Collection pages are current-visit, run-scoped, one-time checkpoints. Collector omits optional battles.
function guideCompletionSteps(run,route,objectives,tools,used=new Set(),blocked=new Set()){
 const mode=run.rules.mode;
 if(!['completion','collector'].includes(mode))return [];
 return objectives.rows.flatMap(x=>{
  if(mode==='collector'&&x.kind!=='items'||!['items','trainers'].includes(x.kind)||!x.wanted||used.has(x.key)||!['done','selected'].includes(x.state))return [];
  const hit=tools.checkpoint([route],x.key),entry=hit?.entry;
  if(!entry||entry.repeat||entry.identityUnknown||entry.stageUnresolved||entry.reportedUnavailable===true||entry.choiceGroup)return [];
  const done=x.state==='done',action=!done&&!blocked.has(x.key)?{kind:x.kind,key:x.key}:null;
  return [{title:x.name,note:guideObjectiveNote(entry,x.kind,'Exact landmark not yet reviewed.'),done,action,keys:[x.key]}];
 });
}

function recordCatch(run,route,collection,input,now=Date.now()){
 const id=Number(input.speciesId),at=time(input.at,now),p=collection.pokemon.filter(x=>x.id===id);
 if(input.confirmed!==true||at<run.startedAt||!Number.isInteger(id)||id<1||id>649||p.length!==1||!p[0].rows.length||p[0].obtainable===false||!label(input.method)||!p[0].rows.some(r=>r.method===input.method))throw Error('Confirm a real catch during this run, exact species, area and listed method');
 if(run.catches.some(x=>x.speciesId===id&&x.at===at&&x.routeId!==route.id))throw Error('Catch timestamp already associated with another area');
 const key=JSON.stringify([route.id,id,at]),prev=run.catches.find(x=>x.key===key);
 if(prev){if(prev.shiny!==(input.shiny===true)||prev.ot!==(input.ot===true)||prev.method!==input.method)throw Error('Conflicting catch evidence');return run}
 if(run.catches.length>=10000)throw Error('Catch history limit reached');
 return {...run,catches:[...run.catches,{key,routeId:route.id,speciesId:id,at,method:input.method,shiny:input.shiny===true,ot:input.ot===true}]};
}
function reviewCoverage(run,route,input,collection){
 if(input.confirmed!==true||!label(input.evidence)||!collection?.imported)throw Error('Confirm reviewed encounter coverage and source');
 return {...run,coverage:[...run.coverage.filter(x=>x.routeId!==route.id),{routeId:route.id,evidence:input.evidence.trim(),signature:encounterSignature(collection),confirmed:true}]};
}
function reviewAvailability(run,route,collection,input){
 const id=Number(input.speciesId);
 if(!collection.pokemon.some(p=>p.id===id)||input.confirmed!==true||!['available','deferred','unobtainable','unknown'].includes(input.status)||!label(input.evidence))throw Error('Review exact species and availability evidence');
 return {...run,availability:[...run.availability.filter(x=>x.routeId!==route.id||x.speciesId!==id),{routeId:route.id,speciesId:id,status:input.status,evidence:input.evidence.trim(),confirmed:true}]};
}
function exception(run,route,input,now=Date.now()){
 if(policy(run)!=='flexible')throw Error('This progression policy does not permit exceptions');
 if(input.confirmed!==true||!label(input.key)||!label(input.reason))throw Error('Confirm explicit scoped exception and reason');
 const at=time(input.at,now);if(at<run.startedAt)throw Error('Exception predates run');
 return {...run,exceptions:[...run.exceptions.filter(x=>x.routeId!==route.id||x.key!==input.key),{routeId:route.id,key:input.key,reason:input.reason.trim(),at}]};
}
function areaGate(run,route,collection,dex={}){
 const p=run.rules,required=[],exceptions=run.exceptions.filter(x=>x.routeId===route.id),add=(key,name,state,detail='')=>required.push({key,name,state:state!=='done'&&policy(run)==='flexible'&&exceptions.some(x=>x.key===key)?'exception':state,detail});
 const catches=run.catches.filter(x=>x.routeId===route.id&&x.at>=run.startedAt),catchActive=p.catchMode!=='off',shinyActive=['area','both'].includes(p.shinyMode);
 if(catchActive||shinyActive){
 const verified=collection.imported&&run.coverage.some(x=>x.routeId===route.id&&x.confirmed===true&&label(x.evidence)&&x.signature===encounterSignature(collection));add('coverage','Encounter coverage',verified?'done':'review',verified?'Reference reviewed':'Reference completeness not established');
 }
 if(catchActive){
 for(const s of collection.pokemon){
 const id=s.id,k='species:'+(id===null?s.name:id),a=run.availability.filter(x=>x.routeId===route.id&&x.speciesId===id&&x.confirmed===true),availability=a.length===1?a[0].status:'unknown';
 const caught=id!==null&&(p.catchMode==='global-ot'?dex[id]?.ot===true:catches.some(x=>x.speciesId===id));
 add(k,s.name,caught?'done':availability==='deferred'&&policy(run)!=='strict'&&deferredHere(run,route.id,k)?'deferred':id===null||s.obtainable===false||availability!=='available'?'review':'missing',caught?'Qualifying catch recorded':availability);
 }}
 if(shinyActive)add('shiny','Qualifying shiny caught in this area',catches.some(x=>x.shiny===true&&x.ot===true)?'done':'missing','Requires reviewed actual shiny and OT credit; no inferred shiny eligibility');
 return {allowed:required.every(x=>['done','exception','deferred'].includes(x.state)),rows:required,missing:required.filter(x=>!['done','exception','deferred'].includes(x.state)).length};
}
// Display-only steps for goals already selected by areaGate. Never unlock exits,
 // infer catches, or turn public reference rows into confirmed encounter coverage.
function guideEncounterSteps(collection,gate){
 const species=new Map(collection.pokemon.filter(x=>x.id!==null).map(x=>['species:'+x.id,x]));
 return gate.rows.filter(x=>!['deferred','exception'].includes(x.state)).flatMap(x=>{
  const done=x.state==='done';
  const step=(note)=>({title:x.name,note,done,action:null,keys:[],review:!done});
  if(x.key==='coverage')return done?[]:[step(collection.imported?'Check which encounters are available on this visit, then confirm the area list in Encounter tools.':'Import your Pokédex encounter data in Settings before checking which catches you can complete here.')];
  if(x.key==='shiny')return [step('Choose an encounter with confirmed shiny eligibility in Encounter tools. Record the actual OT shiny catch here when it happens.')];
  const target=species.get(x.key);
  if(!target||target.obtainable===false)return [step('No confirmed way to catch this species on this visit. Check availability in Encounter tools before treating it as obtainable here.')];
  const locations=[...new Set(target.rows.map(r=>[r.location,r.method,r.season,...(r.conditions||[]).map(c=>typeof c.value==='string'?c.value:null)].filter(Boolean).join(' · ')).filter(Boolean))];
  return [step(locations.length?'Check the listed encounter: '+locations.slice(0,2).join('; ')+(locations.length>2?'. More methods in Encounter tools.':'.'):'No exact encounter spot is listed. Check availability in Encounter tools.')];
 });
}
function teamGate(run,members){
 if(!['team','both'].includes(run.rules.shinyMode))return {allowed:true,rows:[]};
 const rows=members.map(x=>{const eligible=x.confirmed===true&&x.origin!=='unknown'&&x.stage!=='unknown'&&x.variant!=='unknown'&&(x.shiny===true||run.rules.starterException&&x.starter===true)&&(!x.trade||run.rules.allowTrade)&&(!x.evolution||run.rules.allowEvolution);return {id:x.id,eligible}});
 return {allowed:rows.length>0&&rows.every(x=>x.eligible),rows};
}


// Exact location/method records are separate from a global species availability review.
// Confirmation applies to one reference row and current run context, not future weather or seasons.
const rowKey=r=>JSON.stringify([r.location??null,r.method??null,r.levelMin??null,r.levelMax??null,r.season??null,r.rarity??[],r.hordes??[],r.conditions??[],r.source??null]);
function encounterSignature(collection){
 return JSON.stringify([collection.imported===true,collection.pokemon.map(p=>JSON.stringify([p.id,p.name,p.obtainable,p.rows.map(rowKey).sort()])).sort()]);
}
function reviewMethod(run,route,collection,input,now=Date.now()){
 const id=Number(input.speciesId),p=collection.pokemon.filter(x=>x.id===id),at=time(input.at,now);
 if(input.confirmed!==true||at<run.startedAt||p.length!==1||!p[0].rows.some(r=>rowKey(r)===input.rowKey)||!['available','deferred','unobtainable','unknown'].includes(input.status)||!['available','locked','unknown'].includes(input.shiny)||!label(input.evidence))throw Error('Review exact encounter method, conditions and availability');
 const key=JSON.stringify([route.id,id,input.rowKey]),old=run.methods||[],prev=old.find(x=>x.key===key);
 if(prev&&prev.at>at)throw Error('Review is older than the saved method observation');
 return {...run,methods:[...old.filter(x=>x.key!==key),{key,routeId:route.id,speciesId:id,rowKey:input.rowKey,status:input.status,shiny:input.shiny,at,evidence:input.evidence.trim(),confirmed:true}]};
}
// Only match explicit floor tokens (e.g. Tower (2F) or Cave B1F).
// A typed zone alone cannot override a contradictory map area/floor.
function huntMapMatches(route,row,map){
 if(typeof row.location!=="string")return false;
 const refs=[map.candidateEvidence?.routeId,map.visualReference?.routeId];
 if(refs.some(x=>x!==undefined&&x!==null&&x!==route.id))return false;
 const suffix=/(?:^|[\s(])((?:B)?[1-9][0-9]*F)\)?$/i.exec(row.location.trim())?.[1];
 const mapFloor=typeof map.floor==='string'?map.floor.trim().toUpperCase():'';
 return !suffix||suffix.toUpperCase()===mapFloor;
}
function huntTargets(run,route,collection,gate,maps,idx,A,now=Date.now()){
 const missing=new Set(gate.rows.filter(x=>['missing','review'].includes(x.state)).map(x=>x.key)),shiny=missing.has('shiny'),wanted=collection.pokemon.filter(p=>Number.isInteger(p.id)&&p.obtainable===true&&(missing.has('species:'+p.id)||shiny)),targets=[],unmapped=[];
 for(const p of wanted){
  let found=false;
  for(const row of p.rows){
   const review=(run.methods||[]).filter(x=>x.routeId===route.id&&x.speciesId===p.id&&x.rowKey===rowKey(row)&&x.confirmed===true&&x.status==='available'&&x.at>=run.startedAt&&x.at<=now);
   if(review.length!==1||!missing.has('species:'+p.id)&&review[0].shiny!=='available'||!row.location||!row.method)continue;
   for(const m of maps){if(m.region!==route.region||!m.tileGrid||!huntMapMatches(route,row,m))continue;
    for(let i=0;i<(m.encounterZones||[]).length;i++){
     const z=A.zoneDexProgress(m,i,idx,{});if(!z||z.area!==row.location||z.method!==row.method||!z.species.some(x=>x.id===p.id&&x.obtainable===true))continue;
     const id=JSON.stringify(['hunt',m.id,i,p.id,rowKey(row)]);
     if(targets.some(x=>x.id===id))continue;
     targets.push({id,label:p.name+' · '+z.label+' · '+row.method,point:{mapId:m.id,col:z.zone.accessCol,row:z.zone.accessRow},speciesId:p.id,method:row.method,shiny:shiny&&review[0].shiny==='available',required:true,hunt:true,reviewedAt:review[0].at});found=true;
    }
   }
  }
  if(!found)unmapped.push({id:p.id,name:p.name,status:'No matching reviewed encounter method and mapped access zone for this area/floor'});
 }
 return {targets,unmapped};
}
// Whole-party review is atomic, one slot per individual. Flags are explicit user
// observations, not inferred from a name, species-wide dex flag or owned export.
function reviewParty(run,input,names,now=Date.now()){
 const at=time(input.at,now),members=input.members;
 if(input.confirmed!==true||at<run.startedAt||!Array.isArray(members)||members.length<1||members.length>6)throw Error('Confirm all currently occupied party slots');
 if(run.party?.at>at)throw Error('Party review is older than the saved snapshot');
 const rows=members.map((m,i)=>{
  const id=Number(m.speciesId);
  if(!Number.isInteger(id)||id<1||id>649||typeof names[id-1]!=='string'||!['caught','starter','trade','unknown'].includes(m.origin)||!['original','evolved','unknown'].includes(m.stage)||!['shiny','normal','unknown'].includes(m.variant))throw Error('Review exact species, variant, origin and evolution status for each occupied slot');
  return {id:String(i+1),speciesId:id,name:names[id-1],confirmed:true,shiny:m.variant==='shiny',starter:m.origin==='starter',trade:m.origin==='trade',evolution:m.stage==='evolved',origin:m.origin,stage:m.stage,variant:m.variant};
 });
 if(rows.filter(m=>m.starter).length>1)throw Error('Only one starter exception may be claimed');
 return {...run,party:{at,members:rows,confirmed:true}};
}
// Saved/transfer data must still match the explicit review schema. The low-level
// teamGate also serves callers with prevalidated flags, so guard persisted data here.
function reviewedTeam(run,now=Date.now()){
 if(!['team','both'].includes(run.rules.shinyMode))return teamGate(run,[]);
 const p=run.party,validTimes=Number.isFinite(now)&&Number.isFinite(run.startedAt)&&Number.isFinite(p?.at)&&p.at>0&&p.at>=run.startedAt&&p.at<=now;
 if(p?.confirmed!==true||!validTimes||!Array.isArray(p.members)||!p.members.length||p.members.length>6)return teamGate(run,[]);
 const validMembers=Array.from(p.members).every((m,i)=>m?.id===String(i+1)&&m.confirmed===true&&
  Number.isInteger(m.speciesId)&&m.speciesId>=1&&m.speciesId<=649&&label(m.name)&&
  ['caught','starter','trade','unknown'].includes(m.origin)&&
  ['original','evolved','unknown'].includes(m.stage)&&['shiny','normal','unknown'].includes(m.variant)&&
  m.shiny===(m.variant==='shiny')&&m.starter===(m.origin==='starter')&&m.trade===(m.origin==='trade')&&m.evolution===(m.stage==='evolved'));
 if(!validMembers||p.members.filter(m=>m.origin==='starter').length>1)return teamGate(run,[]);
 return teamGate(run,p.members);
}


// A previously reviewed log catch proves species/OT at a time, not location,
// method or shiny status. The player must explicitly verify those missing facts.
function linkReviewedCatch(run,route,collection,event,input,now=Date.now()){
 if(event?.kind!=='catch'||event.source!=='reviewed-local-log'||!label(event.key)||input.confirmed!==true)throw Error('Select a reviewed personal catch and confirm exact area and method');
 const id=Number(event.targetId),at=time(event.at,now);
 if(event.key!==JSON.stringify(['catch',String(id),at])||at<run.startedAt||!collection.pokemon.some(x=>x.id===id&&x.name===event.name))throw Error('Catch identity, time or reference no longer matches');
 const linked=(run.catches||[]).find(x=>x.evidenceKey===event.key);
 if(linked){
 if(linked.routeId===route.id&&linked.method===input.method&&linked.shiny===(input.shiny===true))return run;
 throw Error('This catch evidence is already linked to another area or conflicting observation');
 }
 const conflict=run.catches.find(x=>x.speciesId===id&&x.at===at&&x.routeId!==route.id);
 if(conflict)throw Error('Catch timestamp already associated with another area');
 const q=recordCatch(run,route,collection,{speciesId:id,at,method:input.method,shiny:input.shiny===true,ot:true,confirmed:true},now),key=JSON.stringify([route.id,id,at]);
 return {...q,catches:q.catches.map(x=>x.key===key?{...x,evidenceKey:event.key}:x)};
}
function deferObjective(run,route,collection,checks,tools,access,input,now=Date.now()){
 if(policy(run)==='strict')throw Error('Strict progression does not allow postponing objectives');
 const at=time(input.at,now),key=input.key;
 if(input.confirmed!==true||at<run.startedAt||!label(input.reason)||!label(input.trigger))throw Error('Confirm a specific return-later reason and unlock condition');
 const o=areaObjectives(run,route,checks,tools,access),g=areaGate(run,route,collection,input.dex||{});
 const row=o.rows.find(x=>x.key===key),species=g.rows.find(x=>x.key===key);
 // Unknown mandatory status and required objectives cannot be waived by deferral.
 const eligible=row?row.classification==='optional'&&row.state==='access-review'&&row.access==='Listed field access missing':species&&key.startsWith('species:')&&species.state==='review'&&species.detail==='deferred';
 if(!eligible)throw Error('Only verified optional access-blocked stops or explicitly deferred encounter species can be postponed');
 const old=run.deferrals||[];
 if(old.length>=5000&&!old.some(x=>x.routeId===route.id&&x.key===key))throw Error('Return-later list limit reached');
 return {...run,deferrals:[...old.filter(x=>x.routeId!==route.id||x.key!==key),{routeId:route.id,key,name:row?.name||species.name,reason:input.reason.trim(),trigger:input.trigger.trim(),at}]};
}
function revisitObjective(run,routeId,key){
 return {...run,deferrals:(run.deferrals||[]).filter(x=>x.routeId!==routeId||x.key!==key)};
}
function deferredHere(run,routeId,key){return (run.deferrals||[]).find(x=>x.routeId===routeId&&x.key===key)}
function progressSummary(run,objectives,gate){
 const rows=objectives.rows,ordinary=rows.filter(x=>!['repeatable','alternative-excluded','skipped-optional','future-stage','reported-unavailable'].includes(x.state)&&(x.wanted||['classification-review','identity-review','visit-review','visit-evidence-review'].includes(x.state)));
 const groups=new Map(),singles=[];
 for(const x of ordinary){if(x.choiceGroup){const arr=groups.get(x.choiceGroup)||[];arr.push(x);groups.set(x.choiceGroup,arr)}else singles.push(x)}
 const groupRows=[...groups.values()].map(a=>({state:a.some(x=>x.state==='choice-conflict')?'choice-conflict':a.some(x=>x.state==='done')?'done':a.every(x=>x.state==='deferred')?'deferred':'choice-review'}));
 const required=[...singles,...groupRows,...gate.rows],done=required.filter(x=>x.state==='done').length,deferred=required.filter(x=>x.state==='deferred').length,exceptions=required.filter(x=>x.state==='exception').length;
 return {total:required.length,done,deferred,exceptions,remaining:required.length-done,percent:required.length?Math.floor(done*100/required.length):null,review:required.filter(x=>!['done','deferred','exception','selected','missing'].includes(x.state)).length};
}


function policy(run){return ['strict','return-later','flexible'].includes(run.rules?.progression)?run.rules.progression:'flexible'}
function returnQueue(run,routes,collectionFor,checks,tools,access,dex={},fromId=''){
 const byId=new Map(routes.map(r=>[r.id,r])),cache=new Map(),out=[];
 for(const d of run.deferrals||[]){
 const r=byId.get(d.routeId);
 if(!r){out.push({...d,state:'reference-review',region:null,area:null,travel:null});continue}
 let q=cache.get(r.id);
 if(!q){const c=collectionFor(r),o=areaObjectives(run,r,checks,tools,access),g=areaGate(run,r,c,dex);q={rows:[...o.rows,...g.rows]};cache.set(r.id,q)}
 const x=q.rows.find(x=>x.key===d.key);
 let state=!x?'reference-review':x.state==='done'?'done':x.state==='alternative-excluded'?'alternative-excluded':['skipped-optional','reported-unavailable'].includes(x.state)?'not-selected':x.state==='exception'?'exception':x.state==='selected'||x.state==='missing'?'ready':x.state==='deferred'?'waiting':x.state==='access-review'&&x.access==='Listed field access missing'?'waiting':'review';
 let travel=null;
 if(state==='ready'&&fromId&&byId.has(fromId)&&byId.get(fromId).region===r.region){
 if(fromId===r.id)travel={status:'Current selected area',steps:[],unknownRequirements:false};
 else if(access!==null&&typeof tools.referencePath==='function'){
 const abilities=Array.isArray(access)?access:access.byRegion?.[r.region]||[];
 const t=tools.referencePath(routes.filter(x=>x.region===r.region),fromId,r.id,{available:abilities,avoidUnreviewedThrough:true});
 travel={status:t.status,steps:t.steps,unknownRequirements:t.unknownRequirements};
 }
 }
 out.push({...d,state,region:r.region,area:r.name,travel});
 }
 const rank={ready:0,review:1,'reference-review':2,waiting:3,'not-selected':4,exception:5,'alternative-excluded':6,done:7};
 return out.sort((a,b)=>rank[a.state]-rank[b.state]||(a.travel?.status==='Source-listed chain'?a.travel.steps.length:Infinity)-(b.travel?.status==='Source-listed chain'?b.travel.steps.length:Infinity)||a.at-b.at);
}

// Evaluate every eligible target in bounded engine batches; keep stable ties.
function searchTargets(T,maps,links,from,targets,access,avoid,avoidEncounters,now){
 const rows=[];let best=null;
 for(let i=0;i<targets.length;i+=100){
  const q=T.multiFindBatch(maps,links,from,targets.slice(i,i+100),access,avoid,avoidEncounters,now);
  rows.push(...q.rows);
  if(q.best&&(!best||q.best.result.steps.length<best.result.steps.length))best=q.best;
 }
 return {rows,best};
}
function nextAreaPath(run,route,collection,dex,checks,maps,links,position,destination,access,tools,T,settings={},now=Date.now()){
 const objectives=areaObjectives(run,route,checks,tools,access),gate=areaGate(run,route,collection,dex),start=tools.manualNavigationStatus(position,maps,T);
 const storyBlocked=Array.isArray(settings.blockedObjectives)?settings.blockedObjectives:[],blockedKeys=new Set(storyBlocked.map(x=>x.key));
 const out={objectives,gate,route:null,target:null,missingMarkers:[],unreachable:[],storyBlocked:storyBlocked.filter(x=>objectives.rows.some(r=>r.key===x.key&&!['done','alternative-excluded','skipped-optional','future-stage','reported-unavailable'].includes(r.state)))};
 if(!start.current)return {...out,status:'Confirm current position on a reviewed grid'};
 const linked=tools.mappedObjectives([route],maps,checks),targets=[];
 for(const row of objectives.selected){
 if(blockedKeys.has(row.key))continue;
 const hits=linked.filter(x=>x.key===row.key&&x.valid&&x.routeAllowed);
 if(hits.length!==1){out.missingMarkers.push(row);continue}
 const l=hits[0],m=maps.find(x=>x.id===l.mapId),marker=m?.markers[l.index];
 if(!m?.tileGrid||!marker){out.missingMarkers.push(row);continue}
 try{targets.push({id:row.key,label:row.name,required:row.required,point:{mapId:m.id,...T.cellAt(m.tileGrid,marker)}})}catch{out.missingMarkers.push(row)}
 }
 // Mandatory targets retain priority; evaluate all eligible targets in bounded chunks.
 const candidate=targets.filter(x=>x.required),batch=candidate.length?candidate:targets,avoid=run.rules.avoid===true;
 if(batch.length){
 const q=searchTargets(T,maps.filter(m=>m.tileGrid),links,start.point,batch,access??[],avoid,settings.avoidEncounters===true,now);
 out.unreachable=q.rows.filter(x=>x.steps===null);
 if(q.best){out.target=batch.find(x=>x.id===q.best.id);out.route=q.best.result;return {...out,status:'Next reviewed objective — confirm completion before advancing'}}
 return {...out,status:avoid?'No reviewed path avoiding recorded trainer sight lines; review required battle access':'No reviewed path to selected objectives'};
 }
 if(!gate.allowed&&settings.atlas&&settings.encounterIndex){
 const h=huntTargets(run,route,collection,gate,maps,settings.encounterIndex,settings.atlas,now);out.huntUnmapped=h.unmapped;
 if(h.targets.length){
 const batch=h.targets,q=searchTargets(T,maps.filter(m=>m.tileGrid),links,start.point,batch,access??[],avoid,false,now);
 out.unreachable=q.rows.filter(x=>x.steps===null);if(q.best){out.target=batch.find(x=>x.id===q.best.id);out.route=q.best.result;return {...out,status:'Reviewed encounter access — verify current conditions and catch before advancing'}}
 }
 }
 if(out.storyBlocked.length)return {...out,status:'Earlier story actions must be reviewed before routing to locked objectives'};
 if(objectives.selected.length||objectives.unresolved.length||!gate.allowed)return {...out,status:'Progression pending objectives, map evidence or challenge review'};
 if(['team','both'].includes(run.rules.shinyMode)&&!reviewedTeam(run,now).allowed)return {...out,status:'Shiny team eligibility needs review'};
 const end=tools.manualNavigationStatus(destination,maps,T);
 if(!end.current||settings.exitConfirmed!==true)return {...out,status:'Confirm actual destination/exit and story access'};
 const result=T.multiFind(maps.filter(m=>m.tileGrid),links,start.point,end.point,access??[],avoid,settings.avoidEncounters===true,now);
 return {...out,route:result.status==='Connected'?result:null,status:result.status==='Connected'?'Reviewed path to confirmed destination':result.status};
}

return {presets,rules,policy,returnQueue,sourceNotes,storyReferencePlan,storySequenceEvidence,guideStoryHandoff,guideSinnohReturnVisit,guideHoennReturnVisit,guideJohtoReturnVisit,guidePalletParcelVisit,guideStriatonGymVisit,guideStriatonReturnVisit,guideStriatonReturnMapPrior,guideWellspringReturn,regionalGuideProgress,regionalGuideReadiness,storyGuideStages,storyGuideVisit,recordStoryGuideVisit,storyGuideTarget,guideActionOptions,guideActionTarget,guideMapProgressContext,guideStriatonGymMapPrior,guideSinnohLateVeilstoneReference,guideSinnohRowanReturnReference,guideSinnohIronReturnReference,guideSinnohMayleneMapPrior,guideHoennNormanMapPrior,guideHoennSpaceReturnArrival,guideSinnohParcelReturnArrival,guideMapObjectiveKey,guideMapStepKey,guideKantoSafariDeparture,guideKantoTeaDeparture,guideMapSaffronTeaArrivalHint,guideSaffronSilphKey,guideMapSilphSaffronArrivalHint,guideKantoSilphReturnTransfer,guideKantoSilphRivalApproach,guideKantoSilphGaryApproach,guideKantoSilphBoardroomDeparture,guideKantoSilphGiovanniApproach,guideKantoSilphPresidentApproach,guideKantoSilphExit,guideMapSilphExitHint,guideKantoReceptionDeparture,guideMapReceptionRoute23Hint,guideMapRoute23VictoryHint,guideKantoVictorySecondApproach,guideKantoVictoryDropApproach,guideKantoVictoryReturnApproach,guideKantoVictoryFinalApproach,guideMapVictoryRoute23Hint,guideMapRoute23IndigoHint,guideKantoGiovanniDeparture,guideMapGiovanniRoute22Hint,guideKantoBlaineDeparture,guideMapBlaineRoute21Hint,guideMapBlainePalletHint,guideMapBlaineRoute1Hint,guideMapBlaineViridianHint,guideKantoSabrinaDeparture,guideMapSabrinaRoute8Hint,guideMapSabrinaLavenderHint,guideMapSabrinaCoastHint,guideMapSabrinaSeaHint,guideMapSeafoamWestHint,guideMapSeafoamCinnabarHint,guideMapMansionKeyExitHint,guideSabrinaSeaKey,guideMapDepartureReference,guideMapArrivalHint,guideMapNavigationHint,guideMapCeruleanReturnHint,guideMapVermilionArrivalHint,guideMapShipBoardingHint,guideMapCeruleanEastHint,guideCeruleanEastKey,guideMapRoute9ArrivalHint,guideRoute9EastKey,guideMapRoute10ArrivalHint,guideRoute10RockKey,guideRoute10SouthKey,guideMapLavenderArrivalHint,guideMapRoute8ArrivalHint,guideMapCeladonArrivalHint,guideMapRoute7EastArrivalHint,guideMapLavenderTowerArrivalHint,guideMapRoute14WestArrivalHint,guideMapRoute15WestArrivalHint,guideMapFuchsiaArrivalHint,guideMapSafariArrivalHint,guideMapSafariReturnHint,guideMapWardenEastArrivalHint,guideMapRoute14EastReturnHint,guideMapRoute13NorthReturnHint,guideMapRoute12NorthReturnHint,guideMapLavenderCoastReturnHint,guideMapRoute8TeaArrivalHint,guideRoute13NorthReturnKey,guideVermilionTicketKey,guideMapArrivalReference,guidePinwheelBridgeHint,guideSkyarrowCasteliaHint,guideDriftveilBridgeHint,guideDriftveilCityHint,guideColdStorageReturnCue,guideDriftveilRoadHint,guideChargestoneExitHint,guideCelestialReturnHint,guideSkylaDepartureCue,guideTwistDepartureCue,guideBrycenDepartureCue,guideDragonspiralArrivalHint,guideDragonspiralReturnCue,guideRelicApproachCue,guideLateUnovaRoadCue,guideLateUnovaArrivalHint,guideRelicCastleArrivalHint,guideRelicReturnCue,guideNacreneWestHandoff,guideMapStepLocation,guideCasteliaGateDeparture,guideNimbasaGateDeparture,guideNimbasaWestDeparture,guideMapPriorLocation,guideMapDeparturePriorLocation,guideActionTiming,storyGuideStatus,storyGuideReturns,chooseObjective,reviewStory,newRun,updateRules,objectiveClass,classify,areaObjectives,guideObjectiveNote,guideCompletionSteps,recordCatch,reviewCoverage,reviewAvailability,exception,areaGate,guideEncounterSteps,teamGate,nextAreaPath,rowKey,encounterSignature,reviewMethod,huntTargets,reviewParty,reviewedTeam,linkReviewedCatch,deferObjective,revisitObjective,progressSummary};
});
