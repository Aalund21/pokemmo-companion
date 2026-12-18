'use strict';
/* Private source binding, calibration and reviewed annotations. The controller owns shared state, event guards and final rendering. */
const V5AtlasPrivateReviewActions=function({A,T,selected,getLink,getReviewStorage,getReview,getIndexedDB,privateReviewHash,isCurrent,isOwner,getMaps,getReviewDraft,setReviewDraft,getReviewBinding,setReviewBinding,getCandidateDraft,setCandidateDraft,getCalibrationDraft,setCalibrationDraft,privateReviewRows,uid,save,rerender,scrollCanvas,store,downloadText}){
const actions=new Set(["privateCropBind","privateCalibrationPreview","privateCalibrationApply","privateCandidatePreview","privateEndpointApply","privateLandmarkApply","privateTerrainExport","privateCandidateApply","privateReviewLoad","privateReviewBind"]);
function handles(k){return actions.has(k)}
async function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='privateCropBind'){
 const m=selected(),d=getReviewDraft();if(!m?.privateCrop||d?.owner!==name)throw Error('Load the saved private reconstruction first');
 const p=getLink().croppedPanel(d.data,m);if(!p)throw Error('No unique matching crop source');
 const hash=await privateReviewHash(new Uint8Array(await m.blob.arrayBuffer()));if(hash!==p.sha256)throw Error('Cropped image checksum differs');
 if(!isCurrent(name)||selected()!==m||getReviewDraft()!==d)throw Error('Map or profile changed');
 setReviewBinding({owner:name,binding:{id:m.id,blob:m.blob,panel:p}});setCandidateDraft(null);setCalibrationDraft(null);u.layers??={};u.layers['Private reconstruction']=true;u.mode='none';save();rerender();return false
 }
else if(k==='privateCalibrationPreview'){
 const m=selected();if(!m||getReviewBinding()?.owner!==name)throw Error('Check the exact source image first');
 const preview=getLink().alignment(getReviewBinding().binding,m,A,T);
 setCalibrationDraft({owner:name,map:m,preview,binding:getReviewBinding()});u.mode='none';u.layers??={};u.layers['Private reconstruction']=true;rerender();scrollCanvas();return false
 }
else if(k==='privateCalibrationApply'){
 const m=selected(),d=getCalibrationDraft();if(!m||d?.owner!==name||d.map!==m||d.binding!==getReviewBinding())throw Error('Preview the current matching source first');
 const preview=getLink().alignment(d.binding.binding,m,A,T);if(preview.key!==d.preview.key)throw Error('Alignment changed');
 const next=A.applyVisualGrid(m,preview,{confirmed:f.confirmed===true,note:f.note,revision:uid()},T);A.atlasCapacity(getMaps(),[next],name);setCalibrationDraft(null);setCandidateDraft(null);u.mode='none';u.layers??={};u.layers.Tiles=true;await store(next);return false
 }
else if(k==='privateCandidatePreview'){
 const m=selected();if(!m||getReviewBinding()?.owner!==name)throw Error('Check the exact source image first');
 const input={left:Number(f.left)-1,top:Number(f.top)-1,right:Number(f.right)-1,bottom:Number(f.bottom)-1,label:f.label};
 const selection=getLink().candidateSelection(getReviewBinding().binding,m,input,A,T);
 setCandidateDraft({owner:name,map:m,selection,input});u.mode='none';u.layers??={};u.layers['Private reconstruction']=true;rerender();scrollCanvas();return false
  }
else if(k==='privateEndpointApply'){
 const m=selected();if(!m||!isOwner(name))throw Error('Open the current landmark map');
 const next=getLink().promoteEndpoint(m,{...f,confirmed:f.confirmed===true},A,T);u.mode='none';await store(next);return false
 }
else if(k==='privateLandmarkApply'){
 const m=selected(),b=getReviewBinding();if(!m||b?.owner!==name||!isOwner(name))throw Error('Check exact source first');
 const next=getLink().promoteLandmark(b.binding,m,{...f,col:Number(f.col)-1,row:Number(f.row)-1,confirmed:f.confirmed===true},A,T);
 u.mode='none';await store(next);return false
 }
else if(k==='privateTerrainExport'){
 const m=selected();if(!m)throw Error('Open a map');const audit=A.privateTerrainAudit(m,T);
 downloadText('pokemmo-private-terrain-evidence.json',JSON.stringify({region:m.region,area:m.title,floor:m.floor,revision:m.tileGrid?.revision??null,...audit},null,2),'application/json');return false
 }
else if(k==='privateCandidateApply'){
 const m=selected(),d=getCandidateDraft();if(!m||d?.owner!==name||d.map!==m||getReviewBinding()?.owner!==name)throw Error('Preview candidates on this unchanged map first');
 const indices=d.selection.indices.slice(0,100).filter(i=>f['cell'+i]===true);
 const next=getLink().recordReviewedTerrain(getReviewBinding().binding,m,d,{indices,terrain:f.terrain,confirmed:f.confirmed===true,id:uid(),method:f.method,reference:f.reference,note:f.note,recordedAt:Date.now()},A,T);
 await store(next);setCandidateDraft(null);rerender();return false
 }
else if(k==='privateReviewLoad'){
 const scope=getReviewStorage().scope('#profile='+encodeURIComponent(name));
 const record=await getReviewStorage().read(getIndexedDB(),scope.key);if(!record)throw Error('No saved reconstruction for this trainer. Open the private review viewer and import the JSON first.');
 const data=await getReview().validate(JSON.parse(await record.blob.text()),privateReviewHash);
 if(!isCurrent(name))throw Error('Profile changed');
 setReviewDraft({owner:name,data,revision:record.revision});setReviewBinding(null);setCalibrationDraft(null);setCandidateDraft(null);rerender();return false
 }
else if(k==='privateReviewBind'){
 const m=selected(),draft=getReviewDraft(),r=privateReviewRows().find(x=>x.map?.id===m?.id);
 if(!m||!r)throw Error('No exact candidate source for this map');
 const binding=await getLink().bind(r,m.blob,privateReviewHash);
 if(!isCurrent(name)||selected()!==m||getReviewDraft()!==draft)throw Error('Map or profile changed');
 setReviewBinding({owner:name,binding});setCalibrationDraft(null);setCandidateDraft(null);u.layers??={};u.layers['Private reconstruction']=true;u.mode='none';save();rerender();return false
 }
return true;
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasPrivateReviewActions;
