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
const api={sourceKey,plan,bind,current,overlay};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateAtlasLink=api;
})(globalThis);
