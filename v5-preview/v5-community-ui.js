(function(){
'use strict';
const C=V5Community;
const data=()=>V().drafts.communityV5??={ranked:null,reports:[],characterKey:null};
const fC=(k,body,l)=>'<form data-community="'+k+'">'+body+'<button type="submit">'+esc(l)+'</button></form>';
const ck=(n,l)=>'<label class="check"><input type="checkbox" name="'+n+'" required>'+esc(l)+'</label>';
const rulesKey=run=>JSON.stringify(V5Challenge.rules(run.rules));
const activeRun=()=>V().drafts.challengeV5?.run;
const nowText=t=>t===null?'All-time':new Date(t).toISOString().slice(0,10)+' UTC';
const labels={week:'Weekly',month:'Monthly',season:'Quarterly season',all:'All-time'};
function auditRules(){
 const d=data(),a=d.ranked,r=activeRun();
 if(!a||a.state==='disqualified')return;
 if(!r||r.id!==a.runId){d.ranked=C.rankedReview(a,{key:'run-changed',result:'breach',reason:'Registered local run replaced',confirmed:true});save();return}
 const next=C.checkRules(a,rulesKey(r));
 if(next!==a){d.ranked=next;save()}
}
window.v5CommunityRulesChanged=auditRules;
function panel(){
 auditRules();const d=data(),a=d.ranked,r=activeRun(),now=Date.now();
 let h=section('Community competitions','Unofficial companion competitions. No official PokeMMO affiliation, live scores, publishing, wagering or rewards. This preview is private to your selected character.')+
 card('Competition directory','<p>Suggested UTC periods. Separate exact roster-size cohorts; solo, duo, squads of 3–5, teams of 10, large teams of 25–30. No active public events yet.</p>'+Object.entries(C.catalog).map(([k,c])=>{const w=C.windowFor(c.period,now);return '<div class="vrow"><div><b>'+esc(c.label)+'</b><small>'+esc(labels[c.period]+(w.end===null?'':' · '+nowText(w.start)+' to '+nowText(w.end)+' (exclusive)')+(c.private?' · Separate opt-in required':'')+(c.target?' · Reviewed target species':'') )+'</small></div><span>Planned</span></div>'}).join(''))+
 card('Ranked playthrough eligibility',a?'<p><b>'+esc(a.state==='disqualified'?'Disqualified — new eligible character required':'Pending independent verification')+'</b></p><p>Local checks are not proof of a valid game character. Rules are locked; changing them disqualifies this ranked attempt. Practice play remains available.</p>'+a.reviews.slice(-20).map(x=>'<p>'+esc(x.result+' · '+x.reason+' · '+timeText(x.at))+'</p>').join('')+
 (a.state==='disqualified'?'':fC('review',grid(select('result','Reviewed evidence',[['unknown','Unresolved / missing evidence'],['compliant','Confirmed compliant'],['breach','Confirmed actual rule breach']],'unknown')+field('reason','Non-private evidence note','','text','required maxlength="240"'))+ck('confirmed','I have reviewed the actual evidence; an unknown action is not a confirmed breach'),'Record local eligibility review')):r?'<p>Active run: '+esc(r.name)+'</p><p>Ranked registration is a local prototype, not a public entry. A fresh in-game character must be verified separately. One local attempt per selected character; switching profiles does not establish a new game identity.</p>'+fC('rank',ck('freshConfirmed','This run began on a fresh eligible character with the selected rules')+ck('consent','I choose to register this local ranked attempt with immutable rules'),'Lock local ranked attempt'):'<p>Start a Playthrough run first.</p>'+btn('go','Playthrough','Adventure|Playthrough'))+
 card('Community market privacy','<p>Scores for completed in-game spending, sales and realized net profit are distinct. Private transaction records, raw log lines and player identities are never pooled or published in this preview. Any future market price contribution requires separate consent, verified policy and a minimal independently reviewed record. No real-money spending leaderboard.</p>')+
 card('Report an error — private draft queue','<p>Report a specific map, trainer, item, encounter, story, market or app bug. No private identifiers or raw logs. Reports are never automatically accepted or published. Local duplicate and rate checks are only a first line of defense; trusted server moderation is not yet connected.</p>'+fC('report',grid(select('category','Category',['map','trainer','item','encounter','story','market','bug','other'],'bug')+field('target','Reference ID or screen key','','text','required maxlength="100"')+field('description','Specific error and expected correction','','text','required maxlength="500"'))+ck('confirmed','I confirm this is a genuine report without private player information'),'Save private report draft')+
 d.reports.slice(-20).reverse().map(x=>'<div class="vrow"><div><b>'+esc(x.category+' · '+x.target)+'</b><small>'+esc(x.description)+'</small><small>Local draft · '+esc(timeText(x.at))+'</small></div></div>').join(''));
 return h;
}
if(!moduleTabs.World.includes('Community'))moduleTabs.World.push('Community');renderers.Community=panel;
document.addEventListener('submit',e=>{const k=e.target.dataset.community;if(!k)return;e.preventDefault();try{
 const f=formData(e.target),d=data(),r=activeRun(),now=Date.now();
 if(k==='rank'){
 if(!r||d.ranked)throw Error('New eligible character and run required');
 d.characterKey??=uid();d.ranked=C.rankedStart({id:uid(),character:d.characterKey,runId:r.id,rulesKey:rulesKey(r),freshConfirmed:f.freshConfirmed,consent:f.consent},[],now);
 }else if(k==='review'){
 if(!d.ranked||d.ranked.state==='disqualified')throw Error('Ranked attempt is not active');
 d.ranked=C.rankedReview(d.ranked,{key:uid(),result:f.result,reason:f.reason,confirmed:f.confirmed},now);
 }else if(k==='report'){d.reports=[...d.reports,C.reportCandidate({...f,id:uid()},d.reports,now)]}
 save();rerender();
 }catch(err){alert(err.message)}});
})();
