'use strict';
/* Reconstruction preview and exact-source visual calibration. The controller owns shared state, event guards and final rendering. */
const V5AtlasReviewActions=function({A,T,selected,patchSources,decodePatchMap,getProfile,getMaps,setSourceBatch,setAlignment,setPatchPreview,uid,rerender,visualCoveragePrefs,save,routeRefs,store,setGridDraft,getGridDraft,scrollCanvas}){
const actions=new Set(["reconstructionBatch","reconstructionAlignment","reconstructionPatchPreview","visualCoverageFilter","visualLandmarkApply","visualGridCandidate","visualGridManual","visualGridApply"]);
function handles(k){return actions.has(k)}
// true requests the controller's normal render; false means the action handled rendering or was cancelled.
async function run(k,{name,u,f}){
if(!handles(k))throw Error('Unknown atlas form action');
if(k==='reconstructionBatch'){
 const base=selected(),all=base?patchSources(base):[],page=Number(f.page);if(!Number.isInteger(page)||page<0||page*8>=all.length)throw Error('Choose a current section batch');const sources=all.slice(page*8,page*8+8),rows=[];setSourceBatch(null);setAlignment(null);setPatchPreview(null);const bp=await decodePatchMap(base);for(const source of sources){if(getProfile()!==name||selected()!==base||!getMaps().includes(source))throw Error('Map or profile changed');try{const sp=await decodePatchMap(source);rows.push({id:source.id,result:A.reconstructionAlignments(base,source,bp,sp,T)})}catch(err){rows.push({id:source.id,error:String(err.message)})}if(getProfile()!==name||selected()!==base||!getMaps().includes(source))throw Error('Map or profile changed');await new Promise(resolve=>setTimeout(resolve,0))}if(getProfile()!==name||selected()!==base||sources.some(x=>!getMaps().includes(x)))throw Error('Map or profile changed');setSourceBatch({owner:name,base,sources,page,rows:A.reconstructionSourceRank(rows)});rerender();return false
 }
else if(k==='reconstructionAlignment'){
 const base=selected(),source=base&&patchSources(base).find(x=>x.id===f.sourceId);if(!source)throw Error('Choose matching sections');setAlignment(null);setPatchPreview(null);const bp=await decodePatchMap(base),sp=await decodePatchMap(source);if(getProfile()!==name||selected()!==base||!getMaps().includes(source))throw Error('Map or profile changed');
 const result=A.reconstructionAlignments(base,source,bp,sp,T);setAlignment({owner:name,base,source,result,chosen:null});rerender();return false
 }
else if(k==='reconstructionPatchPreview'){
 const base=selected(),source=base&&patchSources(base).find(x=>x.id===f.sourceId);if(!source||f.confirmed!==true)throw Error('Choose reviewed matching sections');setPatchPreview(null);const bp=await decodePatchMap(base),sp=await decodePatchMap(source);if(getProfile()!==name||selected()!==base||!getMaps().includes(source))throw Error('Map or profile changed');
 const input={note:f.note,confirmed:true,now:Date.now()};for(const key of ['baseCol','baseRow','sourceCol','sourceRow'])input[key]=Number(f[key])-1;
 const result=f.expand===true?A.reconstructionExpansion(base,source,bp,sp,{...input,id:uid(),revision:uid()},T):A.reconstructionPatch(base,source,bp,sp,input,T);setPatchPreview({owner:name,base,source,result});rerender();return false
 }
else if(k==='visualCoverageFilter'){Object.assign(visualCoveragePrefs(),{region:f.region,query:f.query,filter:f.filter,page:0});save();rerender();return false}
else if(k==='visualLandmarkApply'){
 const m=selected();if(!m?.visualReference)throw Error('Open exact source image');
 const next=A.applyVisualLandmark(m,routeRefs(),{...f,col:Number(f.col)-1,row:Number(f.row)-1,confirmed:f.confirmed===true},T);u.mode='none';save();await store(next);return false
 }
else if(k==='visualGridCandidate'||k==='visualGridManual'){
 const m=selected();if(!m?.visualReference||m.tileGrid)throw Error('Choose a source image with no grid');const counts=k==='visualGridCandidate'?JSON.parse(f.size):[f.cols,f.rows];
 const preview=A.visualGridPreview(m,{cols:counts[0],rows:counts[1]},T);setGridDraft({owner:name,map:m,preview});u.mode='none';rerender();scrollCanvas();return false
 }
else if(k==='visualGridApply'){
 const m=selected(),d=getGridDraft();if(!m||d?.owner!==name||d.map!==m)throw Error('Preview this exact source image first');
 const next=A.applyVisualGrid(m,d.preview,{confirmed:f.confirmed===true,note:f.note,revision:uid()},T);A.atlasCapacity(getMaps(),[next],name);setGridDraft(null);u.layers??={};u.layers.Tiles=true;await store(next);return false
 }
return true;
}
return {handles,run};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasReviewActions;
