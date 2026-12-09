/* Unofficial community competition prototype. Local candidates only; no publishing or trusted verification in browser. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Community=a})(globalThis,function(){
'use strict';
const catalog=Object.freeze({
 profit:{label:'Net market profit',metric:'money',period:'week',aggregate:'sum',private:true},
 sales:{label:'Market sales',metric:'money',period:'week',aggregate:'sum',private:true},
 spending:{label:'Completed in-game market purchases',metric:'money',period:'week',aggregate:'sum',private:true},
 shiny:{label:'Shiny catches',metric:'count',period:'week',aggregate:'sum'},
 target:{label:'Target species — first catch',metric:'first',period:'week',aggregate:'first',target:true},
 'target-best':{label:'Target species — best catch',metric:'iv',period:'week',aggregate:'best',target:true},
 'alpha-discovery':{label:'Confirmed original Alpha discoveries',metric:'count',period:'week',aggregate:'sum'},
 'alpha-catch':{label:'Alpha catches',metric:'count',period:'week',aggregate:'sum'},
 'alpha-best':{label:'Best Alpha catch',metric:'iv',period:'week',aggregate:'best'},
 breeding:{label:'Breeding from scratch — IV total',metric:'iv',period:'week',aggregate:'best',target:true},
 encounters:{label:'Reviewed encounter counts',metric:'count',period:'week',aggregate:'sum'},
 rematches:{label:'Completed gym rematches',metric:'count',period:'week',aggregate:'sum'},
 farming:{label:'Harvested berries',metric:'count',period:'week',aggregate:'sum'},
 dex:{label:'Qualifying species collected',metric:'count',period:'month',aggregate:'sum'},
 playthrough:{label:'Ranked story challenge',metric:'elapsed',period:'all',aggregate:'first'},
 corrections:{label:'Accepted reference contributions',metric:'count',period:'week',aggregate:'sum'}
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
 if(!periodsFor(input.kind).includes(input.period))throw Error('Unsupported period for this competition');
 if(c.target&&!integer(input.speciesId,1,649))throw Error('Select a reviewed eligible species before opening event');
 if(input.nature!=null&&(!natures.includes(input.nature)||!c.target&&c.metric!=='iv'))throw Error('Invalid nature requirement');
 if(input.gender!=null&&(!c.target||!['male','female','genderless'].includes(input.gender)))throw Error('Invalid gender requirement');
 if(input.kind==='dex'&&input.eligibleIds!=null&&(!Array.isArray(input.eligibleIds)||!input.eligibleIds.length||input.eligibleIds.some(x=>!integer(x,1,649))))throw Error('Invalid reviewed collection pool');
 if(input.kind==='playthrough'&&(!label(input.rulesKey,2000)||input.division!=='solo'||!['Kanto','Johto','Hoenn','Sinnoh','Unova','all-five'].includes(input.scope??'all-five')))throw Error('Ranked playthrough needs exact solo ruleset');
 return {id:input.id,version:input.version,kind:input.kind,division:input.division,period:input.period,start:input.start,end:input.end,speciesId:c.target?input.speciesId:null,nature:input.nature??null,gender:input.gender??null,eligibleIds:input.kind==='dex'&&input.eligibleIds?[...new Set(input.eligibleIds)].sort((a,b)=>a-b):null,rulesKey:input.kind==='playthrough'?input.rulesKey:null,scope:input.kind==='playthrough'?(input.scope??'all-five'):null};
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
 if(e.gender!==null&&input.gender!==e.gender||e.nature!==null&&input.nature!==e.nature)throw Error('Target gender or nature does not match');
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
 if(e.kind==='dex'&&(!integer(input.speciesId,1,649)||input.ot!==true||input.origin!=='catch'||e.eligibleIds!==null&&!e.eligibleIds.includes(input.speciesId)))throw Error('A new original-trainer catch of an exact species is required');
 if(e.kind==='breeding'&&input.fromScratch!==true)throw Error('Starting parents and complete breeding chain require review');
 if(e.kind==='alpha-discovery'&&!token(input.spawnKey))throw Error('Unique spawn identity required');
 if(existing.some(x=>x.eventId===e.id&&x.version===e.version&&(x.id===input.id||x.evidenceKey===input.evidenceKey)))throw Error('Duplicate candidate or evidence');
 const value=scoreValue(e,input);
 return {id:input.id,eventId:e.id,version:e.version,entryId:entry.entryId,member:input.member,rosterSize:entry.members.length,achievedAt:input.achievedAt,evidenceKey:input.evidenceKey,spawnKey:e.kind==='alpha-discovery'?input.spawnKey:null,speciesId:e.kind==='dex'?input.speciesId:catalog[e.kind].target?e.speciesId:null,gender:input.gender??null,nature:input.nature??null,value,state:'pending',submittedAt:now};
}
// Pure ranking calculator for independently verified, server-supplied fixtures.
// Never promote local candidates or interpret a client flag as proof.
function rankVerified(e,entries,accepted,rosterSize){
 e=event(e);const c=catalog[e.kind],seen=new Set(),spawns=new Set(),speciesSeen=new Set(),groups=new Map();
 const validEntries=new Map(entries.filter(x=>x.eventId===e.id&&x.version===e.version&&x.members.length===rosterSize&&x.status==='verified').map(x=>[x.entryId,x]));
 const rows=accepted.filter(x=>x.eventId===e.id&&x.version===e.version&&x.state==='verified'&&validEntries.has(x.entryId)&&validEntries.get(x.entryId).members.includes(x.member)&&x.rosterSize===rosterSize&&integer(x.achievedAt,e.start,e.end===null?Number.MAX_SAFE_INTEGER:e.end-1)&&x.achievedAt>=validEntries.get(x.entryId).joinedAt&&token(x.evidenceKey)&&integer(x.value,c.metric==='money'&&e.kind==='profit'?-1e12:0,c.metric==='iv'?186:Number.MAX_SAFE_INTEGER)&&(!catalog[e.kind].target||x.speciesId===e.speciesId)&&(e.gender===null||x.gender===e.gender)&&(e.nature===null||x.nature===e.nature)).sort((a,b)=>a.achievedAt-b.achievedAt||a.id.localeCompare(b.id));
 for(const x of rows){
 if(e.kind==='dex'&&(!integer(x.speciesId,1,649)||e.eligibleIds!==null&&!e.eligibleIds.includes(x.speciesId)||x.value!==1||speciesSeen.has(JSON.stringify([x.entryId,x.speciesId]))))continue;
 if(seen.has(x.evidenceKey)||e.kind==='alpha-discovery'&&(!token(x.spawnKey)||spawns.has(x.spawnKey)))continue;
 seen.add(x.evidenceKey);if(e.kind==='dex')speciesSeen.add(JSON.stringify([x.entryId,x.speciesId]));if(x.spawnKey)spawns.add(x.spawnKey);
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
 const startedAt=input.startedAt==null?now:at(input.startedAt),scope=input.scope??'all-five';
 if(startedAt>now||!['Kanto','Johto','Hoenn','Sinnoh','Unova','all-five'].includes(scope))throw Error('Review actual run start and exact story scope');
 return {id:input.id,character:input.character,runId:input.runId,rulesKey:input.rulesKey,scope,registeredAt:now,startedAt,state:'pending',reviews:[],finishedAt:null};
}
function rankedReview(run,input,now=Date.now()){
 at(now);
 if(!token(input.key)||!['unknown','compliant','breach'].includes(input.result)||!label(input.reason,240)||input.confirmed!==true||now<run.startedAt)throw Error('Review actual evidence');
 if(run.reviews.some(x=>x.key===input.key))throw Error('Duplicate review');
 const review={key:input.key,result:input.result,reason:input.reason.trim(),at:now};
 return {...run,state:run.state==='disqualified'||review.result==='breach'?'disqualified':'pending',reviews:[...run.reviews,review]};
}
function checkRules(run,currentRulesKey,now=Date.now()){
 if(run.finishedAt||run.rulesKey===currentRulesKey)return run;
 if(run.state==='disqualified')return run;
 return rankedReview(run,{key:'rules-changed',result:'breach',reason:'Locked ranked rules changed',confirmed:true},now);
}

// All ranked story attempts log wall-clock elapsed time, including offline time.
// Actual start/finish evidence remains pending independent review; a stopwatch
// on a client is not a trusted competitive clock.
function rankedTiming(run,now=Date.now()){
 at(now);const startedAt=at(run.startedAt),finishedAt=run.finishedAt==null?null:at(run.finishedAt);
 if(startedAt>now||finishedAt!==null&&(finishedAt<startedAt||finishedAt>now))throw Error('Invalid run clock');
 return {startedAt,finishedAt,elapsedMs:(finishedAt??now)-startedAt,complete:finishedAt!==null,scope:run.scope??'all-five',state:run.state};
}
function rankedFinish(run,input,now=Date.now()){
 const finish=at(input.finishedAt);
 if(run.state==='disqualified'||run.finishedAt!=null||input.confirmed!==true||input.allRequirementsMet!==true||input.rulesKey!==run.rulesKey||!label(input.evidence,240)||finish<=run.startedAt||finish>now||finish<(run.registeredAt??run.startedAt))throw Error('Confirm actual eligible completion with locked rules and finish evidence');
 return {...run,finishedAt:finish,finishReviewedAt:now,finishEvidence:input.evidence.trim(),elapsedMs:finish-run.startedAt,state:'pending'};
}
function storyTimeCandidate(e,entry,run,input,existing=[],now=Date.now()){
 if(e.kind!=='playthrough'||run.state==='disqualified'||!run.finishedAt||run.rulesKey!==e.rulesKey||(run.scope??'all-five')!==(e.scope??'all-five')||input.confirmed!==true||run.elapsedMs!==run.finishedAt-run.startedAt||run.startedAt<e.start)throw Error('A completed eligible timed run with matching locked event rules is required');
 return candidate(e,entry,{...input,achievedAt:run.finishedAt,elapsedMs:run.elapsedMs},existing,now);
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
const careerKinds=['profit','sales','spending','target','target-best','breeding','shiny','alpha-discovery','alpha-catch','alpha-best','encounters','rematches','farming','dex','corrections'];
function periodsFor(kind){
 const c=catalog[kind];if(!c)throw Error('Unknown competition');
 return kind==='dex'?['month','season','all']:kind==='playthrough'?['week','month','all']:[...new Set(['week','month',...(careerKinds.includes(kind)?['all']:[])])];
}
// View preferences, not an event registration or a source of rank data.
function ladderSelection(input={},now=Date.now()){
 if(!input||typeof input!=='object')input={};
 const kind=Object.hasOwn(catalog,input.kind)?input.kind:'playthrough';
 const periods=periodsFor(kind);
 const period=periods.includes(input.period)?input.period:catalog[kind].period;
 const sizes=kind==='playthrough'?[1]:Object.values(divisions).flatMap(([min,max])=>Array.from({length:max-min+1},(_,i)=>min+i));
 const size=sizes.includes(Number(input.size))?Number(input.size):1;
 return {kind,period,size,periods,sizes,window:windowFor(period,now)};
}
function careerTotals(records,account,{period='all',now=Date.now()}={}){
 const w=windowFor(period,now),eligible=records.filter(x=>x.account===account&&x.state==='verified'&&careerKinds.includes(x.kind)&&token(x.actionKey)&&integer(x.at,w.start,w.end===null?now:Math.min(now,w.end-1)));
 const groups=new Map();for(const x of eligible){const k=JSON.stringify([x.kind,x.actionKey]),a=groups.get(k)||[];a.push(x);groups.set(k,a)}
 const totals={},conflicts=[],seenSpecies=new Set(),seenSpawns=new Set();
 for(const a of [...groups.values()].sort((a,b)=>a[0].at-b[0].at||a[0].actionKey.localeCompare(b[0].actionKey))){
 const x=a[0],c=catalog[x.kind],min=x.kind==='profit'?-1e12:1,max=c.metric==='iv'?186:c.metric==='money'?1e12:1e9;
 if(!integer(x.value,c.metric==='iv'?0:min,max)||x.kind==='target'&&x.value!==1||a.some(y=>y.value!==x.value||y.at!==x.at||y.speciesId!==x.speciesId||y.spawnKey!==x.spawnKey)){conflicts.push(x.actionKey);continue}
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
 return {id:input.id,speciesId:id,name:names[id-1],variant:input.variant,origin:input.origin,alpha:input.alpha,nature:input.nature||null,ivs:ivs?ivs.slice():null,caption:input.caption?.trim()||'',details:showcaseDetails(input.details||{}),featured:input.featured===true,visibility:'private',reviewedAt:now};
}
function saveShowcase(cards,card){
 if(!Array.isArray(cards)||!token(card?.id)||card.visibility!=='private')throw Error('Invalid private showcase card');
 if(cards.length>=24&&!cards.some(x=>x.id===card.id))throw Error('Showcase holds up to 24 Pokémon');
 return [...cards.filter(x=>x.id!==card.id),card];
}
function showcasePreview(cards,selected,{showIVs=false,showOrigin=false,showCaption=false,showDetails=false}={}){
 if(!Array.isArray(selected)||selected.length>6||new Set(selected).size!==selected.length||selected.some(id=>!cards.some(c=>c.id===id)))throw Error('Choose up to six private showcase cards');
 return selected.map(id=>{const c=cards.find(x=>x.id===id);return {speciesId:c.speciesId,name:c.name,variant:c.variant,alpha:c.alpha,nature:c.nature,ivs:showIVs?c.ivs:null,origin:showOrigin?c.origin:null,caption:showCaption?c.caption:'',details:showDetails?showcaseDetails(c.details||{}):null,verification:'self-reviewed preview'}});
}
// Only observed saved history; never turn last-win timers or missing historical
// logs into an invented lifetime count.
// Private journal entry totals by log timestamp; never a competitive score.
// Reuse dated personal actions only. Conflicting duplicates do not count.
// The signed manual ledger does not establish gross sales, purchases, or cost basis.
// Completed manual market transactions live in the existing signed ledger.
function typedTrade(r){
 return r?.cat==='Trading'&&r.tradeSource==='manual-completed-v1'&&['sale','purchase'].includes(r.tradeKind)&&label(r.name,120)&&integer(r.at,1,8640000000000000)&&integer(r.gross,1,1e12)&&integer(r.fee,0,1e12)&&(r.tradeKind!=='sale'||r.fee<=r.gross)&&r.amount===(r.tradeKind==='sale'?r.gross-r.fee:-r.gross-r.fee);
}
const tradeIdentity=r=>JSON.stringify([r.name.trim().toLowerCase(),r.at,r.tradeKind,r.gross,r.fee]);
function recordMarketTrade(ledger,input,now=Date.now()){
 if(!Array.isArray(ledger)||ledger.length>=10000||!input||input.confirmed!==true||!label(input.id,120))throw Error('Confirm a new completed transaction');
 const at=typeof input.at==='number'?input.at:Date.parse(input.at);
 const whole=v=>typeof v==='number'?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;
 const gross=whole(input.gross),fee=whole(input.fee),tradeKind=input.tradeKind;
 const r={id:input.id,name:typeof input.name==='string'?input.name.trim():'',cat:'Trading',at,gross,fee,tradeKind,tradeSource:'manual-completed-v1',amount:tradeKind==='sale'?gross-fee:-gross-fee,minutes:0};
 if(!typedTrade(r)||at>now||!integer(r.amount,-1e12,1e12))throw Error('Enter a valid completed sale or purchase, whole Pokéyen amounts and actual past or present time');
 if(ledger.some(x=>x?.id===r.id||typedTrade(x)&&tradeIdentity(x)===tradeIdentity(r)))throw Error('Duplicate transaction; review existing ledger');
 return [...ledger,r];
}
function localMarketVolume(ledger,{period='week',now=Date.now()}={}){
 const w=windowFor(period,now),groups=new Map(),seen=new Set();
 if(!Array.isArray(ledger))throw Error('Saved ledger is unreadable');
 for(const r of ledger){if(!r||!label(r.id,120))continue;const rows=groups.get(r.id)||[];rows.push(r);groups.set(r.id,rows)}
 let sales=0,purchases=0,fees=0,saleCount=0,purchaseCount=0,conflicts=0;
 const within=r=>integer(r.at,w.start,Math.min(now,w.end===null?now:w.end-1));
 for(const rows of groups.values()){
  if(!rows.some(r=>r.tradeSource==='manual-completed-v1'&&within(r)))continue;
  const r=rows[0];
  if(!typedTrade(r)||rows.some(x=>!typedTrade(x)||tradeIdentity(x)!==tradeIdentity(r)||x.amount!==r.amount)){conflicts++;continue}
  const key=tradeIdentity(r);if(seen.has(key))continue;seen.add(key);
  fees+=r.fee;if(r.tradeKind==='sale'){sales+=r.gross;saleCount++}else{purchases+=r.gross;purchaseCount++}
 }
 if([sales,purchases,fees].some(x=>!Number.isSafeInteger(x)))throw Error('Market total overflow');
 return {sales,purchases,fees,saleCount,purchaseCount,conflicts};
}
function localTradingNet(ledger,{period='week',now=Date.now()}={}){
 const w=windowFor(period,now),groups=new Map();
 if(!Array.isArray(ledger))throw Error('Saved ledger is unreadable');
 for(const r of ledger){
  if(!r||!label(r.id,120))continue;
  const rows=groups.get(r.id)||[];rows.push({at:r.at,amount:r.amount,cat:r.cat});groups.set(r.id,rows);
 }
 let net=0,records=0,conflicts=0;
 const inWindow=r=>integer(r.at,w.start,Math.min(now,w.end===null?now:w.end-1))&&r.cat==='Trading';
 for(const rows of groups.values()){
  if(!rows.some(inWindow))continue;
  const r=rows[0];
  if(!integer(r.amount,-1e12,1e12)||rows.some(x=>x.at!==r.at||x.cat!==r.cat||x.amount!==r.amount)){conflicts++;continue}
  net+=r.amount;records++;
 }
 if(!Number.isSafeInteger(net))throw Error('Trading total overflow');
 return {net,records,conflicts};
}
function localActionTotals(history,{kind,period='week',now=Date.now()}={}){
 const w=windowFor(period,now),groups=new Map();
 if(!Array.isArray(history)||!['farming','alpha-catch'].includes(kind))throw Error('Invalid personal action history');
 for(const r of history){
  if(!r||!integer(r.at,w.start,Math.min(now,w.end===null?now:w.end-1)))continue;
  if(kind==='farming'){
   if(r.kind!=='harvest'||r.source!=='reviewed personal action'||!label(r.batchId,120))continue;
   const key=r.batchId,rows=groups.get(key)||[];rows.push({at:r.at,value:r.quantity});groups.set(key,rows);
  }else{
   if(r.kind!=='catch'||r.source!=='reviewed personal observation'||!integer(r.species,1,649))continue;
   const key=JSON.stringify([r.species,r.at]),rows=groups.get(key)||[];rows.push({at:r.at,value:r.ot===true&&r.alpha===true?1:0,ot:r.ot,alpha:r.alpha,shiny:r.shiny});groups.set(key,rows);
  }
 }
 let total=0,actions=0,conflicts=0;
 for(const rows of groups.values()){
  const r=rows[0];
  if(!integer(r.value,0,kind==='farming'?1000000000:1)||rows.some(x=>JSON.stringify(x)!==JSON.stringify(r))){conflicts++;continue}
  if(kind==='alpha-catch'&&!r.value)continue;
  total+=r.value;actions++;
 }
 if(!Number.isSafeInteger(total))throw Error('Personal action total overflow');
 return {total,actions,conflicts};
}
function localHuntTotals(journal,{period='week',now=Date.now()}={}){
 const w=windowFor(period,now),out={caught:0,hatched:0,fled:0,fainted:0,encounters:0,battles:0,eggs:0};
 if(!journal||!Array.isArray(journal.history))throw Error('Saved journal is unreadable');
 for(const hunt of [...(journal.active?[journal.active]:[]),...journal.history]){
  if(!hunt||!Array.isArray(hunt.entries))throw Error('Saved journal is unreadable');
  for(const row of hunt.entries){
   if(!row||!integer(row.at,w.start,Math.min(now,w.end===null?now:w.end-1)))continue;
   if(!integer(row.battles,0,100000)||!integer(row.encounters,1,500000)||!['none','caught','fled','fainted','hatched'].includes(row.outcome))throw Error('Saved journal is unreadable');
   if(hunt.method==='egg'){if(row.battles!==0||!['none','hatched'].includes(row.outcome))throw Error('Saved journal is unreadable');out.eggs+=row.encounters;}
   else {if(row.battles===0||row.outcome==='hatched')throw Error('Saved journal is unreadable');out.encounters+=row.encounters;out.battles+=row.battles;}
   if(row.outcome!=='none')out[row.outcome]++;
  }
 }
 if(Object.values(out).some(v=>!Number.isSafeInteger(v)))throw Error('Journal total overflow');
 return out;
}
function localGymTotals(history,events,kind,now=Date.now()){
 const seen=new Map(),add=(id,t)=>{if(kind(id)!=='gym'||!integer(t,1,now))return;seen.set(JSON.stringify([id,t]),t)};
 for(const r of history||[])if(r.endedAt&&r.endedAt<=now)for(const b of r.battles||[])if(b.kind==='gym')add(b.opponent,b.at);
 for(const x of events||[])if(x.kind==='victory'&&x.source==='reviewed-local-log')add(x.targetId,x.at);
 const w=windowFor('month',now),times=[...seen.values()];
 const week=windowFor('week',now);return {week:times.filter(t=>t>=week.start&&t<week.end).length,month:times.filter(t=>t>=w.start&&t<w.end).length,all:times.length,earliest:times.length?Math.min(...times):null};
}


// Collection challenge history is independent of the in-game permanent dex.
// Only dated, exact-species OT catches count. Imported ownership/OT flags alone
// cannot prove a catch date, acquisition method or character identity.
function dexCatch(input,names,now=Date.now()){
 at(now);const speciesId=Number(input.speciesId),caughtAt=at(input.caughtAt);
 if(!token(input.id)||!integer(speciesId,1,649)||typeof names[speciesId-1]!=='string'||caughtAt>now||input.ot!==true||input.confirmed!==true||!['reviewed-personal','reviewed-offline-log','reviewed-ot-summary'].includes(input.source))throw Error('Confirm exact original-trainer catch, actual date and evidence source');
 return {id:input.id,speciesId,caughtAt,source:input.source,ot:true,origin:'catch',state:'local-reviewed'};
}
function addDexCatch(history,row){
 if(!Array.isArray(history)||history.length>=10000)throw Error('Collection history limit reached');
 const existing=history.find(x=>x.id===row.id||x.speciesId===row.speciesId&&x.caughtAt===row.caughtAt);
 if(existing){if(existing.speciesId!==row.speciesId||existing.caughtAt!==row.caughtAt)throw Error('Conflicting catch record');return history}
 return [...history,row];
}
function dexWindow(history,{period='month',now=Date.now(),startAt=null,eligibleIds=null}={}){
 const w=windowFor(period,now),start=startAt===null?w.start:Math.max(w.start,at(startAt)),allowed=eligibleIds===null?null:new Set(eligibleIds),by=new Map();
 for(const r of history){if(r.ot!==true||r.origin!=='catch'||!integer(r.speciesId,1,649)||!integer(r.caughtAt,start,Math.min(now,w.end===null?now:w.end-1))||allowed&&!allowed.has(r.speciesId))continue;
 const old=by.get(r.speciesId);if(!old||r.caughtAt<old.caughtAt)by.set(r.speciesId,r)}
 return {window:w,start,count:by.size,rows:[...by.values()].sort((a,b)=>a.speciesId-b.speciesId),target:allowed?.size??null};
}
function localDexHistory(manual,personal,logs,challenge,names,now=Date.now()){
 let out=[];const add=(id,speciesId,caughtAt,source)=>{try{out=addDexCatch(out,dexCatch({id,speciesId,caughtAt,source,ot:true,confirmed:true},names,now))}catch{}};
 for(const r of manual||[])if(r.state==='local-reviewed'&&r.ot===true&&r.origin==='catch')add(r.id,r.speciesId,r.caughtAt,r.source);
 for(const r of personal||[])if(r.kind==='catch'&&r.ot===true&&r.source==='reviewed personal observation')add('personal:'+r.species+':'+r.at,r.species,r.at,'reviewed-personal');
 for(const r of logs||[])if(r.kind==='catch'&&r.source==='reviewed-local-log'&&r.key===JSON.stringify(['catch',String(r.targetId),r.at]))add('log:'+r.targetId+':'+r.at,r.targetId,r.at,'reviewed-offline-log');
 for(const r of challenge||[])if(r.ot===true)add('challenge:'+r.speciesId+':'+r.at,r.speciesId,r.at,'reviewed-personal');
 return out;
}
function showcaseDetails(input){
 const optionalInt=(v,min,max)=>v==null||v===''?null:integer(Number(v),min,max)?Number(v):(()=>{throw Error('Invalid displayed stat')})();
 const clean=(v,n)=>v==null||v===''?null:label(v,n)?v.trim():(()=>{throw Error('Invalid display attribute')})();
 const list=(v,n)=>{if(v==null)return [];if(!Array.isArray(v)||v.length>n||v.some(x=>!label(x,80)))throw Error('Invalid displayed list');return [...new Set(v.map(x=>x.trim()))]};
 const stats=input.stats??null,evs=input.evs??null;
 if(stats!==null&&(!Array.isArray(stats)||stats.length!==6||!stats.every(x=>integer(x,1,9999))))throw Error('Enter six displayed stats or none');
 if(evs!==null&&(!Array.isArray(evs)||evs.length!==6||!evs.every(x=>integer(x,0,252))||evs.reduce((a,b)=>a+b,0)>510))throw Error('Invalid EV spread');
 return {level:optionalInt(input.level,1,100),gender:clean(input.gender,30),ability:clean(input.ability,80),heldItem:clean(input.heldItem,80),ball:clean(input.ball,80),form:clean(input.form,80),metLocation:clean(input.metLocation,100),stats:stats?.slice()??null,evs:evs?.slice()??null,moves:list(input.moves,4),ribbons:list(input.ribbons,100)};
}


// Source-reviewed opportunities only. "available at reset" is an explicit
// evidence property, not inferred from species existence or an old dex table.
const WEEK=604800000;
function availableOpportunity(row,start,end,kind){
 if(!row||row.confirmed!==true||row.eligible!==true||!integer(row.speciesId,1,649)||!label(row.source,240)||!integer(row.availableFrom,1)||!integer(row.availableUntil,1)||row.availableFrom>=row.availableUntil||row.availableFrom>=end||row.availableUntil<=start)return false;
 if(kind==='breeding'&&row.breedable!==true)return false;
 if(kind==='reset' || kind==='breeding')return row.availableFrom<=start&&row.availableUntil>=end&&row.unconditional===true;
 return true;
}
function eligibleDexPool(rows,start,end){
 at(start);at(end);if(end<=start)throw Error('Invalid collection window');
 return [...new Set(rows.filter(r=>availableOpportunity(r,start,end,'dex')&&r.directCatch===true).map(r=>r.speciesId))].sort((a,b)=>a-b);
}
function seededIndex(seed,salt,length){
 let h=(seed^salt)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)%length;
}
function rotationTarget(rows,history,{seed,start,end,kind='hunt',cooldownWeeks=12}){
 at(start);at(end);
 if(end<=start||!integer(seed,0,0xffffffff)||!['hunt','breeding'].includes(kind)||!integer(cooldownWeeks,1,52))throw Error('Invalid target rotation');
 // A selection exactly 12 weekly boundaries ago is eligible in week 13.
 const locked=history.filter(x=>x.kind===kind&&x.start===start&&integer(x.speciesId,1,649));
 if(locked.length)return {state:'locked',speciesId:locked.length===1?locked[0].speciesId:null,reason:'A target is already recorded for this reset; review the immutable published event',pool:[]};
 const recent=new Set(history.filter(x=>x.kind===kind&&integer(x.start,start-cooldownWeeks*WEEK+1,start-1)).map(x=>x.speciesId));
 const groups=new Map();
 for(const r of rows){
 if(!availableOpportunity(r,start,end,kind==='breeding'?'breeding':'reset')||kind==='hunt'&&r.directCatch!==true||recent.has(r.speciesId)||!Array.isArray(r.genders)||!r.genders.length||r.genders.some(g=>!['male','female','genderless'].includes(g))||r.genders.includes('genderless')&&r.genders.some(g=>g!=='genderless')||!Array.isArray(r.natures)||!r.natures.length||r.natures.some(n=>!natures.includes(n)))continue;
 const a=groups.get(r.speciesId)||[];a.push(r);groups.set(r.speciesId,a);
 }
 const ids=[...groups.keys()].sort((a,b)=>a-b);
 if(!ids.length)return {state:'paused',reason:'No verified immediately available target outside cooldown',speciesId:null,pool:[]};
 const speciesId=ids[seededIndex(seed,0,ids.length)],options=groups.get(speciesId).slice().sort((a,b)=>JSON.stringify([a.source,a.genders.slice().sort(),a.natures.slice().sort()]).localeCompare(JSON.stringify([b.source,b.genders.slice().sort(),b.natures.slice().sort()])));
 const r=options[seededIndex(seed,101,options.length)],g=[...new Set(r.genders)].sort(),n=[...new Set(r.natures)].sort();
 return {state:'selected',kind,start,end,seed,speciesId,gender:g.length===1&&g[0]==='genderless'?null:g[seededIndex(seed,17,g.length)],nature:n[seededIndex(seed,29,n.length)],source:r.source,pool:ids};
}
const longRunRotation=['full-completion','catch-everything','shinylocke','collector','battle-everyone','nuzlocke'];
function storySchedule(now){
 at(now);const w=windowFor('month',now),d=new Date(now),index=((d.getUTCFullYear()*12+d.getUTCMonth())%longRunRotation.length+longRunRotation.length)%longRunRotation.length;
 return {permanent:'speedrun',active:longRunRotation[index],start:w.start,end:w.end,next:longRunRotation[(index+1)%longRunRotation.length],nextStart:w.end};
}
// Master Ball applause is social, never an item, currency, score or trade.
// This pure model is for a trusted service after authentication; local preview
// cannot create real votes. One reaction per viewer and public showcase card.
function toggleReaction(rows,input,now=Date.now()){
 at(now);
 if(!token(input.viewer)||!token(input.owner)||!token(input.card)||input.viewer===input.owner||input.visible!==true||input.authenticated!==true)throw Error('Eligible authenticated viewer and visible card required');
 const key=JSON.stringify([input.viewer,input.owner,input.card]),old=rows.find(r=>r.key===key);
 if(old&&now-old.at<1000)throw Error('Reaction changes too fast');
 if(rows.filter(r=>r.viewer===input.viewer&&r.at>now-3600000).length>=30&&!old)throw Error('Reaction limit reached');
 return [...rows.filter(r=>r.key!==key),{key,viewer:input.viewer,owner:input.owner,card:input.card,active:old?old.active===false:true,at:now}];
}
function reactionCount(rows,owner,card){
 return new Set(rows.filter(r=>r.owner===owner&&r.card===card&&r.viewer!==owner&&r.active!==false).map(r=>r.viewer)).size;
}

return {catalog,divisions,ladderSelection,eligibleDexPool,rotationTarget,storySchedule,toggleReaction,reactionCount,dexCatch,addDexCatch,dexWindow,localDexHistory,showcaseDetails,careerKinds,periodsFor,careerTotals,natures,showcaseCard,saveShowcase,showcasePreview,recordMarketTrade,localMarketVolume,localTradingNet,localActionTotals,localHuntTotals,localGymTotals,windowFor,event,drawTarget,registration,candidate,rankVerified,rankedStart,rankedReview,rankedTiming,rankedFinish,storyTimeCandidate,checkRules,reportCandidate};
});
