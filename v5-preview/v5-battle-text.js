/* Conservative English battle-text candidates. Exact imported move names; no game access. */
const V5BattleText=(function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const norm=s=>normalize(s).toLowerCase();
function moveIndex(moves){
 if(!Array.isArray(moves)||moves.length>20000)throw Error('Invalid move reference');
 const out=new Map();for(const m of moves){if(!Number.isInteger(m?.id)||typeof m.name!=='string'||!normalize(m.name))continue;const k=norm(m.name),list=out.get(k)||[];if(!list.some(x=>x.id===m.id))list.push({id:m.id,name:m.name});out.set(k,list)}return out;
}
function parseWithMoves(line,lookup){
 if(typeof line!=='string'||line.length>500)throw Error('Enter a single reviewed battle message up to 500 characters');
 const text=normalize(line);if(!text)return null;
 // Alpha battle wording reviewed from visible gameplay. These are candidates only.
 const wild=/^The wild Alpha (.{1,80}?) used (.{1,120}?)!$/i.exec(text);
 if(wild){const hits=lookup(wild[2]);return {kind:'move',text,actor:'The wild Alpha '+wild[1],wildAlphaSpecies:wild[1],moveText:wild[2],move:hits.length===1?{...hits[0]}:null,status:hits.length===1?'candidate':hits.length?'ambiguous':'unmatched',notice:'Explicit wild Alpha actor; still link to the reviewed encounter.'}}
 const might=/^The Alpha (.{1,80}?) is filled with wild might!$/i.exec(text);
 if(might)return {kind:'alpha-wild-might',text,wildAlphaSpecies:might[1],status:'candidate'};
 const boost=/^The wild Alpha (.{1,80}?)'s Attack, Defense, Sp\. Attack, Sp\. Defense, and Speed rose!$/i.exec(text);
 if(boost)return {kind:'alpha-multi-stat-rise',text,wildAlphaSpecies:boost[1],stats:['atk','def','spa','spd','spe'],status:'candidate'};
 const loss=/^Alpha (.{1,80}?) has defeated (.{1,100}?)!$/i.exec(text);
 if(loss)return {kind:'alpha-defeat-candidate',text,wildAlphaSpecies:loss[1],status:'candidate',notice:'Confirm defeated participant is the current character before recording player loss.'};
 const turn=/^Turn (\d{1,4}) started!$/i.exec(text);
 if(turn&&Number(turn[1])>0)return {kind:'turn-start',text,turn:Number(turn[1]),status:'candidate'};
 if(norm(text)==="oh, no! the pokémon broke free!")return {kind:'capture-break-free',text,status:'candidate'};
 const used=/^(.{1,100}?) used (.{1,120}?)!$/i.exec(text);
 if(used){const hits=lookup(used[2]);return {kind:'move',text,actor:used[1],moveText:used[2],move:hits.length===1?{...hits[0]}:null,status:hits.length===1?'candidate':hits.length?'ambiguous':'unmatched',notice:'Actor label may be a nickname or opponent prefix; no individual or damage attribution inferred.'}}
 const exact={"a critical hit!":'critical',"critical hit!":'critical',"it's super effective!":'super-effective',"it's not very effective…":'not-very-effective',"it's not very effective...":'not-very-effective',"it's not very effective!":'not-very-effective',"but it failed!":'failed',"but nothing happened!":'failed'};
 if(Object.hasOwn(exact,norm(text)))return {kind:exact[norm(text)],text,status:'candidate'};
 const patterns=[
 ['faint',/^(.{1,100}?) fainted!$/i],
 ['miss',/^(.{1,100}?)'s attack missed!$/i],
 ['immune',/^it doesn't affect (.{1,100}?)[!.…]+$/i],
 ['heal',/^(.{1,100}?) restored (?:its|some) HP[!.]+$/i],
 ['recoil',/^(.{1,100}?) is hit with recoil!$/i],
 ['burn',/^(.{1,100}?) was hurt by its burn!$/i],
 ['poison',/^(.{1,100}?) is hurt by poison!$/i],
 ['stat-rise',/^(.{1,100}?)'s (Attack|Defense|Special Attack|Special Defense|Speed|accuracy|evasiveness) (rose|sharply rose|rose sharply|rose drastically)!$/i],
 ['stat-fall',/^(.{1,100}?)'s (Attack|Defense|Special Attack|Special Defense|Speed|accuracy|evasiveness) (fell|harshly fell|fell harshly|severely fell|fell severely)!$/i]
 ];
 for(const [kind,re] of patterns){const m=re.exec(text);if(m)return {kind,text,actor:m[1],stat:m[2]??null,wording:m[3]??null,status:'candidate'}}
 return {kind:'unknown',text,status:'unmatched'};
}
function moveLookup(moves){
 let index;
 return name=>(index??=moveIndex(moves)).get(norm(name))||[];
}
function parse(line,moves){return parseWithMoves(line,moveLookup(moves))}
function candidatesWithMoves(lines,lookup){
 if(!Array.isArray(lines)||lines.length>100)throw Error('Invalid sampled text');
 const raw=lines.filter(x=>typeof x==='string'&&x.length<=500).map(normalize).filter(Boolean),out=new Map();
 // Keep line-level candidates; adjacent fragments may form a wrapped move message. No arbitrary substring matches.
 for(let i=0;i<raw.length;i++){for(const text of [raw[i],i+1<raw.length&&!/[!.?…]$/.test(raw[i])&&parseWithMoves(raw[i+1],lookup)?.kind==='unknown'?raw[i]+' '+raw[i+1]:null]){if(!text||text.length>500)continue;const q=parseWithMoves(text,lookup);if(q&&q.kind!=='unknown')out.set(q.text,q)}}
 return [...out.values()];
}
// A review scan uses one imported reference snapshot; do not retain it globally.
function createCandidateReader(moves){
 const lookup=moveLookup(moves);
 return lines=>candidatesWithMoves(lines,lookup);
}
function candidates(lines,moves){return createCandidateReader(moves)(lines)}
function groupSamples(rows,step){
 if(!Array.isArray(rows)||rows.length>120||!Number.isFinite(step)||step<=0)throw Error('Invalid text sample timeline');
 const groups=[];let last=-1,active=new Map();
 for(const row of rows){if(!Number.isFinite(row?.seconds)||row.seconds<0||row.seconds<=last||!Array.isArray(row.candidates)||row.candidates.length>200)throw Error('Invalid sample order or candidates');
  if(last>=0&&row.seconds-last>step*1.05)active=new Map();last=row.seconds;const next=new Map();
  for(const q of row.candidates){if(!q||typeof q.text!=='string'||q.kind==='unknown')continue;const key=JSON.stringify([q.kind,q.text,q.status,q.move?.id??null]);if(next.has(key))continue;let g=active.get(key);if(!g){g={candidate:q,first:row.seconds,last:row.seconds,samples:0};groups.push(g)}g.last=row.seconds;g.samples++;next.set(key,g)}
  active=next;
 }
 return groups;
}
function confirmEvent(existing,input,moves){
 if(!Array.isArray(existing)||existing.length>=300)throw Error('Maximum 300 reviewed battle messages');
 const ref=normalize(input.recordingRef),version=normalize(input.gameVersion),text=normalize(input.text),seconds=Number(input.seconds);
 if(input.confirmed!==true||!ref||ref.length>100||!version||version.length>160||!Number.isFinite(seconds)||seconds<0||typeof input.seconds!=='number'||!text||text.length>500)throw Error('Confirm exact visible message, recording reference, game version and timestamp');
 const q=parse(text,moves);if(!q||q.kind==='unknown'||q.status!=='candidate')throw Error('Message unresolved; retain it separately for manual rule review');
 if(existing.some(x=>x.recordingRef===ref&&x.gameVersion===version&&x.seconds===seconds&&x.text===text))throw Error('Already reviewed this message at this timestamp');
 return {recordingRef:ref,gameVersion:version,seconds,text,event:q,method:'Manually confirmed visible battle message',notice:'Not a confirmed attack outcome or linked HP change. Repeated messages at different timestamps may be the same displayed event.'};
}
// Visible chat transcript format. Keep printed clock separate from actual date/time.
function visibleBattleLine(line,moves){
 if(typeof line!=='string'||line.length>700)return null;
 const m=/^\[(0?[1-9]|1[0-2]):([0-5]\d):([0-5]\d) (AM|PM)\]\s*\[Battle\]\s*(.+)$/i.exec(line.trim());
 if(!m)return null;
 const q=parse(m[5],moves);if(!q||q.status!=='candidate')return null;
 const clockSeconds=(Number(m[1])%12+(m[4].toUpperCase()==='PM'?12:0))*3600+Number(m[2])*60+Number(m[3]);
 return {clockSeconds,event:q};
}
// Only exact, reviewed opponent identity and player-defeat attribution qualify.
// The visible clock cannot establish an absolute timestamp without a reviewed date/zone.
function alphaEncounterCandidate(line,speciesName,characterName,moves){
 const row=visibleBattleLine(line,moves);if(!row)return null;
 const q=row.event;
 // Break-free has no species label; require explicit encounter attribution in review.
 if(q.kind==='capture-break-free')return {kind:q.kind,clockSeconds:row.clockSeconds,confirmed:false,requiresEncounterConfirmation:true};
 if(['stat-rise','stat-fall'].includes(q.kind)){
  const actor=/^The wild Alpha (.{1,80})$/i.exec(q.actor);
  if(!actor||norm(actor[1])!==norm(speciesName))return null;
  const statNames={'attack':'atk','defense':'def','special attack':'spa','special defense':'spd','speed':'spe','accuracy':'acc','evasiveness':'eva'};
  const stat=statNames[norm(q.stat)],word=norm(q.wording);
  if(!stat)return null;
  const magnitude=/drastically|severely/.test(word)?3:/sharply|harshly/.test(word)?2:1;
  return {kind:'stat-change',stats:[stat],delta:q.kind==='stat-rise'?magnitude:-magnitude,clockSeconds:row.clockSeconds,confirmed:false};
 }
 if(!q.wildAlphaSpecies||norm(q.wildAlphaSpecies)!==norm(speciesName))return null;
 if(q.kind==='alpha-multi-stat-rise')return {kind:'stat-change',stats:q.stats,delta:1,clockSeconds:row.clockSeconds,confirmed:false};
 if(q.kind==='move')return {kind:'move',moveId:q.move.id,clockSeconds:row.clockSeconds,confirmed:false};
 if(q.kind==='alpha-defeat-candidate'){
  const loss=/^Alpha (.{1,80}?) has defeated (.{1,100}?)!$/i.exec(q.text);
  if(!characterName||!loss||norm(loss[2])!==norm(characterName))return null;
  return {kind:'finish',outcome:'player-lost',clockSeconds:row.clockSeconds,confirmed:false};
 }
 return {kind:q.kind,clockSeconds:row.clockSeconds,confirmed:false};
}
return {parse,candidates,createCandidateReader,groupSamples,confirmEvent,visibleBattleLine,alphaEncounterCandidate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleText;
