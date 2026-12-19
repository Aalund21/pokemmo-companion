'use strict';
// Explicit offline test runner; no package installation, remote calls or deployment.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const features=require('./companion-features.json');
function discover(root){
 const groups=[{name:'preview',cwd:path.join(root,'v5-preview'),dir:path.join(root,'v5-preview','tests')},{name:'root',cwd:root,dir:path.join(root,'tests')}];
 return groups.map(g=>({...g,files:fs.readdirSync(g.dir,{withFileTypes:true}).filter(e=>e.isFile()&&/(?:\.test\.(?:cjs|mjs|js)|\.synthetic\.mjs)$/.test(e.name)).map(e=>path.join(g.dir,e.name)).sort()}));
}
function featureEntry(name,index=features){
 if(!Object.hasOwn(index,name))throw Error('Unknown feature: '+name+' (use --features)');
 return index[name];
}
function locate(name,log=console.log,index=features){
 const f=featureEntry(name,index);
 log(name+': '+f.description);
 for(const [key,label] of [['sources','Source entry points'],['tests','Focused unit/synthetic tests'],['browser','Separate browser checks']]){
  log(label+':');for(const p of f[key]||[])log('  '+p);
 }
}
function findFeatures(query,index=features){
 const terms=String(query??'').trim().toLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)throw Error('Enter a feature, filename or search term');
 return Object.entries(index).filter(([name,f])=>{const haystack=[name,f.description,...f.sources,...f.tests,...(f.browser||[])].join(' ').toLowerCase();return terms.every(t=>haystack.includes(t))}).map(([name,f])=>({name,description:f.description}));
}
function planChanges(root,index,base,execute){
 const git=(args,label)=>{
  const result=spawnSync('git',['--no-optional-locks',...args],{cwd:root,encoding:'utf8'});
  if(result.error||result.status!==0)throw Error(label+': '+(result.error?.message||result.stderr?.trim()||'unknown error'));
  return result.stdout;
 };
 const workingFiles=()=>git(['status','--porcelain=v1','-z','--untracked-files=all','--no-renames'],'Could not read Git status').split('\0').filter(Boolean).map(line=>line.slice(3));
 if(execute&&base!==undefined&&workingFiles().length)throw Error('Running committed changes requires a clean checkout so the tests run against HEAD. Use --changed to check working files.');
 const files=base===undefined?workingFiles():committedFiles();
 function committedFiles(){
  const commit=git(['rev-parse','--verify','--end-of-options',base+'^{commit}'],'Could not resolve the comparison commit').trim();
  const start=git(['merge-base',commit,'HEAD'],'Could not find a common ancestor (check local history)').trim();
  return git(['diff','--name-only','-z','--no-renames',start,'HEAD','--'],'Could not compare committed files').split('\0').filter(Boolean);
 }
 const unmapped=new Set(files),browser=new Set(),selected=[];
 for(const [name,f] of Object.entries(index)){
  const indexed=new Set([...f.sources,...f.tests,...(f.browser||[])]);
  const directories=f.sources.filter(source=>source.endsWith('/'));
  const hits=files.filter(file=>indexed.has(file)||directories.some(dir=>file.startsWith(dir)));
  if(!hits.length)continue;
  for(const file of hits)unmapped.delete(file);
  for(const file of f.browser||[])browser.add(file);
  selected.push(name);
 }
 return {files,selected,browser,unmapped};
}
function changedPlan(root,log=console.log,index=features,base,{execute=false,spawn=spawnSync}={}){
 const {files,selected,browser,unmapped}=planChanges(root,index,base,execute);
 if(!files.length){log(base===undefined?'No uncommitted files.':'No committed files changed since the common ancestor.');return 0;}
 const feature=selected.join(',');
 if(feature&&!execute)log('node tools/run-local-tests.cjs --feature '+feature+' --quiet');
 if(browser.size){log('Separate browser checks:');for(const file of browser)log('  '+file);}
 if(unmapped.size){
  log('No indexed test mapping for:');for(const file of unmapped)log('  '+JSON.stringify(file));
  log('Review these files separately. The index is not a dependency graph.');
  if(execute)log('No tests ran; resolve unmapped paths or choose an explicit --feature.');
  return 2;
 }
 return execute?run(root,{feature,quiet:true,index,spawn,log}):0;
}
function select(root,{group='all',feature,index=features}={}){
 if(!['all','preview','root'].includes(group))throw Error('Unknown test group');
 if(feature&&group!=='all')throw Error('Choose a feature or a test group, not both');
 const groups=discover(root).filter(g=>group==='all'||g.name===group);
 if(!feature)return groups;
 const wanted=new Set();
 for(const name of new Set(feature.split(',').map(value=>value.trim()))){
  const entry=featureEntry(name,index);
  if(!entry.tests.length)throw Error('No tests mapped for '+name);
  for(const file of entry.tests)wanted.add(path.resolve(root,file));
 }
 const selected=groups.map(g=>({...g,files:g.files.filter(f=>wanted.delete(f))})).filter(g=>g.files.length);
 if(wanted.size)throw Error('Mapped test missing from discovery: '+[...wanted].map(p=>path.relative(root,p)).join(', '));
 return selected;
}
function summarizeTap(output){
 const lines=output.split(/\r?\n/),summary=lines.filter(l=>/^# (?:tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\s/.test(l));
 const failures=[];
 for(let i=0;i<lines.length&&failures.length<6;i++)if(/^\s*not ok\b/.test(lines[i])){
  const block=[lines[i]];
  for(let j=i+1;j<Math.min(i+21,lines.length);j++){
   if(/^\s*(?:ok|not ok)\b|^\s*# Subtest:/.test(lines[j]))break;
   block.push(lines[j]);if(/^\s*\.\.\.\s*$/.test(lines[j]))break;
  }
  failures.push(block.map(l=>l.slice(0,240)).join('\n'));
 }
 return [...failures,...summary];
}
function runQuiet(g,args,spawn,log){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-test-')),file=path.join(dir,'full.tap.log');
 const fd=fs.openSync(file,'w');let result;
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 try{result=spawn(process.execPath,['--test-reporter=tap',...args],{cwd:g.cwd,stdio:['ignore',fd,fd],shell:false,env});}
 catch(e){result={error:e};}
 finally{fs.closeSync(fd);}
 const failed=result.error||result.signal||result.status!==0;
 const lines=summarizeTap(fs.readFileSync(file,'utf8'));
 for(const l of lines)log(l);
 if(failed){log('Full local failure log: '+file);}
 else fs.rmSync(dir,{recursive:true,force:true});
 return result;
}
function run(root,{list=false,group='all',feature,quiet=false,index=features,spawn=spawnSync,log=console.log}={}){
 const groups=select(root,{group,feature,index});
 let exit=0;
 for(const g of groups){
  log(g.name+': '+g.files.length+' test files'+(feature?' ('+feature+')':''));
  if(!g.files.length){exit=1;continue;}
  if(list){for(const f of g.files)log(path.relative(root,f));continue;}
  const args=['--test','--test-concurrency=1',...g.files];
  const result=quiet?runQuiet(g,args,spawn,log):spawn(process.execPath,args,{cwd:g.cwd,stdio:'inherit',shell:false});
  if(result.error||result.signal||result.status!==0){log(g.name+': failed'+(result.error?' ('+result.error.message+')':''));exit=1;}
 }
 return exit;
}
const usage='Usage: node tools/run-local-tests.cjs [--features | --changed [--run] | --changed-from REF [--run] | --find TERM | --locate NAME | [--list] [--quiet] [--preview|--root|--feature NAME[,NAME...]]]';
function parse(args){
 const opts={};const seen=new Set();
 for(let i=0;i<args.length;i++){
  const a=args[i];if(seen.has(a))throw Error(usage);seen.add(a);
  if(a==='--list')opts.list=true;
  else if(a==='--quiet')opts.quiet=true;
  else if(a==='--run')opts.execute=true;
  else if(a==='--features'||a==='--changed')opts[a.slice(2)]=true;
  else if(a==='--preview'||a==='--root'){if(opts.group)throw Error(usage);opts.group=a.slice(2);}
  else if(a==='--feature'||a==='--locate'||a==='--find'||a==='--changed-from'){if(!args[i+1]||args[i+1].startsWith('--'))throw Error(usage);opts[a.slice(2)]=args[++i];}
  else throw Error(usage);
 }
 const modes=[opts.features,opts.changed,opts['changed-from'],opts.locate,opts.find].filter(Boolean);
 const isChanged=Boolean(opts.changed||opts['changed-from']);
 if((modes.length&&(modes.length!==1||Object.keys(opts).length!==(opts.execute?2:1)))||
    (opts.execute&&!isChanged)||(opts.group&&opts.feature))throw Error(usage);
 return opts;
}
if(require.main===module){
 try{
  const opts=parse(process.argv.slice(2));
  if(opts.features)for(const [name,f] of Object.entries(features))console.log(name+': '+f.description);
  else if(opts.changed||opts['changed-from'])process.exitCode=changedPlan(path.resolve(__dirname,'..'),console.log,features,opts['changed-from'],opts);
  else if(opts.locate)locate(opts.locate);
  else if(opts.find){const matches=findFeatures(opts.find);if(!matches.length){console.log('No indexed feature matches. Use --features or a focused filename search.');process.exitCode=1;}else for(const f of matches)console.log(f.name+': '+f.description);}
  else process.exitCode=run(path.resolve(__dirname,'..'),opts);
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={discover,run,select,locate,findFeatures,changedPlan,parse,summarizeTap};
