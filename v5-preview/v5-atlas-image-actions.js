'use strict';
/* Source-confirmed private image imports, crop and reconstruction writes. */
const V5AtlasImageActions=function({A,T,getProfile,isOwner,getMaps,setMaps,appendMap,routeRefs,uid,selected,getTownMapping,getPrivateLink,decodeImage,createElement,makeImageData,writeAtlasMaps,store,prepareAtlasBlob,withFreshAtlasRows,currentPatchPreview,clearPatchPreview,clearReconstructionAlignment,getPrivateReviewBinding,setPrivateReviewBinding,getPrivateReviewDraft,clearPrivateCalibrationDraft,clearPrivateCandidateDraft,privateReviewHash,privateReviewRows,importPreparation,getVisualPackDraft,setVisualPackDraft,clearCrossResult,clearPlayResult,clearFocusedMarker,save,rerender}){
const actions=new Set(["candidateImport", "reconstructionPatchApply", "reconstructionExpansionApply", "privateCropCreate", "privateReviewImport", "visualPackScan", "visualPackApply", "visualPanelImport"]);
function handles(k){return actions.has(k)}
async function run(k,{name,u,f,e}){
if(k==='candidateImport'){
 const [routeId,gridId]=JSON.parse(f.surface),r=routeRefs().find(x=>x.id===routeId),q=A.candidateRecipe(r,gridId),file=e.target.elements.image.files[0];
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16*1024*1024||f.confirmed!==true)throw Error('Choose and confirm the exact retained frame');
 if(getMaps().some(m=>m.candidateEvidence?.routeId===routeId&&m.candidateEvidence?.surface?.id===gridId))throw Error('This local candidate is already in your atlas');
 if(getMaps().length>=A.atlasLimits.maps||A.atlasUsage(getMaps(),name).tiles+q.surface.cols*q.surface.rows>A.atlasLimits.tiles)throw Error('Atlas storage limit reached');
 const im=await decodeImage(file);let blob;try{
 if(im.width!==q.surface.frameWidth||im.height!==q.surface.frameHeight)throw Error('Frame dimensions do not match the source reference');
 const c=createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
 const pixels=getTownMapping().rectify(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,{corners:q.normalized,confirmed:true},q.width,q.height);
 c.width=q.width;c.height=q.height;c.getContext('2d').putImageData(makeImageData(pixels,q.width,q.height),0,0);
 blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Candidate PNG creation failed')),'image/png'));
 }finally{im.close()}
 if(getProfile()!==name||!isOwner(name))throw Error('Profile changed');
 const m=A.candidateRecord({id:uid(),owner:name,revision:uid(),route:r,gridId,confirmed:true},T);const fresh=await writeAtlasMaps([{...m,blob}],name);if(getProfile()!==name)return false;setMaps(fresh);u.selected=m.id;u.mode='none';clearCrossResult();clearPlayResult();clearFocusedMarker();
 return true;
 }else if(k==='reconstructionPatchApply'){
 const m=selected(),z=currentPatchPreview(m);if(!z||!z.result.patch||f.confirmed!==true)throw Error('Recalculate and confirm the patch');const c=createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').putImageData(makeImageData(z.result.pixels,m.width,m.height),0,0);
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob||blob.size>20*1024*1024||getProfile()!==name||selected()!==m||currentPatchPreview(m)!==z)throw Error('Patch or profile changed; nothing saved');await store({...z.result.map,blob});clearPatchPreview();rerender();return false
 }else if(k==='reconstructionExpansionApply'){
 const z=currentPatchPreview(selected());if(!z?.result.expansion||f.confirmed!==true)throw Error('Calculate and confirm a separate expanded draft');const m=z.result.map,c=createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').putImageData(makeImageData(z.result.pixels,m.width,m.height),0,0);
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob||blob.size>20*1024*1024||getProfile()!==name||currentPatchPreview(selected())!==z)throw Error('Draft or profile changed; nothing saved');
 await prepareAtlasBlob(blob);
 await withFreshAtlasRows(name,(rows,{add})=>{if(getProfile()!==name)throw Error('Profile changed');A.atlasCapacity(rows,[{...m,blob}],name);add({...m,blob})},{abortMessage:'Atlas storage budget exceeded or profile changed',errorMessage:'Expanded draft save failed',exposeFailure:false});
 clearPatchPreview();clearReconstructionAlignment();if(getProfile()===name&&isOwner(name)){appendMap({...m,blob});u.selected=m.id;u.mode='none';clearCrossResult();clearPlayResult();clearFocusedMarker();save();rerender()}return false
 }else if(k==='privateCropCreate'){
 const m=selected(),b=getPrivateReviewBinding();if(!m||b?.owner!==name||!isOwner(name)||f.confirmed!==true)throw Error('Check and confirm the exact source image first');
 const q=getPrivateLink().cropPlan(b.binding,m,T),[x,y,w,h]=q.bounds,im=await decodeImage(m.blob);let blob;
 try{if(im.width!==m.width||im.height!==m.height)throw Error('Original decoded dimensions differ');const canvas=createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x,y,w,h,0,0,w,h);blob=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('Crop PNG creation failed')),'image/png'))}finally{im.close()}
 const sha256=await privateReviewHash(new Uint8Array(await blob.arrayBuffer()));
 if(getProfile()!==name||!isOwner(name)||selected()!==m||getPrivateReviewBinding()!==b)throw Error('Map or profile changed');
 const next=getPrivateLink().cropRecord(b.binding,m,q,{id:uid(),revision:uid(),confirmed:true,note:f.note,sha256},blob,T);
 const p=getPrivateLink().croppedPanel(getPrivateReviewDraft()?.data,next);if(!p)throw Error('Cannot associate exact cropped source');
 const fresh=await writeAtlasMaps([next],name);if(getProfile()!==name||!isOwner(name))return false;
 setMaps(fresh);u.selected=next.id;u.mode='none';u.layers??={};u.layers['Private reconstruction']=true;u.layers.Tiles=true;setPrivateReviewBinding({owner:name,binding:{id:next.id,blob,panel:p}});clearPrivateCalibrationDraft();clearPrivateCandidateDraft();clearCrossResult();clearPlayResult();clearFocusedMarker();save();rerender();return false
 }else if(k==='privateReviewImport'){
 const draft=getPrivateReviewDraft();if(draft?.owner!==name||!isOwner(name)||f.confirmed!==true)throw Error('Load and confirm the current private reconstruction');
 const ready=privateReviewRows().filter(r=>r.status==='Ready to import'),chosen=ready.filter((r,i)=>f['pick'+i]===true);
 if(!chosen.length)throw Error('Choose at least one source panel');
 const blobs=await importPreparation.prepareReviewPanels(chosen);
 if(getProfile()!==name||!isOwner(name)||getPrivateReviewDraft()!==draft)throw Error('Profile changed');
 const {result,added}=await withFreshAtlasRows(name,(rows,{add})=>{
  if(getProfile()!==name||!isOwner(name)||getPrivateReviewDraft()!==draft)throw Error('Profile changed');
  const latest=privateReviewRows(rows),added=[];
  for(const r of chosen){
   const now=latest.find(x=>x.ref?.key===r.ref.key);
   if(now?.status!=='Ready to import')throw Error('Atlas changed; reload the import plan');
   const m=A.visualPanelRecord(routeRefs(),rows.concat(added),{confirmed:true,id:uid(),owner:name,key:r.ref.key,width:r.panel.width,height:r.panel.height,floor:r.ref.label});
   added.push({...m,blob:blobs.get(r.ref.key)});
  }
  A.atlasCapacity(rows,added,name);for(const m of added)add(m);return {result:rows.concat(added),added};
 },{abortMessage:'Private reconstruction import aborted',errorMessage:'Private reconstruction import failed'});
 if(getProfile()===name&&isOwner(name)){setMaps(result);u.selected=added[0].id;u.mode='none';clearCrossResult();clearPlayResult();clearFocusedMarker();setPrivateReviewBinding({owner:name,binding:{id:added[0].id,blob:added[0].blob,panel:chosen[0].panel}});u.layers??={};u.layers['Private reconstruction']=true;save();rerender()}return false
 }else if(k==='visualPackScan'){
 const file=e.target.elements.pack.files[0];if(!file||file.size>32*1024*1024)throw Error('Choose a private ZIP up to 32 MiB');setVisualPackDraft(null);
 const draft=await importPreparation.scanPack(file,name);if(getProfile()!==name||!isOwner(name))throw Error('Profile changed');setVisualPackDraft(draft);rerender();return false
 }else if(k==='visualPackApply'){
 const pack=getVisualPackDraft();if(!pack||pack.owner!==name||!isOwner(name)||f.confirmed!==true)throw Error('Inspect and confirm a current private batch');
 const preview=A.visualPackPlan(routeRefs(),getMaps(),pack.manifest,name),keys=preview.flatMap((x,i)=>f['pick'+i]===true&&x.status==='Ready'?[x.ref.key]:[]),prepared=await importPreparation.preparePackImages(pack);
 const {result,added}=await withFreshAtlasRows(name,(rows,{add})=>{
  if(getProfile()!==name||!isOwner(name)||getVisualPackDraft()!==pack)throw Error('Profile changed');
  const added=A.visualPackRecords(routeRefs(),rows,pack.manifest,name,keys,uid,true).map(x=>({...x.map,blob:prepared.get(x.image)}));
  A.atlasCapacity(rows,added,name);for(const m of added)add(m);return {result:rows.concat(added),added};
 },{abortMessage:'Batch import aborted',errorMessage:'Batch import failed'});
 if(getProfile()===name&&isOwner(name)){setMaps(result);u.selected=added[0].id;u.mode='none';clearCrossResult();clearPlayResult();clearFocusedMarker();save();rerender()}return false
 }else if(k==='visualPanelImport'){
 const file=e.target.elements.image.files[0];const [width,height]=await importPreparation.preparePanel(file);if(getProfile()!==name||!isOwner(name))throw Error('Profile changed');
 const input={id:uid(),owner:name,key:f.key,floor:f.floor,width,height,confirmed:f.confirmed===true};
 const m=await withFreshAtlasRows(name,(rows,{add})=>{
  if(getProfile()!==name||!isOwner(name))throw Error('Profile changed');
  const m={...A.visualPanelRecord(routeRefs(),rows,input),blob:file};A.atlasCapacity(rows,[m],name);add(m);return m;
 },{abortMessage:'Image import aborted',errorMessage:'Image import failed'});
 if(getProfile()===name&&isOwner(name)){appendMap(m);u.selected=m.id;u.mode='none';save();rerender()}return false
 }
throw Error('Unknown atlas image action');
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasImageActions;
