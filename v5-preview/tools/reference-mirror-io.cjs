'use strict';
const fs=require('node:fs'),path=require('node:path');

// Shared deterministic mirror CLI. Write only the precise generated target;
// --check never mutates files and succeeds only on byte-equivalent output.
function syncMirror(target,expected,args,script){
 const command='node v5-preview/tools/'+path.basename(script);
 if(!args.length){fs.writeFileSync(target,expected);return true;}
 if(args.length===1&&args[0]==='--check'){
  if(fs.existsSync(target)&&fs.readFileSync(target,'utf8')===expected)return true;
  console.error('Browser reference is stale. Run '+command+' from the repository root.');return false;
 }
 console.error('Usage: '+command+' [--check]');return false;
}
module.exports={syncMirror};
