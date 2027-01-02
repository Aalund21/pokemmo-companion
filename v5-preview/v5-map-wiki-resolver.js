/* Wiki-only map descriptor selection. Shared Guide guards and exact marker verification stay in V5MapNpcCard. */
(function(root){
'use strict';
function createWikiMapResolver(data,deps){
 const {wikiSharedNpcSceneRooms=Object.freeze([]),wikiTrainerGroupRooms=Object.freeze([]),wikiRewardRooms=Object.freeze([]),wikiNpcSceneRooms=Object.freeze([]),wikiUnovaScriptTrainers=Object.freeze([]),wikiGiftVariantRefs=Object.freeze({}),wikiGiftNpcVariantRefs=Object.freeze({}),wikiSourceTrainerRooms=Object.freeze([])}=data;
 const {parseGuideObjective,shoppingMallWikiAlias,wikiMapRecord,guideObjectiveDescriptor,trainerSignatureMatch,reviewedTrainerIdentityMatch,wikiRoomSpec,wikiGroupedGiftTarget,wikiPairedNpcTarget,wikiGiftVariantSpec,wikiGiftNpcVariantSpec,wikiReviewedTrainerSceneTarget,wikiSourceItemRoomTarget,wikiSourceNpcRoomTarget}=deps;
// The existing original script registry identifies these ten single trainers.
// Resolve only against one actual native actor in the selected map. Their
// battle stage is unresolved and these descriptors never enter the Guide.
function wikiUnovaScriptDescriptor(ref,goal){
 if(ref?.region!=='Unova'||goal?.[1]!=='trainers'||ref.requestedArea!==undefined&&ref.requestedArea!==ref.area)return null;
 const s=wikiUnovaScriptTrainers.find(x=>x.routeId===ref.routeId&&x.id===goal[2]);
 if(!s||s.area!==ref.area||(ref.source?.revision||ref.source?.url)!==s.areaSource)return null;
 const rows=(ref.trainers||[]).filter(t=>t.id===s.id),t=rows[0],links=Object.entries(ref.scriptLinks||{}).filter(([,id])=>id===s.id);
 if(rows.length!==1||t.stageUnresolved!==true||t.name!==s.name||(t.source??null)!==s.source||t.identityUnknown||t.reportedUnavailable||t.availabilityDisputed||t.repeat||links.length!==1||links[0][0]!==String(s.script)||
  Object.values(ref.mapInteractionLinks||{}).some(l=>l?.trainerId===s.id)||[...(ref.collectibles||[]),...(ref.gifts||[]),...(ref.rewards||[]),...(ref.npcs||[])].some(x=>x.id===s.id))return null;
 return {section:null,key:null,script:s.script,expected:'native-trainer',id:s.id,kind:'trainers',area:s.area,region:'Unova',wikiUnovaScriptOnly:true,referenceMapOnly:true};
}
function wikiOriginalTrainerDescriptor(ref,goal){
 if(!goal||goal[1]!=='trainers'||!['Kanto','Johto','Hoenn','Sinnoh'].includes(ref?.region)||ref.requestedArea!==undefined&&ref.requestedArea!==ref.area)return null;
 const id=goal[2],rows=(ref.trainers||[]).filter(t=>t.id===id),t=rows[0];
 if(rows.length!==1||t.stageUnresolved!==true||t.identityUnknown||t.reportedUnavailable||t.availabilityDisputed||t.repeat||typeof t.name!=='string'||!t.name.trim()||typeof t.source!=='string'||!t.source.startsWith('https:')||[...(ref.collectibles||[]),...(ref.gifts||[]),...(ref.rewards||[]),...(ref.npcs||[])].some(x=>x.id===id))return null;
 const hits=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l?.trainerId===id);
 const spec=wikiTrainerGroupRooms.find(s=>s.routeId===ref.routeId&&s.trainerId===id);
 if(spec){
  if(spec.region!==ref.region||spec.area!==ref.area||spec.name!==t.name||spec.floor!==(t.floor||'')||spec.trainerSource!==t.source||spec.source!==(ref.source?.revision||ref.source?.url)||hits.length!==spec.markers.length||!spec.markers.every(m=>hits.filter(([k,l])=>k===m.address&&l.script===m.script&&l.kind==='interaction'&&l.name===t.name&&l.source===spec.linkSource&&Array.isArray(l.giftIds)&&!l.giftIds.length&&!l.trainerSignature&&!l.reviewedTrainerIdentity&&!l.trainerPhaseId&&!l.trainerSequenceId&&!l.sharedGuideTarget&&!l.npcId&&!l.tradeId&&!l.shopName).length===1))return null;
  return wikiRoomSpec(spec,'wikiTrainerGroupOnly');
 }
 // Four original Hearthome trainers have alternate room appearances, and
 // paired trainer names must not degrade to one sprite if a link is stale.
 if(hits.length!==1||t.name.includes('&')||ref.routeId==='sinnoh:hearthome-city'&&['npc:sinnoh:hearthome-city:school-kid-mackenzie','npc:sinnoh:hearthome-city:ace-trainer-allen','npc:sinnoh:hearthome-city:school-kid-chance','npc:sinnoh:hearthome-city:ace-trainer-catherine'].includes(id))return null;
 const [address,l]=hits[0],match=address.match(/^(\d+(?:_\d+)?):([A-Za-z0-9_-]+)$/);
 if(!match||l.kind!=='interaction'||l.name!==t.name||typeof l.source!=='string'||!l.source.startsWith('https:')||!Array.isArray(l.giftIds)||l.giftIds.length||l.npcId||l.tradeId||l.shopName||l.trainerPhaseId||l.trainerSequenceId||l.sharedGuideTarget||l.johtoFinaleReference||!(Number.isSafeInteger(l.script)||l.script==='unresolved')||l.trainerSignature&&!trainerSignatureMatch(ref.trainers,id,l.trainerSignature)||l.reviewedTrainerIdentity&&!reviewedTrainerIdentityMatch(ref.trainers,id,l.reviewedTrainerIdentity))return null;
 return {section:match[1],key:match[2],script:l.script,expected:'interaction',id,kind:'trainers',area:ref.area,region:ref.region,wikiTrainerReferenceOnly:true,referenceLabel:l.name,referenceSource:l.source};
}
// Source-listed gym and story rewards can open the original room without
// duplicating a battle, assuming active event state or inventing a pickup tile.
function wikiRewardRoomDescriptor(ref,goal){
 if(goal?.[1]!=='items')return null;
 const s=wikiRewardRooms.find(x=>x.routeId===ref.routeId&&x.item.id===goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const items=(ref.rewards||[]).filter(x=>x.id===s.item.id),a=items[0],b=s.item;
 if(items.length!==1||a.kind!=='reward'||a.identityUnknown||a.stageUnresolved||a.reportedUnavailable||a.availabilityDisputed||a.repeat||a.choiceGroup||
  ['id','name','location','floor','quantity','note','source','requirementsUnknown'].some(k=>(a[k]??null)!==(b[k]??null))||JSON.stringify(a.requires??null)!==JSON.stringify(b.requires??null)||
  [...(ref.collectibles||[]),...(ref.gifts||[]),...(ref.npcs||[]),...(ref.trainers||[])].some(x=>x.id===a.id))return null;
 if(s.trainer){
  const t=s.trainer,trainers=(ref.trainers||[]).filter(x=>x.id===t.id),r=trainers[0],d=guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'trainers',t.id])),l=ref.mapInteractionLinks?.[s.section+':'+t.key];
  if(trainers.length!==1||r.name!==t.name||r.source!==t.source||r.rematchListed!==t.rematchListed||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!d||d.kind!=='trainers'||d.section!==s.section||d.key!==t.key||d.script!==t.script||d.expected!=='interaction'||
   l?.kind!=='interaction'||l.trainerId!==t.id||l.name!==t.name||l.source!==t.linkSource||l.script!==t.script||!Array.isArray(l.giftIds)||l.giftIds.length||l.npcId||l.tradeId||l.shopName)return null;
 }else if(!Array.isArray(s.storyRoles)||!s.storyRoles.length||!s.storyRoles.every(t=>{
  const rows=(ref.npcs||[]).filter(x=>x.id===t.id),r=rows[0],d=guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'npcs',t.id])),l=ref.mapInteractionLinks?.[s.section+':'+t.key];
  return rows.length===1&&r.name===t.name&&r.location===t.location&&r.kind===t.kind&&r.role===t.role&&r.source===t.source&&Array.isArray(r.itemIds)&&!r.itemIds.length&&!r.identityUnknown&&!r.stageUnresolved&&!r.reportedUnavailable&&!r.availabilityDisputed&&d?.kind==='npcs'&&d.section===s.section&&d.key===t.key&&d.script===t.script&&d.expected==='interaction'&&l?.kind==='interaction'&&l.npcId===t.id&&l.name===t.name&&l.source===t.linkSource&&l.script===t.script&&Array.isArray(l.giftIds)&&!l.giftIds.length&&!l.trainerId&&!l.tradeId&&!l.shopName;
 }))return null;
 return wikiRoomSpec(s,'wikiRewardRoomOnly');
}
// Dialogue phases and gym/choice gift roles can share an original battle
// room without selecting the trainer as a new NPC, gift or completion mark.
function wikiNpcSceneRoomDescriptor(ref,goal){
 if(goal?.[1]!=='npcs')return null;
 const s=wikiNpcSceneRooms.find(x=>x.routeId===ref.routeId&&x.npc.id===goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const n=s.npc,rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];
 if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||['name','kind','location','role','source','battleStage'].some(k=>(r[k]??null)!==(n[k]??null))||JSON.stringify(r.itemIds)!==JSON.stringify(n.itemIds)||
  !n.itemIds.every(id=>(ref.gifts||[]).filter(g=>g.id===id&&!g.identityUnknown&&!g.stageUnresolved&&!g.reportedUnavailable&&!g.availabilityDisputed).length===1))return null;
 const t=s.trainer,trainers=(ref.trainers||[]).filter(x=>x.id===t.id),b=trainers[0],d=guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'trainers',t.id])),l=ref.mapInteractionLinks?.[s.section+':'+t.key];
 if(trainers.length!==1||b.name!==t.name||(b.source??null)!==t.source||b.rematchListed!==t.rematchListed||b.identityUnknown||b.stageUnresolved||b.reportedUnavailable||b.availabilityDisputed||d?.kind!=='trainers'||d.section!==s.section||d.key!==t.key||d.script!==t.script||d.expected!=='interaction'||l?.kind!=='interaction'||l.trainerId!==t.id||l.name!==t.name||l.source!==t.linkSource||l.script!==t.script||JSON.stringify(l.giftIds)!==JSON.stringify(t.giftIds)||l.npcId||l.tradeId||l.shopName)return null;
 return wikiRoomSpec(s,'wikiNpcSceneOnly');
}
function wikiGroupedGiftRoomDescriptor(ref,goal){
 if(!goal||!['items','npcs','trainers'].includes(goal[1]))return null;
 const s=wikiGroupedGiftTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const ids=s.gifts.map(g=>g.id);
 if(!s.gifts.every(g=>{const rows=(ref.gifts||[]).filter(i=>i.id===g.id),i=rows[0];return rows.length===1&&!i.identityUnknown&&!i.stageUnresolved&&!i.reportedUnavailable&&!i.availabilityDisputed&&!i.repeat&&!i.choiceGroup&&['name','kind','location','quantity','source','note','floor','requirementsUnknown'].every(k=>(i[k]??null)===g[k])&&JSON.stringify(i.requires??null)===JSON.stringify(g.requires)&&![...(ref.collectibles||[]),...(ref.rewards||[]),...(ref.npcs||[]),...(ref.trainers||[])].some(x=>x.id===i.id);}))return null;
 if(!s.npcs.every(n=>{const rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];return rows.length===1&&!r.identityUnknown&&!r.stageUnresolved&&!r.reportedUnavailable&&!r.availabilityDisputed&&['name','kind','location','role','source'].every(k=>r[k]===n[k])&&JSON.stringify(r.itemIds)===JSON.stringify(n.itemIds);}))return null;
 if(s.trainer){const t=s.trainer,rows=(ref.trainers||[]).filter(x=>x.id===t.id),r=rows[0];if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!['name','source','rematchListed','location','note'].every(k=>(r[k]??null)===t[k]))return null;}
 const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l.giftIds?.some(id=>ids.includes(id)));
 if(links.length!==s.markers.length||!s.markers.every(m=>links.filter(([k,l])=>k===m.address&&l.kind==='interaction'&&l.script===m.script&&l.name===m.name&&l.source===m.source&&(l.trainerId??null)===m.trainerId&&JSON.stringify(l.giftIds)===JSON.stringify(m.giftIds)&&!l.npcId&&!l.tradeId&&!l.shopName).length===1))return null;
 return wikiRoomSpec(s,'wikiGroupedGiftOnly');
}
function wikiPairedNpcRoomDescriptor(ref,goal){
 if(!goal)return null;
 const s=wikiPairedNpcTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 for(const p of s.pairs){
  const n=p.npc,rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];
  if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!['name','kind','location','role','source'].every(k=>r[k]===n[k])||!Array.isArray(r.itemIds)||r.itemIds.length||[...(ref.trainers||[]),...(ref.gifts||[]),...(ref.collectibles||[]),...(ref.rewards||[])].some(x=>x.id===n.id))return null;
  const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l.npcId===n.id);
  if(links.length!==2||!p.markers.every(m=>links.filter(([k,l])=>k===m.address&&l.kind==='interaction'&&l.script===m.script&&l.name===n.name&&l.source===m.source&&Array.isArray(l.giftIds)&&!l.giftIds.length&&!l.trainerId&&!l.tradeId&&!l.shopName).length===1))return null;
 }
 return wikiRoomSpec(s,'wikiPairedNpcOnly');
}
// Gifts taking place in either original player-home variant are Wiki map
// references only. No house or actor is selected automatically by the Guide.
function wikiGiftVariantDescriptor(ref,goal){
 if(goal?.[1]!=='items')return null;
 const id=goal[2],variantRef=ref.routeId+'|'+id,s=wikiGiftVariantRefs[variantRef];
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const rows=(ref.gifts||[]).filter(x=>x.id===id),r=rows[0],i=s.item;
 if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||r.repeat||r.choiceGroup||!['name','location','kind','quantity'].every(k=>r[k]===i[k])||JSON.stringify(r.requires)!==JSON.stringify(i.requires))return null;
 const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l.giftIds?.includes(id));
 if(links.length!==s.members.length||!s.members.every(([sec,key,script,kind])=>links.filter(([k,l])=>k===sec+':'+key&&l.kind===kind&&l.script===script&&l.name===s.label&&l.source===s.linkSource&&JSON.stringify(l.giftIds)===JSON.stringify(s.giftIds)&&!l.npcId&&!l.trainerId&&!l.shopName&&!l.tradeId).length===1))return null;
 return wikiGiftVariantSpec(s,variantRef);
}
// Source-listed home reward roles use the two reviewed house alternatives.
// Only the explicitly named Mother may select the original gift actor;
// an unspecified giver merely opens the player-selected source house map.
function wikiGiftNpcVariantDescriptor(ref,goal){
 if(goal?.[1]!=='npcs')return null;
 const s=wikiGiftNpcVariantRefs[ref.routeId+'|'+goal[2]];
 if(!s)return null;
 const n=s.npc,rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];
 if(rows.length!==1||r.derived||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!['name','location','kind','role','source'].every(k=>r[k]===n[k])||JSON.stringify(r.itemIds)!==JSON.stringify(n.itemIds))return null;
 const gift=wikiGiftVariantDescriptor(ref,[ref.routeId,'items',s.giftId]);
 if(!gift||!n.itemIds.includes(s.giftId)||!n.itemIds.every(id=>(ref.gifts||[]).filter(g=>g.id===id&&!g.identityUnknown&&!g.stageUnresolved&&!g.reportedUnavailable&&!g.availabilityDisputed).length===1))return null;
 return wikiGiftNpcVariantSpec(s,gift);
}
function wikiReviewedTrainerSceneDescriptor(ref,goal){
 if(!goal)return null;
 const s=wikiReviewedTrainerSceneTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const t=s.trainer,rows=(ref.trainers||[]).filter(x=>x.id===t.id),r=rows[0];
 if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||r.repeat||!['name','floor','source','rematchListed','note'].every(k=>(r[k]??null)===t[k])||[...(ref.collectibles||[]),...(ref.gifts||[]),...(ref.rewards||[]),...(ref.npcs||[])].some(x=>x.id===t.id))return null;
 const links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l.trainerId===t.id);
 if(links.length!==s.marks.length||!s.marks.every(m=>links.filter(([k,l])=>k===m.address&&l.kind==='interaction'&&l.script===m.script&&l.name===m.name&&l.source===m.source&&(s.region==='Unova'?m.identity===null&&!l.reviewedTrainerIdentity&&l.id===t.id&&(!l.giftIds||Array.isArray(l.giftIds)&&!l.giftIds.length):JSON.stringify(l.reviewedTrainerIdentity)===JSON.stringify(m.identity)&&reviewedTrainerIdentityMatch(ref.trainers,t.id,l.reviewedTrainerIdentity)&&Array.isArray(l.giftIds)&&!l.giftIds.length)&&!l.npcId&&!l.tradeId&&!l.shopName&&!l.trainerSignature&&!l.trainerPhaseId&&!l.sharedGuideTarget&&!l.trainerSequenceId).length===1))return null;
 return wikiRoomSpec(s,'wikiReviewedTrainerSceneOnly');
}
function wikiSourceItemRoomDescriptor(ref,goal){
 if(!goal)return null;
 const s=wikiSourceItemRoomTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const i=s.item,rows=((i.kind==='gift'?ref.gifts:i.kind==='reward'?ref.rewards:ref.collectibles)||[]).filter(x=>x.id===i.id),r=rows[0];
 if(rows.length!==1||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||(s.dynamicContext===true?(!s.contextOnly||!i.repeat||r.repeat!==i.repeat):!!r.repeat)||r.choiceGroup||!['name','kind','location','floor','quantity','requirementsUnknown','note','source'].every(k=>(r[k]??null)===i[k])||JSON.stringify(r.requires??null)!==JSON.stringify(i.requires)||[...(i.kind==='gift'?[]:ref.gifts||[]),...(i.kind==='reward'?[]:ref.rewards||[]),...(['gift','reward'].includes(i.kind)?ref.collectibles||[]:[]),...(ref.npcs||[]),...(ref.trainers||[])].some(x=>x.id===i.id))return null;
 return wikiRoomSpec(s,'wikiSourceItemRoomOnly');
}
function wikiSourceNpcRoomDescriptor(ref,goal){
 if(!goal)return null;
 const s=wikiSourceNpcRoomTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const n=s.npc,rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];
 if(rows.length!==1||r.derived||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!['name','kind','location','role','source','battleStage'].every(k=>(r[k]??null)===n[k])||JSON.stringify(r.itemIds??null)!==JSON.stringify(n.itemIds)||[...(ref.gifts||[]),...(ref.rewards||[]),...(ref.collectibles||[]),...(ref.trainers||[])].some(x=>x.id===n.id))return null;
 return wikiRoomSpec(s,'wikiSourceNpcRoomOnly');
}
// A source-listed trainer inside a specific building can open the
// independently reviewed original entry room, not a guessed battle tile.
function wikiSourceTrainerRoomTarget(routeId,kind,id){
 return kind==='trainers'&&wikiSourceTrainerRooms.find(s=>s.routeId===routeId&&s.trainers.some(t=>t.id===id));
}
function wikiSourceTrainerRoomDescriptor(ref,goal){
 if(!goal)return null;
 const s=wikiSourceTrainerRoomTarget(ref.routeId,goal[1],goal[2]);
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const t=s.trainers.find(t=>t.id===goal[2]),rows=(ref.trainers||[]).filter(x=>x.id===t.id),r=rows[0];
 if(rows.length!==1||r.derived||r.identityUnknown||r.reportedUnavailable||r.availabilityDisputed||r.repeat||!['name','floor','location','note','source','stageUnresolved','rematchListed'].every(k=>(r[k]??null)===t[k])||Object.hasOwn(t,'notes')&&(r.notes??null)!==t.notes||[...(ref.gifts||[]),...(ref.rewards||[]),...(ref.collectibles||[]),...(ref.npcs||[])].some(x=>x.id===t.id))return null;
 return wikiRoomSpec(s,'wikiSourceTrainerRoomOnly');
}
// A same-scene source group can open its independently named original
// area without selecting an arbitrary member. Keep strict original group
// membership and NPC identity; never turn it into an individual map pin.
function wikiSharedNpcSceneDescriptor(ref,goal,s){
 if(!s||ref.region!==s.region||ref.area!==s.area||ref.requestedArea!==undefined&&ref.requestedArea!==s.area||(ref.source?.revision||ref.source?.url)!==s.source)return null;
 const n=s.npc,rows=(ref.npcs||[]).filter(x=>x.id===n.id),r=rows[0];
 if(rows.length!==1||r.derived||r.identityUnknown||r.stageUnresolved||r.reportedUnavailable||r.availabilityDisputed||!['name','kind','location','role','source','battleStage'].every(k=>(r[k]??null)===n[k])||JSON.stringify(r.itemIds??null)!==JSON.stringify(n.itemIds))return null;
 const d=guideObjectiveDescriptor(ref,JSON.stringify(goal)),links=Object.entries(ref.mapInteractionLinks||{}).filter(([,l])=>l?.npcId===n.id);
 if(d?.kind!=='npcs'||d.id!==n.id||d.section!==s.section||d.regionalScene!==s.regionalScene||d.key!==null||d.script!==null||d.variantMembers||d.sharedGuideTarget||!Array.isArray(d.sharedMembers)||d.sharedMembers.length!==s.members.length||links.length!==s.members.length)return null;
 if(!s.members.every(m=>d.sharedMembers.filter(h=>h.section===s.section&&h.key===m.key&&h.script===m.script&&h.id===n.id&&h.expected==='interaction'&&!h.sharedGuideTarget).length===1&&links.filter(([k,l])=>k===m.address&&l.kind==='interaction'&&l.name===n.name&&l.source===m.source&&l.script===m.script&&Array.isArray(l.giftIds)&&!l.giftIds.length&&!l.trainerId&&!l.tradeId&&!l.shopName&&!l.sharedGuideTarget&&!l.trainerPhaseId&&!l.trainerSequenceId).length===1))return null;
 return wikiRoomSpec(s,'wikiSharedNpcSceneOnly');
}
function wikiMapDescriptor(ref,raw,region,area){
 if(!wikiMapRecord(ref,raw,region,area))return null;
 const parsed=parseGuideObjective(raw),shared=parsed?.[1]==='npcs'?wikiSharedNpcSceneRooms.filter(s=>s.routeId===ref.routeId&&s.npc.id===parsed[2]):[];
 if(shared.length)return shared.length===1?wikiSharedNpcSceneDescriptor(ref,parsed,shared[0]):null;
 const roomRef=shoppingMallWikiAlias(ref,parsed,region,area)?{...ref,requestedArea:ref.area}:ref,d=guideObjectiveDescriptor(ref,raw)||wikiOriginalTrainerDescriptor(ref,parsed)||wikiRewardRoomDescriptor(ref,parsed)||wikiNpcSceneRoomDescriptor(ref,parsed)||wikiUnovaScriptDescriptor(ref,parsed)||wikiGroupedGiftRoomDescriptor(ref,parsed)||wikiPairedNpcRoomDescriptor(ref,parsed)||wikiGiftVariantDescriptor(ref,parsed)||wikiGiftNpcVariantDescriptor(ref,parsed)||wikiReviewedTrainerSceneDescriptor(ref,parsed)||wikiSourceItemRoomDescriptor(ref,parsed)||wikiSourceNpcRoomDescriptor(ref,parsed)||wikiSourceTrainerRoomDescriptor(roomRef,parsed);
 return d&&!(parsed[1]==='npcs'&&(d.sharedMembers||d.sharedGuideTarget))?d:null;
}
 return Object.freeze({wikiMapDescriptor});
}
const api=Object.freeze({createWikiMapResolver});
if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapWikiResolver=api;
})(typeof globalThis==='object'?globalThis:this);
