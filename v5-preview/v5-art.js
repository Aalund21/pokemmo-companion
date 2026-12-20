/* Local artwork candidate and exact item icon mapping. */
const V5Art=(function art(){
 const validId=v=>Number.isSafeInteger(v);
 function itemPath(item){return validId(item?.icon_id)?'sprites/itemicons/'+item.icon_id+'.png':null}
 function speciesPaths(paths,id){if(!validId(id)||id<0)return [];const pattern=new RegExp('^sprites/(?:monstericons|battlesprites)/'+id+'-[a-z0-9-]+\\.png$','i');return paths.filter(p=>typeof p==='string'&&pattern.test(p)).sort()}
 function index(paths){const bySpecies=new Map();for(const path of paths){if(typeof path!=='string')continue;const m=/^sprites\/(monstericons|battlesprites)\/(\d+)(?:-[a-z0-9-]+)?\.png$/i.exec(path);if(!m)continue;const id=Number(m[2]);if(!validId(id))continue;let row=bySpecies.get(id);if(!row)bySpecies.set(id,row=[]);row.push(path)}for(const row of bySpecies.values())row.sort();return bySpecies}
 function coverage(species,items,paths){const idx=index(paths),keys=new Set(paths);return {species:species.map(p=>({id:p.id,name:p.name,candidates:(idx.get(p.id)||[]).length})),items:items.map(p=>({id:p.id,name:p.name,available:keys.has(itemPath(p))}))}}
 function formCoverage(species,paths,links={}){
 const idx=index(paths),available=new Set(paths),rows=[],missingMetadata=[];
 const counts={reviewed:0,'missing-file':0,'invalid-link':0,'needs-review':0,'no-candidates':0};
 for(const p of species){
  if(!validId(p?.id)||p.id<0)continue;
  const candidates=[...new Set(idx.get(p.id)||[])],forms=[...new Set((Array.isArray(p.forms)?p.forms:[]).map(f=>f?.form_id).filter(validId))];
  if(!forms.length){missingMetadata.push({id:p.id,name:p.name});continue}
  const iconCandidates=candidates.filter(x=>/^sprites\/monstericons\//i.test(x)).length,battleCandidates=candidates.length-iconCandidates;
  for(const form of forms)for(const variant of ['normal','shiny']){
   const k=key(p.id,form,variant),path=reviewedSpeciesPath(p,form,variant,links),status=path?(available.has(path)?'reviewed':'missing-file'):Object.prototype.hasOwnProperty.call(links||{},k)?'invalid-link':candidates.length?'needs-review':'no-candidates';
   counts[status]++;
   rows.push({id:p.id,name:p.name,form,variant,status,iconCandidates,battleCandidates});
  }
 }
 return {counts,rows,missingMetadata};
}
function mapping(species,form,variant,path,keys){if(!species||!validId(species.id)||!validId(form)||!Array.isArray(species.forms)||species.forms.filter(x=>x?.form_id===form).length!==1||!['normal','shiny'].includes(variant)||!(index(keys).get(species.id)||[]).includes(path))throw Error('Choose a listed form and existing species artwork');return {speciesId:species.id,form,variant,path,verification:'Manually selected'}}
 function key(id,form,variant){return [id,form,variant].join(':')}
 function filterNpcSpritePaths(paths,kind,needle=''){
 if(!['all','trainer','overworld'].includes(kind))throw Error('Invalid sprite class');
 return paths.filter(p=>typeof p==='string'&&/^sprites\/(?:trainersprites|overworldsprites)\/(?:-?\d+\/)?-?\d+(?:-[a-z0-9]+)*\.png$/i.test(p)&&(kind==='all'||p.startsWith('sprites/'+(kind==='trainer'?'trainersprites':'overworldsprites')+'/'))&&(!needle||p.toLowerCase().includes(needle)));
}
function npcSpritePaths(paths,kind='all'){return filterNpcSpritePaths(paths,kind).sort()}
function npcSpriteSearch(paths,{kind='all',query='',page=0,pageSize=24}={}){
 if(!Array.isArray(paths)||!Number.isSafeInteger(page)||page<0||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>48)throw Error('Invalid sprite search page');
 const needle=String(query??'').trim().toLowerCase();
 if(needle.length>200)throw Error('Sprite filter is too long');
 const matches=[...new Set(filterNpcSpritePaths(paths,kind,needle))].sort();
 const pages=Math.max(1,Math.ceil(matches.length/pageSize)),current=Math.min(page,pages-1);
 return {paths:matches.slice(current*pageSize,(current+1)*pageSize),total:matches.length,page:current,pages};
}
function npcSpriteLink(route,trainer,path,paths,evidence,confirmed){
 if(!route?.id||!trainer?.id||!Array.isArray(route.trainers)||route.trainers.filter(t=>t?.id===trainer.id).length!==1||confirmed!==true||typeof evidence!=='string'||!evidence.trim()||evidence.length>300||!npcSpritePaths(paths).includes(path))throw Error('Confirm the observed NPC appearance and an imported sprite path');
 return {routeId:route.id,trainerId:trainer.id,path,evidence:evidence.trim(),verification:'Manually selected appearance only'};
}
function speciesIconPreview(speciesId,bySpecies){
 if(!validId(speciesId)||speciesId<0||!(bySpecies instanceof Map))return {status:'none',count:0,path:null};
 const candidates=[...new Set((bySpecies.get(speciesId)||[]).filter(p=>typeof p==='string'&&/^sprites\/monstericons\//i.test(p)))].filter(p=>index([p]).get(speciesId)?.includes(p));
 return {status:candidates.length===1?'candidate':candidates.length?'ambiguous':'none',count:candidates.length,path:candidates.length===1?candidates[0]:null};
}
function reviewedSpeciesPath(species,form,variant,links={}){
 if(!validId(species?.id)||!validId(form)||!Array.isArray(species.forms)||species.forms.filter(f=>f?.form_id===form).length!==1||!['normal','shiny'].includes(variant))return null;
 const m=links?.[key(species.id,form,variant)];
 if(m?.needsReview===true||m?.speciesId!==species.id||m.form!==form||m.variant!==variant||m.verification!=='Manually selected'||!(index([m.path]).get(species.id)||[]).includes(m.path))return null;
 return m.path;
}
function reviewedNpcPath(route,trainer,links={}){
 if(!route?.id||!trainer?.id||!Array.isArray(route.trainers)||route.trainers.filter(t=>t?.id===trainer.id).length!==1)return null;
 const m=links?.[JSON.stringify([route.id,trainer.id])];
 return m?.needsReview!==true&&m?.routeId===route.id&&m.trainerId===trainer.id&&m.verification==='Manually selected appearance only'&&typeof m.evidence==='string'&&m.evidence.trim()&&m.evidence.length<=300&&npcSpritePaths([m.path]).length?m.path:null;
}
function itemMatch(item,reference){
 if(item?.identityUnknown===true)return null;
 const clean=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),n=clean(item?.name),hits=reference.filter(x=>n&&clean(x.name)===n);
 return hits.length===1&&itemPath(hits[0])?hits[0]:null;
}

 function trainerSpecies(route,species,trainerId='',starter=''){
 const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase(),byName=new Map(),ids=new Set(),unknown=new Set(),unresolved=[];
 for(const p of species){const k=norm(p.name),a=byName.get(k)||[];a.push(p.id);byName.set(k,a)}
 const trainers=(route?.trainers||[]).filter(t=>!trainerId||t.id===trainerId);
 if(trainerId&&!trainers.length)throw Error('Trainer is not in this area');
 for(const t of trainers){const variants=t.teamVariants||[],chosen=variants.find(v=>v.starter===starter);
 if(starter&&variants.length&&!chosen)throw Error('Recorded starter is not supported for this trainer');
 const teams=variants.length?(chosen?[chosen]:variants).map(v=>v.team||v.species.map((name,i)=>({species:name,level:t.team?.[i]?.level??null}))):[t.team||[]];
 for(const team of teams)for(const [i,s] of team.entries()){if(!s.species){unresolved.push({trainer:t.id,slot:i+1});continue}const hits=byName.get(norm(s.species))||[];if(hits.length===1)ids.add(hits[0]);else unknown.add(s.species)}}
 return {ids:[...ids],unknown:[...unknown],unresolved,trainers:trainers.length,starter:starter||null};
}
function sheetCells(width,height,columns=1,rows=1){
 if(![width,height,columns,rows].every(Number.isSafeInteger)||width<1||height<1||width*height>4000000||columns<1||rows<1||columns*rows>64||width%columns||height%rows)throw Error('Use an evenly divided sprite grid of up to 64 cells');
 const w=width/columns,h=height/rows;return Array.from({length:columns*rows},(_,i)=>({index:i,x:i%columns*w,y:Math.floor(i/columns)*h,w,h}));
}
function opaqueBounds(bytes,width,height,cell){
 if(!(bytes instanceof Uint8Array||bytes instanceof Uint8ClampedArray)||bytes.length!==width*height*4||!cell||![cell.x,cell.y,cell.w,cell.h].every(Number.isSafeInteger)||cell.x<0||cell.y<0||cell.w<1||cell.h<1||cell.x+cell.w>width||cell.y+cell.h>height)throw Error('Invalid sprite pixel bounds');
 let left=cell.x+cell.w,top=cell.y+cell.h,right=-1,bottom=-1;
 for(let y=cell.y;y<cell.y+cell.h;y++)for(let x=cell.x;x<cell.x+cell.w;x++)if(bytes[(y*width+x)*4+3]>=192){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)}
 return right<left?null:{x:left,y:top,w:right-left+1,h:bottom-top+1};
}
function sheetLayout(path,paths,width,height,columns,rows,confirmed){
 if(!paths.includes(path)||confirmed!==true)throw Error('Review the imported sheet and confirm its grid');
 sheetCells(width,height,columns,rows);return {path,width,height,columns,rows,confirmed:true};
}

function reviewedSheetCells(path,width,height,layout){
 if(!layout||layout.needsReview===true||layout.confirmed!==true||layout.path!==path||layout.width!==width||layout.height!==height)throw Error('Saved sprite sheet layout is stale or unreviewed');
 return sheetCells(width,height,layout.columns,layout.rows);
}
function displayFrame(path,width,height,pixels,layout,frameIndex){
 const cells=reviewedSheetCells(path,width,height,layout);
 if(!Number.isSafeInteger(frameIndex)||frameIndex<0||frameIndex>=cells.length)throw Error('Choose a valid sprite frame');
 const bounds=opaqueBounds(pixels,width,height,cells[frameIndex]);
 if(!bounds)throw Error('Selected sprite frame is empty');
 return bounds;
}
function fitFrame(width,height,limit){
 if(![width,height,limit].every(Number.isSafeInteger)||Math.min(width,height,limit)<1||limit>512)throw Error('Invalid sprite display dimensions');
 const scale=Math.min(limit/width,limit/height);
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
function animationPlan(path,width,height,pixels,layout,animation){
 const cells=reviewedSheetCells(path,width,height,layout);
 if(!animation||animation.confirmed!==true||!Array.isArray(animation.frames)||animation.frames.length<2||animation.frames.length>32||new Set(animation.frames).size<2||!Number.isSafeInteger(animation.intervalMs)||animation.intervalMs<100||animation.intervalMs>1000)throw Error('Review 2–32 ordered frames and a 100–1000 ms frame duration');
 const frames=animation.frames.map(i=>{
  if(!Number.isSafeInteger(i)||i<0||i>=cells.length||!opaqueBounds(pixels,width,height,cells[i]))throw Error('Animation contains an invalid or empty frame');
  return cells[i];
 });
 return {frames,intervalMs:animation.intervalMs,width:cells[0].w,height:cells[0].h};
}
function animationInput(text,intervalMs){
 if(typeof text!=='string'||text.length>160||!/^\s*\d+(?:\s*,\s*\d+)*\s*$/.test(text))throw Error('Enter ordered frame numbers separated by commas');
 const frames=text.split(',').map(x=>Number(x.trim())-1);
 if(frames.length<2||frames.length>32||frames.some(x=>!Number.isSafeInteger(x)||x<0||x>=64)||new Set(frames).size<2||!Number.isSafeInteger(intervalMs)||intervalMs<100||intervalMs>1000)throw Error('Choose 2–32 frames (1–64) and a 100–1000 ms duration');
 return {frames,intervalMs,confirmed:true};
}
function artworkCatalog(species,items){
 const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const build=rows=>{const ids=new Map(),names=new Map(),put=(m,k,x)=>{if(m.has(k))m.set(k,null);else m.set(k,x)};
  for(const x of Array.isArray(rows)?rows:[]){if(!x||typeof x!=='object')continue;if(validId(x.id))put(ids,x.id,x);const name=norm(x.name);if(name)put(names,name,x)}return {ids,names}};
 const sp=build(species),it=build(items);
 const speciesById=id=>validId(id)?sp.ids.get(id)||null:null,itemById=id=>validId(id)?it.ids.get(id)||null:null;
 const namedSpecies=name=>{const p=typeof name==='string'?sp.names.get(norm(name)):null;return p&&speciesById(p.id)===p?p:null};
 const namedItem=name=>{const p=typeof name==='string'?it.names.get(norm(name)):null;return p&&itemById(p.id)===p&&itemPath(p)?p:null};
 const itemMatch=record=>record?.identityUnknown===true?null:namedItem(record?.name);
 const held=record=>{if(!record)return null;const id=record.held_item_id,name=record.held_item_name;if(id!=null){const p=itemById(id);return p&&(!name||namedItem(name)===p)?itemPath(p):null}return itemPath(namedItem(name))};
 const quote=name=>{if(typeof name!=='string')return null;const k=norm(name);if(!k||sp.names.has(k)===it.names.has(k))return null;
  if(sp.names.has(k)){const p=namedSpecies(name);return p?{kind:'species',id:p.id}:null}
  const p=namedItem(name);return p?{kind:'item',path:itemPath(p)}:null};
 return {speciesById,itemById,namedSpecies,namedItem,itemMatch,held,quote};
}
// Retain at most one imported catalog snapshot. Import storage replaces arrays, not rows in place.
function artworkCatalogCache(){
 let snapshot=null;
 return (owner,species,items)=>{
  if(!snapshot||snapshot.owner!==owner||snapshot.species!==species||snapshot.items!==items)snapshot={owner,species,items,index:artworkCatalog(species,items)};
  return snapshot.index;
 };
}
function exactItemIcon(id,items){
 if(!validId(id)||!Array.isArray(items))return null;
 const hits=items.filter(x=>x?.id===id);
 return hits.length===1?itemPath(hits[0]):null;
}
function speciesReference(name,species){
 if(typeof name!=='string'||!Array.isArray(species))return null;
 const norm=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),q=norm(name);
 const hits=species.filter(x=>q&&norm(x?.name)===q&&validId(x?.id));
 return hits.length===1&&species.filter(x=>x?.id===hits[0].id).length===1?hits[0]:null;
}
function quoteArtwork(name,species,items){
 if(typeof name!=='string'||!Array.isArray(species)||!Array.isArray(items))return null;
 const norm=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),q=norm(name);
 if(!q)return null;
 const sp=species.filter(x=>norm(x?.name)===q),it=items.filter(x=>norm(x?.name)===q);
 if(sp.length+it.length!==1)return null;
 if(sp.length){const ref=speciesReference(name,species);return ref?{kind:'species',id:ref.id}:null}
 const path=exactItemIcon(it[0].id,items);return path?{kind:'item',path}:null;
}
function heldArtwork(record,items){
 if(!record||!Array.isArray(items))return null;
 const name=record.held_item_name;
 if(record.held_item_id!=null){
  const path=exactItemIcon(record.held_item_id,items);
  if(!path)return null;
  if(name&&itemMatch({name},items)?.id!==record.held_item_id)return null;
  return path;
 }
 return typeof name==='string'&&name.trim()?itemPath(itemMatch({name},items)):null;
}
function observedAppearance(record){
 if(record?.secret_shiny===true)return 'secret';
 if(record?.shiny===true)return 'shiny';
 return record?.shiny===false&&record?.secret_shiny!==true?'normal':null;
}
function rosterArtwork(species,slot={},links={}){
 const forms=Array.isArray(species?.forms)?species.forms:[],form=slot.form_id??(forms.length===1?forms[0].form_id:null),appearance=observedAppearance(slot);
 if(appearance==='secret')return {path:null,status:'secret'};
 if(!validId(form)||forms.filter(f=>f?.form_id===form).length!==1)return {path:null,status:'unknown-form'};
 const path=reviewedSpeciesPath(species,form,appearance??'normal',links);
 return {path,status:path?(appearance===null?'reference':'reviewed'):'unlinked'};
}
function ownedArtwork(species,record,links={}){
 if(!record||record.species_id!==species?.id||!validId(record.form_id)||!['normal','shiny'].includes(record.appearance))return null;
 return reviewedSpeciesPath(species,record.form_id,record.appearance,links);
}
function reviewTarget(species,id,form,variant){
 if(!validId(id)||!validId(form)||!['normal','shiny'].includes(variant)||!Array.isArray(species))return null;
 const hits=species.filter(p=>p?.id===id);
 if(hits.length!==1||!Array.isArray(hits[0].forms)||hits[0].forms.filter(f=>f?.form_id===form).length!==1)return null;
 return {id,form,variant};
}
function trainerReference(routes,areaId,trainerId){
 if(!Array.isArray(routes)||typeof areaId!=='string'||typeof trainerId!=='string')return null;
 const areas=routes.filter(r=>r?.id===areaId);
 if(areas.length!==1)return null;
 const hits=(areas[0].trainers||[]).filter(t=>t?.id===trainerId);
 return hits.length===1?{route:areas[0],trainer:hits[0]}:null;
}
function markerArtwork(map,index,links,items,npcLinks){
 const marker=map?.markers?.[index];if(!marker?.routeCheckpoint||!Array.isArray(links))return null;
 const matches=links.filter(x=>x.mapId===map.id&&x.index===index),link=matches[0];
 if(matches.length!==1||link?.valid!==true||link.key!==marker.routeCheckpoint||link.route?.region!==map.region||!link.entry?.id||link.entry.identityUnknown===true)return null;
 const r=link.route,e=link.entry;
 if([map.visualReference?.routeId,map.candidateEvidence?.routeId].some(id=>id!=null&&id!==r.id))return null;
 if(marker.kind==='Trainer'&&link.key===JSON.stringify([r.id,'trainers',e.id])){
  const path=reviewedNpcPath(r,e,npcLinks);return path?{path,kind:'trainer'}:null;
 }
 if(['Item','Hidden item','NPC'].includes(marker.kind)&&link.key===JSON.stringify([r.id,'items',e.id])&&r.items?.filter(x=>x.id===e.id).length===1){
  if(marker.kind==='Hidden item'&&e.kind!=='hidden'||marker.kind==='NPC'&&e.kind!=='gift'||marker.kind==='Item'&&e.kind==='hidden')return null;
  const item=itemMatch(e,items);return item?{path:itemPath(item),kind:'item'}:null;
 }
 return null;
}
function mapArtworkPlan(map,links,items,npcLinks,visibleIndices,limit=40){
 if(!Array.isArray(map?.markers)||!Array.isArray(visibleIndices)||!Number.isSafeInteger(limit)||limit<1||limit>40)return {rows:[],omitted:0};
 const rows=[],occupied=new Set();let omitted=0;
 for(const index of new Set(visibleIndices)){
  if(!Number.isSafeInteger(index)||index<0||index>=map.markers.length)continue;
  const p=map.markers[index];
  if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||p.x<0||p.x>1||p.y<0||p.y>1)continue;
  const match=markerArtwork(map,index,links,items,npcLinks);if(!match)continue;
  const key=JSON.stringify([p.x,p.y]);if(rows.length>=limit||occupied.has(key)){omitted++;continue}
  occupied.add(key);rows.push({index,x:p.x,y:p.y,...match});
 }
 return {rows,omitted};
}
function directionalFrames(path,width,height,pixels,layout,choices){
 const directions=['north','east','south','west'],out={};
 if(!choices||typeof choices!=='object'||Array.isArray(choices)||Object.keys(choices).some(k=>!directions.includes(k)))throw Error('Choose reviewed cardinal directions only');
 for(const d of directions){const frame=choices[d];if(frame==null)continue;displayFrame(path,width,height,pixels,layout,frame);out[d]=frame}
 return out;
}
function mapArtworkPlacement(rows,width,height,{limit=32,gap=4,offset=12}={}){
 if(!Array.isArray(rows)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(limit)||limit<12||limit>42||!Number.isFinite(gap)||gap<0||gap>12||!Number.isFinite(offset)||offset<0||offset>32)return {rows:[],omitted:0};
 const placed=[],omitted=[];for(const row of rows){
  if(!Number.isFinite(row?.x)||!Number.isFinite(row?.y)||row.x<0||row.x>1||row.y<0||row.y>1||!Number.isSafeInteger(row.w)||!Number.isSafeInteger(row.h)||row.w<1||row.h<1)continue;
  const size=fitFrame(row.w,row.h,limit),left=row.x*width-size.width/2,top=row.y*height-offset-size.height,right=left+size.width,bottom=top+size.height;
  if(left<0||top<0||right>width||bottom>height||placed.some(p=>left<p.right+gap&&right>p.left-gap&&top<p.bottom+gap&&bottom>p.top-gap)){omitted.push(row.index);continue}
  placed.push({...row,left,top,right,bottom,width:size.width,height:size.height});
 }
 return {rows:placed,omitted:omitted.length};
}
function markerFacingKey(map,index){
 const p=map?.markers?.[index];if(typeof map?.id!=='string'||!p?.routeCheckpoint||p.kind!=='Trainer'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return null;
 return JSON.stringify([map.id,p.routeCheckpoint,p.x,p.y]);
}
function duplicateScanScope(paths,{kind='all',query='',page=0,size=100}={}){
 const kinds=['monstericons','battlesprites','itemicons','trainersprites','overworldsprites'];
 if(!Array.isArray(paths)||!['all',...kinds].includes(kind)||typeof query!=='string'||query.length>200||!validId(page)||page<0||!validId(size)||size<1||size>200)throw Error('Invalid duplicate scan scope');
 const q=query.trim().toLowerCase(),rows=[...new Set(paths.filter(p=>typeof p==='string'&&kinds.some(k=>(kind==='all'||k===kind)&&p.toLowerCase().startsWith('sprites/'+k+'/'))&&/\.png$/i.test(p)&&p.toLowerCase().includes(q)))].sort();
 const pages=Math.max(1,Math.ceil(rows.length/size)),current=Math.min(page,pages-1);return {paths:rows.slice(current*size,(current+1)*size),total:rows.length,page:current,pages};
}
function duplicateScanBatch(paths,{kind='all',query='',page=0,pages=5}={}){
 if(!validId(pages)||pages<1||pages>10)throw Error('Choose 1–10 consecutive scan pages');
 const first=duplicateScanScope(paths,{kind,query,page}),last=Math.min(first.pages,first.page+pages),out=[];
 for(let i=first.page;i<last;i++)out.push(...duplicateScanScope(paths,{kind,query,page:i}).paths);
 return {...first,paths:out,endPage:last-1};
}
function similarityDistance(a,b,mirror=false){
 if(!(a instanceof Uint8Array||a instanceof Uint8ClampedArray)||!(b instanceof Uint8Array||b instanceof Uint8ClampedArray)||a.length!==24*24*4||b.length!==a.length)throw Error('Expected 24 × 24 RGBA previews');
 let union=0,intersection=0,diff=0;
 for(let y=0;y<24;y++)for(let x=0;x<24;x++){const i=(y*24+x)*4,j=(y*24+(mirror?23-x:x))*4,aa=a[i+3]/255,bb=b[j+3]/255,w=Math.min(aa,bb);union+=Math.max(aa,bb);intersection+=w;for(let k=0;k<3;k++)diff+=w*Math.abs(a[i+k]-b[j+k])/765}
 if(union<20||intersection/union<.7)return null;
 return (union-intersection+diff)/union;
}
function similarArtwork(seed,candidates,{threshold=.16,limit=12}={}){
 if(!seed?.pixels||!Array.isArray(candidates)||candidates.length>200||!Number.isFinite(threshold)||threshold<0||threshold>.25||!validId(limit)||limit<1||limit>20)throw Error('Invalid visual comparison scope');
 const out=[],seen=new Set();for(const c of candidates){if(c?.path===seed.path||typeof c?.path!=='string'||seen.has(c.path))continue;seen.add(c.path);const normal=similarityDistance(seed.pixels,c.pixels),mirror=similarityDistance(seed.pixels,c.pixels,true);if(normal==null&&mirror==null)continue;const distance=Math.min(normal??Infinity,mirror??Infinity);if(distance<=threshold)out.push({path:c.path,distance,orientation:(normal??Infinity)<=(mirror??Infinity)?'original':'horizontal mirror'})}
 return out.sort((a,b)=>a.distance-b.distance||a.path.localeCompare(b.path)).slice(0,limit);
}
function comparisonFrames(path,width,height,pixels,layout,split=false){
 const cells=split&&layout?reviewedSheetCells(path,width,height,layout):[{index:null,x:0,y:0,w:width,h:height}];
 return cells.flatMap(c=>{const crop=opaqueBounds(pixels,width,height,c);return crop?[{frameIndex:c.index,crop}]:[]});
}
function similarFrames(seed,candidates,{threshold=.16,limit=12}={}){
 if(!seed?.pixels||!Array.isArray(candidates)||candidates.length>200||!Number.isFinite(threshold)||threshold<0||threshold>.25||!validId(limit)||limit<1||limit>20)throw Error('Invalid frame comparison scope');
 const valid=x=>typeof x?.path==='string'&&(x.frameIndex===null||validId(x.frameIndex)&&x.frameIndex>=0&&x.frameIndex<64);
 if(!valid(seed))throw Error('Invalid seed frame');
 const out=[],seen=new Set();for(const c of candidates){if(!valid(c))throw Error('Invalid candidate frame');const k=JSON.stringify([c.path,c.frameIndex]);if(seen.has(k)||c.path===seed.path&&c.frameIndex===seed.frameIndex)continue;seen.add(k);
 const a=similarityDistance(seed.pixels,c.pixels),b=similarityDistance(seed.pixels,c.pixels,true),distance=Math.min(a??Infinity,b??Infinity);
 if(distance<=threshold)out.push({path:c.path,frameIndex:c.frameIndex,distance,orientation:(a??Infinity)<=(b??Infinity)?'original':'horizontal mirror'});
 }return out.sort((a,b)=>a.distance-b.distance||a.path.localeCompare(b.path)||(a.frameIndex??-1)-(b.frameIndex??-1)).slice(0,limit);
}
function canonicalPixels(pixels,width,height){
 if(!validId(width)||!validId(height)||width<1||height<1||width*height>4000000||!(pixels instanceof Uint8Array||pixels instanceof Uint8ClampedArray)||pixels.length!==width*height*4)throw Error('Invalid sprite pixels');
 const bytes=new Uint8Array(pixels.length+8),header=new DataView(bytes.buffer);header.setUint32(0,width);header.setUint32(4,height);bytes.set(pixels,8);
 let visible=false;for(let i=8;i<bytes.length;i+=4){if(bytes[i+3]===0)bytes[i]=bytes[i+1]=bytes[i+2]=0;else visible=true}
 if(!visible)throw Error('Empty sprite');return bytes;
}
function duplicateGroups(records){
 const groups=new Map(),seen=new Set();for(const r of records){if(typeof r?.path!=='string'||typeof r.digest!=='string'||!/^[a-f0-9]{64}$/.test(r.digest)||seen.has(r.path))continue;seen.add(r.path);const g=groups.get(r.digest)||[];g.push(r.path);groups.set(r.digest,g)}
 return [...groups.values()].filter(g=>g.length>1).map(paths=>paths.sort()).sort((a,b)=>a[0].localeCompare(b[0]));
}
function resourceAudit(species,items,paths,links={},npcLinks={},layouts={}){
 const unique=[...new Set(paths.filter(x=>typeof x==='string'))],categories=Object.fromEntries(['monstericons','battlesprites','itemicons','trainersprites','overworldsprites'].map(k=>[k,unique.filter(p=>p.toLowerCase().startsWith('sprites/'+k+'/')&&/\.png$/i.test(p)).length])),idx=index(unique),keys=new Set(unique),groups=new Map();
 const rows=species.filter(p=>validId(p?.id)).map(p=>{const files=idx.get(p.id)||[];return {id:p.id,name:p.name,icons:files.filter(p=>/^sprites\/monstericons\//i.test(p)).length,battles:files.filter(p=>/^sprites\/battlesprites\//i.test(p)).length}});
 for(const [kind,records] of [['species',links],['npc',npcLinks],['sheet',layouts]])for(const [key,value] of Object.entries(records||{})){if(typeof value?.path!=='string')continue;const list=groups.get(value.path)||[];list.push({kind,key,needsReview:value.needsReview===true});groups.set(value.path,list)}
 const associations=[...groups].map(([path,refs])=>({path,refs,present:keys.has(path)}));
 return {categories,missingIcons:rows.filter(r=>!r.icons),missingBattleSprites:rows.filter(r=>!r.battles),missingItemIcons:items.filter(i=>!keys.has(itemPath(i))).map(i=>({id:i.id,name:i.name})),sharedPaths:associations.filter(r=>r.refs.filter(x=>x.kind==='species').length>1||r.refs.filter(x=>x.kind==='npc').length>1),unavailable:associations.filter(r=>!r.present),needsReview:associations.filter(r=>r.refs.some(x=>x.needsReview))};
}
function artworkReviewRecords(profiles){
 const out=[];for(const p of Object.values(profiles||{})){const v=p?.v4;if(!v)continue;for(const records of [v.artLinksV5,v.drafts?.npcSpriteLinksV5,v.drafts?.spriteSheetLayoutsV5])for(const entry of Object.values(records||{}))if(typeof entry?.path==='string')out.push(entry)}return out;
}
function invalidateArtworkReviews(profiles,paths){
 const set=new Set(paths);let count=0;for(const row of artworkReviewRecords(profiles))if(set.has(row.path)&&row.needsReview!==true){row.needsReview=true;count++}return count;
}
function candidatePage(paths,id,options={}){if(!Array.isArray(paths))throw Error('Invalid artwork paths');return indexedCandidatePage(index(paths),id,options)}
function indexedCandidatePage(bySpecies,id,{kind='all',query='',page=0,size=12}={}){
 if(!(bySpecies instanceof Map)||!validId(id)||id<0||!['all','icon','battle'].includes(kind)||typeof query!=='string'||query.length>200||!validId(page)||page<0||!validId(size)||size<1||size>24)throw Error('Invalid artwork candidate filter');
 const q=query.trim().toLowerCase(),matches=[...new Set(bySpecies.get(id)||[])].filter(p=>(kind==='all'||p.toLowerCase().startsWith(kind==='icon'?'sprites/monstericons/':'sprites/battlesprites/'))&&p.toLowerCase().includes(q)).sort((a,b)=>{const rank=p=>{const full=p.toLowerCase(),base=full.split('/').at(-1),stem=base.replace(/\.png$/,'');return q&&(full===q||base===q||stem===q)?0:q&&(base.startsWith(q)||stem.startsWith(q))?1:2};return rank(a)-rank(b)||a.localeCompare(b)});
 const pages=Math.max(1,Math.ceil(matches.length/size)),current=Math.min(page,pages-1);
 return {paths:matches.slice(current*size,(current+1)*size),total:matches.length,page:current,pages};
}
function batchMappings(species,paths,current,choices){
 if(!Array.isArray(choices)||choices.length<1||choices.length>25)throw Error('Review 1–25 artwork selections at a time');
 const next={...current},seen=new Set(),byPath=new Map();
 for(const [k,v] of Object.entries(current||{}))if(v?.path){const refs=byPath.get(v.path)||[];refs.push(k);byPath.set(v.path,refs)}
 for(const c of choices){
  const target=reviewTarget(species,c?.id,c?.form,c?.variant);
  if(!target||c.confirmed!==true||c.previewed!==true)throw Error('Confirm each exact form and appearance after preview');
  const k=key(c.id,c.form,c.variant);if(seen.has(k))throw Error('Duplicate artwork selection');seen.add(k);
  if(Object.hasOwn(next,k))throw Error('Existing associations must be reviewed or removed individually');
  if((byPath.get(c.path)||[]).some(other=>other!==k))throw Error('Artwork path already associated with another form or appearance; review individually');
  const p=species.find(x=>x.id===c.id);next[k]=mapping(p,c.form,c.variant,c.path,paths);byPath.set(c.path,[k]);
 }
 return next;
}
function recordingCandidates({kind,route,species=[],items=[],localPokemon=[],npcLinks={},artLinks={},paths=[],query='',trainerId='',starter=''}){
 if(!['pokemon','trainer-pokemon','catalog-pokemon','item','npc'].includes(kind))throw Error('Choose a sprite category');
 const keys=new Set(paths),q=String(query).trim().toLowerCase(),out=[],seen=new Set();
 const push=(x)=>{if(!keys.has(x.path)||q&&!([x.label,x.path].join(' ').toLowerCase().includes(q)))return;const k=JSON.stringify([x.id,x.path]);if(!seen.has(k)){seen.add(k);out.push(x)}};
 if(kind==='npc'){for(const t of route?.trainers||[]){const m=npcLinks[JSON.stringify([route.id,t.id])];if(reviewedNpcPath(route,t,npcLinks))push({id:t.id,label:t.name,path:m.path,evidence:'Reviewed appearance; shared sprite possible'})}}
 else if(kind==='item'){for(const i of route?.items||[]){const x=itemMatch(i,items);if(x)push({id:x.id,label:x.name,path:itemPath(x),evidence:'Exact item icon ID'})}}
 else {if(kind==='catalog-pokemon'&&!q)throw Error('Enter a species name or sprite filename to search the full catalog');const ids=new Set(kind==='catalog-pokemon'?species.map(x=>x.id):kind==='trainer-pokemon'?trainerSpecies(route,species,trainerId,starter).ids:localPokemon.filter(x=>x.id!==null).map(x=>x.id)),idx=index(paths);for(const p of species.filter(x=>ids.has(x.id))){const candidates=idx.get(p.id)||[],reviewed=new Set();for(const [k,m] of Object.entries(artLinks)){if(m?.needsReview!==true&&m?.speciesId===p.id&&m.verification==='Manually selected'&&k===key(p.id,m.form,m.variant)&&validId(m.form)&&p.forms?.some(f=>f.form_id===m.form)&&['normal','shiny'].includes(m.variant)&&candidates.includes(m.path))reviewed.add(m.path)}for(const path of candidates)push({id:p.id,label:p.name,path,evidence:reviewed.has(path)?'Reviewed form artwork':'Filename species candidate; variant unconfirmed'})}}
 return out.sort((a,b)=>a.label.localeCompare(b.label)||a.path.localeCompare(b.path));
}

 return {itemPath,speciesPaths,mapping,key,index,coverage,formCoverage,npcSpritePaths,npcSpriteSearch,npcSpriteLink,speciesIconPreview,reviewedSpeciesPath,reviewedNpcPath,itemMatch,recordingCandidates,trainerSpecies,sheetCells,opaqueBounds,sheetLayout,reviewedSheetCells,displayFrame,fitFrame,animationPlan,animationInput,markerArtwork,artworkCatalog,artworkCatalogCache,exactItemIcon,ownedArtwork,rosterArtwork,speciesReference,observedAppearance,quoteArtwork,heldArtwork,reviewTarget,trainerReference,mapArtworkPlan,directionalFrames,mapArtworkPlacement,markerFacingKey,candidatePage,indexedCandidatePage,batchMappings,resourceAudit,artworkReviewRecords,invalidateArtworkReviews,duplicateScanScope,canonicalPixels,duplicateGroups,duplicateScanBatch,similarityDistance,similarArtwork,comparisonFrames,similarFrames};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Art;
