'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../v5-searchable-controls-ui.js'),'utf8');
const stop=src.indexOf('const done=');
a.ok(stop>0);
const fast=vm.runInNewContext(src.slice(0,stop)+'return matches;})();');
const legacy=vm.runInNewContext("(function(){\n'use strict';\n// Preserve native form controls, values and validation. Suggestions never commit implicitly.\nconst norm=s=>String(s||'').normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().trim();\nconst loose=s=>norm(s).replace(/[^\\p{L}\\p{N}♀♂]/gu,'');\nfunction near(a,b){\n if(a.length<3||a.length>80||Math.abs(a.length-b.length)>1||a===b)return false;\n let i=0;while(i<a.length&&a[i]===b[i])i++;\n if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));\n const [long,short]=a.length>b.length?[a,b]:[b,a];return long.slice(i+1)===short.slice(i);\n}\nfunction matches(rows,q,typos=false){\n const query=norm(q),words=query.split(/\\s+/).filter(Boolean);if(!words.length)return [];\n const tokens=s=>norm(s).split(/[^\\p{L}\\p{N}]+/u).filter(Boolean);\n const rank=r=>{const label=norm(r.label),name=norm(r.label.split(' · ').at(-1)),all=tokens(r.label+' '+(r.search||''));\n  if(label===query||name===query)return 0;\n  if(words.every(w=>all.includes(w)))return 1;\n  if(label.startsWith(query)||name.startsWith(query))return 2;\n  return 3;\n };\n const found=[];\n for(const r of rows){\n  if(words.every(w=>norm(r.label+' '+(r.search||'')).includes(w)))found.push({r,rank:rank(r)});\n  else if(typos){\n   const ask=loose(query),option=loose(r.value);\n   if(ask&&option===ask)found.push({r,rank:0});\n   else if(near(ask,option))found.push({r,rank:4});\n   else if(near(ask,option.slice(0,ask.length)))found.push({r,rank:5});\n  }\n }\n return found.sort((a,b)=>a.rank-b.rank||a.r.label.localeCompare(b.r.label,undefined,{numeric:true})).map(x=>x.r);\n}\nreturn matches;})();");
test('optimized suggestion ranking retains exact, token, prefix, numeric, diacritic and typo behavior without truncation',()=>{
 const rows=[...Array.from({length:65},(_,i)=>({value:'route-'+(i+1),label:'Unova · Route '+(i+1),search:'Route '+(i+1)})),
 ...['Pikachu','Pichu','Raichu','Nidoran♀','Nidoran♂','Farfetch’d','Flabébé','Mr. Mime','Café','Cafe','Dragonspiral Tower','Route 2','Route 12'].map((n,i)=>({value:n,label:n,search:String(i+1)})),
 {value:'duplicate-a',label:'Route 2'},{value:'duplicate-b',label:'Route 2'}];
 const queries=[...Array.from('abcdefghijklmnopqrstuvwxyz0123456789'),'route','route 1','unova route','unova route 12','pika','pikahcu','pikchu','pikachuu','pichu','nidoran♀','nidoran♂','farfetchd','flabebe','mr mime','cafe','café','dragonspirl','absent','  ',''];
 for(const q of queries)for(const typos of [false,true])a.equal(JSON.stringify(fast(rows,q,typos)),JSON.stringify(legacy(rows,q,typos)),q+' / '+typos);
 a.ok(fast(rows,'route').length>12);
 a.ok(fast(rows,'pikahcu',true).some(r=>r.value==='Pikachu'));
});

test('typo-only suggestions hide native matches or return the same typo results in one scan',()=>{
 const rows=['Pidgey','Pikachu','Pichu','Mr. Mime','Farfetch’d'].map(value=>({value,label:value}));
 for(const q of ['Pi','Pika','Pikachu','Pikahcu','Pikchu','farfetchd','mr mime','missing']){
  const expected=legacy(rows,q,false).length?null:JSON.stringify(legacy(rows,q,true));
  const actual=fast(rows,q,true,true);
  a.equal(actual===null?null:JSON.stringify(actual),expected,q);
 }
 let scans=0;
 const counted={*[Symbol.iterator](){scans++;yield* rows}};
 a.equal(fast(counted,'Pikahcu',true,true)[0].value,'Pikachu');
 a.equal(scans,1);
 a.equal(fast([{label:'Display name',value:'exact-value'}],'exact-value',true,true),null);
});
