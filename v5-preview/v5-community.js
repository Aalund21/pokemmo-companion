/* Unofficial community competition prototype. Local candidates only; no publishing or trusted verification in browser. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Community=a})(globalThis,function(){
'use strict';
const catalog=Object.freeze({
 profit:{label:'Net market profit',metric:'money',period:'month',aggregate:'sum',private:true},
 sales:{label:'Market sales',metric:'money',period:'week',aggregate:'sum',private:true},
 spending:{label:'Completed in-game market purchases',metric:'money',period:'month',aggregate:'sum',private:true},
 shiny:{label:'Shiny catches',metric:'count',period:'week',aggregate:'sum'},
 target:{label:'Target species — first catch',metric:'first',period:'week',aggregate:'first',target:true},
 'target-best':{label:'Target species — best catch',metric:'iv',period:'week',aggregate:'best',target:true},
 'alpha-discovery':{label:'Confirmed original Alpha discoveries',metric:'count',period:'week',aggregate:'sum'},
 'alpha-catch':{label:'Alpha catches',metric:'count',period:'week',aggregate:'sum'},
 'alpha-best':{label:'Best Alpha catch',metric:'iv',period:'week',aggregate:'best'},
 breeding:{label:'Breeding from scratch — IV total',metric:'iv',period:'month',aggregate:'best',target:true},
 encounters:{label:'Reviewed encounter counts',metric:'count',period:'week',aggregate:'sum'},
 rematches:{label:'Completed gym rematches',metric:'count',period:'month',aggregate:'sum'},
 farming:{label:'Harvested berries',metric:'count',period:'week',aggregate:'sum'},
 dex:{label:'Qualifying species collected',metric:'count',period:'season',aggregate:'sum'},
 playthrough:{label:'Ranked story challenge',metric:'elapsed',period:'all',aggregate:'first'},
 corrections:{label:'Accepted reference contributions',metric:'count',period:'month',aggregate:'sum'}
});
const divisions={solo:[1,1],duo:[2,2],squad:[3,5],team:[10,10],large:[25,30]};
const token=x=>typeof x==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(x);
const label=(s,n=200)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(s);
const integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function at(v){if(!integer(v,1,8640000000000000))throw Error('Invalid timestamp');return v}
function windowFor(period,now){
 at(now);const d=new Date(now),y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
 if(period==='all')return {start:1,end:null};
 if(period==='week'){const start=Date.UTC(y,m,day-((d.getUTCDay()+6)%7));return {start,end:start+604800000}}
 if(period==='month')return {start:Date.UTC(y,m,1),end:Date.UTC(y,m+1,1)};
 if(period==='season'){const q=Math.floor(m/3)*3;return {start:Date.UTC(y,q,1),end:Date.UTC(y,q+3,1)}}
 throw Error('Unsupported competition period');
}
function event(input){
 const c=catalog[input.kind],size=divisions[input.division];
 if(!c||!size||!token(input.id)||!integer(input.version,1,1000000)||!['week','month','season','all'].includes(input.period)||!integer(input.start,1)||input.end!==null&&(!integer(input.end,1)||input.end<=input.start)||((input.period==='all')!==(input.end===null)))throw Error('Invalid versioned competition');
 if(c.target&&!integer(input.speciesId,1,649))throw Error('Select a reviewed eligible species before opening event');
 if(input.nature!=null&&(!label(input.nature,30)||c.metric!=='iv'))throw Error('Invalid nature requirement');
 if(input.kind==='playthrough'&&(!label(input.rulesKey,2000)||input.division!=='solo'))throw Error('Ranked playthrough needs exact solo ruleset');
 return {id:input.id,version:input.version,kind:input.kind,division:input.division,period:input.period,start:input.start,end:input.end,speciesId:c.target?input.speciesId:null,nature:input.nature??null,rulesKey:input.kind==='playthrough'?input.rulesKey:null};
}

// A future event organizer supplies a precommitted seed and reviewed eligible pool.
// This deterministic draw is reproducible, not a cryptographic lottery or proof of eligibility.
function drawTarget(pool,seed){
 if(!integer(seed,0,0xffffffff)||!Array.isArray(pool))throw Error('Choose a committed seed and reviewed target pool');
 const ids=[...new Set(pool.filter(x=>x.confirmed===true&&x.eligible===true&&integer(x.speciesId,1,649)&&label(x.source,240)).map(x=>x.speciesId))].sort((a,b)=>a-b);
 if(!ids.length)throw Error('No reviewed eligible target');
 let h=seed>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return {speciesId:ids[(h>>>0)%ids.length],seed,pool:ids};
}

function registration(e,input,existing=[],now=Date.now()){
 e=event(e);at(now);
 if(!token(input.entryId)||!Array.isArray(input.members)||!label(input.alias,40)||input.consent!==true)throw Error('Explicit opt-in and roster required');
 const [min,max]=divisions[e.division],members=input.members;
 // Exact roster size is its own comparison cohort even within 3–5 or 25–30 division.
 if(members.length<min||members.length>max||members.some(x=>!token(x))||new Set(members).size!==members.length||e.end!==null&&now>=e.end)throw Error('Invalid roster or closed event');
 if(existing.some(x=>x.eventId===e.id&&x.version===e.version&&(x.entryId===input.entryId||x.members.some(m=>members.includes(m)))))throw Error('Participant already registered');
 return {entryId:input.entryId,eventId:e.id,version:e.version,alias:input.alias.trim(),members:[...members].sort(),joinedAt:now,status:'local-pending'};
}
function scoreValue(e,input){
 const c=catalog[e.kind];
 if(c.target&&input.speciesId!==e.speciesId)throw Error('Wrong target species');
 if(c.metric==='iv'){
 if(!Array.isArray(input.ivs)||input.ivs.length!==6||!input.ivs.every(x=>integer(x,0,31))||e.nature!==null&&input.nature!==e.nature)throw Error('Exact six IVs and eligible nature required');
 return input.ivs.reduce((a,b)=>a+b,0);
 }
 if(c.metric==='first')return 1;
 if(c.metric==='elapsed'){if(!integer(input.elapsedMs,1))throw Error('Invalid elapsed time');return input.elapsedMs}
 if(c.metric==='money'){if(!integer(input.amount,e.kind==='profit'?-1e12:1,1e12))throw Error('Invalid completed in-game amount');return input.amount}
 if(!integer(input.count,1,1e9))throw Error('Invalid count');
 // Distinct catch, discovery, accepted correction and species evidence are one event each.
 if(['shiny','alpha-discovery','alpha-catch','dex','corrections','rematches'].includes(e.kind)&&input.count!==1)throw Error('One distinct verified event per candidate');
 return input.count;
}
function candidate(e,entry,input,existing=[],now=Date.now()){
 e=event(e);at(now);at(input.achievedAt);
 if(entry.eventId!==e.id||entry.version!==e.version||!entry.members.includes(input.member)||!token(input.id)||!token(input.evidenceKey)||input.confirmed!==true||input.achievedAt<Math.max(e.start,entry.joinedAt)||input.achievedAt>now||e.end!==null&&input.achievedAt>=e.end)throw Error('Candidate must be in the registered event window');
 if(catalog[e.kind].private&&input.scoreConsent!==true)throw Error('Market-score consent must be separate');
 if(e.kind==='breeding'&&input.fromScratch!==true)throw Error('Starting parents and complete breeding chain require review');
 if(e.kind==='alpha-discovery'&&!token(input.spawnKey))throw Error('Unique spawn identity required');
 if(existing.some(x=>x.eventId===e.id&&x.version===e.version&&(x.id===input.id||x.evidenceKey===input.evidenceKey)))throw Error('Duplicate candidate or evidence');
 const value=scoreValue(e,input);
 return {id:input.id,eventId:e.id,version:e.version,entryId:entry.entryId,member:input.member,rosterSize:entry.members.length,achievedAt:input.achievedAt,evidenceKey:input.evidenceKey,spawnKey:e.kind==='alpha-discovery'?input.spawnKey:null,speciesId:catalog[e.kind].target?e.speciesId:null,value,state:'pending',submittedAt:now};
}
// Pure ranking calculator for independently verified, server-supplied fixtures.
// Never promote local candidates or interpret a client flag as proof.
function rankVerified(e,entries,accepted,rosterSize){
 e=event(e);const c=catalog[e.kind],seen=new Set(),spawns=new Set(),groups=new Map();
 const validEntries=new Map(entries.filter(x=>x.eventId===e.id&&x.version===e.version&&x.members.length===rosterSize&&x.status==='verified').map(x=>[x.entryId,x]));
 const rows=accepted.filter(x=>x.eventId===e.id&&x.version===e.version&&x.state==='verified'&&validEntries.has(x.entryId)&&validEntries.get(x.entryId).members.includes(x.member)&&x.rosterSize===rosterSize&&integer(x.achievedAt,e.start,e.end===null?Number.MAX_SAFE_INTEGER:e.end-1)&&x.achievedAt>=validEntries.get(x.entryId).joinedAt&&token(x.evidenceKey)&&integer(x.value,c.metric==='money'&&e.kind==='profit'?-1e12:0,c.metric==='iv'?186:Number.MAX_SAFE_INTEGER)&&(!catalog[e.kind].target||x.speciesId===e.speciesId)).sort((a,b)=>a.achievedAt-b.achievedAt||a.id.localeCompare(b.id));
 for(const x of rows){
 if(seen.has(x.evidenceKey)||e.kind==='alpha-discovery'&&(!token(x.spawnKey)||spawns.has(x.spawnKey)))continue;
 seen.add(x.evidenceKey);if(x.spawnKey)spawns.add(x.spawnKey);
 const old=groups.get(x.entryId);
 if(!old)groups.set(x.entryId,{entryId:x.entryId,alias:validEntries.get(x.entryId).alias,score:x.value,at:x.achievedAt,count:1});
 else if(c.aggregate==='sum'){const score=old.score+x.value;if(!Number.isSafeInteger(score))throw Error('Score overflow');old.score=score;old.at=x.achievedAt;old.count++}
 else if(c.aggregate==='best'&&x.value>old.score){old.score=x.value;old.at=x.achievedAt;old.count++}
 else if(c.metric==='elapsed'&&x.value<old.score){old.score=x.value;old.at=x.achievedAt;old.count++}
 }
 return [...groups.values()].sort((a,b)=>(c.metric==='elapsed'?a.score-b.score:c.metric==='first'?0:b.score-a.score)||a.at-b.at||a.entryId.localeCompare(b.entryId)).map((x,i)=>({...x,rank:i+1}));
}
function rankedStart(input,history=[],now=Date.now()){
 at(now);
 if(!token(input.id)||!token(input.character)||!token(input.runId)||!label(input.rulesKey,2000)||input.freshConfirmed!==true||input.consent!==true)throw Error('Confirm fresh eligible character and locked rules');
 if(history.some(x=>x.character===input.character||x.id===input.id))throw Error('A new character is required for another ranked attempt');
 return {id:input.id,character:input.character,runId:input.runId,rulesKey:input.rulesKey,startedAt:now,state:'pending',reviews:[],finishedAt:null};
}
function rankedReview(run,input,now=Date.now()){
 at(now);
 if(!token(input.key)||!['unknown','compliant','breach'].includes(input.result)||!label(input.reason,240)||input.confirmed!==true||now<run.startedAt)throw Error('Review actual evidence');
 if(run.reviews.some(x=>x.key===input.key))throw Error('Duplicate review');
 const review={key:input.key,result:input.result,reason:input.reason.trim(),at:now};
 return {...run,state:run.state==='disqualified'||review.result==='breach'?'disqualified':'pending',reviews:[...run.reviews,review]};
}
function checkRules(run,currentRulesKey,now=Date.now()){
 if(run.rulesKey===currentRulesKey)return run;
 if(run.state==='disqualified')return run;
 return rankedReview(run,{key:'rules-changed',result:'breach',reason:'Locked ranked rules changed',confirmed:true},now);
}
function reportCandidate(input,history=[],now=Date.now()){
 at(now);
 if(!token(input.id)||!token(input.target)||!['map','trainer','item','encounter','story','market','bug','other'].includes(input.category)||!label(input.description,500)||input.confirmed!==true)throw Error('Describe a specific correction and confirm it is genuine');
 const norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const key=JSON.stringify([input.category,input.target,norm(input.description)]);
 if(history.some(x=>x.key===key||x.id===input.id))throw Error('Duplicate report');
 if(history.filter(x=>x.at>now-3600000).length>=5||history.filter(x=>x.at>now-86400000).length>=15)throw Error('Local report rate limit reached');
 if(history.length>=1000)throw Error('Local report queue limit reached');
 // No raw attachment or player identifier; server moderation required before acceptance.
 return {id:input.id,key,category:input.category,target:input.target,description:input.description.trim(),at:now,state:'local-draft'};
}

// Permanent individual career totals are distinct from event scores. The same
// independently verified action may appear in several seasons, but only once
// in the career ledger for that metric. Never sum published event rankings.
const careerKinds=['profit','sales','spending','shiny','alpha-discovery','alpha-catch','alpha-best','encounters','rematches','farming','dex','corrections'];
function periodsFor(kind){
 const c=catalog[kind];if(!c)throw Error('Unknown competition');
 return [...new Set([c.period,...(careerKinds.includes(kind)?['month','all']:[])])];
}
function careerTotals(records,account,{period='all',now=Date.now()}={}){
 const w=windowFor(period,now),eligible=records.filter(x=>x.account===account&&x.state==='verified'&&careerKinds.includes(x.kind)&&token(x.actionKey)&&integer(x.at,w.start,w.end===null?now:Math.min(now,w.end-1)));
 const groups=new Map();for(const x of eligible){const k=JSON.stringify([x.kind,x.actionKey]),a=groups.get(k)||[];a.push(x);groups.set(k,a)}
 const totals={},conflicts=[],seenSpecies=new Set(),seenSpawns=new Set();
 for(const a of [...groups.values()].sort((a,b)=>a[0].at-b[0].at||a[0].actionKey.localeCompare(b[0].actionKey))){
 const x=a[0],c=catalog[x.kind],min=x.kind==='profit'?-1e12:1,max=c.metric==='iv'?186:c.metric==='money'?1e12:1e9;
 if(!integer(x.value,c.metric==='iv'?0:min,max)||a.some(y=>y.value!==x.value||y.at!==x.at||y.speciesId!==x.speciesId||y.spawnKey!==x.spawnKey)){conflicts.push(x.actionKey);continue}
 if(['shiny','alpha-discovery','alpha-catch','dex','corrections','rematches'].includes(x.kind)&&x.value!==1){conflicts.push(x.actionKey);continue}
 if(x.kind==='dex'){if(!integer(x.speciesId,1,649)){conflicts.push(x.actionKey);continue}if(seenSpecies.has(x.speciesId))continue;seenSpecies.add(x.speciesId)}
 if(x.kind==='alpha-discovery'){if(!token(x.spawnKey)){conflicts.push(x.actionKey);continue}if(seenSpawns.has(x.spawnKey))continue;seenSpawns.add(x.spawnKey)}
 const t=totals[x.kind]??{value:0,actions:0,firstAt:x.at,lastAt:x.at};
 const value=c.aggregate==='best'?Math.max(t.value,x.value):t.value+x.value;if(!Number.isSafeInteger(value))throw Error('Career total overflow');
 totals[x.kind]={value,actions:t.actions+1,firstAt:t.firstAt,lastAt:x.at};
 }
 return {totals,conflicts,window:w};
}
// Private snapshots contain only explicitly selected display attributes; no
// game object IDs, export contents, owner name, nickname or account identity.
const natures=['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
function showcaseCard(input,names,now=Date.now()){
 at(now);const id=Number(input.speciesId);
 if(!token(input.id)||!integer(id,1,649)||typeof names[id-1]!=='string'||input.confirmed!==true||!['normal','shiny','unknown'].includes(input.variant)||!['caught','bred','gift','trade','unknown'].includes(input.origin)||!['yes','no','unknown'].includes(input.alpha)||input.nature&& !natures.includes(input.nature))throw Error('Review exact showcase Pokémon and selected attributes');
 const ivs=input.ivs==null?null:input.ivs;
 if(ivs!==null&&(!Array.isArray(ivs)||ivs.length!==6||!ivs.every(v=>integer(v,0,31))))throw Error('Enter all six exact IVs or leave them private');
 if(input.caption&&!label(input.caption,160))throw Error('Invalid showcase caption');
 return {id:input.id,speciesId:id,name:names[id-1],variant:input.variant,origin:input.origin,alpha:input.alpha,nature:input.nature||null,ivs:ivs?ivs.slice():null,caption:input.caption?.trim()||'',featured:input.featured===true,visibility:'private',reviewedAt:now};
}
function saveShowcase(cards,card){
 if(!Array.isArray(cards)||!token(card?.id)||card.visibility!=='private')throw Error('Invalid private showcase card');
 if(cards.length>=24&&!cards.some(x=>x.id===card.id))throw Error('Showcase holds up to 24 Pokémon');
 return [...cards.filter(x=>x.id!==card.id),card];
}
function showcasePreview(cards,selected,{showIVs=false,showOrigin=false,showCaption=false}={}){
 if(!Array.isArray(selected)||selected.length>6||new Set(selected).size!==selected.length||selected.some(id=>!cards.some(c=>c.id===id)))throw Error('Choose up to six private showcase cards');
 return selected.map(id=>{const c=cards.find(x=>x.id===id);return {speciesId:c.speciesId,name:c.name,variant:c.variant,alpha:c.alpha,nature:c.nature,ivs:showIVs?c.ivs:null,origin:showOrigin?c.origin:null,caption:showCaption?c.caption:'',verification:'self-reviewed preview'}});
}
// Only observed saved history; never turn last-win timers or missing historical
// logs into an invented lifetime count.
function localGymTotals(history,events,kind,now=Date.now()){
 const seen=new Map(),add=(id,t)=>{if(kind(id)!=='gym'||!integer(t,1,now))return;seen.set(JSON.stringify([id,t]),t)};
 for(const r of history||[])if(r.endedAt&&r.endedAt<=now)for(const b of r.battles||[])if(b.kind==='gym')add(b.opponent,b.at);
 for(const x of events||[])if(x.kind==='victory'&&x.source==='reviewed-local-log')add(x.targetId,x.at);
 const w=windowFor('month',now),times=[...seen.values()];
 return {month:times.filter(t=>t>=w.start&&t<w.end).length,all:times.length,earliest:times.length?Math.min(...times):null};
}

return {catalog,divisions,careerKinds,periodsFor,careerTotals,natures,showcaseCard,saveShowcase,showcasePreview,localGymTotals,windowFor,event,drawTarget,registration,candidate,rankVerified,rankedStart,rankedReview,checkRules,reportCandidate};
});
