/* Build-time only: preserve classic-script order and inline initialization barriers.
 * Do not use for user resources. Local source files remain independently runnable. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const plain=/^<script src="(v5-[a-z0-9-]+\.js)"><\/script>$/;
function safe(source){
 const head=source.replace(/^\s*(?:(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*(?:\n|$))\s*)*/,'');
 return !/^(?:['"]use strict['"]|#!)/.test(head)&&!/(?:\bcurrentScript\b|\bimport\s*\(|\bdocument\s*\.\s*write\s*\(|\bsourceMappingURL\b)/.test(source);
}
// The hosted startup budget includes the icon, not just scripts. Keep the byte ceiling unchanged.
// A group may include up to 18 small classic scripts; this leaves room for growing reference data.
function bundleHtml(html,read,{maxFiles=18,maxBytes=524288}={}){
 if(!Number.isInteger(maxFiles)||maxFiles<2||maxFiles>24||!Number.isInteger(maxBytes)||maxBytes<1024||maxBytes>1048576)throw Error('Invalid bundle limits');
 const groups=[],files=new Map(),seen=new Set();let pending=[],size=0,out='',cursor=0,original=0;
 function flush(){
  if(!pending.length)return;
  if(pending.length===1){out+=pending[0].tag;groups.push(pending.map(x=>x.name))}
  else{
   const source=pending.map(x=>'\n;/* '+x.name+' */\n'+x.source+'\n;\n').join('');
   // Keep original independent script tags if the combined classic script is invalid.
   try{new vm.Script(source)}catch{out+=pending.map(x=>x.tag).join('\n');for(const x of pending)groups.push([x.name]);pending=[];size=0;return}
   const name='v5-hosted-bundle-'+crypto.createHash('sha256').update(source).digest('hex').slice(0,24)+'.js';
   files.set(name,source);groups.push(pending.map(x=>x.name));out+='<script src="'+name+'"></script>';
  }
  pending=[];size=0;
 }
 for(const m of html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)){
  const gap=html.slice(cursor,m.index),hit=plain.exec(m[0]);cursor=m.index+m[0].length;
  if(gap.trim()){flush();out+=gap}else if(!pending.length)out+=gap;
  if(!hit){flush();out+=m[0];continue}
  const name=hit[1];if(seen.has(name))throw Error('Duplicate startup script '+name);seen.add(name);original++;
  const source=read(name);if(typeof source!=='string')throw Error('Missing startup script '+name);
  const length=Buffer.byteLength(source);
  if(!safe(source)||length>maxBytes){flush();out+=m[0];groups.push([name]);continue}
  if(pending.length>=maxFiles||size+length>maxBytes)flush();
  pending.push({name,source,tag:m[0]});size+=length;
 }
 flush();out+=html.slice(cursor);
 if(groups.flat().length!==original)throw Error('Lost startup scripts');
 return {html:out,files,groups,original,requests:groups.length};
}
function stampRevision(html,value){
 if(typeof value!=='string'||! /^[a-f0-9]{40}$/.test(value))return html;
 if(!/<\/head>/i.test(html)||/name=["']companion-build-revision["']/i.test(html))throw Error('Invalid revision stamp target');
 return html.replace(/<\/head>/i,'<meta name="companion-build-revision" content="'+value+'"></head>');
}
if(require.main===module){
 const dir=path.resolve(process.argv[2]||__dirname),file=path.join(dir,'index.html'),html=fs.readFileSync(file,'utf8'),r=bundleHtml(html,name=>fs.readFileSync(path.join(dir,name),'utf8'));
 if(r.original<100||r.requests>=r.original)throw Error('Unexpected hosted bundle coverage');
 for(const [name,source] of r.files)fs.writeFileSync(path.join(dir,name),source);
 fs.writeFileSync(file,stampRevision(r.html,process.env.RAILWAY_GIT_COMMIT_SHA));
 console.log('HOSTED_BUNDLE_BUILD '+JSON.stringify({originalScripts:r.original,hostedScripts:r.requests,bundles:r.files.size}));
}
module.exports={bundleHtml,safe,stampRevision};
