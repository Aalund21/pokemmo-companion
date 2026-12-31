/* Ground-plane perspective review and private area evidence. No automatic collision or map-link inference. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5TownMapping=a})(globalThis,function(){
'use strict';
const terrains=['Runway / paving','Open ground / path','Berry soil','Tall grass','Water','Trees','Fence','Cliff / raised terrain','Building','Aircraft / obstacle','Entrance / transition','Interior','Other'];
function text(x,n){if(typeof x!=='string'||!x.trim()||x.length>n||/[\x00-\x1f\x7f]/.test(x))throw Error('Invalid evidence label');return x.trim()}
function point(p){if(!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Select normalized ground-plane corners');return p}
function calibration(input){if(input.confirmed!==true||!Array.isArray(input.corners)||input.corners.length!==4)throw Error('Confirm four ground-plane corners');const p=input.corners.map(point),[a,b,c,d]=p;const cross=(x,y,z)=>(y[0]-x[0])*(z[1]-y[1])-(y[1]-x[1])*(z[0]-y[0]);if(![cross(a,b,c),cross(b,c,d),cross(c,d,a),cross(d,a,b)].every(x=>x>.001)||a[1]>=d[1]||b[1]>=c[1])throw Error('Corners must form a clockwise nondegenerate ground quadrilateral');return p.map(x=>x.slice())}
// Unit-square to quadrilateral projective transform, not a roof or terrain-height correction.
function project(p,u,v){const [a,b,c,d]=p,dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],den=dx1*dy2-dx2*dy1;if(Math.abs(den)<1e-8)throw Error('Degenerate projection');const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den,q=g*u+h*v+1;if(!Number.isFinite(q)||Math.abs(q)<1e-8)throw Error('Invalid projection');return [(a[0]+(b[0]-a[0]+g*b[0])*u+(d[0]-a[0]+h*d[0])*v)/q,(a[1]+(b[1]-a[1]+g*b[1])*u+(d[1]-a[1]+h*d[1])*v)/q]}
// The selected ground rectangle must span known tile counts, not the screen crop's aspect ratio.
function groundSize(columns,rows,maxSide=96,minSide=16){
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||columns>128||rows>128||!Number.isInteger(maxSide)||maxSide<16||maxSide>1024||!Number.isInteger(minSide)||minSide<2||minSide>maxSide)throw Error('Enter confirmed ground tile columns and rows (1–128)');
 const scale=maxSide/Math.max(columns,rows),width=Math.round(columns*scale),height=Math.round(rows*scale);
 if(Math.min(width,height)<minSide)throw Error('Ground rectangle is too narrow; select a less elongated tile area');
 return {width,height};
}
function rectify(data,w,h,cal,outW,outH){const p=calibration(cal);if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>16777216||data.length!==w*h*4||!Number.isInteger(outW)||!Number.isInteger(outH)||outW<2||outH<2||outW*outH>1048576)throw Error('Invalid image size');const out=new Uint8ClampedArray(outW*outH*4);for(let y=0;y<outH;y++)for(let x=0;x<outW;x++){const [u,v]=project(p,x/(outW-1),y/(outH-1)),ix=Math.round(u*(w-1)),iy=Math.round(v*(h-1));if(ix<0||iy<0||ix>=w||iy>=h)continue;const i=(iy*w+ix)*4,j=(y*outW+x)*4;out.set(data.subarray(i,i+4),j)}return out}
function packet(p){if(!p||p.format!=='pokemmo-town-evidence-v1'||!Array.isArray(p.observations)||p.observations.length>500||!Array.isArray(p.transitions)||p.transitions.length>100)throw Error('Invalid private town evidence');const area=text(p.area,100),region=text(p.region,30);const observation=p.observations.map(r=>{if(!terrains.includes(r.terrain)||!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.start<0||r.end<r.start||r.end>86400||!['Visible','Traversed','User confirmed'].includes(r.evidence))throw Error('Invalid terrain evidence');return {section:text(r.section,100),terrain:r.terrain,source:text(r.source,150),start:r.start,end:r.end,evidence:r.evidence,note:text(r.note,300)}});const transitions=p.transitions.map(r=>{if(!['HUD observed','User confirmed'].includes(r.evidence)||!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.start<0||r.end<r.start||r.end>86400)throw Error('Invalid transition evidence');return {from:text(r.from,100),to:text(r.to,100),source:text(r.source,150),start:r.start,end:r.end,evidence:r.evidence,note:text(r.note,300)}});return {format:p.format,region,area,observations:observation,transitions}}
function hudSample(rows,input){if(!Array.isArray(rows)||rows.length>=1000||input.confirmed!==true||!Number.isFinite(input.seconds)||input.seconds<0||!['CITY','INSIDE','CAVE','OTHER','Unknown'].includes(input.environment))throw Error('Confirm an observed HUD label and timestamp');const label=text(input.label,100),instance=input.instance===undefined||input.instance===''?'':text(input.instance,100);return [...rows.filter(x=>x.seconds!==input.seconds),{seconds:input.seconds,label,environment:input.environment,instance}].sort((a,b)=>a.seconds-b.seconds)}
function hudBoundary(rows,first,last){if(!Array.isArray(rows)||!Number.isFinite(first)||!Number.isFinite(last)||first<0||last<first)throw Error('Invalid HUD review range');const selected=rows.filter(r=>r.seconds>=first&&r.seconds<=last),keys=new Set(selected.filter(r=>r.environment!=='Unknown').map(r=>JSON.stringify([r.label,r.environment,r.instance])));return {blocked:keys.size>1,reviewed:selected.length,meaning:keys.size>1?'Different reviewed area labels or building instances':'No conflicting reviewed labels; unreviewed intervals remain unknown'};}
// OCR is advisory only: exact allowlisted area and explicit environment tokens.
const hudKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
function hudLabels(raw){
 if(typeof raw!=='string'||raw.length>12000)throw Error('Enter known area labels, one per line');
 const labels=[...new Set(raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>text(s,100)))];
 if(!labels.length||labels.length>100||new Set(labels.map(hudKey)).size!==labels.length)throw Error('Enter 1–100 distinct known area labels');
 return labels;
}
const hudRegions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
function hudCatalog(region,species,routes,manual=''){
 if(!hudRegions.includes(region)||!Array.isArray(species)||!Array.isArray(routes))throw Error('Choose a region for the HUD catalog');
 const by=new Map(),add=(name,source)=>{
  if(typeof name!=='string'||!name.trim()||name.length>100||/[\x00-\x1f\x7f]/.test(name.trim()))return;
  const key=hudKey(name);if(['city','inside','cave','other'].includes(key))return;
  const row=by.get(key)||{label:name.trim(),sources:[]};if(!row.sources.includes(source))row.sources.push(source);by.set(key,row);
 };
 for(const p of species)for(const l of p.locations||[])if(l.region_name===region){add(l.location_name,'Official encounters');add(l.location_name_full,'Official encounters')}
 for(const r of routes){if(r.region===region)add(r.name,'Route reference');for(const e of r.connections||[])if(e.referenceOnly!==true&&(e.region||r.region)===region)add(e.name,'Listed destination')}
 if(manual.trim())for(const name of hudLabels(manual))add(name,'Manual label');
 if(by.size>2000)throw Error('HUD catalog exceeds 2000 labels; use a narrower manual list');
 return [...by.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
function hudCandidate(lines,labels){
 if(!Array.isArray(lines)||lines.length>200||!Array.isArray(labels)||!labels.length||labels.length>2000)throw Error('Invalid HUD candidate input');
 const normalized=lines.filter(s=>typeof s==='string'&&s.length<=200).flatMap(s=>s.split(/\r?\n/)).map(hudKey).filter(Boolean);
 const matches=labels.filter(l=>normalized.includes(hudKey(l)));
 const kinds=['CITY','INSIDE','CAVE','OTHER'].filter(k=>normalized.includes(k.toLowerCase()));
 if(matches.length!==1||kinds.length!==1)return {status:matches.length>1||kinds.length>1?'Ambiguous':'Unknown'};
 return {status:'Candidate',label:matches[0],environment:kinds[0]};
}
function hudRuns(samples,interval){
 if(!Array.isArray(samples)||samples.length>40||!Number.isFinite(interval)||interval<.5||interval>60)throw Error('Invalid HUD samples');
 const runs=[];let current=null,previous=-1;
 for(const s of samples){
  if(!Number.isFinite(s.seconds)||s.seconds<0||s.seconds<=previous||!['Candidate','Ambiguous','Unknown'].includes(s.status))throw Error('Invalid ordered HUD samples');
  const key=s.status==='Candidate'?JSON.stringify([text(s.label,100),s.environment]):s.status;
  if(s.status==='Candidate'&&!['CITY','INSIDE','CAVE','OTHER'].includes(s.environment))throw Error('Invalid HUD environment');
  if(!current||current.key!==key||s.seconds-previous>interval+.05){current={key,status:s.status,first:s.seconds,last:s.seconds,count:1,...(s.status==='Candidate'?{label:s.label,environment:s.environment}:{})};runs.push(current)}else{current.last=s.seconds;current.count++}
  previous=s.seconds;
 }
 return runs.map(({key,...r})=>r);
}
return {terrains,calibration,project,groundSize,rectify,packet,hudSample,hudBoundary,hudLabels,hudCatalog,hudRegions,hudCandidate,hudRuns};
});