/* Read-only release inventory for the reviewed flat v5 static Dockerfile, not a license or map validator. */
const fs=require('node:fs'),path=require('node:path');
const uiIcons=new Set(['icon-192.png','icon-512.png']);
const image=/\.(?:apng|avif|gif|ico|jpe?g|png|svg|webp)$/i;
function externalReferenceUrl(r){
 if(r?.map?.status!=='external-reference-only')return null;
 try{const u=new URL(r.map.url);if(typeof r.map.url==='string'&&u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
 throw Error('Invalid external map source for '+r.id);
}
function countRoutes(routes){
 const rows=Object.create(null),seen=new Set();
 for(const r of routes){
  if(!r||typeof r.id!=='string'||!r.id.includes(':')||typeof r.region!=='string'||seen.has(r.id))throw Error('Invalid or duplicate canonical area');
  seen.add(r.id);
  const x=rows[r.region]??={areas:0,externalMapReferences:0,sourcePanelRecords:0,explicitUnpublishedPanelRecords:0,coordinateRecords:0,localGridEvidenceRecords:0};
  x.areas++;
  if(externalReferenceUrl(r))x.externalMapReferences++;
  if(r.map?.coordinates!=null)x.coordinateRecords++;
  if(r.visualMapEvidence){x.sourcePanelRecords++;if(r.visualMapEvidence.artworkPublished===false)x.explicitUnpublishedPanelRecords++}
  if(r.gameplayEvidence?.localGrids?.length)x.localGridEvidenceRecords++;
 }
 const keys=Object.keys(rows).sort(),total={};for(const k of keys)for(const [name,n] of Object.entries(rows[k]))total[name]=(total[name]??0)+n;
 return {regions:Object.fromEntries(keys.map(k=>[k,rows[k]])),total};
}
function copiedImages(docker,rootNames){
 const images=new Set(),known=new Set(rootNames);
 const commands=docker.split(/\r?\n/).filter(line=>/^\s*(?:COPY|ADD)\s/i.test(line));
 if(commands.length===0)throw Error('No static packaging instructions found');
 for(const line of commands){
  if(!/^\s*COPY /i.test(line)||/[\\[\]$]/.test(line))throw Error('Review changed packaging instructions manually');
  const parts=line.trim().split(/\s+/).slice(1).filter(s=>/^--chown=[\w-]+:[\w-]+$/.test(s)===false);
  if(parts.pop()!=='./')throw Error('Only reviewed flat copies are supported');
  for(const p of parts){
   if(p==='v5-*.js')continue;
   if(!/^[\w.-]+$/.test(p)||!known.has(p))throw Error('Review changed packaging instructions manually');
   if(image.test(p))images.add(p);
  }
 }
 return {siteIcons:[...images].filter(p=>uiIcons.has(p)).sort(),otherCopiedImages:[...images].filter(p=>!uiIcons.has(p)).sort()};
}
function audit(preview){
 const routes=path.join(preview,'routes'),fsNames=fs.readdirSync(preview,{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name);
 const areaRows=fs.readdirSync(routes).filter(n=>n.endsWith('.json')).sort().map(n=>JSON.parse(fs.readFileSync(path.join(routes,n),'utf8')));
 const js=fs.readFileSync(path.join(preview,'v5-route-data.js'),'utf8');
 const m=/^\s*const V5Routes\s*=\s*(\[[\s\S]*\])\s*;\s*$/.exec(js);
 if(!m)throw Error('Review changed browser area catalog format manually');
 const catalog=JSON.parse(m[1]),a=countRoutes(areaRows),b=countRoutes(catalog);
 const projection=list=>list.map(r=>[r.id,r.region,r.map?.status??null,externalReferenceUrl(r),r.map?.coordinates!=null,!!r.visualMapEvidence,r.visualMapEvidence?.artworkPublished??null,!!r.gameplayEvidence?.localGrids?.length]).sort((a,b)=>a[0].localeCompare(b[0]));
 if(JSON.stringify(a)!==JSON.stringify(b)||JSON.stringify(projection(areaRows))!==JSON.stringify(projection(catalog)))throw Error('Canonical and browser area coverage differ');
 return {schemaVersion:1,...a,copiedImages:copiedImages(fs.readFileSync(path.join(preview,'Dockerfile'),'utf8'),fsNames)};
}
if(require.main===module){
 const preview=process.argv[2]||path.join(__dirname,'..','v5-preview');
 console.log(JSON.stringify(audit(preview),null,2));
}
module.exports={audit,copiedImages,countRoutes};
