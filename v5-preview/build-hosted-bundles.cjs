/* Build-time only: preserve classic-script order and inline initialization barriers.
 * Do not use for user resources. Local source files remain independently runnable. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const plain=/^<script src="(v5-[a-z0-9-]+\.js)"><\/script>$/;
// Only exact, reviewed strict factories qualify: each has a strict directive, one
// lexical function-expression declaration, and a guarded CommonJS export. No
// factory is invoked at script load. A changed file stays independent until
// reviewed again; the hosted build never relies on an AST package or guesses.
const strictFactoryDigests=Object.freeze({
 'v5-atlas-route-view.js':'eb8adedab8e264a56c8bd5c86bd181441d7c059d3af535ba617b3abf5362ca5b',
 'v5-atlas-marker-view.js':'d47759a32bbd4e1be9de2dae66ab331e6d0a0c0dc7e811b86520c28888d7f471',
 'v5-atlas-encounter-view.js':'e18da61cbd15386ef0458b6f67e71f702a087298e35c9dcd99f850d11a9ff7c7',
 'v5-atlas-terrain-view.js':'4c54ffdfb3b0bc149e1c6beb32dd64260d69c92b9ead65fb87ecebabd10e33e2',
 'v5-atlas-calibration-view.js':'ee09a4626f36b43f28eea52048a328877adeaeb317470fc0990914280db0417f',
 'v5-atlas-reconstruction-view.js':'a5cd10780e07946a8092ccb3d78ad52b7ad28098f18bf0483876649e34199293',
 'v5-atlas-local-storage.js':'18aad830b104dedd5ab46b298f78ce98531b8d94e385fbe23f441722ae460e67',
 'v5-atlas-transfer.js':'1f0b2ec6ef0ab4795b236ffacea2524ee2a11eddb858866a05346a49d94f5ce5',
 'v5-atlas-farm-access-actions.js':'d025d9d97dfd39f808d2f2233fe7bf65a42bf9d5709d34e64280c7009b8d6b4a',
 'v5-atlas-play-actions.js':'632992e97c105c50ed977423db39e64f5ddc1cefbb06d89948d77e4d28d2175f',
 'v5-atlas-review-actions.js':'1f54ee93173db43a51d1768784846d7cd472c97e8eace63d3875d6c7753c7082',
 'v5-atlas-navigation-actions.js':'ec6e7c865fb471c646c9ec23a25e126deadb5382eff7fe6e8156ce47d05befbe',
 'v5-atlas-terrain-actions.js':'d1d8b79f71183df51b917e6e0206c7a54768964afc4e402038767963518850f6',
 'v5-atlas-private-review-actions.js':'5db723d251ac2688552977e4cf042beb114fa3bf3b5263ed8014a39498d287db',
 'v5-atlas-expansion-actions.js':'ff83fb4e47ad715e8fbd4bad99806080d6b257e255a08713ba1207ad8fb798c1',
 'v5-atlas-import-preparation.js':'ca2d312b1d9a6c04cb5eb50d0d3548fa144b0ff319f809f4126d7a64cc1c9f61',
 'v5-atlas-section-actions.js':'df76e18cbaff81e4eb4d8e202d9da33b051c0439c53947c926318cdf4418937c',
 'v5-atlas-evidence-actions.js':'b4d0f2b87a6241158db75bfd501fe018a02d88faaf8870301b3c37b484b4265f',
 'v5-atlas-click-actions.js':'95d921901255488fba1d474b482a1d3cce7150819af99117511f989f0ca3cb58',
 'v5-atlas-mobile-actions.js':'778b90ac9ea22f0693f406d743584c720b01f35d4cd2d330d132055dcc5c3773',
 'v5-atlas-reference-actions.js':'31687c2f18ace0eb8365e768abc972d21192e47e334f69ac1c7e92d215e158fc',
 'v5-atlas-marker-actions.js':'d2da248b1b6b7c6c4e3d690eefb162c78a7002389b7850ac33d0d8cf166bf79c',
 'v5-atlas-review-buttons.js':'e750c5b9a0400d58d02f2ba014bec8a48e99e4f3f0dee9bd401ab1eb2551bb30',
 'v5-atlas-video-review.js':'49ea16c55f5bd20a1f068fa1714fd6df2fa70a804bb67ed298aa34aa6da82584',
 'v5-atlas-mapping-review-buttons.js':'87d77dbd43f9773f8257eda6b272c01d7c4893afff352bae47694e7ab360f659',
 'v5-atlas-ground-calibration-forms.js':'fb0962f15b8bf5323415d20bd97d182a2666c62dcf02780dc32418ad41e6686b',
 'v5-atlas-ground-evidence-forms.js':'c6f2045d92c9efaa4ee195545c639805588de9af5a291a952202e161ab9834a3',
 'v5-atlas-ground-workspace.js':'5db5ec77922225f788a98b5f5c391f20bc3917fdb46d3fb17c8c42ea907677ce',
 'v5-atlas-backup-actions.js':'3d6f8210d6fe06262f909f86b6546f314dc26a5ed8739a49f26e4d7802e109f0',
 'v5-atlas-image-actions.js':'bfce96b2306cfccf9812106df10011e14d226e46ac21cb714c5c7b0819452b32',
});
function safe(source){
 const head=source.replace(/^\s*(?:(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*(?:\n|$))\s*)*/,'');
 return !/^(?:['"]use strict['"]|#!)/.test(head)&&!/(?:\bcurrentScript\b|\bimport\s*\(|\bdocument\s*\.\s*write\s*\(|\bsourceMappingURL\b)/.test(source);
}
function bundleKind(name,source){
 if(safe(source))return 'classic';
 const expected=Object.hasOwn(strictFactoryDigests,name)&&strictFactoryDigests[name];
 return expected&&crypto.createHash('sha256').update(source).digest('hex')===expected?'strict-factory':null;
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
   const source=(pending[0].kind==='strict-factory'?"'use strict';\n":'')+pending.map(x=>'\n;/* '+x.name+' */\n'+x.source+'\n;\n').join('');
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
  const length=Buffer.byteLength(source),kind=bundleKind(name,source);
  if(!kind||length>maxBytes){flush();out+=m[0];groups.push([name]);continue}
  if(pending.length&&(pending[0].kind!==kind||pending.length>=maxFiles||size+length>maxBytes))flush();
  pending.push({name,source,tag:m[0],kind});size+=length;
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
