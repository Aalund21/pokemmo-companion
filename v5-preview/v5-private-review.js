(function(root){
'use strict';
const LIMIT=32*1024*1024, fail=s=>{throw Error(s)}, int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const str=(s,n=200)=>typeof s==='string'&&s.length>0&&s.length<=n;
function identity(p){return JSON.stringify([p.region,p.area,p.file,p.page,p.object,p.label,p.width,p.height,p.sha256])}
function grid(g,w,h){
 if(!g||!int(g.x,0,w-1)||!int(g.y,0,h-1)||!int(g.size,1,128)||!int(g.cols,1,1000)||!int(g.rows,1,1000)||g.cols*g.rows>100000||g.x+g.cols*g.size>w||g.y+g.rows*g.size>h||!Array.isArray(g.labels)||g.labels.length!==g.cols*g.rows||g.labels.some(s=>!str(s)))fail('Invalid candidate grid');
 return {x:g.x,y:g.y,size:g.size,cols:g.cols,rows:g.rows,labels:g.labels.slice()};
}
function pixel(p,x,y){
 const g=p.grid;if(!g||!Number.isFinite(x)||!Number.isFinite(y)||x<g.x||y<g.y)return null;
 const col=Math.floor((x-g.x)/g.size),row=Math.floor((y-g.y)/g.size);
 return col<g.cols&&row<g.rows?{col,row,label:g.labels[row*g.cols+col]}:null;
}
async function validate(data,digest){
 if(data?.schemaVersion!==1||data.status!=='private-visual-candidates-only'||!Array.isArray(data.panels)||!int(data.panels.length,1,500)||typeof digest!=='function')fail('Unsupported private reconstruction import');
 const seen=new Set(),panels=[];let total=0,cells=0,marks=0;
 for(const p of data.panels){
  if(!p||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(p.region)||!str(p.area)||!str(p.file,300)||!str(p.label)||!int(p.page,1,10000)||!int(p.object,1,10000000)||!int(p.width,1,4096)||!int(p.height,1,4096)||p.width*p.height>8000000||!str(p.sha256,64)||!(/^[a-f0-9]{64}$/).test(p.sha256)||!str(p.imageBase64,8*1024*1024))fail('Invalid source identity');
  const id=identity(p);if(seen.has(id))fail('Duplicate source panel');seen.add(id);
  const bytes=Uint8Array.from(atob(p.imageBase64),c=>c.charCodeAt(0));total+=bytes.length;if(total>LIMIT||bytes.length<33)fail('Image size limit');
  if([137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v)||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')fail('Not an original PNG');
  const dv=new DataView(bytes.buffer);if(dv.getUint32(8)!==13||dv.getUint32(16)!==p.width||dv.getUint32(20)!==p.height)fail('Source image dimensions differ');
  if(await digest(bytes)!==p.sha256)fail('Source image checksum mismatch');
  if(!Array.isArray(p.landmarks)||p.landmarks.length>10000||p.landmarks.some(l=>!l||!str(l.kind)||!int(l.x,0,p.width-1)||!int(l.y,0,p.height-1)))fail('Invalid landmark coordinates');
  const landmarks=p.landmarks.map(l=>({kind:l.kind,x:l.x,y:l.y}));marks+=landmarks.length;
  const g=p.grid===undefined?null:grid(p.grid,p.width,p.height);cells+=g?g.labels.length:0;
  if(cells>1000000||marks>100000)fail('Candidate capacity exceeded');
  if(!Array.isArray(p.sections)||p.sections.length>1000||p.sections.some(b=>!Array.isArray(b)||b.length!==4||!int(b[0],0,p.width-1)||!int(b[1],0,p.height-1)||!int(b[2],b[0]+1,p.width)||!int(b[3],b[1]+1,p.height)))fail('Invalid illustration section');
  panels.push({id,region:p.region,area:p.area,file:p.file,page:p.page,object:p.object,label:p.label,width:p.width,height:p.height,sha256:p.sha256,bytes,grid:g,landmarks,sections:p.sections.map(b=>b.slice()),navigationVerified:false});
 }
 return {panels,cells,marks,navigationVerified:false};
}
const api={LIMIT,identity,grid,pixel,validate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateReview=api;
})(globalThis);
