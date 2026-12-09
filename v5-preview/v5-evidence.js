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
function event(input){if(!kinds.includes(input?.kind))throw Error('Select an event category');const label=String(input.label||'').trim();if(!label||label.length>120||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(label))throw Error('Enter a short reviewed event label');const at=String(input.at||'');const t=Date.parse(at);if(!Number.isFinite(t)||t>Date.now()+60000)throw Error('Enter a valid observed time');return {kind:input.kind,label,at:new Date(t).toISOString(),source:'manual-reviewed-log',status:'reviewed'}}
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
 if(/^(?:A wild |Wild ).{1,100}? appeared[!.]$/iu.test(body)&&!matches.includes('battle'))matches.push('battle');
 if(channel==='system'&&/^You (?:entered|arrived at) .{1,150}?[!.]$/iu.test(body))matches.push('location');
 if(channel==='system'&&logTrade({channel,text:body}))matches.push('gtl');
 if(logPayout({channel,text:body}))matches.push('payout');
 if(logChallenge({channel,text:body})&&!matches.includes('battle'))matches.push('battle');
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


// Ownership must be explicitly assigned by an authenticated local adapter, never guessed
// from a filename or the currently visible character. New/replaced files remain unapproved.
function fileIdentity(meta){
 if(!meta||typeof meta.id!=='string'||!meta.id||meta.id.length>512||typeof meta.name!=='string'||!/\.(txt|log)$/i.test(meta.name)||/[/\\\x00-\x1f\x7f]/.test(meta.name)||!Number.isSafeInteger(meta.size)||meta.size<0||!Number.isFinite(meta.modified)||meta.modified<0)throw Error('Invalid local log metadata');
 return meta.id;
}
function discoverFiles(account,folder,entries,claims={}){
 if(typeof account!=='string'||!account||typeof folder!=='string'||!folder||!Array.isArray(entries)||entries.length>10000)throw Error('Invalid account-scoped discovery');
 const out=[],seen=new Set();
 for(const meta of entries){let id;try{id=fileIdentity(meta)}catch{continue}
 if(seen.has(id))continue;seen.add(id);
 const claim=Object.hasOwn(claims,id)?claims[id]:null;
 // Never expose a claimed file's name or metadata in a different account's view.
 if(claim&&(claim.account!==account||claim.folder!==folder))continue;
 out.push({id,name:meta.name,size:meta.size,modified:meta.modified,status:claim?'Approved identity':'New identity — approval required'});
 }
 return out;
}
function claimFile(claims,account,folder,meta,confirmed){
 const id=fileIdentity(meta);
 if(confirmed!==true||typeof account!=='string'||!account||typeof folder!=='string'||!folder)throw Error('Explicit account and file ownership confirmation required');
 const old=Object.hasOwn(claims,id)?claims[id]:null;
 if(old&&(old.account!==account||old.folder!==folder))throw Error('File identity is assigned to another account or folder');
 return {...claims,[id]:{account,folder}};
}
function readPlan(account,folder,meta,claims,cursor=null){
 const id=fileIdentity(meta),claim=Object.hasOwn(claims,id)?claims[id]:null;
 if(!claim||claim.account!==account||claim.folder!==folder)return {status:'Unapproved file',read:false};
 if(cursor&&(cursor.account!==account||cursor.folder!==folder||cursor.id!==id))return {status:'New identity or session — reset and review',read:false};
 if(cursor&&(!Number.isSafeInteger(cursor.offset)||cursor.offset<0||!Number.isFinite(cursor.modified)||meta.size<cursor.offset||meta.modified<cursor.modified||meta.size===cursor.offset&&meta.modified!==cursor.modified))return {status:'File changed or truncated — review before reopening',read:false};
 // First authorization starts at EOF; never automatically backfill historical messages.
 return {status:cursor?'Approved append':'Initialize at end',read:!!cursor&&meta.size>cursor.offset,offset:cursor?.offset??meta.size,end:meta.size};
}
function snapshotText(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>12*1024*1024)throw Error('Choose a smaller text snapshot');
 const a=bytes[0],b=bytes[1],encoding=a===0xff&&b===0xfe?'utf-16le':a===0xfe&&b===0xff?'utf-16be':'utf-8';
 try{return {text:new TextDecoder(encoding,{fatal:true}).decode(bytes),encoding}}catch{return {text:null,encoding,error:'Unsupported or malformed text encoding — review a UTF-8 or UTF-16 copy'}}
}


// Keep the decoder and line buffer scoped to one approved file/session only.
// The adapter must discard this object on account change, rotation, or read error.
function byteStream(encoding='utf-8'){
 if(!['utf-8','utf-16le','utf-16be'].includes(encoding))throw Error('Unsupported text encoding');
 let decoder=new TextDecoder(encoding,{fatal:true}),state=streamState(),closed=false;
 return {push(bytes){
  if(closed)return {rows:[],error:'Stream closed — authorize a new file session'};
  if(!(bytes instanceof Uint8Array)||bytes.byteLength>12*1024*1024){closed=true;state=streamState();return {rows:[],error:'Invalid byte chunk — reopen after review'}}
  try{const q=streamChunk(state,decoder.decode(bytes,{stream:true}));state=q.state;return {rows:q.rows,dropped:q.dropped,lines:state.line}}
  catch{closed=true;state=streamState();decoder=null;return {rows:[],error:'Malformed encoded text — stream closed for review'}}
 },close(){closed=true;state=streamState();decoder=null}};
}


// Exact names only, no nickname inference, fuzzy matching, or player location changes.
const labelKey=v=>typeof v==='string'?v.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase():'';
function logEncounter(row){
 if(!row||!['battle','system'].includes(row.channel)||typeof row.text!=='string'||row.text.length>2000)return null;
 const m=/^(?:A wild |Wild )(.{1,100}?) appeared[!.]$/iu.exec(row.text.trim());
 if(!m)return null;
 return {kind:'wild-encounter-candidate',name:m[1].trim(),line:row.line,printedTime:row.printedTime??null};
}
function logLocation(row){
 if(row?.channel!=='system'||typeof row.text!=='string'||row.text.length>2000)return null;
 const m=/^You (?:entered|arrived at) (.{1,150}?)[!.]$/iu.exec(row.text.trim());
 return m?{kind:'explicit-area-candidate',name:m[1].trim(),line:row.line,printedTime:row.printedTime??null}:null;
}
function locationCandidates(observations,species,routes,assignments=null,filters={}){
 if(!Array.isArray(observations)||!observations.length||observations.length>50||!Array.isArray(species)||!Array.isArray(routes))throw Error('Choose 1–50 reviewed wild encounters from one area');
 const region=labelKey(filters.region),method=labelKey(filters.method),keys=new Map(),unmatched=[],resolved=[],uncertain=[];
 for(const o of observations){
  const matches=species.filter(p=>labelKey(p.name)===labelKey(o.name)&&labelKey(o.name));
  if(matches.length!==1){unmatched.push({name:o.name,status:matches.length?'Ambiguous species name':'No exact species match'});continue}
  const p=matches[0];if(keys.has(p.id))continue;const areas=new Map();
  for(const l of p.locations||[]){
   if(!l.region_name||!(l.location_name_full||l.location_name)||region&&labelKey(l.region_name)!==region||method&&labelKey(l.type)!==method)continue;
   const base=l.location_name||l.location_name_full,full=l.location_name_full||base,assignmentKey=JSON.stringify([labelKey(l.region_name),labelKey(l.location_name),labelKey(l.location_name_full)]);
   const routeId=assignments?.byKey?.get(assignmentKey)||null,route=routeId?routes.find(r=>r.id===routeId&&labelKey(r.region)===labelKey(l.region_name)):null;
   const key=route?JSON.stringify(['route',route.id]):JSON.stringify(['area',labelKey(l.region_name),labelKey(base)]);
   const entry=areas.get(key)||{key,region:l.region_name,area:route?.name||base,routeId:route?.id??null,details:[]};
   entry.details.push({speciesId:p.id,name:p.name,location:full,method:l.type??null,levels:[l.min_level??null,l.max_level??null],season:l.season??null,hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])]});areas.set(key,entry);
  }
  keys.set(p.id,areas);resolved.push({id:p.id,name:p.name,areas:areas.size});if(!areas.size)uncertain.push(p.name);
 }
 const groups=[...keys.values()],all=new Map();
 for(const g of groups)for(const [k,a] of g){const z=all.get(k)||{...a,details:[],matches:0};z.matches++;z.details.push(...a.details);all.set(k,z)}
 const rows=[...all.values()].filter(a=>a.matches===groups.length).sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
 const complete=!unmatched.length&&!uncertain.length&&groups.length>0;
 return {status:!complete?'Incomplete reference coverage':!rows.length?'No shared listed area — review encounters or movement':rows.length===1?'One listed candidate — not confirmed':'Multiple listed candidates',rows:complete?rows:[],partialRows:complete?[]:rows,resolved,unmatched,uncertain,complete};
}
function explicitAreaCandidates(observation,routes,region=''){
 const n=labelKey(observation?.name);if(!n)return [];
 return routes.filter(r=>labelKey(r.name)===n&&(!region||labelKey(r.region)===labelKey(region))).map(r=>({id:r.id,name:r.name,region:r.region}));
}
// Personal encounter exports are counters, not guaranteed location history. Inspect shape
// only, without returning any private values or guessing the meaning of fields.
function encounterExportShape(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return [];
 return Object.entries(data).slice(0,100).map(([category,r])=>{const keys=a=>[...new Set((Array.isArray(a)?a.slice(0,500):[]).flatMap(x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x):[]))].sort().slice(0,100);return {category,total:Number.isSafeInteger(r?.total_encounter)?r.total_encounter:null,historyCount:Array.isArray(r?.history)?r.history.length:0,dataCount:Array.isArray(r?.data)?r.data.length:0,historyFields:keys(r?.history),dataFields:keys(r?.data)}});
}


// Provisional GTL grammar, not verified against real client log samples.
// Only explicit completed own-account purchases/sales; no listings, advertisements or guessed quantities.
const safeLabel=(v,max=150)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v);
function gtlInteger(v,max=1000000000){
 const s=String(v??'').trim();if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s))throw Error('Enter an explicit whole number');
 const n=Number(s.replace(/,/g,''));if(!Number.isSafeInteger(n)||n<0||n>max)throw Error('Amount outside supported range');return n;
}
function logTrade(row){
 if(row?.channel!=='system'||!safeLabel(row.text,2000))return null;
 const m=/^GTL: You (bought|sold) (?:(\d+(?:,\d{3})*)\s*[x×]\s*)?(.{1,150}?) for (?:₽|¥|Poké¥)?\s*(\d+(?:,\d{3})*)\s*(?:Pokéyen|Pokeyen|PokéDollars)?(?:\s*(total|each))?[!.]$/iu.exec(row.text.trim());
 if(!m||!safeLabel(m[3]))return null;
 try{const qty=m[2]?gtlInteger(m[2],1000000):null,amount=gtlInteger(m[4]);if(qty===0||amount===0)return null;
 return {side:m[1].toLowerCase()==='bought'?'buy':'sell',label:m[3].trim(),quantity:qty,amount,basis:m[5]?.toLowerCase()??null,line:row.line,printedTime:row.printedTime??null};}catch{return null}
}
function tradeIdentity(label,items,species){
 const find=rows=>rows.filter(x=>Number.isSafeInteger(x.id)&&labelKey(x.name)===labelKey(label));
 const a=find(items||[]),b=find(species||[]);
 if(a.length===1&&!b.length)return {kind:'item',id:a[0].id,name:a[0].name};
 if(b.length===1&&!a.length)return {kind:'pokemon',id:b[0].id,name:b[0].name};
 return null;
}
function reviewTrade(candidate,input,items,species,now=Date.now()){
 if(!candidate||!['buy','sell'].includes(candidate.side)||input.confirmed!==true||!safeLabel(candidate.label))throw Error('Confirm your own completed GTL transaction');
 const target=tradeIdentity(candidate.label,items,species);if(!target)throw Error('Exact item or Pokémon identity unresolved; do not save as a price reference');
 const qty=gtlInteger(input.quantity,1000000),amount=gtlInteger(candidate.amount),basis=input.basis,at=Date.parse(input.at);
 if(qty<1||amount<1||candidate.quantity!==null&&candidate.quantity!==qty||!['total','each'].includes(basis)||candidate.basis&&candidate.basis!==basis||!Number.isFinite(at)||at<=0||at>now||target.kind==='pokemon'&&qty!==1)throw Error('Review explicit quantity, amount basis and actual timestamp');
 const total=basis==='each'?amount*qty:amount;
 if(!Number.isSafeInteger(total)||total>1e12)throw Error('Transaction total outside supported range');
 const fee=input.fee===''||input.fee==null?null:gtlInteger(input.fee);
 if(candidate.side==='sell'&&fee!==null&&fee>total)throw Error('Fee exceeds sale amount; review actual evidence');
 const reference=String(input.reference??'').trim();if(reference&&!safeLabel(reference,100))throw Error('Invalid transaction reference');
 return {side:candidate.side,kind:target.kind,subjectId:target.id,name:target.name,quantity:qty,total,unit:total/qty,fee,at,reference:reference||null,source:'reviewed-local-gtl-log',priceComparable:target.kind==='item'};
}
function appendTrade(rows,trade){
 if(!Array.isArray(rows)||!trade||rows.length>=3000)throw Error('Local GTL history limit reached');
 const key=JSON.stringify([trade.side,trade.kind,trade.subjectId,trade.quantity,trade.total,trade.at,trade.reference]);
 if(rows.some(x=>x.key===key))return {rows,duplicate:true};
 // A distinct confirmed transaction reference is needed for indistinguishable same-time fills.
 if(rows.some(x=>x.side===trade.side&&x.kind===trade.kind&&x.subjectId===trade.subjectId&&x.quantity===trade.quantity&&x.total===trade.total&&x.at===trade.at&&(!x.reference||!trade.reference)))throw Error('Possible duplicate transaction; review before saving');
 return {rows:[...rows,{...trade,key}],duplicate:false};
}
// Use only the full printed local date/time; reject rollover and ambiguous clock folds.
function tradePrintedTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value))return null;
 const parts=value.match(/\d+/g).map(Number),d=new Date(value.replace(' ','T'));
 const same=t=>[t.getFullYear(),t.getMonth()+1,t.getDate(),t.getHours(),t.getMinutes(),t.getSeconds()].every((v,i)=>v===parts[i]);
 if(!Number.isFinite(+d)||!same(d))return null;
 for(const minutes of [-120,-60,-30,30,60,120])if(same(new Date(+d+minutes*60000)))return null;
 return d.toISOString();
}
// Batch preview uses the existing exact identity and duplicate rules; no raw lines saved.
function batchTrades(rows,existing,items,species,now=Date.now()){
 if(!Array.isArray(rows)||!Array.isArray(existing))throw Error('Invalid local log snapshot');
 let next=existing,added=0,duplicates=0;const pending=[];
 for(const row of rows){
  const c=logTrade(row);if(!c)continue;
  const at=tradePrintedTime(c.printedTime),target=tradeIdentity(c.label,items,species);
  const reason=!target?'Exact reference unresolved':c.quantity===null?'Quantity not explicit':!c.basis?'Amount basis not explicit':!at?'Full unambiguous local date/time unavailable':'';
  if(reason){pending.push({line:c.line,reason});continue}
  try{
   const trade=reviewTrade(c,{confirmed:true,quantity:c.quantity,basis:c.basis,at,fee:null,reference:null},items,species,now);
   const q=appendTrade(next,trade);next=q.rows;if(q.duplicate)duplicates++;else added++;
  }catch{pending.push({line:c.line,reason:'Conflicting, invalid or unsupported transaction'});}
 }
 return {rows:next,added,duplicates,pending};
}
function tradePrices(rows){
 const groups=new Map();for(const r of rows||[]){if(r.priceComparable!==true||r.kind!=='item'||!['buy','sell'].includes(r.side)||!(r.quantity>0)||!(r.total>0))continue;
 const key=JSON.stringify([r.subjectId,r.side]),g=groups.get(key)||{id:r.subjectId,name:r.name,side:r.side,count:0,qty:0,total:0,latest:null,low:Infinity,high:0};
 g.count++;g.qty+=r.quantity;g.total+=r.total;g.low=Math.min(g.low,r.total/r.quantity);g.high=Math.max(g.high,r.total/r.quantity);if(!g.latest||r.at>g.latest.at)g.latest={at:r.at,unit:r.total/r.quantity};groups.set(key,g)}
 return [...groups.values()].map(g=>({...g,weighted:g.total/g.qty})).sort((a,b)=>a.name.localeCompare(b.name)||a.side.localeCompare(b.side));
}


// Recent, exact item IDs only. Purchase estimates round up; sale estimates round down.
// Do not mix sides, substitute Pokémon, infer fees, or turn stale observations into live quotes.
function planningQuotes(rows,items,{side='buy',days=30,mode='weighted'}={},now=Date.now()){
 if(!['buy','sell'].includes(side)||!['weighted','latest'].includes(mode)||!Number.isInteger(Number(days))||days<1||days>365||!Number.isFinite(now))throw Error('Invalid observed price policy');
 const by=new Map();for(const i of items||[]){if(!Number.isSafeInteger(i.id)||!safeLabel(i.name))continue;by.set(i.id,by.has(i.id)?null:i)}
 const cutoff=now-Number(days)*86400000,usable=(rows||[]).filter(r=>r?.source==='reviewed-local-gtl-log'&&r.side===side&&r.kind==='item'&&r.priceComparable===true&&by.get(r.subjectId)&&labelKey(by.get(r.subjectId).name)===labelKey(r.name)&&Number.isSafeInteger(r.quantity)&&r.quantity>0&&Number.isSafeInteger(r.total)&&r.total>0&&Number.isFinite(r.at)&&r.at>=cutoff&&r.at<=now);
 return Object.fromEntries(tradePrices(usable).flatMap(g=>{const raw=mode==='latest'?g.latest.unit:g.weighted,price=side==='buy'?Math.ceil(raw):Math.floor(raw);return price>0&&price<=1e9?[[g.id,{price,side,mode,samples:g.count,quantity:g.qty,latestAt:g.latest.at,days:Number(days),name:g.name,source:'private historical completed GTL transactions'}]]:[]}));
}
function planningPrices(manual,observed){
 const prices={},sources={};
 for(const [id,q] of Object.entries(observed||{})){if(Number.isSafeInteger(q?.price)&&q.price>0&&q.price<=1e9){prices[id]=q.price;sources[id]=q}}
 for(const [id,v] of Object.entries(manual||{})){if(v===''||v==null)continue;if(!Number.isSafeInteger(Number(v))||Number(v)<0||Number(v)>1e9)throw Error('Invalid manual item price');prices[id]=Number(v);sources[id]={source:'manual quote',price:Number(v)}}
 return {prices,sources};
}
function inventoryEstimate(stock,quotes){
 const rows=[],seen=new Set();let known=0,unknown=0;
 for(const x of stock||[]){if(!Number.isSafeInteger(x.id)||!Number.isSafeInteger(x.qty)||x.qty<0||seen.has(x.id))throw Error('Invalid inventory record');seen.add(x.id);if(!x.qty)continue;
 const q=quotes?.[x.id],value=q?x.qty*q.price:null;if(value!==null&&!Number.isSafeInteger(value))throw Error('Inventory estimate exceeds safe range');if(value===null)unknown++;else{known+=value;if(!Number.isSafeInteger(known))throw Error('Inventory estimate exceeds safe range')}rows.push({id:x.id,qty:x.qty,quote:q??null,value})}
 return {rows,known,unknown,total:unknown?null:known};
}


// Cost-basis assignments are explicitly reviewed, not inferred from matching species
// or from FIFO. All quantities are virtual transaction lots, not current bag contents.
function tradeLots(trades,links,now=Date.now(),production=[]){
 if(!Array.isArray(trades)||trades.length>3000||!Array.isArray(links)||links.length>10000)throw Error('Invalid transaction reconciliation');
 const by=new Map(),used=new Map(),sales=new Map(),pairs=new Set();
 for(const r of [...trades,...productionRows(production,now)]){
  if(!['reviewed-local-gtl-log','reviewed-production'].includes(r?.source)||r.kind!=='item'||r.priceComparable!==true)continue;
  if(typeof r.key!=='string'||!r.key||by.has(r.key)||!['buy','sell'].includes(r.side)||!Number.isSafeInteger(r.subjectId)||!Number.isSafeInteger(r.quantity)||r.quantity<1||!Number.isSafeInteger(r.total)||r.total<(r.source==='reviewed-production'?0:1)||r.total>1e12||!Number.isFinite(r.at)||r.at<=0||r.at>now||!(r.fee===null||Number.isSafeInteger(r.fee)&&r.fee>=0&&r.fee<=1e9)||r.side==='sell'&&r.fee!==null&&r.fee>r.total)throw Error('Invalid or duplicate item transaction; review history');
  by.set(r.key,r);
  if(r.side==='sell')sales.set(r.key,{sale:r,matched:0,knownCost:0,costUnknown:false,links:[]});
 }
 // Cumulative integer apportionment conserves the original lot total to the last unit.
 const alloc=(total,qty,from,n)=>Number(BigInt(total)*BigInt(from+n)/BigInt(qty)-BigInt(total)*BigInt(from)/BigInt(qty));
 // Reserve reviewed consumed purchases before sale allocations; included in the
 // declared batch material cost, never added twice. Nested production is not inferred.
 const materialRows=[];
 for(const batch of production.slice().sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key))){
  const inputs=batch.inputs??[];if(!Array.isArray(inputs)||inputs.length>1000)throw Error('Invalid material assignments');
  let cost=0;const seen=new Set();
  for(const l of inputs){
   const b=by.get(l.buy),q=l.qty,old=used.get(l.buy)||0;
   if(!b||b.source!=='reviewed-local-gtl-log'||b.side!=='buy'||b.at>=batch.at||b.fee===null||l.confirmed!==true||seen.has(l.buy)||!Number.isSafeInteger(q)||q<1||old+q>b.quantity)throw Error('Invalid or reused production material lot; review earlier purchase and fees');
   seen.add(l.buy);used.set(l.buy,old+q);
   const allocated=alloc(b.total,b.quantity,old,q)+alloc(b.fee,b.quantity,old,q);cost+=allocated;
   materialRows.push({batch:batch.key,buy:b.key,qty:q,cost:allocated});
  }
  if(cost>batch.costs.materials)throw Error('Linked material cost exceeds recorded batch material costs');
 }
 for(const l of links){
  const b=by.get(l?.buy),s=by.get(l?.sell),q=l?.qty,pair=JSON.stringify([l?.buy,l?.sell]);
  if(!b||!s||b.side!=='buy'||s.side!=='sell'||b.subjectId!==s.subjectId||labelKey(b.name)!==labelKey(s.name)||b.at>=s.at||l.confirmed!==true||pairs.has(pair)||!Number.isSafeInteger(q)||q<1)throw Error('Invalid cost-basis assignment; review matching earlier purchase and sale');
  const old=used.get(b.key)||0,z=sales.get(s.key);
  if(old+q>b.quantity||z.matched+q>s.quantity)throw Error('Assignment exceeds remaining purchase or sale quantity');
  pairs.add(pair);used.set(b.key,old+q);z.matched+=q;
  const base=alloc(b.total,b.quantity,old,q),fee=b.fee===null?null:alloc(b.fee,b.quantity,old,q);
  z.knownCost+=base+(fee??0);z.costUnknown||=fee===null;
  z.links.push({buy:b.key,qty:q,cost:fee===null?null:base+fee,knownCost:base+(fee??0)});
 }
 const buys=[...by.values()].filter(r=>r.side==='buy').map(r=>({trade:r,assigned:used.get(r.key)||0,remaining:r.quantity-(used.get(r.key)||0)}));
 const result=[...sales.values()].map(z=>{const complete=z.matched===z.sale.quantity&&!z.costUnknown&&z.sale.fee!==null;return {...z,unmatched:z.sale.quantity-z.matched,netProceeds:z.sale.fee===null?null:z.sale.total-z.sale.fee,profit:complete?z.sale.total-z.sale.fee-z.knownCost:null}});
 let knownProfit=0;for(const z of result)if(z.profit!==null){knownProfit+=z.profit;if(!Number.isSafeInteger(knownProfit))throw Error('Profit exceeds safe calculation range')}
 return {buys,sales:result,materialRows,knownProfit,unresolved:result.filter(x=>x.profit===null).length,fullyMatched:result.filter(x=>x.profit!==null).length};
}
function addTradeLink(trades,links,input,now=Date.now(),production=[]){
 const qty=gtlInteger(input.qty,1000000);
 if(input.confirmed!==true||qty<1)throw Error('Confirm these actual purchased units were sold and amounts are gross before fees');
 const next=[...links,{buy:input.buy,sell:input.sell,qty,confirmed:true}];tradeLots(trades,next,now,production);return next;
}
function reconcileTradeStock(lots,stock){
 const groups=new Map(),manual=new Map();
 for(const x of stock||[]){if(!Number.isSafeInteger(x.id)||!Number.isSafeInteger(x.qty)||x.qty<0||manual.has(x.id))throw Error('Invalid recorded stock');manual.set(x.id,x.qty)}
 for(const b of lots.buys){const x=groups.get(b.trade.subjectId)||{id:b.trade.subjectId,name:b.trade.name,unassigned:0,unmatchedSales:0};x.unassigned+=b.remaining;groups.set(x.id,x)}
 for(const s of lots.sales){const x=groups.get(s.sale.subjectId)||{id:s.sale.subjectId,name:s.sale.name,unassigned:0,unmatchedSales:0};x.unmatchedSales+=s.unmatched;groups.set(x.id,x)}
 return [...groups.values()].map(x=>({...x,recordedStock:manual.has(x.id)?manual.get(x.id):null,difference:manual.has(x.id)?manual.get(x.id)-x.unassigned:null})).sort((a,b)=>a.name.localeCompare(b.name));
}


// Exact attribute groups only: historical completed trades, never available parents/listings.
function pokemonTradeAttributes(trade,input){
 if(trade?.kind!=='pokemon'||trade.quantity!==1||input.confirmed!==true)throw Error('Confirm the exact Pokémon sold or purchased using retained transaction evidence');
 const iv=String(input.iv??'').trim().split('/').map(x=>gtlInteger(x,31)),ev=String(input.ev??'').trim().split('/').map(x=>gtlInteger(x,252));
 if(iv.length!==6||ev.length!==6||ev.reduce((a,b)=>a+b,0)>510)throw Error('Enter all six IVs and EVs; HP/Atk/Def/SpA/SpD/Spe');
 const level=gtlInteger(input.level,100),form=String(input.form??'').trim(),nature=String(input.nature??'').trim(),ability=String(input.ability??'').trim(),gender=input.gender,variant=input.variant,breed=input.breed;
 if(level<1||!safeLabel(form,80)||!safeLabel(nature,40)||!safeLabel(ability,80)||!['male','female','genderless'].includes(gender)||!['ordinary','shiny','alpha','shiny-alpha'].includes(variant)||!['eligible','ineligible'].includes(breed))throw Error('All comparison attributes must be explicitly verified');
 return {iv,ev,level,form,nature,ability,gender,variant,breed,confirmed:true};
}
function pokemonTradeGroups(trades){
 const groups=new Map();
 for(const r of trades||[]){
 if(r.source!=='reviewed-local-gtl-log'||r.kind!=='pokemon'||r.quantity!==1||!['buy','sell'].includes(r.side)||!Number.isSafeInteger(r.total)||r.total<=0||!Number.isFinite(r.at)||!r.attributes)continue;
 let a;try{a=pokemonTradeAttributes(r,{...r.attributes,iv:r.attributes.iv.join('/'),ev:r.attributes.ev.join('/')})}catch{continue}
 const key=JSON.stringify([r.subjectId,labelKey(r.name),r.side,a.iv,a.ev,a.level,labelKey(a.form),labelKey(a.nature),labelKey(a.ability),a.gender,a.variant,a.breed]),g=groups.get(key)||{name:r.name,subjectId:r.subjectId,side:r.side,attributes:a,count:0,total:0,low:Infinity,high:0,latest:null};
 g.count++;g.total+=r.total;g.low=Math.min(g.low,r.total);g.high=Math.max(g.high,r.total);if(!g.latest||r.at>g.latest.at)g.latest={at:r.at,price:r.total};groups.set(key,g)
 }
 return [...groups.values()].map(x=>({...x,average:x.total/x.count})).sort((a,b)=>a.name.localeCompare(b.name)||b.latest.at-a.latest.at);
}
function correctTradeFee(rows,key,fee,confirmed){
 const x=rows.find(r=>r.key===key);if(!x||confirmed!==true)throw Error('Confirm the actual gross amount and fee from transaction evidence');
 const n=fee===''||fee==null?null:gtlInteger(fee);
 if(x.side==='sell'&&n!==null&&n>x.total)throw Error('Fee exceeds gross sale proceeds');
 return rows.map(r=>r.key===key?{...r,fee:n}:r);
}


function productionLot(input,items,now=Date.now()){
 if(input.confirmed!==true||!['farm','craft','other'].includes(input.kind)||!safeLabel(input.id,100)||!safeLabel(input.reference,150))throw Error('Confirm one actual completed output batch and its allocated costs');
 const id=gtlInteger(input.subjectId),hits=items.filter(x=>x.id===id),quantity=gtlInteger(input.quantity,1000000),at=Date.parse(input.at);
 if(hits.length!==1||quantity<1||!Number.isFinite(at)||at<=0||at>now)throw Error('Choose exact output item, actual quantity and completion time');
 const costs={materials:gtlInteger(input.materials),tools:gtlInteger(input.tools),fees:gtlInteger(input.fees),other:gtlInteger(input.other)};
 return {key:'production:'+input.id,kind:input.kind,subjectId:id,name:hits[0].name,quantity,at,reference:input.reference.trim(),costs,confirmed:true};
}
function productionRows(lots,now){
 if(!Array.isArray(lots)||lots.length>1000)throw Error('Invalid production lots');
 const refs=new Set();
 return lots.map(x=>{
 if(!x||!['farm','craft','other'].includes(x.kind)||x.confirmed!==true||!safeLabel(x.reference)||typeof x.key!=='string'||!x.key.startsWith('production:')||!Number.isSafeInteger(x.subjectId)||!safeLabel(x.name)||!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>1000000||!Number.isFinite(x.at)||x.at<=0||x.at>now)throw Error('Invalid production batch');
 const ref=labelKey(x.reference);if(refs.has(ref))throw Error('Duplicate production batch reference');refs.add(ref);
 const total=['materials','tools','fees','other'].reduce((n,k)=>n+gtlInteger(x.costs?.[k]),0);
 return {key:x.key,source:'reviewed-production',kind:'item',side:'buy',subjectId:x.subjectId,name:x.name,quantity:x.quantity,total,fee:0,at:x.at,priceComparable:true,productionKind:x.kind,reference:x.reference};
 });
}
function priceTrend(rows,id,days=30,now=Date.now()){
 if(!Number.isSafeInteger(id)||!Number.isInteger(Number(days))||days<1||days>365||!Number.isFinite(now))throw Error('Invalid price trend');
 const buckets=new Map(),cutoff=now-Number(days)*86400000;
 for(const r of rows||[]){if(r?.source!=='reviewed-local-gtl-log'||r.kind!=='item'||r.priceComparable!==true||r.subjectId!==id||!['buy','sell'].includes(r.side)||!Number.isSafeInteger(r.quantity)||r.quantity<=0||!Number.isSafeInteger(r.total)||r.total<=0||!Number.isFinite(r.at)||r.at<cutoff||r.at>now)continue;
 const date=new Date(r.at).toISOString().slice(0,10),k=JSON.stringify([date,r.side]),x=buckets.get(k)||{date,side:r.side,count:0,quantity:0,total:0,low:Infinity,high:0};
 x.count++;x.quantity+=r.quantity;x.total+=r.total;x.low=Math.min(x.low,r.total/r.quantity);x.high=Math.max(x.high,r.total/r.quantity);buckets.set(k,x)}
 return [...buckets.values()].map(x=>({...x,weighted:x.total/x.quantity})).sort((a,b)=>a.date.localeCompare(b.date)||a.side.localeCompare(b.side));
}


// Completed project cash is evidence, not the total economic cost of an owned parent.
// Require explicit additional costs, and revalidate the saved project against each sale.
function breedingSaleBasis(project,optimizer){
 if(!project||project.closedForRecoveryV5||!optimizer.stepProgress(project).complete)throw Error('Complete the actual breeding project before assigning sale costs');
 const root=project.completedSteps?.find(x=>x.stepId==='root'),e=project.evolutionCompletion,c=optimizer.projectCosts(project);
 if(!root?.offspring?.id||!Number.isSafeInteger(root.offspring.speciesId)||!Number.isFinite(root.at)||c.blocked||c.pendingIntermediateEvolutions||!Number.isSafeInteger(c.actualCash)||c.actualCash<0)throw Error('Project output or costs need review');
 if(root.offspring.speciesId!==project.targetId&&(!e||e.offspringId!==root.offspring.id||e.speciesId!==project.targetId))throw Error('Record actual final evolution first');
 const at=Math.max(root.at,e?.at||0,...(project.completedSteps||[]).map(x=>x.at),...(project.intermediateEvolutionsV5||[]).map(x=>x.at));
 if(!Number.isFinite(at)||at<=0)throw Error('Invalid project completion time');
 return {projectId:project.id,objectId:root.offspring.id,speciesId:e?.speciesId??root.offspring.speciesId,at,cash:c.actualCash,fingerprint:JSON.stringify([project.id,project.completedSteps,project.intermediateEvolutionsV5||[],e||null,project.targetId])};
}
function breedingSaleReview(trades,projects,links,optimizer){
 if(!Array.isArray(links)||links.length>1000)throw Error('Invalid breeding sale links');
 const used=new Set(),sold=new Set(),projectIds=new Set(),rows=[];
 for(const l of links){
 const sale=trades.find(x=>x.key===l.sale),p=projects.find(x=>x.id===l.projectId);
 if(!sale||sale.source!=='reviewed-local-gtl-log'||sale.kind!=='pokemon'||sale.side!=='sell'||sale.quantity!==1||!Number.isSafeInteger(sale.total)||sale.total<=0||!Number.isFinite(sale.at)||l.confirmed!==true||!safeLabel(l.objectId,150)||sold.has(l.sale)||used.has(l.objectId)||projectIds.has(l.projectId))throw Error('Duplicate or invalid breeding sale assignment');
 sold.add(l.sale);used.add(l.objectId);projectIds.add(l.projectId);
 let basis=null;try{basis=breedingSaleBasis(p,optimizer)}catch{}
 const extra=l.extraCost,valid=!!basis&&basis.fingerprint===l.fingerprint&&basis.objectId===l.objectId&&basis.speciesId===sale.subjectId&&basis.at<sale.at&&Number.isSafeInteger(extra)&&extra>=0&&extra<=1e9;
 const feeKnown=Number.isSafeInteger(sale.fee)&&sale.fee>=0&&sale.fee<=sale.total;
 rows.push({link:l,sale,basis,status:!valid?'Project changed or missing — review again':!feeKnown?'Sale fee unknown':'Reviewed cost assignment',profit:valid&&feeKnown?sale.total-sale.fee-basis.cash-extra:null});
 }
 return {rows,knownProfit:rows.reduce((n,x)=>n+(x.profit??0),0),unresolved:rows.filter(x=>x.profit===null).length};
}
function linkBreedingSale(trades,projects,links,input,optimizer){
 if(input.confirmed!==true)throw Error('Confirm exact sold individual and all additional costs not already in project cash');
 const p=projects.find(x=>x.id===input.projectId),s=trades.find(x=>x.key===input.sale),b=breedingSaleBasis(p,optimizer),extraCost=gtlInteger(input.extraCost);
 if(!s||s.kind!=='pokemon'||s.side!=='sell'||s.subjectId!==b.speciesId||s.at<=b.at)throw Error('Choose the completed project for this exact later sale');
 const next=[...links,{sale:s.key,projectId:b.projectId,objectId:b.objectId,fingerprint:b.fingerprint,extraCost,confirmed:true}];
 const q=breedingSaleReview(trades,projects,next,optimizer);if(!q.rows.at(-1).basis||q.rows.at(-1).status.startsWith('Project changed'))throw Error('Project verification failed');return next;
}


function addMaterialLink(trades,sales,production,input,now=Date.now()){
 const qty=gtlInteger(input.qty,1000000);
 if(input.confirmed!==true||qty<1||!production.some(x=>x.key===input.batch))throw Error('Confirm material units actually consumed in this completed batch');
 const next=production.map(x=>x.key===input.batch?{...x,inputs:[...(x.inputs||[]),{buy:input.buy,qty,confirmed:true}]}:x);
 tradeLots(trades,sales,now,next);return next;
}


// Exact provisional personal event grammars. Candidates never change trackers.
// No nickname, partial-name or fuzzy matching; only explicit completed actions.
function logTrackerEvent(row){
 if(!row||!['system','battle'].includes(row.channel)||!safeLabel(row.text,2000))return null;
 const body=row.text.trim();
 const forms=[
 ['catch',/^You (?:caught|captured) (?:a wild )?(.{1,100}?)[!.]$/iu],
 ['victory',/^You defeated (.{1,120}?)[!.]$/iu],
 ['item',/^You (?:obtained|picked up) (?:(\d+(?:,\d{3})*)\s*[x×]\s*)?(.{1,150}?)[!.]$/iu],
 ['water',/^You watered (.{1,100}?)[!.]$/iu],
 ['harvest',/^You harvested (\d+(?:,\d{3})*)\s*[x×]\s*(.{1,100}?)[!.]$/iu]
 ];
 for(const [kind,re] of forms){if(['item','water','harvest'].includes(kind)&&row.channel!=='system')continue;const m=re.exec(body);if(!m)continue;const name=kind==='item'||kind==='harvest'?m[2]:m[1];if(!safeLabel(name))return null;let qty=null;try{if((kind==='item'||kind==='harvest')&&m[1])qty=gtlInteger(m[1],1000000)}catch{return null}if(qty===0)return null;return {kind,name:name.trim(),qty,line:row.line,printedTime:row.printedTime??null}}
 return null;
}
function trackerTargets(candidate,refs,filters={}){
 if(!candidate||!safeLabel(candidate.name))return [];
 const eq=x=>labelKey(x)===labelKey(candidate.name);
 if(candidate.kind==='catch')return (refs.species||[]).filter(x=>Number.isSafeInteger(x.id)&&x.id>=1&&x.id<=649&&eq(x.name)).map(x=>({id:String(x.id),name:x.name,kind:'catch'}));
 if(candidate.kind==='victory')return (refs.activities||[]).filter(x=>refs.rematch.kind(x.id)&&x.eligible!==false&&eq(x.name)&&(!filters.region||filters.region===x.region)).map(x=>({id:x.id,name:x.name,region:x.region,location:x.location??null,kind:'victory'}));
 if(candidate.kind==='item'||candidate.kind==='harvest')return (refs.items||[]).filter(x=>Number.isSafeInteger(x.id)&&eq(x.name)).map(x=>({id:String(x.id),name:x.name,kind:candidate.kind}));
 return [];
}
function reviewTrackerEvent(candidate,input,refs,now=Date.now()){
 if(input.confirmed!==true)throw Error('Confirm the event belongs to this character and is an actual completed action');
 const at=Date.parse(input.at),hits=trackerTargets(candidate,refs,{region:input.region});
 if(!Number.isFinite(at)||at<=0||at>now)throw Error('Enter actual event time');
 if(hits.length!==1||hits[0].id!==String(input.target))throw Error('Exact unique event identity is required; narrow region or review manually');
 const target=hits[0],reference=String(input.reference??'').trim();if(reference&&!safeLabel(reference,100))throw Error('Invalid event reference');
 const key=JSON.stringify([candidate.kind,target.id,at]);
 return {key,kind:candidate.kind,targetId:target.id,name:target.name,at,qty:candidate.qty??null,reference:reference||null,source:'reviewed-local-log'};
}
function applyTrackerEvent(review,existing,refs,now=Date.now()){
 const events=existing.events||[],dex=existing.dex||{},records=existing.records||{};
 if(!review||review.source!=='reviewed-local-log'||!Number.isFinite(review.at)||review.at<=0||review.at>now||!['catch','victory','item','harvest'].includes(review.kind))throw Error('Invalid reviewed event');
 if(events.some(x=>x.key===review.key))return {events,dex,records,duplicate:true,status:'Already applied'};
 if(events.length>=3000)throw Error('Reviewed tracker history limit reached');
 let nextDex=dex,nextRecords=records,status='Recorded evidence only — no inventory change';
 if(review.kind==='catch'){
 const id=Number(review.targetId),hit=(refs.species||[]).filter(x=>x.id===id&&labelKey(x.name)===labelKey(review.name));if(hit.length!==1||id<1||id>649)throw Error('Species reference changed');
 nextDex={...dex,[id]:{...dex[id],seen:true,ot:true}};status='Pokédex seen and OT catch recorded';
 }else if(review.kind==='victory'){
 const a=(refs.activities||[]).filter(x=>x.id===review.targetId&&labelKey(x.name)===labelKey(review.name));
 if(a.length!==1||!refs.rematch.kind(a[0].id)||a[0].eligible===false)throw Error('Opponent reference changed');
 if(refs.rematch.kind(a[0].id)==='gym'&&refs.completedRegions?.[a[0].region]!==true)throw Error('Regional League completion is not confirmed');
 if(Number(records[a[0].id]?.last||0)>=review.at)status='Historical victory recorded; newer or identical timer preserved';
 else {nextRecords=refs.rematch.recordWin(a[0],records,review.at,now);status='Individual victory timer updated'}
 }
 return {events:[...events,{...review,status}],dex:nextDex,records:nextRecords,duplicate:false,status};
}


// Preview a batch of exact dated actions; victories require a separate rematch confirmation.
function batchTrackerEvents(rows,existing,refs,{mode='actions',activeRun=false,now=Date.now()}={}){
 if(!Array.isArray(rows)||!['actions','rematches'].includes(mode))throw Error('Invalid log action batch');
 let next={events:existing.events||[],dex:existing.dex||{},records:existing.records||{}};
 let added=0,duplicates=0;const pending=[],groups=new Map(),accepted=[];
 for(const row of rows){
  const c=logTrackerEvent(row);
  if(!c||(mode==='rematches'?(c.kind!=='victory'):c.kind==='victory'))continue;
  const hits=trackerTargets(c,refs),at=tradePrintedTime(c.printedTime);
  const reason=c.kind==='water'?'Whole-bed watering needs separate care evidence':mode==='rematches'&&activeRun?'Active earnings run — keep victory and payout together':hits.length!==1?'Exact reference unresolved':!at?'Full unambiguous local date/time unavailable':'';
  if(reason){pending.push({line:c.line,reason});continue}
  try{
   const review=reviewTrackerEvent(c,{confirmed:true,target:hits[0].id,region:hits[0].region,at},refs,now);
   const g=groups.get(review.key)||[];g.push({review,line:c.line});groups.set(review.key,g);
  }catch{pending.push({line:c.line,reason:'Invalid or unsupported action'});}
 }
 for(const group of groups.values()){
  const {review,line}=group[0],prior=next.events.filter(x=>x.key===review.key);
  if([...group.map(x=>x.review),...prior].some(x=>x.qty!==review.qty||x.kind!==review.kind||x.targetId!==review.targetId||x.at!==review.at||labelKey(x.name)!==labelKey(review.name))){
   for(const x of group)pending.push({line:x.line,reason:'Conflicting action evidence'});continue;
  }
  try{
   const q=applyTrackerEvent(review,next,refs,now);
   if(q.duplicate)duplicates+=group.length;
   else{next={events:q.events,dex:q.dex,records:q.records};added++;duplicates+=group.length-1;accepted.push({...review,status:q.status});}
  }catch{for(const x of group)pending.push({line:x.line,reason:'Action not eligible for the existing tracker'});}
 }
 return {...next,added,duplicates,pending,accepted};
}
function itemCheckpointCandidates(event,routes,checks={},tools){
 if(event?.kind!=='item'||event.source!=='reviewed-local-log'||!safeLabel(event.name))return [];
 return routes.flatMap(route=>(route.items||[]).filter(x=>labelKey(x.name)===labelKey(event.name)&&!x.repeat&&!x.identityUnknown&&!x.stageUnresolved).map(x=>({key:JSON.stringify([route.id,'items',x.id]),routeId:route.id,region:route.region,area:route.name,name:x.name,location:x.location||'',floor:x.floor||'',kind:x.kind,status:tools.completion(route,'items',x,checks)})));
}
function reviewItemCheckpoint(event,input,routes,checks,assignments,tools){
 if(input.confirmed!==true||!event?.key||event.kind!=='item'||assignments.some(x=>x.event===event.key))throw Error('Confirm exact one-time collection source; event already assigned or invalid');
 const matches=itemCheckpointCandidates(event,routes,checks,tools).filter(x=>x.key===input.key);
 if(matches.length!==1)throw Error('No exact one-time item checkpoint');
 const x=matches[0],target=tools.checkpoint(routes,x.key);
 if(!target||x.status.done||x.status.excluded||x.status.conflict)throw Error('Checkpoint already complete or conflicts with another choice');
 const next=tools.setCompletion(target.route,'items',target.entry.id,checks,true);
 return {checks:next,assignments:[...assignments,{event:event.key,key:x.key}]};
}


// A unique catalog entry is a review suggestion, not proof of collection source.
function batchItemCheckpoints(events,routes,checks,assignments,tools){
 if(!Array.isArray(events)||!Array.isArray(assignments))throw Error('Invalid reviewed item history');
 let nextChecks=checks,nextAssignments=assignments;const pending=[],accepted=[],groups=new Map();let duplicates=0;
 const allNames=new Map();
 for(const route of routes)for(const item of route.items||[]){
  const name=labelKey(item.name);allNames.set(name,(allNames.get(name)||0)+1);
 }
 for(const event of events){
  if(event?.kind!=='item'||event.source!=='reviewed-local-log'||!event.key||!safeLabel(event.name))continue;
  if(assignments.some(x=>x.event===event.key)){duplicates++;continue}
  const hits=itemCheckpointCandidates(event,routes,checks,tools);
  const h=hits.length===1?hits[0]:null,target=h&&tools.checkpoint(routes,h.key);
  if(allNames.get(labelKey(event.name))!==1||!h||!target||target.entry.choiceGroup||h.status.done||h.status.excluded||h.status.conflict){
   pending.push({event:event.key,reason:'Source ambiguous, unavailable, choice-dependent or already complete'});continue;
  }
  const g=groups.get(h.key)||[];g.push({event,h});groups.set(h.key,g);
 }
 for(const g of groups.values()){
  if(g.length!==1){for(const x of g)pending.push({event:x.event.key,reason:'Multiple acquisitions could refer to this source'});continue}
  const {event,h}=g[0];
  try{
   const q=reviewItemCheckpoint(event,{key:h.key,confirmed:true},routes,nextChecks,nextAssignments,tools);
   nextChecks=q.checks;nextAssignments=q.assignments;accepted.push({...h,event:event.key,at:event.at});
  }catch{pending.push({event:event.key,reason:'Checkpoint changed or conflicts with reviewed history'});}
 }
 return {checks:nextChecks,assignments:nextAssignments,added:accepted.length,duplicates,pending,accepted};
}

// A log message never establishes which of several identical crops was watered.
// Existing whole-bed care batches only; partial plot care remains in its own tracker.
function logFarmCandidates(candidate,batches,catalog){
 if(!candidate||!['water','harvest'].includes(candidate.kind)||!safeLabel(candidate.name))return [];
 const name=labelKey(candidate.name);
 return (batches||[]).filter(b=>{
 const berry=(catalog||[]).filter(x=>labelKey(x.name)===labelKey(b.name));
 return !b.done&&typeof b.id==='string'&&safeLabel(b.location,120)&&berry.length===1&&
 (name===labelKey(b.name)||name===labelKey(b.name+' Berry')||name===labelKey(b.name+' Berries')||
 candidate.kind==='water'&&name===labelKey(b.location));
 }).map(b=>({id:b.id,name:b.name,location:b.location,plots:b.plots,start:b.start}));
}
function reviewFarmLog(candidate,input,batches,history,applied,catalog,personal,now=Date.now()){
 if(input.confirmed!==true||!candidate||!['water','harvest'].includes(candidate.kind))throw Error('Confirm the actual action for the entire existing bed');
 const at=Date.parse(input.at);
 if(!Number.isFinite(at)||at<=0||at>now)throw Error('Enter actual action time');
 const key=JSON.stringify([candidate.kind,labelKey(candidate.name),at,candidate.qty??null]);
 if(applied.some(x=>x.key===key))throw Error('This reviewed log action was already assigned');
 if(applied.length>=2000)throw Error('Log farm review limit reached');
 const hits=logFarmCandidates(candidate,batches,catalog).filter(x=>x.id===input.batchId);
 if(hits.length!==1)throw Error('Choose the exact matching existing bed');
 if(candidate.kind==='harvest'&&(!Number.isSafeInteger(candidate.qty)||candidate.qty<1||gtlInteger(input.quantity)!==candidate.qty))throw Error('Harvest quantity must match the reviewed message');
 const q=personal.farm(batches,history,catalog,{confirmed:true,kind:candidate.kind,id:input.batchId,at,checkHours:input.checkHours,quantity:input.quantity},now);
 if(!q.applied)throw Error('This bed action is already recorded');
 return {...q,appliedEvents:[...applied,{key,batchId:input.batchId,kind:candidate.kind,at,qty:candidate.qty??null,source:'reviewed-local-log'}]};
}


// Whole-bed suggestions require explicit review; neither moisture nor safe intervals are inferred.
function batchFarmLog(rows,batches,history,applied,catalog,personal,now=Date.now()){
 if(!Array.isArray(rows)||!Array.isArray(batches)||!Array.isArray(applied))throw Error('Invalid farm log history');
 let next={batches,history,appliedEvents:applied},duplicates=0;
 const pending=[],accepted=[],groups=new Map(),seen=new Set();
 for(const row of rows){
  const c=logTrackerEvent(row);if(!c||!['water','harvest'].includes(c.kind))continue;
  const at=tradePrintedTime(c.printedTime),t=Date.parse(at);
  if(!at||t<=0||t>now){pending.push({line:c.line,reason:'Full valid local date/time unavailable'});continue}
  const key=JSON.stringify([c.kind,labelKey(c.name),t,c.qty??null]);
  if(applied.some(x=>x.key===key)||seen.has(key)){duplicates++;continue}
  seen.add(key);
  const eligible=batches.filter(x=>Number.isFinite(x.start)&&x.start<=t&&(!x.done||x.done>=t));
  const hits=logFarmCandidates(c,eligible.map(x=>({...x,done:0})),catalog);
  if(hits.length!==1){pending.push({line:c.line,reason:'Exact whole-bed source unresolved'});continue}
  const bed=batches.find(x=>x.id===hits[0].id);
  if(!bed||bed.done){pending.push({line:c.line,reason:'Bed already closed'});continue}
  const groupKey=JSON.stringify([bed.id,t]),g=groups.get(groupKey)||[];
  g.push({c,at,t,bed});groups.set(groupKey,g);
 }
 for(const g of [...groups.values()].sort((a,b)=>a[0].t-b[0].t)){
  if(g.length!==1){for(const x of g)pending.push({line:x.c.line,reason:'Conflicting actions for this bed at the same time'});continue}
  const {c,at,t,bed}=g[0];
  const checkHours=bed.observation?.checkHours;
  if(c.kind==='water'&&(!Number.isFinite(checkHours)||checkHours<.25||checkHours>48)){
   pending.push({line:c.line,reason:'No previously chosen inspection interval'});continue;
  }
  if(c.kind==='harvest'&&(!Number.isSafeInteger(c.qty)||c.qty<1)){
   pending.push({line:c.line,reason:'Total harvest quantity unavailable'});continue;
  }
  try{
   const q=reviewFarmLog(c,{confirmed:true,batchId:bed.id,at,checkHours,quantity:c.qty},next.batches,next.history,next.appliedEvents,catalog,personal,now);
   next={batches:q.batches,history:q.history,appliedEvents:q.appliedEvents};
   accepted.push({line:c.line,kind:c.kind,name:bed.name,location:bed.location,plots:bed.plots,at:t,checkHours:c.kind==='water'?checkHours:null,quantity:c.kind==='harvest'?c.qty:null});
  }catch{pending.push({line:c.line,reason:'Action conflicts with saved bed care or is invalid'});}
 }
 return {...next,added:accepted.length,duplicates,pending,accepted};
}

// Provisional battle-specific payout messages. General receipts, GTL and item rewards
// are deliberately excluded. Nearby lines are suggestions, never proof of linkage.
function logPayout(row){
 if(!row||!['battle','system'].includes(row.channel)||!safeLabel(row.text,2000))return null;
 const m=/^You (?:received|earned) (?:¥|₽|Poké¥)?\s*(\d+(?:,\d{3})*)\s*(?:Pokéyen|Pokeyen|PokéDollars) (?:for winning|for winning the battle|from the battle)[!.]$/iu.exec(row.text.trim());
 if(!m)return null;
 try{return {amount:gtlInteger(m[1]),line:row.line,printedTime:row.printedTime??null}}catch{return null}
}
function payoutCandidates(victory,rows){
 if(victory?.kind!=='victory'||!Number.isSafeInteger(victory.line))return [];
 const out=[];
 for(const r of rows||[]){
 if(r.line<=victory.line)continue;
 if(r.line>victory.line+8)break;
 const e=logTrackerEvent(r);
 if(e?.kind==='victory'||logEncounter(r)||logLocation(r))break;
 const p=logPayout(r);if(p)out.push(p);
 }
 return out;
}
// A complete log can supply identity, gross payout and dates, but not battle duration.
function runPayoutSuggestion(victory,rows,existing,refs,now=Date.now()){
 const run=existing.run;
 if(!run||run.endedAt||!victory||victory.kind!=='victory')return null;
 const hits=trackerTargets(victory,refs),ps=payoutCandidates(victory,rows);
 if(hits.length!==1||ps.length!==1||!hits[0].region)return null;
 const h=hits[0],p=ps[0],at=tradePrintedTime(victory.printedTime),paidAt=tradePrintedTime(p.printedTime),t=Date.parse(at),pt=Date.parse(paidAt);
 if(!at||!paidAt||t<=0||t>now||pt<t||pt>now||pt-t>120000)return null;
 if(rows.some(row=>{const v=logTrackerEvent(row);return v?.kind==='victory'&&v.line!==victory.line&&tradePrintedTime(v.printedTime)===at}))return null;
 if(refs.rematch.kind(h.id)==='gym'&&refs.completedRegions?.[h.region]!==true)return null;
 if(t<run.startedAt||t<=(run.battles.at(-1)?.at??run.startedAt)||run.battles.some(x=>x.opponent===h.id)||run.battles.length>=300||Number(existing.records?.[h.id]?.last||0)>=t)return null;
 const key=JSON.stringify(['victory',h.id,t]),pkey=JSON.stringify([pt,p.amount]);
 if((existing.events||[]).some(x=>x.key===key)||(existing.payouts||[]).some(x=>x.key===pkey||x.victory===key))return null;
 return {target:h.id,name:h.name,region:h.region,location:h.location,at,paidAt,gross:p.amount,payoutLine:p.line};
}
function reviewRunPayout(victory,payout,input,existing,refs,now=Date.now()){
 if(input.confirmed!==true||!payout||!Number.isSafeInteger(payout.amount)||input.gross===''||gtlInteger(input.gross)!==payout.amount)throw Error('Confirm the exact payout for this personal victory');
 if(victory?.kind!=='victory'||!Number.isSafeInteger(victory.line)||!Number.isSafeInteger(payout.line)||payout.line<=victory.line||payout.line>victory.line+8)throw Error('Payout is not a nearby candidate for this victory');
 const review=reviewTrackerEvent(victory,input,refs,now),paidAt=Date.parse(input.paidAt);
 if(!Number.isFinite(paidAt)||paidAt<review.at||paidAt>now||paidAt-review.at>120000)throw Error('Verify payout time within two minutes after victory');
 const key=JSON.stringify([paidAt,payout.amount]),payouts=existing.payouts||[];
 if(payouts.some(x=>x.key===key||x.victory===review.key))throw Error('Payout or victory already assigned');
 const q=applyTrackerEvent(review,existing,refs,now);
 if(q.duplicate)throw Error('Victory already applied; use the existing record');
 const a=refs.activities.find(x=>x.id===review.targetId);
 if(Number(existing.records?.[a.id]?.last||0)>=review.at)throw Error('Victory already recorded or older than current record');
 const run=refs.rematch.runBattle(existing.run,a,{at:review.at,gross:payout.amount,battleMinutes:input.minutes},now);
 return {...q,run,payouts:[...payouts,{key,victory:review.key,runId:run.id,amount:payout.amount,paidAt,source:'reviewed-local-log'}]};
}


// Reviewed arrivals are historical area observations, not coordinates or proof of
// traversing any particular entrance, route, HM gate, or story milestone.
function reviewArrival(candidate,input,routes,history,now=Date.now()){
 if(candidate?.kind!=='explicit-area-candidate'||input.confirmed!==true||!safeLabel(candidate.name))throw Error('Confirm your actual arrival');
 const at=Date.parse(input.at),hits=explicitAreaCandidates(candidate,routes,input.region||'').filter(x=>x.id===input.routeId);
 if(!Number.isFinite(at)||at<=0||at>now||hits.length!==1)throw Error('Choose exact area and actual arrival time');
 const h=hits[0],key=JSON.stringify([h.id,at]);
 if(history.some(x=>x.key===key))return {history,duplicate:true};
 if(history.some(x=>x.at===at&&x.routeId!==h.id))throw Error('Conflicting arrivals at the same time; review existing evidence');
 if(history.length>=2000)throw Error('Reviewed arrival history limit reached');
 return {history:[...history,{key,routeId:h.id,region:h.region,name:h.name,at,source:'reviewed-local-log'}].sort((a,b)=>a.at-b.at),duplicate:false};
}
function latestArrival(history,routes){
 const x=(history||[]).slice().sort((a,b)=>b.at-a.at)[0];
 if(!x)return null;
 const matches=routes.filter(r=>r.id===x.routeId&&labelKey(r.name)===labelKey(x.name)&&labelKey(r.region)===labelKey(x.region));
 return matches.length===1?{...x,available:true}:{...x,available:false};
}
function logEvolution(row){
 if(row?.channel!=='system'||!safeLabel(row.text,2000))return null;
 const m=/^Your (.{1,100}?) evolved into (.{1,100}?)[!.]$/iu.exec(row.text.trim());
 if(!m||!safeLabel(m[1])||!safeLabel(m[2]))return null;
 return {kind:'evolution',from:m[1].trim(),to:m[2].trim(),line:row.line,printedTime:row.printedTime??null};
}
function evolutionCandidate(candidate,species){
 if(candidate?.kind!=='evolution')return null;
 const a=species.filter(x=>labelKey(x.name)===labelKey(candidate.from)),b=species.filter(x=>labelKey(x.name)===labelKey(candidate.to));
 if(a.length!==1||b.length!==1||a[0].id===b[0].id||!Number.isSafeInteger(a[0].id)||!Number.isSafeInteger(b[0].id)||a[0].id<1||a[0].id>649||b[0].id<1||b[0].id>649)return null;
 if(!(a[0].evolutions||[]).some(e=>e.id===b[0].id))return null;
 return {from:a[0].id,to:b[0].id,fromName:a[0].name,toName:b[0].name};
}
function reviewEvolution(candidate,input,species,names,existing,personal,now=Date.now()){
 const hit=evolutionCandidate(candidate,species),at=Date.parse(input.at);
 if(!hit||input.confirmed!==true||!Number.isFinite(at)||at<=0||at>now||labelKey(names[hit.from-1])!==labelKey(hit.fromName)||labelKey(names[hit.to-1])!==labelKey(hit.toName))throw Error('Confirm actual personal evolution and exact referenced species');
 const key=JSON.stringify([hit.from,hit.to,at]),events=existing.events||[];
 if(events.some(x=>x.key===key))return {...existing,duplicate:true};
 if(events.length>=2000)throw Error('Evolution log review limit reached');
 // No inferred OT credit, shiny, alpha, inventory identity or breeding completion.
 const q=personal.dex(existing.dex||{},existing.history||[],names,{kind:'evolution',species:hit.to,at,confirmed:true,ot:input.ot===true,shiny:false,alpha:false},now);
 if(!q.applied)throw Error('Evolution already recorded in personal history');
 return {dex:q.dex,history:q.history,events:[...events,{key,...hit,at,ot:input.ot===true,source:'reviewed-local-log'}],duplicate:false};
}


// Opening a reference is not a victory, an available rematch or proof of a live position.
// Batch exact dated arrivals and evolutions; no assumed region, OT credit or live position.
function batchArrivals(rows,routes,history,now=Date.now()){
 if(!Array.isArray(rows)||!Array.isArray(history))throw Error('Invalid arrival history');
 let next=history,added=0,duplicates=0;const pending=[],accepted=[],groups=new Map();
 for(const row of rows){
  const c=logLocation(row);if(!c)continue;
  const hits=explicitAreaCandidates(c,routes),at=tradePrintedTime(c.printedTime);
  if(!at||hits.length!==1){pending.push({line:c.line,reason:!at?'Full unambiguous local date/time unavailable':'Exact area unresolved'});continue}
  const g=groups.get(at)||[];g.push({c,hit:hits[0]});groups.set(at,g);
 }
 for(const [at,g] of groups){
  if(new Set(g.map(x=>x.hit.id)).size!==1){for(const x of g)pending.push({line:x.c.line,reason:'Conflicting arrivals at the same time'});continue}
  try{const q=reviewArrival(g[0].c,{confirmed:true,routeId:g[0].hit.id,at},routes,next,now);next=q.history;if(q.duplicate)duplicates+=g.length;else{added++;duplicates+=g.length-1;accepted.push(next.find(x=>x.routeId===g[0].hit.id&&x.at===Date.parse(at)));}}
  catch{for(const x of g)pending.push({line:x.c.line,reason:'Arrival conflicts with saved history or is invalid'});}
 }
 return {history:next,added,duplicates,pending,accepted};
}
function batchEvolutions(rows,species,names,existing,personal,now=Date.now()){
 let next={dex:existing.dex||{},history:existing.history||[],events:existing.events||[]},added=0,duplicates=0;
 const pending=[],accepted=[],groups=new Map();
 if(!Array.isArray(rows))throw Error('Invalid evolution snapshot');
 for(const row of rows){
  const c=logEvolution(row);if(!c)continue;
  const hit=evolutionCandidate(c,species),at=tradePrintedTime(c.printedTime);
  if(!hit||!at){pending.push({line:c.line,reason:!hit?'Exact direct evolution unresolved':'Full unambiguous local date/time unavailable'});continue}
  const key=JSON.stringify([hit.to,at]),g=groups.get(key)||[];g.push({c,hit,at});groups.set(key,g);
 }
 for(const g of groups.values()){
  if(new Set(g.map(x=>x.hit.from)).size!==1||next.events.some(e=>e.to===g[0].hit.to&&e.at===Date.parse(g[0].at)&&e.from!==g[0].hit.from)){for(const x of g)pending.push({line:x.c.line,reason:'Conflicting evolution evidence'});continue}
  try{const q=reviewEvolution(g[0].c,{confirmed:true,at:g[0].at,ot:false},species,names,next,personal,now);if(q.duplicate)duplicates+=g.length;else{next={dex:q.dex,history:q.history,events:q.events};added++;duplicates+=g.length-1;accepted.push(q.events.at(-1));}}
  catch{for(const x of g)pending.push({line:x.c.line,reason:'Evolution conflicts with saved history or is invalid'});}
 }
 return {...next,added,duplicates,pending,accepted};
}
function logChallenge(row){
 if(row?.channel!=='battle'||!safeLabel(row.text,2000))return null;
 const m=/^(?:You were challenged by (.{1,120}?)|(.{1,120}?) challenged you)[!.]$/iu.exec(row.text.trim());
 const name=m?.[1]||m?.[2];return safeLabel(name)?{kind:'challenge',name:name.trim(),line:row.line,printedTime:row.printedTime??null}:null;
}
function challengeMatches(candidate,routes,region='',routeId=''){
 if(candidate?.kind!=='challenge'||!safeLabel(candidate.name))return [];
 return routes.filter(r=>(!region||r.region===region)&&(!routeId||r.id===routeId)).flatMap(r=>(r.trainers||[]).filter(t=>!t.identityUnknown&&labelKey(t.name)===labelKey(candidate.name)).map(t=>({key:JSON.stringify([r.id,'trainers',t.id]),routeId:r.id,region:r.region,area:r.name,name:t.name,floor:t.floor||'',location:t.location||'',stageUnresolved:t.stageUnresolved===true})));
}
function reviewChallenge(candidate,input,routes,history,now=Date.now()){
 const at=Date.parse(input.at),hits=challengeMatches(candidate,routes).filter(x=>x.key===input.key);
 if(input.confirmed!==true||!Number.isFinite(at)||at<=0||at>now||hits.length!==1)throw Error('Confirm personal trainer challenge, exact area, identity and timestamp');
 const h=hits[0],key=JSON.stringify([h.key,at]);
 if(history.some(x=>x.key===key))return {history,duplicate:true};
 if(history.some(x=>x.at===at&&x.checkpoint!==h.key))throw Error('Conflicting challenge at this time');
 if(history.length>=2000)throw Error('Challenge review history limit reached');
 return {history:[...history,{key,checkpoint:h.key,routeId:h.routeId,name:h.name,at,source:'reviewed-local-log'}].sort((a,b)=>a.at-b.at),duplicate:false};
}
function batchChallenges(rows,routes,history,now=Date.now()){
 if(!Array.isArray(rows)||!Array.isArray(history))throw Error('Invalid challenge history');
 let next=history,added=0,duplicates=0;const pending=[],accepted=[],groups=new Map();
 for(const row of rows){
  const c=logChallenge(row);if(!c)continue;
  const at=tradePrintedTime(c.printedTime);
  if(!at){pending.push({line:c.line,reason:'Full unambiguous local date/time unavailable'});continue}
  const hits=challengeMatches(c,routes),g=groups.get(at)||[];
  g.push({c,hit:hits.length===1?hits[0]:null});groups.set(at,g);
 }
 for(const [at,g] of groups){
  if(g.some(x=>!x.hit)||new Set(g.map(x=>x.hit?.key)).size!==1){
   for(const x of g)pending.push({line:x.c.line,reason:'Exact trainer unresolved or conflicting challenges at the same time'});continue;
  }
  const {c,hit}=g[0];
  try{
   const q=reviewChallenge(c,{confirmed:true,key:hit.key,at},routes,next,now);
   next=q.history;
   if(q.duplicate)duplicates+=g.length;
   else{added++;duplicates+=g.length-1;accepted.push({...hit,at:Date.parse(at)});}
  }catch{for(const x of g)pending.push({line:x.c.line,reason:'Challenge conflicts with saved history or is invalid'});}
 }
 return {history:next,added,duplicates,pending,accepted};
}
function gameplayReference(arrivals,challenges,routes,checks,tools){
 const arrival=latestArrival(arrivals,routes),battle=(challenges||[]).slice().sort((a,b)=>b.at-a.at)[0]||null;
 // A later confirmed arrival supersedes older battle context. Neither is live.
 const battleCurrent=!!battle&&(!arrival||battle.at>=arrival.at),target=battleCurrent?tools.checkpoint(routes,battle.checkpoint):null;
 const valid=target?.kind==='trainers'&&target.route.id===battle.routeId&&labelKey(target.entry.name)===labelKey(battle.name)&&!target.entry.identityUnknown;
 const route=battleCurrent?(valid?target.route:null):arrival?.available?routes.find(r=>r.id===arrival.routeId):null;
 if(!route)return {arrival,battle,route:null,trainer:null,trainers:[],items:[],status:battleCurrent?'Latest trainer reference needs review':arrival?'Latest area reference needs review':'No reviewed area or trainer yet'};
 const trainers=(route.trainers||[]).filter(t=>!tools.completion(route,'trainers',t,checks).done).map(t=>({key:JSON.stringify([route.id,'trainers',t.id]),name:t.name,floor:t.floor||'',stageUnresolved:t.stageUnresolved===true}));
 const items=(route.items||[]).filter(x=>{const z=tools.completion(route,'items',x,checks);return !z.done&&!z.excluded&&!z.conflict&&!x.repeat}).map(x=>({key:JSON.stringify([route.id,'items',x.id]),name:x.name,kind:x.kind,location:x.location||'',floor:x.floor||''}));
 return {arrival,battle,route:{id:route.id,name:route.name,region:route.region},trainer:valid?{key:target.key,name:target.entry.name,stageUnresolved:target.entry.stageUnresolved===true}:null,trainers,items,status:battleCurrent?'Latest reviewed challenge':'Latest reviewed arrival'};
}

return {ownedFlags,mergeFlags,kinds,scan,event,append,channelCandidate,streamState,streamChunk,structuredScan,fileIdentity,discoverFiles,claimFile,readPlan,snapshotText,byteStream,logEncounter,logLocation,locationCandidates,explicitAreaCandidates,encounterExportShape,logTrade,tradeIdentity,reviewTrade,appendTrade,tradePrintedTime,batchTrades,tradePrices,planningQuotes,planningPrices,inventoryEstimate,tradeLots,addTradeLink,reconcileTradeStock,pokemonTradeAttributes,pokemonTradeGroups,correctTradeFee,productionLot,priceTrend,breedingSaleBasis,breedingSaleReview,linkBreedingSale,addMaterialLink,logTrackerEvent,trackerTargets,reviewTrackerEvent,applyTrackerEvent,batchTrackerEvents,itemCheckpointCandidates,reviewItemCheckpoint,batchItemCheckpoints,logFarmCandidates,reviewFarmLog,batchFarmLog,logPayout,payoutCandidates,runPayoutSuggestion,reviewRunPayout,reviewArrival,latestArrival,logEvolution,evolutionCandidate,reviewEvolution,batchArrivals,batchEvolutions,logChallenge,challengeMatches,reviewChallenge,batchChallenges,gameplayReference};
});
