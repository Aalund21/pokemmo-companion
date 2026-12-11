/* Reference-first map intake and candidate alignment. No network, image bytes or reviewed collision. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ReferenceAlignment=api})(globalThis,function(){
'use strict';
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=300;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(finite);
const editions={kanto:'FRLG',johto:'HGSS',hoenn:'Emerald',sinnoh:'Platinum',unova:'BW'};
function source(s){
 if(!s||!text(s.id)||!text(s.areaId)||!text(s.plane)||!text(s.title)||!text(s.edition)||!text(s.url)||!/^https:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(s.url)||!['reference-only','permission-pending','approved-local'].includes(s.rights)||!['full','partial','unknown'].includes(s.coverage)||!Number.isInteger(s.width)||!Number.isInteger(s.height)||s.width<1||s.height<1||s.width>30000||s.height>30000)throw Error('Invalid reference source');
 const region=s.areaId.split(':')[0];if(!editions[region])throw Error('Unknown region');
 if(s.edition!=='PokeMMO'&&s.edition!==editions[region])throw Error('Reference edition mismatch');
 return {id:s.id,areaId:s.areaId,plane:s.plane,title:s.title,edition:s.edition,url:s.url,rights:s.rights,coverage:s.coverage,width:s.width,height:s.height,reviewed:false};
}
function project(a,p){return [a.x0+a.xx*p[0]+a.xy*p[1],a.y0+a.yx*p[0]+a.yy*p[1]]}
function align(input,anchors){
 const s=source(input);
 if(!Array.isArray(anchors)||anchors.length<4||anchors.length>100)throw Error('At least three fit landmarks and one independent check required');
 const ids=new Set(),pixels=new Set(),tiles=new Set();
 for(const a of anchors){
  if(!a||!text(a.id)||ids.has(a.id)||!pair(a.pixel)||!pair(a.tile)||a.pixel[0]<0||a.pixel[0]>s.width||a.pixel[1]<0||a.pixel[1]>s.height||a.tile.some(v=>Math.abs(v)>10000)||!['fit','check'].includes(a.role)||!text(a.evidence))throw Error('Invalid landmark');
  const p=a.pixel.join(','),t=a.tile.join(',');
  if(pixels.has(p)||tiles.has(t))throw Error('Duplicate landmark coordinates');
  ids.add(a.id);pixels.add(p);tiles.add(t);
 }
 const fit=anchors.filter(a=>a.role==='fit'),checks=anchors.filter(a=>a.role==='check');
 if(fit.length<3||!checks.length)throw Error('Independent check required');
 const n=fit.length,mean=k=>fit.reduce((v,a)=>v+a.pixel[k],0)/n,mt=k=>fit.reduce((v,a)=>v+a.tile[k],0)/n;
 const px=mean(0),py=mean(1),tx=mt(0),ty=mt(1);
 let xx=0,xy=0,yy=0,xt=0,yt=0,xu=0,yu=0;
 for(const a of fit){
  const x=a.pixel[0]-px,y=a.pixel[1]-py,t=a.tile[0]-tx,u=a.tile[1]-ty;
  xx+=x*x;xy+=x*y;yy+=y*y;xt+=x*t;yt+=y*t;xu+=x*u;yu+=y*u;
 }
 const det=xx*yy-xy*xy,trace=xx+yy;
 if(!trace||det/(trace*trace)<.005)throw Error('Landmarks too close to a line; distribute them across the map');
 const a={xx:(yy*xt-xy*yt)/det,xy:(xx*yt-xy*xt)/det,yx:(yy*xu-xy*yu)/det,yy:(xx*yu-xy*xu)/det};
 a.x0=tx-a.xx*px-a.xy*py;a.y0=ty-a.yx*px-a.yy*py;
 const sx=Math.hypot(a.xx,a.yx),sy=Math.hypot(a.xy,a.yy),cross=a.xx*a.yy-a.xy*a.yx,dot=a.xx*a.xy+a.yx*a.yy;
 const errors=anchors.map(p=>{const q=project(a,p.pixel);return {id:p.id,role:p.role,error:Math.hypot(q[0]-p.tile[0],q[1]-p.tile[1])}});
 const maxFit=Math.max(...errors.filter(e=>e.role==='fit').map(e=>e.error)),maxCheck=Math.max(...errors.filter(e=>e.role==='check').map(e=>e.error));
 const reasons=[];
 if(cross<=0)reasons.push('Mirrored or degenerate alignment');
 if(Math.min(sx,sy)<.0001||Math.max(sx,sy)>2||Math.max(sx,sy)/Math.min(sx,sy)>3||Math.abs(dot/(sx*sy))>.45)reasons.push('Implausible scale or shear');
 if(maxFit>.35)reasons.push('Fit landmark error exceeds 0.35 tiles');
 if(maxCheck>.35)reasons.push('Independent check error exceeds 0.35 tiles');
 const bounds=[Math.min(...fit.map(p=>p.pixel[0])),Math.min(...fit.map(p=>p.pixel[1])),Math.max(...fit.map(p=>p.pixel[0])),Math.max(...fit.map(p=>p.pixel[1]))];
 if((bounds[2]-bounds[0])/s.width<.2||(bounds[3]-bounds[1])/s.height<.2)reasons.push('Fit landmarks cover too little of the reference image');
 return {source:s,anchors:anchors.map(p=>({id:p.id,pixel:p.pixel.slice(),tile:p.tile.slice(),role:p.role,evidence:p.evidence})),transform:a,errors,maxFit,maxCheck,bounds,reasons,status:reasons.length?'needs-review':'aligned-candidate',reviewed:false,routable:false};
}
function candidatePolygons(input,anchors,target,shapes){
 // Recalculate rather than trusting a stored or manually modified alignment result.
 const a=align(input,anchors),s=a.source;
 if(a.status!=='aligned-candidate')throw Error('Reference alignment requires review');
 if(!target||target.areaId!==s.areaId||target.plane!==s.plane)throw Error('Reference and target plane differ');
 if(!Array.isArray(shapes)||shapes.length>300)throw Error('Invalid shape batch');
 const seen=new Set(),allowed=['walk','grass','blocked','unknown','surf','shallow-water','cut-tree','smash-rock','long-grass','cave-floor','sand','safe-sand'];
 const [l,t,r,b]=a.bounds,marginX=(r-l)*.15,marginY=(b-t)*.15;
 return shapes.map(p=>{
  if(!p||!text(p.id)||seen.has(p.id)||!allowed.includes(p.terrain)||!Array.isArray(p.points)||p.points.length<3||p.points.length>200||p.points.some(v=>!pair(v)||v[0]<0||v[0]>s.width||v[1]<0||v[1]>s.height))throw Error('Invalid reference polygon');
  if(p.layer!==undefined&&(!['surface','obstacle'].includes(p.layer)||p.layer==='obstacle'&&!['blocked','unknown'].includes(p.terrain)))throw Error('Invalid reference polygon layer');
  if(p.points.some(v=>v[0]<l-marginX||v[0]>r+marginX||v[1]<t-marginY||v[1]>b+marginY))throw Error('Polygon outside supported landmark bounds; add more landmarks');
  seen.add(p.id);
  return {id:p.id,source:s.id,terrain:p.terrain,layer:p.layer||'surface',points:p.points.map(v=>project(a.transform,v)),reviewed:false,confirmed:false};
 });
}
const anville=Object.freeze({id:'anville-bw-spring',areaId:'unova:anville-town',plane:'town-ground',title:'Anville Town Spring BW',edition:'BW',url:'https://archives.bulbagarden.net/wiki/File:Anville_Town_Spring_BW.png',rights:'reference-only',coverage:'full',width:848,height:754});
return {source,align,candidatePolygons,anville,editions:Object.freeze(editions)};
});
