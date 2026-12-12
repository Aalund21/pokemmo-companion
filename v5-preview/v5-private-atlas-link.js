(function(root){
'use strict';
function sourceKey(p){return JSON.stringify([p.region,p.area,p.file,p.page,p.object,p.width,p.height])}
function plan(data,refs,maps,owner){
 if(!data||data.navigationVerified!==false||!Array.isArray(data.panels))throw Error('Load validated private reconstruction first');
 const by=new Map(),used=new Set();
 for(const r of refs){const k=sourceKey(r);if(!by.has(k))by.set(k,[]);by.get(k).push(r)}
 return data.panels.map(panel=>{
  const matches=by.get(sourceKey(panel))||[],ref=matches.length===1?matches[0]:null;
  if(!ref)return {panel,ref,status:matches.length?'Ambiguous reference':'No exact reference'};
  if(used.has(ref.key))throw Error('Duplicate reconstructed source association');used.add(ref.key);
  const existing=maps.filter(m=>m.owner===owner&&m.visualReference?.key===ref.key);
  if(!existing.length)return {panel,ref,status:'Ready to import'};
  const m=existing[0],v=m.visualReference;
  if(existing.length!==1||m.region!==ref.region||m.title!==ref.area||m.width!==ref.width||m.height!==ref.height||v.confirmed!==true||v.routeId!==ref.routeId||v.file!==ref.file||v.page!==ref.page||v.object!==ref.object||v.label!==ref.label||v.width!==ref.width||v.height!==ref.height)return {panel,ref,status:'Conflicting atlas record'};
  return {panel,ref,map:m,status:'Existing — checksum required'};
 });
}
async function bind(row,blob,digest){
 if(!row||row.status!=='Existing — checksum required'||!row.map||row.map.blob!==blob||!(blob instanceof Blob)||blob.size!==row.panel.bytes.length)throw Error('Atlas image does not match candidate source');
 if(await digest(new Uint8Array(await blob.arrayBuffer()))!==row.panel.sha256)throw Error('Atlas image checksum differs; no overlay attached');
 return {id:row.map.id,blob,panel:row.panel};
}
function current(binding,map){return binding&&map&&binding.id===map.id&&binding.blob===map.blob?binding.panel:null}
function overlay(p){
 if(!p)return '';
 const w=p.width,h=p.height,g=p.grid,items=[];
 const x=n=>n/w*1000,y=n=>n/h*1000;
 if(g){
  for(let i=0;i<g.labels.length;i++){
   const label=g.labels[i];if(label==='unknown')continue;
   let hue=0;for(const c of label)hue=(hue*31+c.charCodeAt(0))%360;
   items.push({type:'rect',x:x(g.x+i%g.cols*g.size),y:y(g.y+Math.floor(i/g.cols)*g.size),w:x(g.size),h:y(g.size),hue,label});
  }
 }
 for(const l of p.landmarks)items.push({type:'point',x:x(l.x),y:y(l.y),label:l.kind});
 return items;
}
function calibration(panel){
 if(!panel?.grid)return {status:'No candidate grid',full:false};
 const g=panel.grid,right=panel.width-g.x-g.cols*g.size,bottom=panel.height-g.y-g.rows*g.size;
 const full=g.x===0&&g.y===0&&right===0&&bottom===0;
 const counts=Object.create(null);for(const label of g.labels)counts[label]=(counts[label]||0)+1;
 return {status:full?'Full-image candidate':'Offset or cropped candidate',full,x:g.x,y:g.y,right,bottom,size:g.size,cols:g.cols,rows:g.rows,counts,total:g.labels.length,unknown:counts.unknown||0};
}
function alignment(binding,map,A,T){
 const panel=current(binding,map),c=calibration(panel);
 if(!panel||!c.full)throw Error('A checksum-matched full-image candidate is required; offset grids must remain separate');
 if(map.tileGrid)throw Error('Existing tile grid is protected');
 const preview=A.visualGridPreview(map,{cols:c.cols,rows:c.rows},T);
 if(preview.tileWidth!==c.size||preview.tileHeight!==c.size)throw Error('Candidate geometry differs from atlas grid');
 return preview;
}
function lines(panel){
 if(!panel?.grid)return [];
 const g=panel.grid,x=n=>n/panel.width*1000,y=n=>n/panel.height*1000,out=[];
 for(let i=0;i<=g.cols;i++)out.push([x(g.x+i*g.size),y(g.y),x(g.x+i*g.size),y(g.y+g.rows*g.size)]);
 for(let i=0;i<=g.rows;i++)out.push([x(g.x),y(g.y+i*g.size),x(g.x+g.cols*g.size),y(g.y+i*g.size)]);
 return out;
}
function reviewable(binding,map,A,T){
 const panel=current(binding,map),c=calibration(panel);
 if(!panel||!c.full||!map.tileGrid)return null;
 const g=T.validate(map.tileGrid),z=map.privateCrop,v=z?{current:z.revision===g.revision&&z.sha256===panel.sha256&&z.cols===g.cols&&z.rows===g.rows&&z.size===c.size}:A.validateVisualCalibration(map,T);
 if(!v?.current||g.cols!==c.cols||g.rows!==c.rows)return null;
 return {panel,g,c};
}
function candidateSelection(binding,map,input,A,T){
 const q=reviewable(binding,map,A,T);
 if(!q)throw Error('A current reviewed full-image alignment is required');
 const {panel,g}=q,{left,top,right,bottom,label}=input;
 if(![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right<left||bottom<top||right>=g.cols||bottom>=g.rows||typeof label!=='string'||label==='unknown'||!panel.grid.labels.includes(label))throw Error('Choose a classified visual label and valid rectangle');
 const indices=[];let known=0;
 for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){const i=r*g.cols+c;if(panel.grid.labels[i]!==label)continue;if(g.cells[i]==='unknown')indices.push(i);else known++}
 if(!indices.length)throw Error('No matching unknown tiles in this rectangle');
 return {indices,known,label,key:JSON.stringify([map.id,map.visualReference?.key||map.privateCrop?.key,panel.sha256,g.revision,left,top,right,bottom,label,indices])};
}
// Candidate labels describe appearance only. Explicitly review every selected tile
// against gameplay evidence; never infer a navigation type from the visual label.
function reviewedSelection(binding,map,draft,input,A,T){
 if(!draft||!draft.input||input.confirmed!==true||!Array.isArray(input.indices)||!input.indices.length||input.indices.length>100||new Set(input.indices).size!==input.indices.length||!T.types.includes(input.terrain)||input.terrain==='unknown')throw Error('Confirm up to 100 individually reviewed cells and an observed terrain type');
 const fresh=candidateSelection(binding,map,draft.input,A,T);
 if(fresh.key!==draft.selection?.key)throw Error('Candidate selection changed; preview again');
 const allowed=new Set(fresh.indices.slice(0,100)),g=T.validate(map.tileGrid);
 if(input.indices.some(i=>!Number.isInteger(i)||!allowed.has(i)))throw Error('Choose only currently displayed unknown candidates');
 const candidates=input.indices.map(i=>({col:i%g.cols,row:Math.floor(i/g.cols),label:input.terrain}));
 return T.applyReviewedTerrain(g,{candidates},candidates.map((_,i)=>i),true);
}
// An offset grid may become a separate cropped map, never a stretched parent grid.
function cropPlan(binding,map,T){
 if(!T.sourceGridEligible(map))throw Error('Oblique source requires measured alignment review; square-grid crop is unavailable');
 const p=current(binding,map),c=calibration(p);
 if(!p||!p.grid||c.full)throw Error('Choose a checksum-matched offset source grid');
 const width=c.cols*c.size,height=c.rows*c.size;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||c.x<0||c.y<0||c.x+width>map.width||c.y+height>map.height||c.size<2)throw Error('Invalid crop bounds');
 T.create(c.cols,c.rows);
 const bounds=[c.x,c.y,width,height],key=JSON.stringify([sourceKey(p),p.sha256,...bounds,c.cols,c.rows,c.size]);
 return {key,bounds,cols:c.cols,rows:c.rows,size:c.size,width,height};
}
function cropRecord(binding,map,preview,input,blob,T){
 const q=cropPlan(binding,map,T);
 if(q.key!==preview?.key||input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>200||typeof input.id!=='string'||!input.id||typeof input.revision!=='string'||!input.revision||input.id===map.id||!(blob instanceof Blob)||blob.type!=='image/png'||!blob.size||!/^[a-f0-9]{64}$/.test(input.sha256))throw Error('Confirm exact crop alignment and record evidence');
 const panel=current(binding,map);
 return {id:input.id,owner:map.owner,region:map.region,title:map.title,floor:((map.floor||'').slice(0,90)+' · cropped section').trim(),source:'Private cropped section · '+panel.sha256+' · pixels '+q.bounds.join(', ')+' · '+input.note.trim(),width:q.width,height:q.height,blob,markers:[],path:[],tileGrid:{...T.create(q.cols,q.rows),revision:input.revision},privateCrop:{sourceFloor:map.floor||'',key:q.key,sourceSha:panel.sha256,sha256:input.sha256,bounds:q.bounds,cols:q.cols,rows:q.rows,size:q.size,revision:input.revision}};
}
function croppedPanel(data,map){
 const z=map.privateCrop;if(!z||!data?.panels)return null;
 const found=data.panels.filter(p=>p.sha256===z.sourceSha&&p.region===map.region&&p.area===map.title&&p.grid&&JSON.stringify([sourceKey(p),p.sha256,p.grid.x,p.grid.y,p.grid.cols*p.grid.size,p.grid.rows*p.grid.size,p.grid.cols,p.grid.rows,p.grid.size])===z.key);
 if(found.length!==1)return null;
 const p=found[0],g=p.grid,[x,y,w,h]=z.bounds;
 if(JSON.stringify(z.bounds)!==JSON.stringify([g.x,g.y,g.cols*g.size,g.rows*g.size])||map.width!==w||map.height!==h||z.cols!==g.cols||z.rows!==g.rows||z.size!==g.size)return null;
 return {...p,width:w,height:h,sha256:z.sha256,grid:{...g,x:0,y:0},landmarks:p.landmarks.filter(l=>l.x>=x&&l.x<x+w&&l.y>=y&&l.y<y+h).map(l=>({...l,x:l.x-x,y:l.y-y})),sections:[]};
}
function landmarkRows(binding,map,A,T){
 const p=current(binding,map);if(!p)return [];
 const q=reviewable(binding,map,A,T),source=map.privateCrop?.key||map.visualReference?.key;
 return p.landmarks.map((l,index)=>{
  const key=JSON.stringify([source,p.sha256,index,l.kind,l.x,l.y]);
  const hits=(map.markers||[]).map((marker,i)=>({marker,i})).filter(x=>{const z=x.marker.privateLandmark;return z&&z.source===source&&z.sha256===p.sha256&&z.index===index&&z.visualKind===l.kind&&z.x===l.x&&z.y===l.y});
  const valid=hits.length===1&&A.privateLandmarkCurrent(map,hits[0].marker,T);
  const tile=q?T.cellAt(q.g,{x:l.x/p.width,y:l.y/p.height}):null;
  return {key,index,kind:l.kind,x:l.x,y:l.y,tile,status:hits.length?(valid?'Reviewed marker':'Existing marker needs review'):tile?'Review interaction':'Image position only',markerIndex:valid?hits[0].i:null};
 });
}
function promoteLandmark(binding,map,input,A,T){
 const q=reviewable(binding,map,A,T);
 if(!q||input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>300||input.revision!==q.g.revision)throw Error('Confirm current calibrated interaction and evidence');
 const r=landmarkRows(binding,map,A,T).find(x=>x.key===input.key);
 if(!r||r.status!=='Review interaction')throw Error('Candidate missing, changed or already reviewed');
 const g=q.g,{col,row}=input;
 if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=g.cols||row>=g.rows||Math.abs(col-r.tile.col)+Math.abs(row-r.tile.row)>1)throw Error('Choose the source tile or a cardinally adjacent interaction tile');
 const terrain=g.cells[row*g.cols+col];if(!A.privateLandmarkTerrain.includes(terrain)||!A.privateLandmarkKinds.includes(input.kind))throw Error('Choose reviewed traversable terrain and a static marker category');
 const point=T.center(g,{col,row}),p=A.marker(point,input.kind,input.label);
 if(map.markers.length>=1000||map.markers.some(m=>m.kind===p.kind&&m.label===p.label&&Math.abs(m.x-p.x)<1e-8&&Math.abs(m.y-p.y)<1e-8))throw Error('Marker limit reached or matching marker exists');
 p.privateLandmark={source:map.privateCrop?.key||map.visualReference.key,sha256:q.panel.sha256,index:r.index,visualKind:r.kind,x:r.x,y:r.y,col,row,terrain,revision:g.revision,note:input.note.trim(),label:p.label,kind:p.kind};
 A.validatePrivateLandmark(map,p,T);
 return {...map,markers:[...map.markers,p]};
}
function recordReviewedTerrain(binding,map,draft,input,A,T){
 const grid=reviewedSelection(binding,map,draft,input,A,T),p=current(binding,map),source=map.privateCrop?.key||map.visualReference?.key;
 const previous=A.validatePrivateTerrainEvidence(map,T),record={id:input.id,source,sha256:p.sha256,revision:grid.revision,cols:grid.cols,rows:grid.rows,visualLabel:draft.input.label,terrain:input.terrain,indices:input.indices.slice().sort((a,b)=>a-b),method:input.method,reference:typeof input.reference==='string'?input.reference.trim():input.reference,note:typeof input.note==='string'?input.note.trim():input.note,recordedAt:input.recordedAt};
 const next={...map,tileGrid:grid,privateTerrainEvidence:[...previous,record]};A.validatePrivateTerrainEvidence(next,T);return next;
}
function cropOverlap(parent,crop,hashes,A,T){
 const v=A.validateVisualReference(parent),z=crop.privateCrop;
 if(!v||!z||parent.id===crop.id||parent.owner!==crop.owner||parent.region!==crop.region||parent.title!==crop.title||!T.sameFloor(parent,crop)||hashes.parent!==z.sourceSha||hashes.crop!==z.sha256)throw Error('Require exact same-floor source and cropped image checksums');
 const key=JSON.stringify([JSON.stringify([parent.region,parent.title,v.file,v.page,v.object,parent.width,parent.height]),z.sourceSha,...z.bounds,z.cols,z.rows,z.size]);
 if(key!==z.key)throw Error('Cropped source identity differs');
 const g=T.validate(parent.tileGrid),h=T.validate(crop.tileGrid),c=A.validateVisualCalibration(parent,T);
 if(!c?.current||h.revision!==z.revision||h.cols!==z.cols||h.rows!==z.rows||parent.width/g.cols!==z.size||parent.height/g.rows!==z.size||crop.width!==h.cols*z.size||crop.height!==h.rows*z.size)throw Error('Both grids must have current equal-scale calibration');
 const [x,y,w,height]=z.bounds,dx=x/z.size,dy=y/z.size;
 if(!Number.isInteger(dx)||!Number.isInteger(dy)||dx<0||dy<0||w!==crop.width||height!==crop.height||dx+h.cols>g.cols||dy+h.rows>g.rows)throw Error('Crop does not align to complete parent tiles');
 let agree=0,conflicts=0,unknown=0;const anchors=[];
 for(let row=0;row<h.rows;row++)for(let col=0;col<h.cols;col++){
  const first={col:col+dx,row:row+dy},second={col,row},a=g.cells[first.row*g.cols+first.col],b=h.cells[row*h.cols+col];
  if(a==='unknown'||b==='unknown'){unknown++;continue}if(a!==b){conflicts++;continue}agree++;
  if(A.privateLandmarkTerrain.includes(a))anchors.push({first,second,terrain:a,marked:g.portals.some(p=>p.col===first.col&&p.row===first.row)&&h.portals.some(p=>p.col===col&&p.row===row)});
 }
 anchors.sort((a,b)=>Number(b.marked)-Number(a.marked));
 return {dx,dy,agree,conflicts,unknown,anchors:anchors.slice(0,100),totalAnchors:anchors.length,status:conflicts?'Conflicting terrain':agree<4?'Insufficient reviewed overlap':anchors.length?'Exact source offset; review shared tile':'No reviewed shared traversal tile'};
}
function landmarkEndpointRows(map,A,T){
 if(!map.tileGrid)return [];
 const g=T.validate(map.tileGrid),rows=[];
 for(const [index,p] of (map.markers||[]).entries()){
  if(!p.privateLandmark||!['Entrance','Other','Transport'].includes(p.kind))continue;
  const z=p.privateLandmark,key=JSON.stringify([z.source,z.sha256,z.index,z.visualKind,z.x,z.y,z.revision,z.col,z.row,p.label,p.kind]);
  const portal=g.portals.find(x=>x.col===z.col&&x.row===z.row),valid=A.privateLandmarkCurrent(map,p,T);
  rows.push({index,key,label:p.label,col:z.col,row:z.row,status:!valid?'Landmark needs review':portal?(T.landmarkPortalCurrent(map,portal)?'Existing transition — protected':'Transition needs review'):'Review transition endpoint'});
 }
 return rows;
}
function promoteEndpoint(map,input,A,T){
 if(input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>300||!['Entrance','Exit','Stairs','Ladder','Portal'].includes(input.kind))throw Error('Confirm actual transition type, exact endpoint and gameplay evidence');
 const hits=landmarkEndpointRows(map,A,T).filter(x=>x.key===input.key);
 if(hits.length!==1||hits[0].status!=='Review transition endpoint')throw Error('Choose a unique current landmark with no existing transition');
 const r=hits[0],p=map.markers[r.index],z=p.privateLandmark,g=T.edit(map.tileGrid,{col:r.col,row:r.row},input.kind,p.label);
 const endpoint=g.portals.find(x=>x.col===r.col&&x.row===r.row);
 endpoint.privateLandmarkEndpoint={source:z.source,sha256:z.sha256,index:z.index,visualKind:z.visualKind,x:z.x,y:z.y,revision:z.revision,terrain:z.terrain,note:input.note.trim()};
 const next={...map,tileGrid:g};if(!T.landmarkPortalCurrent(next,endpoint))throw Error('Endpoint evidence is not current');return next;
}
const api={sourceKey,plan,bind,current,overlay,calibration,alignment,lines,reviewable,candidateSelection,reviewedSelection,cropPlan,cropRecord,croppedPanel,landmarkRows,promoteLandmark,recordReviewedTerrain,cropOverlap,landmarkEndpointRows,promoteEndpoint};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateAtlasLink=api;
})(globalThis);
