/* Offline evidence helpers. No live access, no network, no game inputs. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Evidence=a})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const kinds=['battle','catch','evolution','berry','item','callout'];
function ownedFlags(names,records){if(!Array.isArray(names)||!Array.isArray(records))throw Error('Invalid owned reference');const norm=s=>String(s||'').trim().toLowerCase();const ids=new Map();names.forEach((n,i)=>{const k=norm(n);ids.set(k,ids.has(k)?null:i+1)});const flags={},unmatched=new Set();for(const r of records){const name=norm(r?.species_name),id=ids.get(name);if(!id){if(name)unmatched.add(name);continue}const p=flags[id]??={seen:true};if(r.shiny===true)p.shiny=true;if(r.alpha===true)p.alpha=true}return {flags,unmatched:[...unmatched].sort()}}
function mergeFlags(existing,observed){const out={...existing};for(const [id,flags] of Object.entries(observed)){const n=Number(id);if(!Number.isSafeInteger(n)||n<1||n>649)continue;out[id]={...out[id]};for(const k of ['seen','shiny','alpha'])if(flags[k]===true)out[id][k]=true}return out}
// Candidate discovery only: raw selected log content stays in temporary browser memory.
// Never claim a match is a victory, a catch, or a timer without explicit review.
// Private/unknown channels are not imported as events.
const patterns={battle:/\b(?:defeated|won the battle|gym leader|trainer battle)\b/i,catch:/\b(?:caught|captured)\b/i,evolution:/\b(?:evolved|evolution)\b/i,berry:/\b(?:berry|berries|watering|watered|harvested|planted)\b/i,item:/\b(?:picked up|obtained|received|found an item)\b/i,callout:/\b(?:alpha|swarm|phenomenon|phenomena|safari|great marsh)\b/i};
function scan(text){if(typeof text!=='string'||text.length>12000000)throw Error('Select a smaller text log (12 million characters maximum)');const lines=text.split(/\r?\n/),rows=[];let skipped=0,matched=0;for(let i=0;i<lines.length;i++){const line=lines[i];if(!line||line.length>2000||/\b(?:whisper|private message|tell|pm|guild|team chat|direct message)\b/i.test(line)){skipped++;continue}const matches=kinds.filter(k=>patterns[k].test(line));if(!matches.length)continue;matched++;if(rows.length<500)rows.push({line:i+1,kinds:matches,text:line})}return {lines:lines.length,skipped,matched,rows,truncated:matched>rows.length}}
function event(input){if(!kinds.includes(input?.kind))throw Error('Select an event category');const label=String(input.label||'').trim();if(!label||label.length>120)throw Error('Enter a short reviewed event label');const at=String(input.at||'');const t=Date.parse(at);if(!Number.isFinite(t)||t>Date.now()+60000)throw Error('Enter a valid observed time');return {kind:input.kind,label,at:new Date(t).toISOString(),source:'manual-reviewed-log',status:'reviewed'}}
function append(existing,input){const e=event(input),rows=Array.isArray(existing)?existing:[];if(rows.some(x=>x.kind===e.kind&&x.label===e.label&&x.at===e.at))return {rows,duplicate:true};if(rows.length>=2000)throw Error('Local event ledger limit reached; export before clearing');return {rows:[...rows,e],duplicate:false}}

// Provisional English channel envelopes; unrecognized/private channels fail closed.
// Complete lines only; raw content remains in caller-owned temporary memory.
function channelCandidate(line){
 if(typeof line!=='string'||line.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(line))return null;
 const m=/^(?:\uFEFF)?(?:\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}|\d{2}:\d{2}:\d{2})\]\s*)?\[(Battle|System)\]\s*(.+)$/i.exec(line.trim());
 if(!m)return null;
 const body=m[3].trim(),channel=m[2].toLowerCase();
 if(/\b(?:whisper|private message|direct message|guild|team chat)\b/i.test(body))return null;
 const matches=kinds.filter(k=>patterns[k].test(body));
 if(channel==='battle'&&/^[^:]{1,100} used .{1,120}!$/i.test(body)&&!matches.includes('battle'))matches.push('battle');
 if(!matches.length)return null;
 return {channel,printedTime:m[1]||null,kinds:matches,text:body,status:'candidate'};
}
function streamState(){return {carry:'',discard:false,line:0}}
function streamChunk(previous,chunk){
 if(typeof chunk!=='string'||chunk.length>12000000)throw Error('Invalid bounded text chunk');
 let {carry='',discard=false,line=0}=previous||streamState(),rows=[],dropped=0;
 const parts=chunk.split('\n');
 for(let i=0;i<parts.length;i++){
  const complete=i<parts.length-1,part=parts[i];
  if(!discard){if(carry.length+part.length>2000){carry='';discard=true}else carry+=part}
  if(complete){line++;if(!discard){const r=channelCandidate(carry.replace(/\r$/,''));if(r){if(rows.length<500)rows.push({...r,line});else dropped++}}carry='';discard=false}
 }
 return {state:{carry,discard,line},rows,dropped};
}
function structuredScan(text){
 const q=streamChunk(streamState(),text);return {rows:q.rows,lines:q.state.line,partial:q.state.carry.length>0||q.state.discard,dropped:q.dropped};
}

return {ownedFlags,mergeFlags,kinds,scan,event,append,channelCandidate,streamState,streamChunk,structuredScan};
});
