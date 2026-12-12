(function(){
'use strict';
const A=V5PrivateReview,$=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d');
let data=null,current=null,img=null,drawId=0,saved=null,busy=false,storageReady=false,activeBlob=null,surfaceEvidence=null,capture=null;let movementReviews=new Map();
const S=V5PrivateReviewStorage;let profile;
try{profile=S.scope(location.hash)}catch(e){$('status').textContent=e.message;$('file').disabled=true;return}
$('scope').textContent=profile.label;
function controls(){ $('file').disabled=busy;$('movement-file').disabled=busy||!data;$('movement-export-all').disabled=busy||!movementReviews.size;$('evidence-file').disabled=busy||!data;$('evidence-clear').disabled=busy||!surfaceEvidence;$('export').disabled=busy||!activeBlob;$('clear').disabled=busy||!saved; }
const option=(parent,value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;parent.append(o)};
const text=(id,s)=>{$(id).textContent=s};
function color(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return 'hsl('+h+' 75% 58%)'}
function coverage(){
 const host=$('evidence-coverage');host.replaceChildren();
 for(const r of A.evidenceCoverage(data,surfaceEvidence)){const li=document.createElement('li');li.textContent=r.region+' · '+r.reviewed+'/'+r.panels+' source panels attached · '+r.outlines+' outlines · '+r.blocks+' visual blocks · '+r.landmarks+' candidate landmarks';host.append(li)}
}
function refreshMovement(){
 const q=current&&movementReviews.get(current.id),g=current?.grid;
 $('movement-add').disabled=!g;$('movement-export').disabled=!q;$('movement-clear').disabled=!q;
 text('movement-status',q?q.packet.observations.length+' attempts · '+q.occupied+'/'+q.total+' cells with occupancy observations · '+q.conflicts+' conflicting directions · no routing enabled':'No recorded movement observations for this panel.');
 if(g){$('movement-col').max=g.cols;$('movement-row').max=g.rows}
 if(q){$('movement-alignment').value=q.packet.alignmentEvidence;$('movement-state').value=q.packet.state;$('movement-confirm').checked=true}
 else{$('movement-alignment').value='';$('movement-state').value='';$('movement-confirm').checked=false}
 $('movement-reference').value='';$('movement-note').value='';controls();
}
function resetCapture(){
 capture=null;$('capture-export').disabled=true;$('capture-label').replaceChildren();
 const g=current?.grid;$('capture-plan').disabled=!g;$('capture-label').disabled=!g;
 text('capture-status',g?'Image grid '+g.cols+' × '+g.rows+' · '+g.size+' px, gameplay scale unverified.':'No candidate grid available.');
 if(g){for(const l of [...new Set(g.labels)].filter(x=>x!=='unknown').sort())option($('capture-label'),l,l);$('capture-col').max=g.cols;$('capture-row').max=g.rows;$('capture-col').value=1;$('capture-row').value=1}
}
function draw(){
 if(!current||!img)return;const p=current,g=p.grid;
 canvas.width=p.width;canvas.height=p.height;ctx.drawImage(img,0,0);
 $('legend').replaceChildren();
 if(g&&$('grid').checked){
  ctx.globalAlpha=.37;for(let i=0;i<g.labels.length;i++){const l=g.labels[i];if(l==='unknown')continue;ctx.fillStyle=color(l);ctx.fillRect(g.x+(i%g.cols)*g.size,g.y+Math.floor(i/g.cols)*g.size,g.size,g.size)}ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=0.5;ctx.beginPath();for(let i=0;i<=g.cols;i++){let x=g.x+i*g.size;ctx.moveTo(x,g.y);ctx.lineTo(x,g.y+g.rows*g.size)}for(let i=0;i<=g.rows;i++){let y=g.y+i*g.size;ctx.moveTo(g.x,y);ctx.lineTo(g.x+g.cols*g.size,y)}ctx.stroke();
  for(const l of [...new Set(g.labels)].sort()){const el=document.createElement('span');el.textContent=l;el.style.borderColor=color(l);$('legend').append(el)}
 }
 const surface=surfaceEvidence?.byPanel.get(p.id);
 if(surface&&$('surface-evidence').checked){
  const labels=new Set();
  for(const s of surface.surfaces){labels.add(s.appearance);ctx.beginPath();s.polygon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color(s.appearance);ctx.globalAlpha=.16;ctx.fill();ctx.globalAlpha=.9;ctx.strokeStyle=color(s.appearance);ctx.lineWidth=1.5;ctx.stroke();ctx.globalAlpha=1}
  if(surface.visual&&!($('grid').checked&&A.sameVisualGrid(p,surface))){ctx.globalAlpha=.24;for(const [x,y,l] of surface.visual.cells){if(l==='unknown')continue;labels.add(l);ctx.fillStyle=color(l);ctx.fillRect(x,y,Math.min(surface.visual.size,p.width-x),Math.min(surface.visual.size,p.height-y))}ctx.globalAlpha=1}
  for(const label of labels){const el=document.createElement('span');el.textContent='Appearance: '+label;el.style.borderColor=color(label);$('legend').append(el)}
 }
 if($('sections').checked){ctx.strokeStyle='#5bdbf5';ctx.lineWidth=2;ctx.setLineDash([4,3]);for(const b of p.sections)ctx.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);ctx.setLineDash([])}
 if(capture&&g&&$('capture-overlay').checked&&A.identity(capture.source)===p.id){
  const xy=c=>[g.x+(c.col-.5)*g.size,g.y+(c.row-.5)*g.size];
  ctx.beginPath();capture.hypothesis.steps.forEach((c,i)=>{const [x,y]=xy(c);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#22d3ee';ctx.lineWidth=1.5;ctx.stroke();
  const [x,y]=xy(capture.hypothesis.start);ctx.beginPath();ctx.arc(x,y,Math.max(2,g.size*.24),0,Math.PI*2);ctx.fillStyle='#facc15';ctx.fill();
 }
 const movement=movementReviews.get(p.id);
 if(g&&movement&&$('movement-overlay').checked){
  const xy=c=>[g.x+(c.col-.5)*g.size,g.y+(c.row-.5)*g.size];
  for(const c of A.movementCoverage(p,movement)){if(!c.observedOccupancy&&!c.conflict)continue;ctx.strokeStyle=c.conflict?'#fbbf24':'#38bdf8';ctx.lineWidth=1.5;ctx.strokeRect(c.pixel[0]+1,c.pixel[1]+1,g.size-2,g.size-2)}
  for(const e of movement.directions){const [x,y]=xy(e.from),[a,b]=xy(e.to),dx=(a-x)/g.size,dy=(b-y)/g.size,offset=g.size*.13,ex=x+(a-x)*.73-dy*offset,ey=y+(b-y)*.73+dx*offset,sx=x+dx*g.size*.2-dy*offset,sy=y+dy*g.size*.2+dx*offset;ctx.strokeStyle=e.status==='Moved'?'#22c55e':e.status==='Blocked'?'#f87171':'#fbbf24';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineTo(ex-dx*g.size*.15-dy*g.size*.11,ey-dy*g.size*.15+dx*g.size*.11);ctx.moveTo(ex,ey);ctx.lineTo(ex-dx*g.size*.15+dy*g.size*.11,ey-dy*g.size*.15-dx*g.size*.11);ctx.stroke()}
 }
 if($('marks').checked){ctx.font='9px sans-serif';p.landmarks.forEach((l,i)=>{ctx.strokeStyle='#fef08a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(l.x,l.y,5,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#111827';ctx.fillRect(l.x+5,l.y-10,18,10);ctx.fillStyle='#fff';ctx.fillText(String(i+1),l.x+6,l.y-2)})}
}
async function select(){
 const p=data?.panels[Number($('panel').value)];if(!p)return;const seq=++drawId;current=null;img=null;resetCapture();refreshMovement();ctx.clearRect(0,0,canvas.width,canvas.height);$('list').replaceChildren();$('legend').replaceChildren();text('source','Decoding source image…');
 const url=URL.createObjectURL(new Blob([p.bytes],{type:'image/png'})),next=new Image();try{next.src=url;await next.decode();if(seq!==drawId)return;if(next.naturalWidth!==p.width||next.naturalHeight!==p.height)throw Error('Decoded image dimensions differ');current=p;img=next;resetCapture();refreshMovement();text('source',p.region+' · '+p.area+' · '+p.label+' · '+p.width+' × '+p.height+' px · '+p.file+' · object '+p.object);text('inspect','Select a point to inspect. All positions remain unverified.');p.landmarks.forEach(l=>{const li=document.createElement('li');li.textContent=l.kind+' · ('+l.x+', '+l.y+')';$('list').append(li)});draw()}catch(e){if(seq===drawId)text('source',e.message)}finally{URL.revokeObjectURL(url)}
}
function filter(){if(!data)return;$('panel').replaceChildren();data.panels.forEach((p,i)=>{if(p.region===$('region').value)option($('panel'),i,p.area+' — '+p.label)});select()}
async function verify(blob){
 if(blob.size>A.LIMIT)throw Error('Choose a review JSON up to 32 MiB');
 if(!globalThis.crypto?.subtle)throw Error('Open the app on HTTPS or localhost for source verification');
 return A.validate(JSON.parse(await blob.text()),async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join(''));
}
function show(next,blob,message){
 ++drawId;current=null;img=null;data=next;activeBlob=blob;surfaceEvidence=null;movementReviews=new Map();text('movement-import-status','Source collection changed; previous session reviews are not retained.');text('evidence-status','No surface evidence attached for this session.');
 $('region').replaceChildren();for(const r of [...new Set(data.panels.map(p=>p.region))])option($('region'),r,r);
 $('review').hidden=false;coverage();text('status',message+' · '+data.panels.length+' source panels checked · '+data.cells+' grid candidate cells · '+data.marks+' landmarks · navigation disabled');filter();
}
function empty(message){
 ++drawId;data=null;current=null;img=null;activeBlob=null;surfaceEvidence=null;movementReviews=new Map();text('movement-import-status','');text('evidence-status','No surface evidence attached for this session.');$('review').hidden=true;text('status',message);
}
async function restore(){
 busy=true;controls();text('status','Checking for a saved local review…');
 try{
  saved=await S.read(globalThis.indexedDB,profile.key);storageReady=true;
  if(saved){const next=await verify(saved.blob);show(next,saved.blob,'Restored and checked saved local review')}
  else empty('No saved review for this profile. Choose the private JSON.');
 }catch(e){text('status','Restore unavailable: '+e.message+(saved?' · Saved copy retained.':' · You can still open a file for this session.'))}
 finally{busy=false;controls()}
}
$('file').addEventListener('change',async()=>{
 const file=$('file').files[0];if(!file||busy)return;busy=true;controls();
 text('status','Checking source hashes and candidate bounds before replacing any saved copy…');
 try{
  const next=await verify(file);
  let message='Validated for this session only; browser storage unavailable';
  if(storageReady){
   const record=S.record(file,crypto.randomUUID(),file.name);
   try{saved=await S.save(globalThis.indexedDB,profile.key,saved?.revision||null,record);message='Saved locally for this profile'}
   catch(e){throw Error('Validated import not saved; previous copy retained: '+e.message)}
  }
  show(next,file,message);
 }catch(e){text('status','Import rejected: '+e.message+(activeBlob?' · Previously loaded review retained.':''))}
 finally{busy=false;$('file').value='';controls()}
});
$('export').onclick=()=>{
 if(!activeBlob||busy)return;const url=URL.createObjectURL(activeBlob),a=document.createElement('a');a.href=url;a.download='private-map-review-import-v1.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('clear').onclick=async()=>{
 if(!saved||busy||!confirm('Remove the saved private review for this profile from this browser? Your separate backup files are not deleted.'))return;
 busy=true;controls();
 try{await S.clear(globalThis.indexedDB,profile.key,saved.revision);saved=null;empty('Local saved review removed for this profile.')}
 catch(e){text('status','Local copy not removed: '+e.message)}
 finally{busy=false;controls()}
};
$('evidence-file').addEventListener('change',async()=>{
 const f=$('evidence-file').files[0];if(!f||busy||!data)return;busy=true;controls();
 try{if(f.size>A.EVIDENCE_LIMIT)throw Error('Choose a surface review JSON up to 2 MiB');const checked=A.evidence(JSON.parse(await f.text()),data);surfaceEvidence=checked;coverage();text('evidence-status',checked.byPanel.size+' exact source panels · '+checked.regions+' surface outlines · '+checked.blocks+' visual blocks · session only; no navigation enabled');draw()}
 catch(e){text('evidence-status','Surface review rejected: '+e.message+(surfaceEvidence?' · Previous overlay retained.':''))}
 finally{busy=false;$('evidence-file').value='';controls()}
});
$('evidence-clear').onclick=()=>{if(busy)return;surfaceEvidence=null;coverage();text('evidence-status','No surface evidence attached for this session.');controls();draw()};
$('capture-plan').onclick=()=>{
 if(busy||!current)return;
 try{capture=A.captureWalk(current,$('capture-label').value,{col:Number($('capture-col').value),row:Number($('capture-row').value)});$('capture-export').disabled=false;const q=capture.hypothesis;text('capture-status',q.reachableCandidates+'/'+q.matching+' same-appearance cells connected in the image · '+q.moves+' proposed steps including return · not verified.');draw()}
 catch(e){capture=null;$('capture-export').disabled=true;text('capture-status',e.message);draw()}
};
$('capture-export').onclick=()=>{if(busy||!capture||!current||A.identity(capture.source)!==current.id)return;const url=URL.createObjectURL(new Blob([JSON.stringify(capture,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='private-map-calibration-worksheet.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
for(const id of ['capture-label','capture-col','capture-row'])$(id).onchange=()=>{capture=null;$('capture-export').disabled=true;text('capture-status','Selection changed; build a new worksheet.');draw()};
$('movement-form').onsubmit=e=>{
 e.preventDefault();if(busy||!current?.grid)return;
 try{
  const w=A.calibrationWorksheet(current),prior=movementReviews.get(current.id)?.packet,alignmentEvidence=$('movement-alignment').value.trim(),state=$('movement-state').value.trim();
  if(prior&&(prior.alignmentEvidence!==alignmentEvidence||prior.state!==state))throw Error('Export and clear the existing review before changing alignment or room state');
  const from={col:Number($('movement-col').value),row:Number($('movement-row').value)},d={North:[0,-1],East:[1,0],South:[0,1],West:[-1,0]}[$('movement-dir').value],to={col:from.col+d[0],row:from.row+d[1]};
  const q=A.movementReview(current,{schema:'private-map-movement-review-v1',source:w.source,grid:w.grid,alignmentConfirmed:$('movement-confirm').checked,alignmentEvidence,state,observations:[...(prior?.observations||[]),{from,to,outcome:$('movement-outcome').value,reference:$('movement-reference').value,note:$('movement-note').value}]});
  movementReviews.set(current.id,q);refreshMovement();draw();
 }catch(err){text('movement-status',err.message)}
};
$('movement-export').onclick=()=>{const q=current&&movementReviews.get(current.id);if(busy||!q)return;const url=URL.createObjectURL(new Blob([JSON.stringify(q.packet,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='private-map-movement-review.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('movement-clear').onclick=()=>{if(!busy&&current&&confirm('Clear the session observations for this panel? Export first if you need to keep them.')){movementReviews.delete(current.id);refreshMovement();draw()}};
$('movement-file').onchange=async()=>{
 const f=$('movement-file').files[0];if(!f||busy||!data)return;busy=true;controls();
 try{if(f.size>A.EVIDENCE_LIMIT)throw Error('Choose a movement review up to 2 MiB');const checked=A.movementImport(data,JSON.parse(await f.text()),movementReviews);movementReviews=checked;refreshMovement();draw();text('movement-import-status',checked.size+' exact source panels with movement reviews · no routing enabled.')}
 catch(e){text('movement-import-status','Import rejected: '+e.message+' · Existing reviews retained.')}
 finally{busy=false;$('movement-file').value='';controls()}
};
$('movement-export-all').onclick=()=>{if(!movementReviews.size||busy)return;const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'private-map-movement-bundle-v1',reviews:[...movementReviews.values()].map(q=>q.packet)},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='private-map-movement-bundle.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
restore();
$('region').onchange=filter;$('panel').onchange=select;for(const id of ['grid','marks','sections','surface-evidence','capture-overlay','movement-overlay'])$(id).onchange=draw;
canvas.addEventListener('click',e=>{if(busy||!current)return;const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;const x=Math.min(current.width-1,Math.max(0,Math.floor((e.clientX-b.left)*current.width/b.width))),y=Math.min(current.height-1,Math.max(0,Math.floor((e.clientY-b.top)*current.height/b.height))),g=A.pixel(current,x,y),near=current.landmarks.filter(l=>Math.hypot(l.x-x,l.y-y)<=8),review=$('surface-evidence').checked?surfaceEvidence?.byPanel.get(current.id):null,at=A.evidenceAt(current,review,x,y);if(g){$('movement-col').value=g.col+1;$('movement-row').value=g.row+1;$('capture-col').value=g.col+1;$('capture-row').value=g.row+1;if(g.label!=='unknown')$('capture-label').value=g.label;capture=null;$('capture-export').disabled=true;text('capture-status','Selected source cell '+(g.col+1)+', '+(g.row+1)+'. Build a new worksheet.');draw()}text('inspect','Image ('+x+', '+y+') · '+(g?'Candidate cell '+(g.col+1)+', '+(g.row+1)+': '+g.label:'No candidate grid cell')+(near.length?' · Nearby: '+near.map(l=>l.kind).join(', '):'')+(at.surfaces.length?' · Surface appearance: '+at.surfaces.join(' / '):'')+(at.block!==null&&!(g&&A.sameVisualGrid(current,review))?' · Review block: '+at.block:'')+(at.marks.length?' · Review landmarks: '+at.marks.join(' / '):'')+' · Not verified for navigation')});
})();
