/* Conservative English battle-text candidates. Exact imported move names; no game access. */
const V5BattleText=(function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const norm=s=>normalize(s).toLowerCase();
function moveIndex(moves){
 if(!Array.isArray(moves)||moves.length>20000)throw Error('Invalid move reference');
 const out=new Map();for(const m of moves){if(!Number.isInteger(m?.id)||typeof m.name!=='string'||!normalize(m.name))continue;const k=norm(m.name),list=out.get(k)||[];if(!list.some(x=>x.id===m.id))list.push({id:m.id,name:m.name});out.set(k,list)}return out;
}
function parse(line,moves){
 if(typeof line!=='string'||line.length>500)throw Error('Enter a single reviewed battle message up to 500 characters');
 const text=normalize(line);if(!text)return null;
 const used=/^(.{1,100}?) used (.{1,120}?)!$/i.exec(text);
 if(used){const hits=moveIndex(moves).get(norm(used[2]))||[];return {kind:'move',text,actor:used[1],moveText:used[2],move:hits.length===1?hits[0]:null,status:hits.length===1?'candidate':hits.length?'ambiguous':'unmatched',notice:'Actor label may be a nickname or opponent prefix; no individual or damage attribution inferred.'}}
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
 ['stat-rise',/^(.{1,100}?)'s (Attack|Defense|Special Attack|Special Defense|Speed|accuracy|evasiveness) (rose|sharply rose|rose drastically)!$/i],
 ['stat-fall',/^(.{1,100}?)'s (Attack|Defense|Special Attack|Special Defense|Speed|accuracy|evasiveness) (fell|harshly fell|severely fell)!$/i]
 ];
 for(const [kind,re] of patterns){const m=re.exec(text);if(m)return {kind,text,actor:m[1],stat:m[2]??null,wording:m[3]??null,status:'candidate'}}
 return {kind:'unknown',text,status:'unmatched'};
}
function candidates(lines,moves){
 if(!Array.isArray(lines)||lines.length>100)throw Error('Invalid sampled text');
 const raw=lines.filter(x=>typeof x==='string'&&x.length<=500).map(normalize).filter(Boolean),out=new Map();
 // Keep line-level candidates; adjacent fragments may form a wrapped move message. No arbitrary substring matches.
 for(let i=0;i<raw.length;i++){for(const text of [raw[i],i+1<raw.length&&!/[!.?…]$/.test(raw[i])&&parse(raw[i+1],moves)?.kind==='unknown'?raw[i]+' '+raw[i+1]:null]){if(!text||text.length>500)continue;const q=parse(text,moves);if(q&&q.kind!=='unknown')out.set(q.text,q)}}
 return [...out.values()];
}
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
return {parse,candidates,groupSamples,confirmEvent};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleText;
