'use strict';
const fs=require('node:fs'),path=require('node:path');
const {syncMirror}=require('./reference-mirror-io.cjs');
const target=path.join(__dirname,'../v5-league-reference.js');
const begin='// BEGIN GENERATED LEAGUE PACKS\n',end='// END GENERATED LEAGUE PACKS\n';

function renderPack(pack){
 return Object.entries(pack).map(([key,value])=>{
  const start='  '+JSON.stringify(key)+':';
  if(Array.isArray(value)&&value.length)return start+'[\n'+value.map(v=>'   '+JSON.stringify(v)).join(',\n')+'\n  ]';
  if(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length)return start+'{\n'+Object.entries(value).map(([k,v])=>'   '+JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n  }';
  return start+JSON.stringify(value);
 }).join(',\n');
}
function render(text,packs){
 const a=text.indexOf(begin),b=text.indexOf(end);
 if(a<0||b<=a||text.indexOf(begin,a+1)!==-1||text.indexOf(end,b+1)!==-1)throw Error('Expected one generated League pack block');
 const body='const packs={\n'+Object.entries(packs).map(([k,v])=>' '+JSON.stringify(k)+':{\n'+renderPack(v)+'\n }').join(',\n')+'\n};\n';
 return text.slice(0,a)+begin+body+text.slice(b);
}
function sourcePacks(){return Object.fromEntries(['hoenn','unova'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,'../reference/'+k+'-first-story-league.json'),'utf8'))]));}
if(require.main===module){
 const expected=render(fs.readFileSync(target,'utf8'),sourcePacks());
 if(!syncMirror(target,expected,process.argv.slice(2),__filename))process.exitCode=1;
}
module.exports={render,sourcePacks};
