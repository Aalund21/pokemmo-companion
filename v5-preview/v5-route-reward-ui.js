'use strict';
/* Source-scoped NPC reward, service and trade views. Routes and checklists stay with the library; all click destinations are revalidated. */
const V5RouteRewardUI=function({A,rs,checks,prefs}){
function npcPrerequisitePanel(r,i){
 const rows=A.npcRewardPrerequisites(rs,r.id,i.id,checks()),groups=[...new Set(rows.map(x=>x.group).filter(Boolean))];
 const summary=groups.map(g=>{const list=rows.filter(x=>x.group===g);return '<p><b>'+esc(list.filter(x=>x.marked).length+' / '+list.length+' required items marked collected')+'</b><small>All listed items in this group are required; checklist status is not proof of possession or redemption.</small></p>'}).join('');
 return summary+rows.map(x=>'<div class="vrow"><div><b>'+esc('Prerequisite: '+x.name)+'</b><small>'+esc(x.region+' · '+x.area+' · '+x.reason)+'</small><small>'+esc(x.status)+'</small>'+L(x.source,'Source')+'</div><button type="button" data-npc-prerequisite="'+esc(JSON.stringify([r.id,i.id,x.key]))+'">Open prerequisite</button>'+npcRouteButton(r,i,x.key)+'</div>').join('');
}
function npcRewardUsePanel(r,i){
 const rows=A.npcRewardUses(rs,r.id,i.id,checks());
 if(!rows.length)return '';
 return '<p><small>Source-listed reward leads; collection is not proof of possession, delivery or access.</small></p>'+rows.map(x=>'<div class="vrow"><div><b>'+esc('Related reward: '+x.name)+'</b><small>'+esc(x.region+' · '+x.area+' · '+x.reason)+'</small><small>'+esc(x.status)+'</small>'+L(x.source,'Source')+'</div><button type="button" data-npc-reward-use="'+esc(JSON.stringify([r.id,i.id,x.key]))+'">Open reward</button>'+npcRouteButton(r,i,x.key)+'</div>').join('');
}
function npcRouteButton(r,i,target){
 return '<button type="button" data-npc-reward-route="'+esc(JSON.stringify([r.id,i.id,target]))+'">Plan travel</button>';
}
function pokemonRewardRequestPanel(r,i){
 return A.pokemonRewardRequests(rs,r.id,i.id).map(q=>'<div><b>Pokémon request</b><p>'+esc(q.condition)+'</p><small>Verify actual eligibility in game; seeing or catching a species does not prove that the requested individual qualifies.</small> '+L(q.source,'Source')+q.species.map(name=>'<p><button type="button" data-pokemon-reward-species="'+esc(JSON.stringify([r.id,i.id,name]))+'">Find '+esc(name)+' in Pokédex</button></p>').join('')+'</div>').join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pokemon-reward-species]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.pokemonRewardSpecies)}catch{return}
 if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;
 if(A.pokemonRewardRequests(rs,v[0],v[1]).some(q=>q.species.includes(v[2])))window.v5OpenRequestedSpecies?.(v[2]);
});
function collectibleMilestonePanel(r,i){
 const rows=A.collectibleMilestoneRequirements(rs,r.id,i.id,regionData,p().checks||{});
 return rows.map(q=>q.kind==='gym'
 ?'<div><b>Gym progression requirement</b><p>'+esc(q.marked+' / '+q.milestones.length+' required gym milestones marked complete')+'</p>'+q.milestones.map(m=>'<small>'+esc(m.label+' · '+(m.marked?'Marked complete':'Not marked complete'))+'</small><br>').join('')+'<small>'+esc(q.note)+' Checklist status is not proof of reward eligibility.</small> '+L(q.source,'Source')+'<p><button type="button" data-reward-gym-region="'+esc(q.region)+'">Open regional gym checklist</button></p></div>'
 :'<div><b>Pokédex requirement</b><p>'+esc(q.minimum===null?'Pokédex completion':q.minimum+' '+(q.metric==='unspecified'?'entries (seen or owned unspecified)':q.metric==='owned'?'owned species':'seen species'))+'</p><small>'+esc(q.scope)+' Verify the in-game Pokédex; local national or OT counts are not substituted.</small> '+L(q.source,'Source')+'</div>').join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-reward-gym-region]');if(!b||sub!=='Route library')return;
 const r=rs.find(x=>x.id===prefs().id);if(!r||r.region!==b.dataset.rewardGymRegion||!Object.hasOwn(regionData,r.region))return;
 region=r.region;go('Adventure','Regions');
});
function battleRewardPanel(r,i){
 const condition=A.sourceRewardCondition(r,i.id),label=condition?'<div><b>'+esc(condition.stage==='gym-story'?'Story gym reward':condition.stage==='story'?'Story reward condition':condition.count+(condition.consecutive?' consecutive':'')+' listed battle wins')+'</b><p>'+esc(condition.note)+'</p>'+L(condition.source,'Source')+'</div>':'';
 return label+A.battleRewardPrerequisites(r,i.id,checks()).map(q=>'<div><b>Battle prerequisites</b><p>'+esc(q.marked+' / '+q.trainers.length+' listed fights marked defeated; not proof of reward eligibility.')+'</p><small>'+esc(q.note)+'</small>'+q.trainers.map(t=>'<div class="vrow"><div><b>'+esc(t.name)+'</b><small>'+esc([t.floor,t.marked?'Marked defeated':'Not marked defeated'].filter(Boolean).join(' · '))+'</small></div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'items',i.id,t.key]))+'">Open trainer</button></div>').join('')+L(q.source,'Source')+'</div>').join('');
}
function npcTradePanel(r,ownedPanel=()=> ''){
 const rows=A.npcTradeReferences(rs,r.id);if(!rows.length)return '';
 const species=(q,side)=>q[side]?esc(q[side])+' <button type="button" data-npc-trade-species="'+esc(JSON.stringify([r.id,q.id,side,q[side]]))+'">Find '+esc(q[side])+'</button>':'Unresolved';
 return details('NPC trade references ('+rows.length+')','<p>Voluntary exchanges; no automatic trade, item claim or completion. Verify current terms before giving away any Pokémon.</p>'+rows.map(q=>'<div class="vrow"><div><b>'+esc(q.status==='conflict'?'Conflicting source records':q.status==='incomplete'?'Incomplete trade reference':'Source-listed trade')+'</b><p>Offer: '+species(q,'input')+(q.gender?' · '+esc(q.gender)+' required':'')+'</p><p>Receive: '+species(q,'output')+'</p>'+(q.held?'<small>Reported held item: '+esc(q.held)+'</small>':'')+'<p>'+esc(q.location)+'</p>'+L(q.source,'Source')+ownedPanel(r,q)+'</div></div>').join(''),'v5-npc-trades-'+r.id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-npc-trade-species]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.npcTradeSpecies)}catch{return}
 if(!Array.isArray(v)||v.length!==4||!v.every(x=>typeof x==='string')||v[0]!==prefs().id||!['input','output'].includes(v[2]))return;
 const q=A.npcTradeReferences(rs,v[0]).find(x=>x.id===v[1]);if(q&&q[v[2]]===v[3])window.v5OpenRequestedSpecies?.(v[3]);
});
function ownedTradeCandidatePanel(r,q){
 const projects=V().drafts.savedBreedingPlansV5||[],data=v5Data('owned'),x=A.npcTradeCandidates(rs,r.id,q.id,data?.records,{consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned]});
 let body='<p>'+esc(x.notice)+'</p>';
 if(x.status==='manual-review'||x.status==='no-trade')return '';
 if(x.status==='no-snapshot')return body+v5ReadNotice('owned Pokémon');
 if(x.status!=='compared')return body+'<p>Snapshot unavailable or invalid.</p>';
 body+='<p>Snapshot: '+esc(v5Loaded.owned?.importedAt?timeText(v5Loaded.owned.importedAt):'Import time unknown')+'</p><p>'+esc(x.rows.length+' possible offers · '+x.rows.filter(p=>p.protected).length+' protected or reserved · '+x.excluded+' excluded records')+'</p>';
 body+=x.rows.slice(0,20).map(p=>'<div class="vrow"><div><b>'+esc(p.name+' · Lv '+(p.level??'?'))+'</b><small>'+esc([p.location,p.gender].join(' · '))+'</small>'+p.reasons.map(y=>'<p>'+esc(y)+'</p>').join('')+'</div></div>').join('');
 if(!x.rows.length)body+='<p>No matching records in this snapshot; check your current character in game.</p>';
 if(x.rows.length>20)body+='<small>First 20 candidates shown.</small>';
 return details('Compare your imported Pokémon',body,'v5-npc-trade-owned-'+r.id+'-'+q.id);
}
function nonbattleNPCPanel(r){
 const rows=A.npcInteractionCards(r,checks()),services=A.npcServiceNotes(r);
 const servicePanel=services.length?details('Source-listed services ('+services.length+')','<p>Reference only; verify current availability. These do not create collectible or completion objectives.</p>'+services.map(n=>'<div class="vrow"><div><b>'+esc(n.name)+'</b><small>'+esc(n.location)+'</small><p>'+esc(n.detail)+'</p>'+L(n.source,'Source')+'</div></div>').join(''),'v5-npc-service-notes-'+r.id):'';
 if(!rows.length)return npcTradePanel(r,ownedTradeCandidatePanel)+servicePanel;
 return npcTradePanel(r,ownedTradeCandidatePanel)+servicePanel+details('NPC interactions and services ('+rows.length+')','<p>Source-listed dialogue, services, gifts and story actions. Item-derived leads are not verified individual NPC identities. No automatic story unlock, interaction completion or map pin. Item status uses your existing collectible checklist.</p>'+rows.map(n=>'<div class="vrow"><div><b>'+esc(n.name)+'</b><small>'+esc([n.kind,n.location].filter(Boolean).join(' · '))+'</small><p>'+esc(n.role)+'</p><small>'+esc(n.verification)+'</small>'+(n.source?L(n.source,'Source'):'')+n.linked.map(i=>'<div class="vrow"><div><b>'+esc(i.name)+'</b><small>'+esc([i.floor,i.location,i.status,'Field access: '+i.fieldRequirements,i.note,i.repeat?'Repeat: '+i.repeat+' (timing not established here)':''].filter(Boolean).join(' · '))+'</small></div><button type="button" data-npc-linked-item="'+esc(JSON.stringify([n.id,i.id]))+'">Open collectible</button></div>'+npcPrerequisitePanel(r,i)+battleRewardPanel(r,i)+collectibleMilestonePanel(r,i)+pokemonRewardRequestPanel(r,i)).join('')+(n.unresolved.length?'<small>Unresolved linked item references: '+esc(n.unresolved.join(', '))+'</small>':'')+'</div></div>').join(''),'v5-nonbattle-npcs-'+r.id);
}
document.addEventListener('click',e=>{
 const use=e.target.closest('[data-npc-reward-use]');if(use&&sub==='Route library'){let v;try{v=JSON.parse(use.dataset.npcRewardUse)}catch{return}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;const hit=A.npcRewardUses(rs,v[0],v[1],checks()).find(x=>x.key===v[2]);if(hit)window.v5OpenAreaCheckpoint(hit.key);return}
 const p=e.target.closest('[data-npc-prerequisite]');if(p&&sub==='Route library'){let v;try{v=JSON.parse(p.dataset.npcPrerequisite)}catch{return}if(!Array.isArray(v)||v.length!==3||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;const r=rs.find(x=>x.id===v[0]);if(!r)return;const hit=A.npcRewardPrerequisites(rs,v[0],v[1],checks()).find(x=>x.key===v[2]);if(hit)window.v5OpenAreaCheckpoint(hit.key);return}
 const b=e.target.closest('[data-npc-linked-item]');if(!b||sub!=='Route library')return;
 const r=rs.find(x=>x.id===prefs().id);if(!r)return;
 let v;try{v=JSON.parse(b.dataset.npcLinkedItem)}catch{return}
 if(!Array.isArray(v)||v.length!==2||!v.every(x=>typeof x==='string'))return;
 const n=A.npcInteractionCards(r,checks()).find(x=>x.id===v[0]),i=n?.linked.find(x=>x.id===v[1]);
 if(i)window.v5OpenAreaCheckpoint(i.key);
});
function trainerRewardPanel(r,t){
 const rows=A.trainerRewardReferences(r,t.id,checks()),leads=A.trainerRematchRewardLeads(r,t.id);if(!rows.length&&!leads.length)return '';
 return (rows.length?'<h3>Related battle rewards</h3>'+rows.map(q=>'<div class="vrow"><div><b>'+esc(q.name)+'</b><small>'+esc(q.marked+' / '+q.trainers.length+' listed fights marked defeated. '+q.note)+'</small>'+L(q.source,'Source')+'</div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'trainers',t.id,q.key]))+'">Open reward</button></div>').join(''):'')+(leads.length?'<h3>Unverified rematch reward leads</h3>'+leads.map(q=>'<div class="vrow"><div><b>'+esc(q.name)+'</b><small>'+esc(q.note)+'</small>'+L(q.source,'Source')+'</div><button type="button" data-battle-reward-link="'+esc(JSON.stringify([r.id,'rematch-lead',t.id,q.key]))+'">Open reward reference</button></div>').join(''):'');
}
function registerBattleRewardLinks(){
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-battle-reward-link]');if(!b||sub!=='Route library')return;
 let v;try{v=JSON.parse(b.dataset.battleRewardLink)}catch{return}
 if(!Array.isArray(v)||v.length!==4||!v.every(x=>typeof x==='string')||v[0]!==prefs().id)return;
 const matches=rs.filter(r=>r.id===v[0]);if(matches.length!==1)return;const r=matches[0];
 const target=v[1]==='items'?A.battleRewardPrerequisites(r,v[2],checks()).some(q=>q.trainers.some(t=>t.key===v[3])):v[1]==='trainers'?A.trainerRewardReferences(r,v[2],checks()).some(q=>q.key===v[3]):v[1]==='rematch-lead'&&A.trainerRematchRewardLeads(r,v[2]).some(q=>q.key===v[3]);
 if(target)window.v5OpenAreaCheckpoint(v[3]);
});
}
function ownedRequestCandidatePanel(r,i){
 if(!A.pokemonRewardRequests(rs,r.id,i.id).length)return '';
 const projects=V().drafts.savedBreedingPlansV5||[],data=v5Data('owned'),q=A.pokemonRequestCandidates(rs,r.id,i.id,data?.records,v5Data('species')||[],{consumedIds:[...V5Optimizer.consumedParents(projects).owned],reservedIds:[...V5Optimizer.reservationIndex(projects).owned]});
 let body='<p>'+esc(q.notice)+'</p>';
 if(q.status==='manual-review')return body;
 if(q.status==='no-snapshot')return body+v5ReadNotice('owned Pokémon');
 if(q.status!=='compared')return body+'<p>Snapshot unavailable or invalid.</p>';
 body+='<p>Snapshot: '+esc(v5Loaded.owned?.importedAt?timeText(v5Loaded.owned.importedAt):'Import time unknown')+'</p><p>'+esc(q.matched+' attribute matches · '+q.review+' review candidates · '+q.excluded+' excluded records')+'</p>';
 if(q.group)body+='<p>'+esc('Male Combee: '+(q.group.male?'recorded':'not found')+' · Female Combee: '+(q.group.female?'recorded':'not found')+'; verify both individuals in game.')+'</p>';
 body+=q.rows.slice(0,20).map(x=>'<div class="vrow"><div><b>'+esc(x.name+' · Lv '+(x.level??'?'))+'</b><small>'+esc([x.location,x.gender,x.evTotal!=null?'EV total '+x.evTotal:'',x.status==='attribute-match'?'Snapshot attribute match':'Manual review'].filter(Boolean).join(' · '))+'</small>'+x.reasons.map(y=>'<p>'+esc(y)+'</p>').join('')+'</div></div>').join('');
 if(!q.rows.length)body+='<p>No matching records found in this snapshot; this is not proof you lack a qualifying Pokémon.</p>';
 if(q.rows.length>20)body+='<small>First 20 candidates shown.</small>';
 return details('Compare your imported Pokémon',body,'v5-npc-request-owned-'+r.id+'-'+i.id);
}
return {npcRouteButton,npcPrerequisitePanel,npcRewardUsePanel,pokemonRewardRequestPanel,collectibleMilestonePanel,battleRewardPanel,npcTradePanel,ownedTradeCandidatePanel,nonbattleNPCPanel,trainerRewardPanel,ownedRequestCandidatePanel,registerBattleRewardLinks};
};
