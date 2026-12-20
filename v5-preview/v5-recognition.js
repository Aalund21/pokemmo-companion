/* Local labeled-frame similarity; scores are distances, not confidence. */
const V5Recognition=(function recognition(){
 const size=12,n=size*size*3;
 function crop(x){let c=['x','y','w','h'].map(k=>Number(x[k]));if(c.some(v=>!Number.isFinite(v)||v<0||v>1)||c[2]<.02||c[3]<.02||c[0]+c[2]>1.00000001||c[1]+c[3]>1.00000001)throw Error('Crop must fit inside frame, at least 2% wide and tall');return c.map(v=>Math.round(v*10000)/10000)}
 function signature(rgba){if(!rgba||rgba.length!==size*size*4)throw Error('Expected 12 × 12 RGBA image');const a=[];for(let i=0;i<rgba.length;i+=4)for(let j=0;j<3;j++){let v=rgba[i+j];if(!Number.isInteger(v)||v<0||v>255)throw Error('Invalid pixel');a.push(v)}return a}
 function distance(a,b){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==n||b.length!==n||[...a,...b].some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Invalid signature');return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(n*255)}
 // Keep the three visible candidates, with stable first-seen order for exact ties.
 function rankCandidates(groups,maxDistance,minMargin){
  const candidates=[];
  for(const candidate of groups.values()){
   let i=candidates.length;
   while(i>0&&candidate.distance<candidates[i-1].distance)i--;
   if(i===3)continue;
   candidates.splice(i,0,candidate);
   if(candidates.length>3)candidates.pop();
  }
  const [best,second]=candidates;
  const status=!best?'No compatible template':best.distance>maxDistance?'No close match':second&&second.distance-best.distance<minMargin?'Ambiguous':'Candidate';
  return {status,candidates};
 }
 function classify(sig,templates,region,maxDistance=.10,minMargin=.025){if(!Array.isArray(templates)||templates.length>240||!Number.isFinite(maxDistance)||maxDistance<0||maxDistance>1||!Number.isFinite(minMargin)||minMargin<0||minMargin>1)throw Error('Invalid recognition settings');const k=JSON.stringify(region),groups=new Map();for(const t of templates){if(JSON.stringify(t.crop)!==k)continue;if(typeof t.label!=='string'||!t.label.trim())throw Error('Invalid template label');const score=distance(sig,t.signature),old=groups.get(t.label);if(!old||score<old.distance)groups.set(t.label,{label:t.label,distance:score,templateId:t.id})}return rankCandidates(groups,maxDistance,minMargin)}
 function times(duration,start,interval,limit=40){if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(start)||start<0||start>=duration||!Number.isFinite(interval)||interval<.5||!Number.isInteger(limit)||limit<1||limit>60)throw Error('Invalid sample range');return Array.from({length:Math.min(limit,Math.ceil((duration-start)/interval))},(_,i)=>start+i*interval).filter(t=>t<duration)}
function segments(rows,interval){
 if(!Array.isArray(rows)||!Number.isFinite(interval)||interval<=0)throw Error('Invalid timeline');
 const out=[];let last=-1,active=null;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],t=r.seconds;
  if(!Number.isFinite(t)||t<0||t<=last)throw Error('Frames must be strictly time ordered');
  const label=r.status==='Candidate'&&typeof r.candidates?.[0]?.label==='string'?r.candidates[0].label.trim():'';
  if(!label){active=null;last=t;continue}
  if(!active||active.label!==label||t-last>interval*1.01){active={label,start:t,end:t,first:i,last:i,samples:1};out.push(active)}
  else{active.end=t;active.last=i;active.samples++}
  last=t
 }
 return out
}
function makeReview(input){
 const {label,seconds,sessionId,reviewedAt,region,status}=input;
 if(typeof label!=='string'||!label.trim()||label.trim().length>100||!Number.isFinite(seconds)||seconds<0||typeof sessionId!=='string'||!sessionId||sessionId.length>120||!Number.isFinite(reviewedAt)||reviewedAt<0)throw Error('Invalid confirmed observation');
 if(!Array.isArray(region)||region.length!==4||region.some(x=>!Number.isFinite(x)||x<0||x>1)||region[2]<.02||region[3]<.02||region[0]+region[2]>1.00000001||region[1]+region[3]>1.00000001)throw Error('Invalid observation crop');
 const allowed=['Candidate','Ambiguous','No close match','No compatible template','Manual'];
 if(!allowed.includes(status))throw Error('Invalid recognition status');
 return {label:label.trim(),seconds,sessionId,reviewedAt,crop:region.slice(),sourceStatus:status,method:'Manual review'}
}
 function notificationCandidates(lines,items,parse){
 if(!Array.isArray(lines)||lines.length>200||typeof parse!=='function')throw Error('Invalid text detection results');
 const out=new Map(),add=text=>{try{const x=parse(text,items),key=JSON.stringify([x.berry,x.quantity,x.itemId]);if(!out.has(key))out.set(key,x)}catch{}};
 for(let i=0;i<lines.length;i++){const a=String(lines[i]??'').trim();if(a.length>300)continue;add(a);if(i+1<lines.length){const b=String(lines[i+1]??'').trim();if(a.length+b.length<300)add(a+' '+b)}}
 return [...out.values()];
}
function notificationGroups(rows,interval){
 if(!Array.isArray(rows)||rows.length>60||!Number.isFinite(interval)||interval<=0)throw Error('Invalid notification samples');
 const groups=[];let prev=-1,active=null;
 for(let i=0;i<rows.length;i++){const r=rows[i];if(!Number.isFinite(r.seconds)||r.seconds<0||r.seconds<=prev||!Array.isArray(r.candidates))throw Error('Invalid sample order');const c=r.candidates.length===1?r.candidates[0]:null;
 if(!c){active=null;prev=r.seconds;continue}
 const key=JSON.stringify([c.berry,c.quantity,c.itemId]);if(!active||active.key!==key||r.seconds-prev>interval*1.01){active={key,berry:c.berry,quantity:c.quantity,itemId:c.itemId,start:r.seconds,end:r.seconds,first:i,samples:1};groups.push(active)}else{active.end=r.seconds;active.samples++}prev=r.seconds}
 return groups.map(({key,...rest})=>rest);
}

function validateSignature(a){if(!Array.isArray(a)||a.length!==n)throw Error('Invalid signature');for(let i=0;i<n;i++)if(!Number.isInteger(a[i])||a[i]<0||a[i]>255)throw Error('Invalid signature')}
function validatedDistance(a,b){let sum=0;for(let i=0;i<n;i++)sum+=Math.abs(a[i]-b[i]);return sum/(n*255)}
function terrainClassifier(templates,region,maxDistance=.06,minMargin=.025){
 if(!Array.isArray(templates)||templates.length>240||!Number.isFinite(maxDistance)||maxDistance<0||maxDistance>1||!Number.isFinite(minMargin)||minMargin<0||minMargin>1)throw Error('Invalid recognition settings');
 const cropKey=JSON.stringify(region),prepared=templates.filter(t=>JSON.stringify(t.crop)===cropKey).map(t=>{if(typeof t.label!=='string'||!t.label.trim())throw Error('Invalid template label');validateSignature(t.signature);return {id:t.id,label:t.label,signature:t.signature.slice()}});
 const cache=new Map(),stats={templates:prepared.length,comparisons:0,queries:0,reused:0};
 function classifyTile(sig){
  validateSignature(sig);stats.queries++;const key=sig.join(',');if(cache.has(key)){stats.reused++;return cache.get(key)}
  const groups=new Map();for(const t of prepared){const score=validatedDistance(sig,t.signature);stats.comparisons++;const old=groups.get(t.label);if(!old||score<old.distance)groups.set(t.label,{label:t.label,distance:score,templateId:t.id})}
  const result=rankCandidates(groups,maxDistance,minMargin);
  if(cache.size<400)cache.set(key,result);return result
 }
 return {classifyTile,stats};
}
function terrainExampleConflicts(templates,margin=.025){
 if(!Array.isArray(templates)||templates.length>30||!Number.isFinite(margin)||margin<0||margin>1)throw Error('Invalid terrain examples');
 for(const t of templates)validateSignature(t.signature);
 const conflicts=[];for(let i=0;i<templates.length;i++)for(let j=i+1;j<templates.length;j++){const a=templates[i],b=templates[j];if(a.label===b.label)continue;const d=validatedDistance(a.signature,b.signature);if(d<margin||d===0)conflicts.push({a:a.id,b:b.id,labelA:a.label,labelB:b.label,distance:d})}
 return conflicts.sort((a,b)=>a.distance-b.distance);
}

function terrainScan(grid,read,rect,allowed,{maxDistance=.06,minMargin=.025,eligible=()=>true}={}){
 const {cols,rows,cells}=grid,{left,top,right,bottom}=rect;
 if(![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>400||!Array.isArray(allowed)||typeof read!=='function'||typeof eligible!=='function')throw Error('Choose a rectangle of up to 400 tiles');
 const groups=new Map();let skippedExamples=0;
 for(let i=0;i<cells.length;i++){const label=cells[i];if(!allowed.includes(label))continue;if(!eligible(i%cols,Math.floor(i/cols))){skippedExamples++;continue}const list=groups.get(label)||[];list.push(i);groups.set(label,list)}
 if(groups.size<2||groups.size>30)throw Error('Review fully observed examples of at least two supported terrain types first');
 const templates=[],crop=[0,0,1,1],limit=Math.floor(30/groups.size);
 for(const [label,indices] of groups){
  // Spread bounded attempts over the source image; transparent samples cannot teach the classifier.
  const attempts=Math.min(indices.length,limit*4);let accepted=0;
  for(let i=0;i<attempts&&accepted<limit;i++){const k=indices[Math.floor(i*indices.length/attempts)],sig=read(k%cols,Math.floor(k/cols));if(sig===null){skippedExamples++;continue}templates.push({id:String(k),label,crop,signature:sig});accepted++}
 }
 if(new Set(templates.map(t=>t.label)).size<2)throw Error('Review opaque examples of at least two supported terrain types first');
 const classifier=terrainClassifier(templates,crop,maxDistance,minMargin),conflicts=terrainExampleConflicts(templates,minMargin);
 const candidates=[],counts={known:0,ambiguous:0,noMatch:0,candidate:0,insufficient:0};
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  if(cells[row*cols+col]!=='unknown'){counts.known++;continue}
  if(!eligible(col,row)){counts.insufficient++;continue}
  const sig=read(col,row);if(sig===null){counts.insufficient++;continue}
  const x=classifier.classifyTile(sig);
  if(x.status==='Candidate'){candidates.push({col,row,label:x.candidates[0].label,distance:x.candidates[0].distance});counts.candidate++}else if(x.status==='Ambiguous')counts.ambiguous++;else counts.noMatch++
 }
 return {candidates,counts,templates:templates.length,skippedExamples,classes:[...new Set(templates.map(t=>t.label))],conflicts,classificationStats:{...classifier.stats}};
}
function opaqueTerrainSignature(rgba){
 if(!rgba||rgba.length!==size*size*4)throw Error('Invalid terrain image');
 for(let i=3;i<rgba.length;i+=4)if(rgba[i]!==255)return null;
 return signature(rgba);
}
function applyTerrainCandidates(grid,scan,selected,edit){
 if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.length>400)throw Error('Invalid reviewed selection');let next=grid;for(const i of selected){if(!Number.isInteger(i)||!scan.candidates[i])throw Error('Unknown candidate');const c=scan.candidates[i];if(next.cells[c.row*next.cols+c.col]!=='unknown')throw Error('Terrain has changed; rescan');next=edit(next,{col:c.col,row:c.row},c.label)}return next;
}
function identity(kind,raw,species=[],items=[]){
 const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),v=String(raw??'').trim();
 if(!v||v.length>200)throw Error('Enter a valid observation identity');
 if(kind==='label'){if(v.length>100)throw Error('Label is too long');return {kind,key:v,label:v,input:v}}
 if(kind==='obstacle'){
  const parts=v.split('|').map(x=>x.trim()),types=['Cut tree','Rock Smash rock','Strength boulder','Other blocked terrain'],states=['Present','Cleared','Unknown'],type=types.find(x=>norm(x)===norm(parts[0])),state=states.find(x=>norm(x)===norm(parts[1]));
  if(parts.length!==2||!type||!state)throw Error('Use obstacle type | Present, Cleared or Unknown');
  return {kind,key:JSON.stringify([type,state]),label:type+' · '+state,input:type+' | '+state,obstacleType:type,state};
 }
 if(kind==='item'){
  if(norm(v)==='unknown')return {kind,key:'Unknown',label:'Unknown',input:'Unknown'};
  const hits=items.filter(x=>Number.isSafeInteger(x.id)&&x.id>=0&&typeof x.name==='string'&&(String(x.id)===v||norm(x.name)===norm(v)));
  if(hits.length!==1)throw Error('Choose an exact official item name or ID, or Unknown');
  const x=hits[0];return {kind,key:String(x.id),label:x.name,input:String(x.id),itemId:x.id};
 }
 if(kind==='landmark'){
  const parts=v.split('|').map(x=>x.trim()),kinds=['NPC','Trainer','Entrance','Building','Pokémon Center','Healing station','PC','Mart','Transport','Fishing access','HM gate','Hidden item','Other'];
  const type=kinds.find(x=>norm(x)===norm(parts[0]));
  if(parts.length!==2||!type||!parts[1]||parts[1].length>80)throw Error('Use landmark category | reviewed name');
  return {kind,key:JSON.stringify([type,parts[1]]),label:type+' · '+parts[1],input:type+' | '+parts[1],landmarkType:type,name:parts[1]};
 }
 if(kind==='berry'){
  if(norm(v)==='unknown')return {kind,key:'Unknown',label:'Unknown',input:'Unknown'};
  const hits=items.filter(x=>Number.isSafeInteger(x.id)&&x.id>=0&&typeof x.name==='string'&&/ Berry$/i.test(x.name)&&(String(x.id)===v||norm(x.name)===norm(v)));
  if(hits.length!==1)throw Error('Use an exact berry name or ID from the imported official item catalog, or Unknown');
  const x=hits[0];return {kind,key:String(x.id),label:x.name,input:String(x.id),itemId:x.id};
 }
 if(kind==='species'){const matches=species.filter(p=>String(p.id)===v||norm(p.name)===norm(v));if(matches.length!==1)throw Error('Use an exact species name or official species ID');const p=matches[0];return {kind,key:String(p.id),label:p.name+' (#'+p.id+')',input:String(p.id),speciesId:p.id}}
 if(kind==='appearance'){const parts=v.split('|').map(x=>x.trim());if(parts.length!==3||!parts[0])throw Error('Use species ID or name | form ID or Unknown | Normal, Shiny or Unknown');const p=identity('species',parts[0],species),s=species.find(x=>x.id===p.speciesId),form=norm(parts[1])==='unknown'?null:Number(parts[1]),variant=['Normal','Shiny','Unknown'].find(x=>norm(x)===norm(parts[2]));if(!parts[1]||form!==null&&(!Number.isInteger(form)||!(s.forms||[]).some(x=>x.form_id===form))||!variant)throw Error('Choose a listed form ID or Unknown and a reviewed variant');const label=p.label+' · '+(form===null?'Unknown form':(s.forms.find(x=>x.form_id===form).name||'Form '+form)+' (#'+form+')')+' · '+variant;return {kind,key:JSON.stringify([p.speciesId,form,variant]),label,input:p.speciesId+' | '+(form===null?'Unknown':form)+' | '+variant,speciesId:p.speciesId,form,variant}}
 if(kind==='location'){const parts=v.split('|').map(x=>x.trim());if(parts.length!==2||parts.some(x=>!x))throw Error('Use Region | exact official area name');const hits=new Map();for(const p of species)for(const l of p.locations||[]){const area=l.location_name_full||l.location_name;if(norm(l.region_name)===norm(parts[0])&&(norm(area)===norm(parts[1])||norm(l.location_name)===norm(parts[1])))hits.set(JSON.stringify([l.region_name,area]),{region:l.region_name,area})}if(hits.size!==1)throw Error('Area missing or ambiguous; use exact full name from encounter catalog');const [key,x]=[...hits][0];return {kind,key,label:x.region+' · '+x.area,input:x.region+' | '+x.area,...x}}
 const types={plant:['Unknown','Empty','Planted','Growing','Mature','Withered'],moisture:['Unknown','Dry','Moist','Wet','Flooded'],battle:['Overworld','Battle visible','Encounter visible','Battle menu','Battle result visible','Unknown']};
 if(!Object.hasOwn(types,kind))throw Error('Invalid observation category');const match=types[kind].find(x=>norm(x)===norm(v));if(!match)throw Error('Choose one of: '+types[kind].join(', '));return {kind,key:match,label:match,input:match};
}
function typedTemplates(templates,kind){
 if(!Array.isArray(templates)||templates.length>240)throw Error('Invalid template list');return templates.filter(t=>(t.identity?.kind||'label')===kind).map(t=>({...t,label:t.identity?.label||t.label}));
}
function typedReview(input,species,existing=[],items=[]){
 const x=identity(input.kind,input.value,species,items),r=makeReview({...input,label:x.label.slice(0,100)});if(existing.some(o=>o.sessionId===r.sessionId&&o.seconds===r.seconds&&JSON.stringify(o.crop)===JSON.stringify(r.crop)&&(o.identity?.kind||'label')===x.kind))throw Error('This frame, crop and category already has a confirmed observation');
 return {...r,identity:x};
}
function reviewSummary(reviews){
 const by=new Map();for(const r of reviews){const x=r.identity;if(!x)continue;const k=JSON.stringify([x.kind,x.key]),v=by.get(k)||{kind:x.kind,label:x.label,count:0,sessions:new Set()};v.count++;v.sessions.add(r.sessionId);by.set(k,v)}return [...by.values()].map(x=>({...x,sessions:x.sessions.size})).sort((a,b)=>a.kind.localeCompare(b.kind)||b.count-a.count||a.label.localeCompare(b.label));
}
function reviewKey(r){if(!r||r.method!=='Manual review'||typeof r.sessionId!=='string'||!r.sessionId||!Number.isFinite(r.seconds)||r.seconds<0||!Array.isArray(r.crop)||r.crop.length!==4||!r.identity?.kind)throw Error('Invalid reviewed frame');return JSON.stringify([r.sessionId,r.seconds,r.crop,r.identity.kind]);}
function encounterEvent(input,reviews,events,species,now=Date.now()){
 const ref=String(input.recordingRef??'').trim(),start=Number(input.recordingStart),first=Number(input.first),last=Number(input.last),kind=input.encounterKind,keys=input.keys,limit={'Single':1,'Double':2,'Horde ×3':3,'Horde ×5':5};
 if(input.confirmed!==true||!ref||ref.length>100||!Object.hasOwn(limit,kind)||!Array.isArray(keys)||keys.length!==limit[kind]||new Set(keys).size!==keys.length||!Number.isFinite(start)||start<=0||input.first===''||input.last===''||![first,last].every(Number.isFinite)||first<0||last<first||last-first>1800||start+last*1000>now||events.length>=2000)throw Error('Confirm a distinct wild encounter, complete roster and recording time range');
 const by=new Map();for(const r of reviews){try{by.set(reviewKey(r),r)}catch{}}
 const chosen=keys.map(k=>by.get(k));if(chosen.some(r=>!r||!['species','appearance'].includes(r.identity.kind)||r.seconds<first||r.seconds>last||start+last*1000>r.reviewedAt)||new Set(chosen.map(r=>r.sessionId)).size!==1)throw Error('Select confirmed Pokémon frames from one session within the encounter window');
 const crops=new Set(chosen.map(r=>JSON.stringify([r.seconds,r.crop])));if(crops.size!==chosen.length)throw Error('Do not count the same frame and crop twice');
 const at=start+Math.round(first*1000),end=start+Math.round(last*1000),session=chosen[0].sessionId;
 if(events.some(e=>e.keys.some(k=>keys.includes(k))||e.recordingRef===ref&&e.recordingStart!==start||e.at<=end&&at<=e.end||e.sessionId===session&&e.first<=last&&first<=e.last))throw Error('Encounter overlaps an existing event or reuses evidence');
 const roster=chosen.map(r=>{const x=identity(r.identity.kind,r.identity.input,species);return {speciesId:x.speciesId,form:x.form??null,variant:x.variant||'Unknown',label:x.label}});
 const location=input.location?identity('location',input.location,species):null;
 return {recordingRef:ref,recordingStart:start,first,last,at,end,sessionId:session,keys:keys.slice(),kind,roster,location,method:'Confirmed distinct wild encounter'};
}
function encounterSummary(events){
 const by=new Map();let pokemon=0,shiny=0,unknown=0;for(const e of events)for(const p of e.roster){pokemon++;if(p.variant==='Shiny')shiny++;if(p.variant==='Unknown')unknown++;const k=String(p.speciesId),v=by.get(k)||{speciesId:p.speciesId,count:0,shiny:0,unknown:0};v.count++;if(p.variant==='Shiny')v.shiny++;if(p.variant==='Unknown')v.unknown++;by.set(k,v)}return {events:events.length,pokemon,shiny,unknown,rows:[...by.values()].sort((a,b)=>b.count-a.count||a.speciesId-b.speciesId)};
}
function locationTimeline(reviews){
 const groups=new Map();
 for(const r of reviews){if(r.identity?.kind!=='location')continue;const key=reviewKey(r),times=groups.get(r.sessionId)||new Map(),bucket=times.get(r.seconds)||[];bucket.push({key,r});times.set(r.seconds,bucket);groups.set(r.sessionId,times)}
 const out=new Map();for(const [session,times] of groups){const frames=[...times].sort((a,b)=>a[0]-b[0]).map(([seconds,rows])=>({seconds,rows,conflict:new Set(rows.map(x=>x.r.identity.key)).size>1}));out.set(session,frames)}return out;
}
function transitionCandidates(reviews,maxGap=60){
 if(!Array.isArray(reviews)||!Number.isFinite(maxGap)||maxGap<1||maxGap>300)throw Error('Invalid location review window');
 const out=[];for(const frames of locationTimeline(reviews).values()){let prev=null;for(const frame of frames){if(frame.conflict){prev=null;continue}const x=frame.rows[0];if(prev&&x.r.seconds-prev.r.seconds<=maxGap&&x.r.identity.key!==prev.r.identity.key)out.push({fromKey:prev.key,toKey:x.key,from:prev.r.identity.label,to:x.r.identity.label,sessionId:x.r.sessionId,first:prev.r.seconds,last:x.r.seconds,gap:x.r.seconds-prev.r.seconds});prev=x}}return out;
}
function confirmTransition(input,reviews,existing,species){
 const {fromKey,toKey,confirmed}=input,kind=input.kind,note=String(input.note??'').trim();
 if(confirmed!==true||!['Walk','Entrance / exit','Stairs / ladder','Transport','Field move','Other'].includes(kind)||!note||note.length>500||existing.length>=1000)throw Error('Confirm a direct observed transition and describe the movement');
 const by=new Map();for(const x of reviews){if(x.identity?.kind==='location')by.set(reviewKey(x),x)}
 const a=by.get(fromKey),b=by.get(toKey);if(!a||!b||a.sessionId!==b.sessionId||a.seconds>=b.seconds||b.seconds-a.seconds>300||a.identity.key===b.identity.key)throw Error('Choose distinct ordered area observations in one recording, at most five minutes apart');
 const frames=locationTimeline(reviews).get(a.sessionId)||[];
 if(frames.some(f=>f.seconds>=a.seconds&&f.seconds<=b.seconds&&(f.conflict||f.rows.some(x=>x.r.identity.key!==a.identity.key&&x.r.identity.key!==b.identity.key))))throw Error('Conflicting or intermediate location evidence; review smaller direct transitions');
 if(frames.some(f=>f.seconds>a.seconds&&f.seconds<b.seconds&&f.rows.some(x=>x.r.identity.key===b.identity.key)))throw Error('Choose the first confirmed arrival frame');
 if(existing.some(x=>x.fromKey===fromKey&&x.toKey===toKey||x.sessionId===a.sessionId&&a.seconds<x.last&&b.seconds>x.first))throw Error('Overlapping transition already recorded');
 return {fromKey,toKey,sessionId:a.sessionId,first:a.seconds,last:b.seconds,from:identity('location',a.identity.input,species),to:identity('location',b.identity.input,species),kind,note,method:'Manually reviewed direct transition'};
}
// Estimate a translation only, at the same scale, using bounded RGB overlap.
function alignFrames(a,b,{width,height,maxShift=16,minOverlap=.55,maxError=.075,minMargin=.012}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>128||height>128||a?.length!==width*height*4||b?.length!==a.length||!Number.isInteger(maxShift)||maxShift<1||maxShift>32||maxShift>=Math.min(width,height)||![minOverlap,maxError,minMargin].every(Number.isFinite)||minOverlap<.4||minOverlap>1||maxError<0||maxError>1||minMargin<0||minMargin>1)throw Error('Invalid alignment dimensions or settings');
 const ranks=[],total=width*height;
 // Low texture is not evidence of a unique alignment.
 function texture(p){let sum=0,n=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;if(p[i+3]!==255)continue;for(const j of [x+1<width?i+4:-1,y+1<height?i+width*4:-1]){if(j<0||p[j+3]!==255)continue;for(let k=0;k<3;k++){sum+=Math.abs(p[i+k]-p[j+k]);n++}}}return n>=96?sum/(255*n):0}
 if(Math.min(texture(a),texture(b))<.012)return {status:'Insufficient texture',candidates:[]};
 for(let dy=-maxShift;dy<=maxShift;dy++)for(let dx=-maxShift;dx<=maxShift;dx++){
  const left=Math.max(0,dx),right=Math.min(width,width+dx),top=Math.max(0,dy),bottom=Math.min(height,height+dy),overlap=(right-left)*(bottom-top)/total;
  if(overlap<minOverlap)continue;
  let err=0,n=0,sampled=0;
  for(let y=top;y<bottom;y+=2)for(let x=left;x<right;x+=2){const i=(y*width+x)*4,j=((y-dy)*width+x-dx)*4;sampled++;if(a[i+3]!==255||b[j+3]!==255)continue;for(let k=0;k<3;k++)err+=Math.min(128,Math.abs(a[i+k]-b[j+k]));n++}
  const visibleOverlap=overlap*n/sampled;
  if(n<32||visibleOverlap<minOverlap)continue;
  ranks.push({dx,dy,overlap:visibleOverlap,geometricOverlap:overlap,error:err/(n*3*255)});
 }
 ranks.sort((a,b)=>a.error-b.error||b.overlap-a.overlap||a.dy-b.dy||a.dx-b.dx);
 const best=ranks[0],second=ranks.find(x=>Math.abs(x.dx-best.dx)>1||Math.abs(x.dy-best.dy)>1);
 return {status:!best?'No overlap':best.error>maxError?'No close alignment':!second||second.error-best.error<minMargin?'Ambiguous alignment':Math.abs(best.dx)===maxShift||Math.abs(best.dy)===maxShift?'Search boundary — review':'Candidate',candidates:ranks.slice(0,3),margin:second?second.error-best.error:null};
}
function composeFrames(a,b,width,height,dx,dy){
 if(![width,height,dx,dy].every(Number.isInteger)||width<16||height<16||width>128||height>128||Math.abs(dx)>=width||Math.abs(dy)>=height||a?.length!==width*height*4||b?.length!==a.length)throw Error('Invalid frame composition');
 const left=Math.min(0,dx),top=Math.min(0,dy),w=width+Math.abs(dx),h=height+Math.abs(dy),pixels=new Uint8ClampedArray(w*h*4),conflict=new Uint8Array(w*h);let overlap=0,different=0;
 for(const [frame,ox,oy] of [[a,-left,-top],[b,dx-left,dy-top]])for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,j=((y+oy)*w+x+ox)*4;
  if(pixels[j+3]){overlap++;if(Math.max(...[0,1,2].map(k=>Math.abs(pixels[j+k]-frame[i+k])))>35){conflict[j/4]=1;different++}continue}
  pixels.set(frame.subarray(i,i+4),j);
 }
 return {width:w,height:h,pixels,conflict,overlap,different};
}
function mosaicFrames(frames){
 if(!Array.isArray(frames)||!frames.length||frames.length>48)throw Error('Choose 1–48 reviewed frames');
 const {width,height}=frames[0],seen=new Set();
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>128||height>128)throw Error('Invalid frame dimensions');
 for(const f of frames){if(f.width!==width||f.height!==height||!(f.data instanceof Uint8ClampedArray)||f.data.length!==width*height*4||![f.x,f.y].every(Number.isSafeInteger)||Math.abs(f.x)>512||Math.abs(f.y)>512||!Number.isFinite(f.seconds)||f.seconds<0||seen.has(f.seconds))throw Error('Invalid or duplicate mosaic frame');seen.add(f.seconds)}
 const left=Math.min(...frames.map(f=>f.x)),top=Math.min(...frames.map(f=>f.y)),right=Math.max(...frames.map(f=>f.x+width)),bottom=Math.max(...frames.map(f=>f.y+height)),w=right-left,h=bottom-top;
 if(w>512||h>512)throw Error('Mosaic exceeds 512 × 512 reduced-resolution pixels; start another section');
 const pixels=new Uint8ClampedArray(w*h*4),coverage=new Uint8Array(w*h),conflict=new Uint8Array(w*h);let observed=0,overlap=0,different=0;
 for(const f of frames)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,j=(y+f.y-top)*w+x+f.x-left,k=j*4;
  if(f.data[i+3]!==255)continue;
  if(coverage[j]){if(coverage[j]===1)overlap++;if(!conflict[j]&&[0,1,2].some(a=>Math.abs(pixels[k+a]-f.data[i+a])>35)){conflict[j]=1;different++}}
  else{observed++;pixels.set(f.data.subarray(i,i+4),k)}
  coverage[j]++;
 }
 return {left,top,width:w,height:h,pixels,coverage,conflict,observed,overlap,different,unknown:w*h-observed};
}
function appendMosaicFrame(frames,next,dx,dy,confirmed){
 if(confirmed!==true||!frames.length||frames.length>=48||![dx,dy].every(Number.isInteger))throw Error('Confirm a reviewed alignment, up to 48 frames');
 const last=frames.at(-1);
 if(Math.abs(dx)>=last.width||Math.abs(dy)>=last.height||(last.width-Math.abs(dx))*(last.height-Math.abs(dy))<last.width*last.height*.55)throw Error('Insufficient overlap with previous frame');
 const f={...next,x:last.x+dx,y:last.y+dy};
 const result=[...frames,f],mosaic=mosaicFrames(result);
 return {frames:result,mosaic};
}
// Experimental temporal consensus. Never invent a color or fill an unobserved pixel.
function mosaicConsensus(frames){
 const r=mosaicFrames(frames),pixels=new Uint8ClampedArray(r.pixels),resolved=new Uint8Array(r.coverage.length),support=new Uint8Array(r.coverage.length);let recovered=0,unresolved=0;
 // Evaluate only pixels where the conservative mosaic found a conflict.
 for(let j=0;j<r.conflict.length;j++){
  if(!r.conflict[j])continue;
  const x=j%r.width+r.left,y=Math.floor(j/r.width)+r.top,colors=[];
  for(const f of frames){const a=x-f.x,b=y-f.y;if(a<0||b<0||a>=f.width||b>=f.height)continue;const i=(b*f.width+a)*4;if(f.data[i+3]===255)colors.push([f.data[i],f.data[i+1],f.data[i+2]])}
  const close=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))<=18;
  const ranked=colors.map((color,i)=>({color,i,votes:colors.filter(v=>close(color,v)).length})).sort((a,b)=>b.votes-a.votes||a.i-b.i),best=ranked[0];
  // Three observations and at least 75% agreement, with no materially different tied winner.
  if(best&&best.votes>=3&&best.votes*4>=colors.length*3&&!ranked.some(z=>z.votes===best.votes&&!close(z.color,best.color))){
   pixels.set([...best.color,255],j*4);resolved[j]=1;support[j]=best.votes;recovered++;
  }else{pixels[j*4+3]=0;unresolved++}
 }
 return {...r,pixels,resolved,support,recovered,unresolved};
}
// Conservative multi-view candidate: each distinct accepted camera origin gets at most one vote.
function mosaicViewConsensus(frames){
 const r=mosaicFrames(frames),pixels=new Uint8ClampedArray(r.pixels.length),support=new Uint8Array(r.coverage.length),views=new Uint8Array(r.coverage.length),resolved=new Uint8Array(r.coverage.length);
 const groups=new Map();for(const f of frames){const k=f.x+','+f.y;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
 const close=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))<=18;
 let recovered=0,retained=0,insufficient=0,unresolved=0;
 for(let j=0;j<r.coverage.length;j++){
  if(!r.coverage[j])continue;
  if(r.coverage[j]<3){insufficient++;continue}
  const x=j%r.width+r.left,y=Math.floor(j/r.width)+r.top,colors=[];let count=0;
  for(const group of groups.values()){
   const f=group[0],a=x-f.x,b=y-f.y;if(a<0||b<0||a>=f.width||b>=f.height)continue;
   const i=(b*f.width+a)*4,seen=[];for(const g of group)if(g.data[i+3]===255)seen.push([g.data[i],g.data[i+1],g.data[i+2]]);
   if(!seen.length)continue;count++;
   // An internally changing view abstains rather than winning by repeated frames.
   if(seen.every((color,k)=>seen.slice(k+1).every(other=>close(color,other))))colors.push(seen[0]);
  }
  views[j]=count;if(count<3){insufficient++;continue}
  const ranked=colors.map((color,i)=>({color,i,votes:colors.filter(v=>close(color,v)).length})).sort((a,b)=>b.votes-a.votes||a.i-b.i),best=ranked[0];
  if(!best||best.votes<3||best.votes*4<count*3||ranked.some(z=>z.votes===best.votes&&!close(z.color,best.color))){unresolved++;continue}
  pixels.set([...best.color,255],j*4);support[j]=best.votes;if(r.conflict[j]){resolved[j]=1;recovered++}else retained++;
 }
 return {...r,pixels,support,views,resolved,recovered,retained,insufficient,unresolved,viewCount:groups.size};
}
// Independently check predicted overlap with older frames, without silently correcting coordinates.
function mosaicDrift(frames,next,dx,dy){
 if(!Array.isArray(frames)||!frames.length||frames.length>48||![dx,dy].every(Number.isInteger))throw Error('Invalid alignment history');
 const last=frames.at(-1),x=last.x+dx,y=last.y+dy,checks=[];
 if(next.width!==last.width||next.height!==last.height||next.data?.length!==last.data.length)throw Error('Frame scale changed');
 for(const f of frames.slice(0,-1)){
  const ax=x-f.x,ay=y-f.y,w=f.width,h=f.height,l=Math.max(0,ax),r=Math.min(w,w+ax),t=Math.max(0,ay),b=Math.min(h,h+ay);
  if(r<=l||b<=t||(r-l)*(b-t)<w*h*.25)continue;
  let err=0,n=0,high=0;
  for(let j=t;j<b;j+=2)for(let i=l;i<r;i+=2){const k=(j*w+i)*4,q=((j-ay)*w+i-ax)*4;if(f.data[k+3]!==255||next.data[q+3]!==255)continue;let d=0;for(let z=0;z<3;z++)d+=Math.abs(f.data[k+z]-next.data[q+z]);err+=d/(3*255);if(d/3>35)high++;n++}
  const visibleOverlap=(r-l)*(b-t)/(w*h)*n/(Math.ceil((r-l)/2)*Math.ceil((b-t)/2));
  if(n<32||visibleOverlap<.25)continue;
  checks.push({seconds:f.seconds,overlap:visibleOverlap,error:err/n,conflictFraction:high/n});
 }
 return {x,y,checks,status:!checks.length?'No independent overlap':checks.some(z=>z.error>.12&&z.conflictFraction>.30)?'Possible alignment drift or scene change':'Independent overlaps consistent'};
}
// Retain original frame detail at an exact integer multiple of alignment resolution.
function detailedMosaic(frames,scale){
 const coarse=mosaicFrames(frames);
 if(![2,3,4].includes(scale))throw Error('Choose 2–4× detail scale');
 const w=coarse.width*scale,h=coarse.height*scale;if(w*h>2500000)throw Error('Detailed reconstruction exceeds 2.5 million pixels');
 const pixels=new Uint8ClampedArray(w*h*4),coverage=new Uint8Array(w*h),conflict=new Uint8Array(w*h);let observed=0,different=0;
 for(const f of frames){
  const fw=f.width*scale,fh=f.height*scale;
  if(!(f.detail instanceof Uint8ClampedArray)||f.detail.length!==fw*fh*4)throw Error('Detailed frame capture unavailable');
  const ox=(f.x-coarse.left)*scale,oy=(f.y-coarse.top)*scale;
  for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){
   const i=(y*fw+x)*4,j=(y+oy)*w+x+ox,k=j*4;if(f.detail[i+3]!==255)continue;
   if(coverage[j]){if(!conflict[j]&&Math.max(Math.abs(pixels[k]-f.detail[i]),Math.abs(pixels[k+1]-f.detail[i+1]),Math.abs(pixels[k+2]-f.detail[i+2]))>35){conflict[j]=1;different++}}
   else{pixels.set(f.detail.subarray(i,i+4),k);observed++}coverage[j]++;
  }
 }
 for(let j=0;j<conflict.length;j++)if(conflict[j])pixels[j*4+3]=0;
 return {width:w,height:h,pixels,coverage,conflict,observed,different,unknown:w*h-observed,scale};
}
// Periodic image edges are only suggestions; repeated motifs can imply the wrong tile size.
function gridCandidates(image,{min=4,max=64}={}){
 const {width:w,height:h,pixels}=image;
 if(![w,h,min,max].every(Number.isInteger)||w<16||h<16||w*h>2500000||pixels?.length!==w*h*4||min<3||max<min||max>128)throw Error('Invalid grid candidate dimensions');
 function axis(horizontal){
  const n=horizontal?w:h,m=horizontal?h:w,profile=new Float64Array(n),counts=new Uint32Array(n);
  for(let p=1;p<n;p++)for(let q=0;q<m;q++){
   const i=(horizontal?q*w+p:p*w+q)*4,j=i-(horizontal?4:w*4);
   if(pixels[i+3]!==255||pixels[j+3]!==255)continue;
   profile[p]+=(Math.abs(pixels[i]-pixels[j])+Math.abs(pixels[i+1]-pixels[j+1])+Math.abs(pixels[i+2]-pixels[j+2]))/765;counts[p]++;
  }
  for(let p=1;p<n;p++)if(counts[p])profile[p]/=counts[p];
  const ranks=[];
  for(let size=min;size<=Math.min(max,Math.floor(n/4));size++){
   const sums=new Float64Array(size),num=new Uint32Array(size);
   for(let p=1;p<n;p++)if(counts[p]>=Math.max(4,m*.25)){sums[p%size]+=profile[p];num[p%size]++}
   const all=num.reduce((a,b)=>a+b,0);if(all<4*size)continue;
   const mean=sums.reduce((a,b)=>a+b,0)/all;
   for(let offset=0;offset<size;offset++)if(num[offset]>=4){const peak=sums[offset]/num[offset],score=peak-mean;if(score>.025)ranks.push({size,offset,score,lines:num[offset]})}
  }
  return ranks.sort((a,b)=>b.score-a.score||a.size-b.size||a.offset-b.offset).slice(0,8);
 }
 return {x:axis(true),y:axis(false),status:'Candidate periodic edges — confirm actual game tile size and origin'};
}
function calibrateGrid(image,{tileWidth,tileHeight,left,top,cols,rows},confirmed){
 const {width:w,height:h,pixels}=image;
 if(confirmed!==true)throw Error('Confirm actual tile boundaries');
 if(![w,h,tileWidth,tileHeight,left,top,cols,rows].every(Number.isInteger)||w*h>2500000||pixels?.length!==w*h*4||tileWidth<3||tileHeight<3||left<0||top<0||cols<1||rows<1||cols>200||rows>200||cols*rows>20000||left+cols*tileWidth>w||top+rows*tileHeight>h)throw Error('Grid must contain whole tiles within the reconstructed image');
 const width=cols*tileWidth,height=rows*tileHeight,out=new Uint8ClampedArray(width*height*4),coverage=[];
 for(let y=0;y<height;y++){const i=((top+y)*w+left)*4;out.set(pixels.subarray(i,i+width*4),y*width*4)}
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  let known=0;for(let y=row*tileHeight;y<(row+1)*tileHeight;y++)for(let x=col*tileWidth;x<(col+1)*tileWidth;x++)if(out[(y*width+x)*4+3]===255)known++;
  coverage.push({col,row,observed:known/(tileWidth*tileHeight),complete:known===tileWidth*tileHeight});
 }
 return {width,height,pixels:out,calibration:{tileWidth,tileHeight,left,top,cols,rows},coverage,complete:coverage.filter(x=>x.complete).length,grid:{cols,rows,cells:Array(cols*rows).fill('unknown'),start:null,end:null,portals:[]}};
}
function terrainExample(map,col,row,read,allowed,examples,id,confirmed){
 const g=map?.tileGrid;
 if(confirmed!==true||!g||typeof g.revision!=='string'||!g.revision||!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=g.cols||row>=g.rows)throw Error('Confirm a classified tile on a current grid');
 const label=g.cells[row*g.cols+col];
 if(!allowed.includes(label)||label==='unknown')throw Error('Classify the source tile first');
 const q=map.reconstruction;if(q&&(q.revision!==g.revision||q.coverage[row*g.cols+col]!==1))throw Error('Source tile image is incomplete or calibration changed');
 if(examples.length>=150||examples.filter(x=>x.region===map.region).length>=30)throw Error('Maximum 30 examples per region and 150 per profile');
 if(examples.some(x=>x.mapId===map.id&&x.revision===g.revision&&x.col===col&&x.row===row))throw Error('Source tile already saved');
 const sig=read(col,row);if(sig===null)throw Error('Transparent source tile');distance(sig,sig);
 return {id,region:map.region,mapId:map.id,revision:g.revision,col,row,label,crop:[0,0,1,1],signature:sig.slice()};
}
function regionalTerrainExamples(examples,maps,region,allowed){
 const by=new Map(maps.map(m=>[m.id,m])),valid=[],stale=[];
 for(const e of examples.filter(x=>x.region===region)){
  const m=by.get(e.mapId),g=m?.tileGrid,q=m?.reconstruction;
  let ok=!!g&&m.region===region&&g.revision===e.revision&&Number.isInteger(e.col)&&Number.isInteger(e.row)&&e.col>=0&&e.row>=0&&e.col<g.cols&&e.row<g.rows&&g.cells[e.row*g.cols+e.col]===e.label&&allowed.includes(e.label)&&(!q||q.revision===g.revision&&q.coverage[e.row*g.cols+e.col]===1);
  try{distance(e.signature,e.signature)}catch{ok=false}
  if(ok)valid.push({...e,crop:[0,0,1,1]});else stale.push(e);
 }
 return {valid:valid.slice(0,30),stale};
}
function scanRegionalTerrain(grid,read,rect,templates,{eligible=()=>true}={}){
 const {cols,rows,cells}=grid,{left,top,right,bottom}=rect;
 if(![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>400)throw Error('Choose a rectangle of up to 400 tiles');
 const classes=[...new Set(templates.map(t=>t.label))];
 if(classes.length<2||templates.length>30)throw Error('Save valid examples of at least two terrain classes in this region');
 const classifier=terrainClassifier(templates,[0,0,1,1]),conflicts=terrainExampleConflicts(templates);
 const candidates=[],counts={known:0,ambiguous:0,noMatch:0,candidate:0,insufficient:0};
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  if(cells[row*cols+col]!=='unknown'){counts.known++;continue}
  const sig=eligible(col,row)?read(col,row):null;if(sig===null){counts.insufficient++;continue}
  const x=classifier.classifyTile(sig);
  if(x.status==='Candidate'){candidates.push({col,row,label:x.candidates[0].label,distance:x.candidates[0].distance});counts.candidate++}else if(x.status==='Ambiguous')counts.ambiguous++;else counts.noMatch++;
 }
 return {candidates,counts,classes,templates:templates.length,skippedExamples:0,conflicts,classificationStats:{...classifier.stats}};
}
// Require agreement across separately reviewed source maps; one visual pattern cannot certify mechanics.
function scanIndependentTerrain(grid,read,rect,templates,{eligible=()=>true,targetMapId}={}){
 const {cols,rows,cells}=grid,{left,top,right,bottom}=rect;
 if(![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>400||!Array.isArray(templates)||templates.length>30)throw Error('Choose a rectangle of up to 400 tiles and valid examples');
 const groups=new Map();for(const t of templates){if(!t.mapId||t.mapId===targetMapId)continue;distance(t.signature,t.signature);if(!groups.has(t.mapId))groups.set(t.mapId,[]);groups.get(t.mapId).push(t)}
 if(groups.size<2)throw Error('Save reviewed examples on at least two other maps in this region');
 const sourceTemplates=[...groups.values()].flat(),classes=[...new Set(sourceTemplates.map(t=>t.label))];if(classes.length<2)throw Error('Need examples of at least two terrain classes');
 const classifiers=[...groups].filter(([_,ts])=>new Set(ts.map(t=>t.label)).size>=2).map(([mapId,ts])=>({mapId,...terrainClassifier(ts,[0,0,1,1])})),conflicts=terrainExampleConflicts(sourceTemplates),global=terrainClassifier(sourceTemplates,[0,0,1,1]);
 const candidates=[],counts={known:0,ambiguous:0,noMatch:0,candidate:0,insufficient:0};
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  if(cells[row*cols+col]!=='unknown'){counts.known++;continue}const sig=eligible(col,row)?read(col,row):null;if(sig===null){counts.insufficient++;continue}
  const votes=[];for(const classifier of classifiers){const r=classifier.classifyTile(sig);if(r.status==='Candidate')votes.push({mapId:classifier.mapId,...r.candidates[0]})}
  const labels=new Set(votes.map(v=>v.label));if(labels.size>1){counts.ambiguous++;continue}if(votes.length<2){counts.noMatch++;continue}const overall=global.classifyTile(sig);if(overall.status!=='Candidate'||overall.candidates[0].label!==votes[0].label){counts.ambiguous++;continue}
  candidates.push({col,row,label:votes[0].label,distance:Math.max(...votes.map(v=>v.distance)),independentSources:votes.length});counts.candidate++;
 }
 const classificationStats=[...classifiers,global].reduce((a,x)=>{for(const k of ['comparisons','queries','reused'])a[k]+=x.stats[k];return a},{comparisons:0,queries:0,reused:0});return {candidates,counts,classes,templates:sourceTemplates.length,skippedExamples:templates.length-sourceTemplates.length,conflicts,classificationStats};
}
// Visual soil candidates, not proof of plot identity or interaction geometry.
function compactBedCandidates(grid,read,rect,examples,{eligible=()=>true,spacing=1,rowSpacing=1}={}){
 const {cols,rows}=grid,{left,top,right,bottom}=rect;
 if(![left,top,right,bottom,spacing,rowSpacing].every(Number.isInteger)||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>400||spacing<1||spacing>10||rowSpacing<1||rowSpacing>10)throw Error('Choose a rectangle of up to 400 tiles and valid spacing');
 if(!Array.isArray(examples)||examples.length<2||examples.length>30)throw Error('Choose reviewed soil and non-soil examples');
 const seen=new Set(),templates=examples.map((e,i)=>{
  if(!['soil','other'].includes(e.label)||!Number.isInteger(e.col)||!Number.isInteger(e.row)||e.col<0||e.row<0||e.col>=cols||e.row>=rows||!eligible(e.col,e.row))throw Error('Choose fully observed example tiles');
  const key=e.row*cols+e.col;if(seen.has(key))throw Error('Duplicate example tile');seen.add(key);
  const sig=read(e.col,e.row);if(sig===null)throw Error('Transparent example tile');distance(sig,sig);return {id:String(i),label:e.label,crop:[0,0,1,1],signature:sig};
 });
 if(new Set(templates.map(x=>x.label)).size!==2)throw Error('Both soil and non-soil examples required');
 const matches=new Map(),counts={soil:0,other:0,uncertain:0};
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  const sig=eligible(col,row)?read(col,row):null;
  const r=sig===null?null:classify(sig,templates,[0,0,1,1],.06,.025);
  if(r?.status!=='Candidate'){counts.uncertain++;continue}
  const x=r.candidates[0];counts[x.label]++;if(x.label==='soil')matches.set(row*cols+col,x.distance);
 }
 const candidates=[];
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++)for(const vertical of [false,true]){
  const cells=[];let sum=0;
  for(let r=0;r<2;r++)for(let n=0;n<6;n++){const x=col+(vertical?r*rowSpacing:n*spacing),y=row+(vertical?n*spacing:r*rowSpacing);if(x>right||y>bottom)continue;const d=matches.get(y*cols+x);if(d===undefined)continue;cells.push({col:x,row:y});sum+=d}
  if(cells.length===12)candidates.push({col,row,along:vertical?'south':'east',across:vertical?'east':'south',spacing,rowSpacing,cells,meanDistance:sum/12});
 }
 candidates.sort((a,b)=>a.meanDistance-b.meanDistance||a.row-b.row||a.col-b.col);
 return {candidates:candidates.slice(0,100),total:candidates.length,counts};
}
function bedFrameCrops(region,orientation='horizontal'){
 const [x,y,w,h]=region,cols=orientation==='horizontal'?6:2,rows=orientation==='horizontal'?2:6;
 if(!['horizontal','vertical'].includes(orientation)||![x,y,w,h].every(Number.isFinite)||x<0||y<0||w/cols<.02||h/rows<.02||x+w>1.00000001||y+h>1.00000001)throw Error('Choose a whole bed crop with twelve visible plot-sized cells');
 const out=[];for(let row=0;row<2;row++)for(let col=0;col<6;col++){const a=orientation==='horizontal'?col:row,b=orientation==='horizontal'?row:col;out.push({row:row+1,col:col+1,crop:[x+a*w/cols,y+b*h/rows,w/cols,h/rows]})}return out;
}
function bedFrameSuggestions(region,orientation,read,templates){
 const cells=bedFrameCrops(region,orientation),out=[];
 for(const cell of cells){const sig=read(cell.crop),result={...cell};
  for(const kind of ['plant','moisture','berry']){
   const compatible=templates.filter(t=>t.identity?.kind===kind&&t.identity.key!=='Unknown'&&Array.isArray(t.crop)&&Math.abs(t.crop[2]-cell.crop[2])<=.002&&Math.abs(t.crop[3]-cell.crop[3])<=.002).map(t=>({...t,label:t.identity.key,crop:cell.crop}));
   const r=sig!==null&&new Set(compatible.map(t=>t.label)).size>=2?classify(sig,compatible,cell.crop,.06,.025):null;
   result[kind]={status:r?.status||'Insufficient compatible examples',value:r?.status==='Candidate'?r.candidates[0].label:'Unknown'};
  }out.push(result)
 }return out;
}
// Compare eight surrounding tiles, never the moving player sprite at the center.
const neighborhoodOffsets=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
function positionCrops(region){
 if(!Array.isArray(region)||region.length!==4||!region.every(Number.isFinite))throw Error('Select a complete 3 by 3 tile crop');
 const [x,y,w,h]=region;if(x<0||y<0||w<.06||h<.06||x+w>1.00000001||y+h>1.00000001)throw Error('Select a complete 3 by 3 tile crop');
 return neighborhoodOffsets.map(([dx,dy])=>[x+(dx+1)*w/3,y+(dy+1)*h/3,w/3,h/3]);
}
function positionSearchSession(grid,read,rect,{eligible=()=>true,maxDistance=.065,minMargin=.018}={}){
 const {cols,rows}=grid,{left,top,right,bottom}=rect;
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>200||rows>200||![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>1600||typeof read!=='function'||typeof eligible!=='function'||!Number.isFinite(maxDistance)||maxDistance<0||maxDistance>1||!Number.isFinite(minMargin)||minMargin<0||minMargin>1)throw Error('Select up to 1,600 candidate center tiles and valid recognition settings');
 const tiles=new Map(),descriptors=new Map(),distances=new Map(),stats={tileReads:0,uniqueDescriptors:0,comparisons:0,reusedComparisons:0,peakCachedDistances:0};
 function intern(sig){
  if(sig===null)return null;validateSignature(sig);const key=sig.join(',');let d=descriptors.get(key);
  if(!d){d={id:descriptors.size,signature:sig.slice()};descriptors.set(key,d);stats.uniqueDescriptors++}return d
 }
 function get(x,y){const k=y*cols+x;if(!tiles.has(k)){let d=null;if(eligible(x,y)){stats.tileReads++;d=intern(read(x,y))}tiles.set(k,d)}return tiles.get(k)}
 function score(a,b){const key=Math.min(a.id,b.id)+':'+Math.max(a.id,b.id);if(distances.has(key)){stats.reusedComparisons++;return distances.get(key)}const d=validatedDistance(a.signature,b.signature);stats.comparisons++;if(distances.size<65536){distances.set(key,d);stats.peakCachedDistances=Math.max(stats.peakCachedDistances,distances.size)}return d}
 function locate(sample){
  if(!Array.isArray(sample)||sample.length!==8)throw Error('Select eight surroundings');
  const source=Array.from(sample,intern);if(source.filter(x=>x!==null).length<6)return {status:'Insufficient visible surroundings',candidates:[]};
  const ranks=[];let lowTexture=0;
  for(let row=Math.max(1,top);row<=Math.min(rows-2,bottom);row++)for(let col=Math.max(1,left);col<=Math.min(cols-2,right);col++){
   let sum=0,n=0;const used=[];
   for(const [i,[dx,dy]] of neighborhoodOffsets.entries()){const a=source[i],b=get(col+dx,row+dy);if(a===null||b===null)continue;sum+=score(a,b);n++;used.push(a)}
   if(n<6)continue;
   if(used.every(a=>score(a,used[0])<.018)){lowTexture++;continue}
   ranks.push({col,row,distance:sum/n,matched:n});
  }
  ranks.sort((a,b)=>a.distance-b.distance||b.matched-a.matched||a.row-b.row||a.col-b.col);
  const best=ranks[0],second=ranks[1],margin=second?second.distance-best.distance:null;
  return {status:!best?(lowTexture?'Insufficient distinctive terrain':'Insufficient visible surroundings'):best.distance>maxDistance?'No close match':!second?'Single candidate — review':margin<minMargin?'Ambiguous':'Candidate',candidates:ranks.slice(0,5),margin,compared:ranks.length};
 }
 return {locate,stats}
}
function locatePosition(sample,grid,read,rect,options={}){
 return positionSearchSession(grid,read,rect,options).locate(sample)
}
// Candidate-only sequence extension. Caller must review the complete sequence before applying it.
function previewAlignmentStep(frames,next){
 if(!Array.isArray(frames)||!frames.length||frames.length>=48) return {status:'Frame limit reached',frames};
 const a=frames.at(-1);
 if(!Number.isFinite(next.seconds)||next.seconds<=a.seconds||next.width!==a.width||next.height!==a.height) return {status:'Recording order or scale changed',frames};
 const r=alignFrames(a.data,next.data,{width:a.width,height:a.height,maxShift:Math.min(24,a.width-1,a.height-1)});
 if(r.status!=='Candidate')return {status:r.status,frames};
 const best=r.candidates[0];
 if(best.dx===0&&best.dy===0)return {status:'Stationary candidate',frames};
 const drift=mosaicDrift(frames,next,best.dx,best.dy);
 if(drift.status==='Possible alignment drift or scene change')return {status:drift.status,frames};
 try{const extended=appendMosaicFrame(frames,next,best.dx,best.dy,true);return {status:'Candidate extension',frames:extended.frames,dx:best.dx,dy:best.dy,drift:drift.status,error:best.error}}catch(e){return {status:e.message,frames}}
}
// Coverage counts describe recorded pixels only, never terrain identity or passability.
function mosaicAudit(frames){
 const m=mosaicFrames(frames),total=m.width*m.height;
 let repeated=0,single=0,consistent=0;
 for(let i=0;i<total;i++){if(m.coverage[i]===1)single++;if(m.coverage[i]>=2){repeated++;if(!m.conflict[i])consistent++}}
 return {frameCount:frames.length,width:m.width,height:m.height,observed:m.observed,unknown:m.unknown,single,repeated,consistent,conflicting:m.different,observedFraction:m.observed/total,conflictingFraction:m.observed?m.different/m.observed:0,frameTimes:frames.map(f=>f.seconds),bounds:{left:m.left,top:m.top},meaning:'Pixel coverage only; not verified terrain'};
}
// Search a small set of recorded neighborhoods independently, sharing tile image reads.
function positionBatchReview(samples,grid,read,rect,options={}){
 if(!Array.isArray(samples)||!samples.length||samples.length>8||samples.some(s=>!s.id||!s.sessionId||s.sessionId!==samples[0].sessionId||!Number.isFinite(s.seconds)||s.seconds<0)||new Set(samples.map(s=>s.id)).size!==samples.length)throw Error('Select 1–8 distinct samples from one recording');
 const session=positionSearchSession(grid,read,rect,options),rows=samples.slice().sort((a,b)=>a.seconds-b.seconds).map(sample=>({sample,result:session.locate(sample.signatures)}));
 return {rows,stats:{...session.stats}}
}
function locatePositionBatch(samples,grid,read,rect,options={}){
 return positionBatchReview(samples,grid,read,rect,options).rows
}

function screenshotReview(input,species,items,existing=[],now=Date.now()){
 if(input.confirmed!==true||typeof input.digest!=='string'||!/^[a-f0-9]{64}$/.test(input.digest)||!Number.isInteger(input.width)||!Number.isInteger(input.height)||input.width<16||input.height<16||input.width>16384||input.height>16384||input.width*input.height>40000000||!Number.isFinite(now)||now<=0)throw Error('Confirm a decoded screenshot and exact identity');
 if(!Array.isArray(existing)||existing.length>=1000)throw Error('Screenshot review limit reached; export or remove reviewed records');
 const region=crop(input.crop),x=identity(input.kind,input.value,species,items),key=JSON.stringify([input.digest,region,x.kind]);
 if(existing.some(r=>r.key===key))throw Error('This screenshot, crop and category was already reviewed; remove the earlier record to correct it');
 return {key,digest:input.digest,width:input.width,height:input.height,crop:region,identity:x,reviewedAt:now,method:'Manually reviewed still screenshot'};
}
function screenshotTemplate(review,sig,context,templates,id){
 if(!review||review.method!=='Manually reviewed still screenshot'||!context||context.width!==review.width||context.height!==review.height||!Array.isArray(templates)||templates.length>=240||typeof id!=='string'||!id||templates.some(t=>t.id===id))throw Error('Choose an explicit matching recording context and available template slot');
 distance(sig,sig);
 const matching=templates.filter(t=>JSON.stringify(t.crop)===JSON.stringify(review.crop)&&['device','weather','season','layout','width','height'].every(k=>t.context?.[k]===context[k])&&(t.identity?.kind||'label')===review.identity.kind&&distance(t.signature,sig)===0);
 if(matching.length)throw Error(matching.some(t=>t.identity?.key!==review.identity.key)?'Identical signature has conflicting label; review existing templates':'Identical labeled template already exists');
 return {id,label:review.identity.label,identity:review.identity,crop:review.crop.slice(),signature:sig.slice(),context:{...context},source:'Reviewed still screenshot'};
}
function screenshotSummary(rows){
 if(!Array.isArray(rows)||rows.length>1000)throw Error('Invalid screenshot history');
 const by=new Map();for(const r of rows){const k=JSON.stringify([r.identity.kind,r.identity.key]),v=by.get(k)||{kind:r.identity.kind,label:r.identity.label,observations:0,images:new Set()};v.observations++;v.images.add(r.digest);by.set(k,v)}
 return {images:new Set(rows.map(r=>r.digest)).size,observations:rows.length,groups:[...by.values()].map(x=>({kind:x.kind,label:x.label,observations:x.observations,images:x.images.size})).sort((a,b)=>a.kind.localeCompare(b.kind)||b.images-a.images||a.label.localeCompare(b.label))};
}

// Native-pixel equality is an evidence shortcut, not a collision classifier.
function exactTerrainScan(grid,read,rect,seed,pixels){
 const {cols,rows,cells}=grid,{left,top,right,bottom}=rect;
 const allowed=['walk','blocked','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'];
 if(![left,top,right,bottom,seed?.col,seed?.row,pixels].every(Number.isInteger)||pixels<2||pixels>64||left<0||top<0||right>=cols||bottom>=rows||right<left||bottom<top||(right-left+1)*(bottom-top+1)>400||seed.col<0||seed.row<0||seed.col>=cols||seed.row>=rows||typeof read!=='function')throw Error('Choose a reviewed seed and rectangle of up to 400 tiles');
 const label=cells[seed.row*cols+seed.col];
 if(!allowed.includes(label))throw Error('Choose reviewed ordinary terrain, not unknown, directional or special movement terrain');
 function native(col,row){
  const b=read(col,row);if(b===null)return null;
  if(!(b instanceof Uint8Array||b instanceof Uint8ClampedArray)||b.length!==pixels*pixels*4)throw Error('Invalid native tile pixels');
  for(let i=3;i<b.length;i+=4)if(b[i]!==255)return null;
  return b;
 }
 const seedBytes=native(seed.col,seed.row);if(!seedBytes)throw Error('Seed must be fully opaque');
 const source=new Uint8Array(seedBytes),same=b=>b!==null&&source.every((v,i)=>v===b[i]);
 const candidates=[],conflicts=[],counts={known:0,ambiguous:0,noMatch:0,candidate:0,insufficient:0};
 let reviewed=0;
 for(let i=0;i<cells.length;i++)if(cells[i]!=='unknown'&&cells[i]!==label){
  if(++reviewed*pixels*pixels>8000000)throw Error('Too many reviewed tiles for exact conflict scan; use the ordinary terrain review');
  const col=i%cols,row=Math.floor(i/cols);if(same(native(col,row)))conflicts.push({col,row,label:cells[i]});
 }
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  if(cells[row*cols+col]!=='unknown'){counts.known++;continue}
  const b=native(col,row);if(!b){counts.insufficient++;continue}
  if(!same(b)){counts.noMatch++;continue}
  if(conflicts.length){counts.ambiguous++;continue}
  candidates.push({col,row,label,distance:0});counts.candidate++;
 }
 return {candidates,counts,classes:[label],templates:1,skippedExamples:0,conflicts:[],exactConflicts:conflicts,exact:true,seed:{...seed,label},pixels};
}

const spriteSize=24;
function spritePixels(bytes){if(!(bytes instanceof Uint8Array||bytes instanceof Uint8ClampedArray)||bytes.length!==spriteSize*spriteSize*4)throw Error('Expected 24 × 24 RGBA pixels');return bytes}
function spriteDistance(frame,template){
 const a=spritePixels(frame),b=spritePixels(template);let weight=0,diff=0,opaque=0;
 for(let i=0;i<b.length;i+=4){if(b[i+3]<192||a[i+3]<192)continue;const w=b[i+3]/255;weight+=w;opaque++;for(let j=0;j<3;j++)diff+=w*Math.abs(a[i+j]-b[i+j])}
 if(opaque<spriteSize*spriteSize*.12)return null;
 return {distance:diff/(weight*3*255),coverage:opaque/(spriteSize*spriteSize)};
}
function rankSprites(frame,candidates,{maxDistance=.14,minMargin=.035,frameLimit=120}={}){
 spritePixels(frame);if(!Array.isArray(candidates)||!Number.isInteger(frameLimit)||frameLimit<1||frameLimit>960||candidates.length>frameLimit||!Number.isFinite(maxDistance)||maxDistance<0||maxDistance>1||!Number.isFinite(minMargin)||minMargin<0||minMargin>1)throw Error('Narrow sprite candidate list to the allowed frame limit');
 const groups=new Map();let rejected=0;
 for(const x of candidates){if(x.id===null||x.id===undefined||typeof x.label!=='string'||typeof x.path!=='string')throw Error('Invalid sprite candidate');const score=spriteDistance(frame,x.pixels);if(!score){rejected++;continue}const k=String(x.id),row={id:x.id,label:x.label,path:x.path,evidence:x.evidence,frameIndex:x.frameIndex??null,layout:x.layout??null,...score},old=groups.get(k);if(!old||row.distance<old.distance)groups.set(k,row)}
 const ranked=[...groups.values()].sort((a,b)=>a.distance-b.distance||a.label.localeCompare(b.label)),best=ranked[0],second=ranked[1];
 return {status:!best?'No usable sprite':best.distance>maxDistance?'No close visual match':!second?'Single identity — cannot distinguish alternatives':second.distance-best.distance<minMargin||second.distance===best.distance?'Ambiguous visual match':'Visual candidate only',candidates:ranked.slice(0,5),identities:ranked.length,rejected};
}

function rosterObservation(input,routes,species,prior=[]){
 const {routeId,trainerId,stage,starter='',speciesId,level=null,slot=null,seconds,sessionId,evidence,confirmed}=input;
 const route=routes.find(r=>r.id===routeId),trainer=route?.trainers.find(t=>t.id===trainerId),hits=species.filter(p=>p.id===speciesId);
 if(!trainer||hits.length!==1||confirmed!==true||!Number.isFinite(seconds)||seconds<0||typeof sessionId!=='string'||!sessionId||sessionId.length>150||typeof evidence!=='string'||!evidence.trim()||evidence.length>300)throw Error('Confirm the trainer, species and recording evidence');
 if(!['initial','unknown'].includes(stage)||stage==='initial'&&trainer.stageUnresolved)throw Error('Choose an independently confirmed initial battle or unknown stage');
 const variants=trainer.teamVariants||[];
 if(starter&&!variants.some(x=>x.starter===starter)||stage==='unknown'&&starter)throw Error('Invalid starter context');
 if(level!==null&&(!Number.isInteger(level)||level<1||level>100))throw Error('Invalid observed level');
 if(slot!==null&&(!Number.isInteger(slot)||slot<1||slot>(trainer.team||[]).length||stage!=='initial'||variants.length&&!starter))throw Error('A slot requires confirmed initial stage, starter where relevant, and exact roster position');
 const row={routeId,trainerId,stage,starter,speciesId,species:hits[0].name,level,slot,seconds,sessionId,evidence:evidence.trim(),status:'Reviewed recording observation'};
 if(prior.some(x=>x.routeId===routeId&&x.trainerId===trainerId&&x.sessionId===sessionId&&x.seconds===seconds&&x.speciesId===speciesId&&x.stage===stage&&x.starter===starter&&x.slot===slot&&x.level===level))throw Error('This observation already exists');
 return row;
}
function rosterObservationReview(route,trainer,rows){
 const relevant=rows.filter(x=>x.routeId===route.id&&x.trainerId===trainer.id),base=trainer.team||[],variants=trainer.teamVariants||[];
 return relevant.map(x=>{let status='Observed species; roster slot not established';
 if(x.stage!=='initial'||trainer.stageUnresolved)status='Battle stage unresolved';
 else if(x.slot!==null){const variant=variants.find(v=>v.starter===x.starter),entry=base[x.slot-1],name=variant?(variant.team?.[x.slot-1]?.species??variant.species?.[x.slot-1]):entry?.species,lv=variant?.team?.[x.slot-1]?.level??entry?.level;
 if(!entry||variants.length&&!variant)status='Source context changed — review again';
 else if(name&&String(name).toLowerCase()!==String(x.species).toLowerCase()||lv!=null&&x.level!=null&&lv!==x.level)status='Conflicts with listed roster — review';
 else if(relevant.some(y=>y!==x&&y.stage===x.stage&&y.starter===x.starter&&y.slot===x.slot&&(y.speciesId!==x.speciesId||y.level!=null&&x.level!=null&&y.level!==x.level)))status='Conflicting observations — review';
 else status=name?'Supports listed slot':'Candidate to resolve missing slot';}
 return {...x,reviewStatus:status};});
}

// Index once across the full queue; retain source route/trainer ordering and all peer observations.
function rosterQueueReview(routes,rows){
 const grouped=new Map();
 for(const row of rows){const k=JSON.stringify([row.routeId,row.trainerId]);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(row);}
 if(!grouped.size)return [];
 const reviewed=[];
 for(const route of routes)for(const trainer of route.trainers){const hits=grouped.get(JSON.stringify([route.id,trainer.id]));if(hits)reviewed.push(...rosterObservationReview(route,trainer,hits));}
 return reviewed;
}

return {rosterObservation,rosterObservationReview,rosterQueueReview,spriteSize,spriteDistance,rankSprites,exactTerrainScan,positionBatchReview,terrainClassifier,terrainExampleConflicts,screenshotReview,screenshotTemplate,screenshotSummary,locatePositionBatch,mosaicAudit,previewAlignmentStep,positionCrops,locatePosition,bedFrameCrops,bedFrameSuggestions,compactBedCandidates,terrainExample,regionalTerrainExamples,scanRegionalTerrain,scanIndependentTerrain,opaqueTerrainSignature,gridCandidates,calibrateGrid,mosaicDrift,detailedMosaic,mosaicConsensus,mosaicViewConsensus,mosaicFrames,appendMosaicFrame,alignFrames,composeFrames,transitionCandidates,confirmTransition,reviewKey,encounterEvent,encounterSummary,identity,typedTemplates,typedReview,reviewSummary,terrainScan,applyTerrainCandidates,notificationCandidates,notificationGroups,size,crop,signature,distance,classify,times,segments,makeReview};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Recognition;
