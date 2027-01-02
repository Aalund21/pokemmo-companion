'use strict';
const fs=require('node:fs'),path=require('node:path');
const source=path.join(__dirname,'../reference/gym-rematch-roster-seed.json');
const target=path.join(__dirname,'../v5-gym-roster-seed.js');

// Keep reviewed gym metadata and each unordered species roster independently
// editable. Never change source scope or roster ordering in generation.
function render(pack){
 const entries=Object.entries(pack).map(([key,value])=>{
  if(key!=='gyms')return ' '+JSON.stringify(key)+':'+JSON.stringify(value);
  return ' "gyms":[\n'+value.map(gym=>'  {\n'+Object.entries(gym).map(([k,v])=>
   k==='variants'?'   "variants":[\n'+v.map(row=>'    '+JSON.stringify(row)).join(',\n')+'\n   ]':'   '+JSON.stringify(k)+':'+JSON.stringify(v)
  ).join(',\n')+'\n  }').join(',\n')+'\n ]';
 });
 return '/* Generated from reference/gym-rematch-roster-seed.json by tools/sync-gym-roster-seed.cjs; preserve source scope. */\nconst V5GymRosterSeed={\n'+entries.join(',\n')+'\n};\nif(typeof module!=="undefined"&&module.exports)module.exports=V5GymRosterSeed;\n';
}
if(require.main===module){
 const args=process.argv.slice(2),expected=render(JSON.parse(fs.readFileSync(source,'utf8')));
 if(!args.length)fs.writeFileSync(target,expected);
 else if(args.length===1&&args[0]==='--check'){
  if(fs.readFileSync(target,'utf8')!==expected){console.error('Gym roster browser mirror is stale. Run node v5-preview/tools/sync-gym-roster-seed.cjs.');process.exitCode=1;}
 }else{console.error('Usage: node sync-gym-roster-seed.cjs [--check]');process.exitCode=1;}
}
module.exports={render};
