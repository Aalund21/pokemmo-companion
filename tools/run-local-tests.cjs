'use strict';
// Explicit offline test runner; no package installation, remote calls or deployment.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
function discover(root){
 const groups=[{name:'preview',cwd:path.join(root,'v5-preview'),dir:path.join(root,'v5-preview','tests')},{name:'root',cwd:root,dir:path.join(root,'tests')}];
 return groups.map(g=>({...g,files:fs.readdirSync(g.dir,{withFileTypes:true}).filter(e=>e.isFile()&&/(?:\.test\.(?:cjs|mjs|js)|\.synthetic\.mjs)$/.test(e.name)).map(e=>path.join(g.dir,e.name)).sort()}));
}
function run(root,{list=false,group='all',spawn=spawnSync,log=console.log}={}){
 if(!['all','preview','root'].includes(group))throw Error('Unknown test group');
 const groups=discover(root).filter(g=>group==='all'||g.name===group);
 let exit=0;
 for(const g of groups){
  log(g.name+': '+g.files.length+' test files');
  if(!g.files.length){exit=1;continue;}
  if(list){for(const f of g.files)log(path.relative(root,f));continue;}
  const result=spawn(process.execPath,['--test','--test-concurrency=1',...g.files],{cwd:g.cwd,stdio:'inherit',shell:false});
  if(result.error||result.signal||result.status!==0){log(g.name+': failed'+(result.error?' ('+result.error.message+')':''));exit=1;}
 }
 return exit;
}
if(require.main===module){
 try{
  const args=process.argv.slice(2);if(args.some(a=>!['--list','--preview','--root'].includes(a))||new Set(args).size!==args.length||args.includes('--preview')&&args.includes('--root'))throw Error('Usage: node tools/run-local-tests.cjs [--list] [--preview|--root]');
  process.exitCode=run(path.resolve(__dirname,'..'),{list:args.includes('--list'),group:args.includes('--preview')?'preview':args.includes('--root')?'root':'all'});
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={discover,run};
