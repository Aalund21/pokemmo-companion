#!/usr/bin/env node
'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const git=(args,cwd=process.cwd())=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024}).trimEnd();
function inventory(base,head,cwd){
 const parent=git(['merge-base',base,head],cwd);
 const raw=git(['diff','--raw','--no-abbrev','--no-renames','-z',parent,head],cwd);
 const parts=raw.split('\0'), paths=new Map();
 for(let i=0;i+1<parts.length;i+=2){
  const [oldMode,newMode,oldBlob,newBlob,status]=parts[i].slice(1).split(' ');
  const path=parts[i+1];
  paths.set(path,{oldMode,newMode,oldBlob,newBlob,status});
 }
 return {parent,paths};
}
function overlaps(left,right){
 const shared=[];
 for(const [path,a] of left)if(right.has(path)){
  const b=right.get(path);
  shared.push({path,kind:a.newMode===b.newMode&&a.newBlob===b.newBlob?'identical-result':'different-result'});
 }
 return shared.sort((a,b)=>a.path.localeCompare(b.path));
}
function run(base,pins,cwd){
 if(!/^[0-9a-f]{40}$/.test(base)||!Array.isArray(pins)||!pins.length||pins.some(p=>!Number.isSafeInteger(p.number)||p.number<1||!/^[0-9a-f]{40}$/.test(p.sha))||new Set(pins.map(p=>p.number)).size!==pins.length)throw Error('Provide a full base SHA and distinct numbered PR head SHAs.');
 const heads=pins.map(p=>({...p,...inventory(base,p.sha,cwd)})).sort((a,b)=>a.number-b.number);
 const pairs=[],hotspots=new Map();
 for(const p of heads)for(const path of p.paths.keys())hotspots.set(path,[...(hotspots.get(path)||[]),p.number]);
 for(let i=0;i<heads.length;i++)for(let j=i+1;j<heads.length;j++){
  const a=heads[i],b=heads[j],paths=overlaps(a.paths,b.paths);
  if(paths.length)pairs.push({left:a.number,right:b.number,paths});
 }
 return {base,heads:heads.map(({number,sha,parent,paths})=>({number,sha,mergeBase:parent,olderThanBase:parent!==base,pathCount:paths.size})),pairs,hotspots:[...hotspots].filter(([,prs])=>prs.length>1).map(([path,prs])=>({path,prs})).sort((a,b)=>b.prs.length-a.prs.length||a.path.localeCompare(b.path))};
}
if(require.main===module){
 try{const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));console.log(JSON.stringify(run(input.base,input.pins),null,2));}
 catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={inventory,overlaps,run};
