/* Static, local-first beta host. No profile data, upload API, or game access. */
'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;
const asset=/^\/(?:index\.html|v5-[a-z0-9-]+\.js|icon-(?:192|512)\.png)$/;
// Explicit reviewed beta tools; never allow arbitrary HTML, exports, or nested paths.
const toolPages=new Set(["/build-alternatives.html","/build-planning.html","/drop-route-planner.html","/ev-optimizer.html","/ev-party.html","/ev-preparation.html","/farm-roles.html","/farm-sustain.html","/item-drop-review.html","/resource-readiness.html","/rock-evidence.html"]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const digest=x=>crypto.createHash('sha256').update(x).digest();
function acceptsGzip(header){
 const values=String(header||'').toLowerCase().split(',').map(v=>v.trim().split(';').map(p=>p.trim()));
 const quality=parts=>{const q=parts.slice(1).find(x=>x.startsWith('q='));if(q===undefined)return 1;const n=Number(q.slice(2));return Number.isFinite(n)&&n>=0&&n<=1?n:0};
 const exact=values.filter(v=>v[0]==='gzip');return (exact.length?exact:values.filter(v=>v[0]==='*')).some(v=>quality(v)>0);
}
function createServer({password='',username='beta',precompressed=false}={}){
 if(password&&(typeof password!=='string'||password.length<20||password.length>256||/[\r\n]/.test(password)||typeof username!=='string'||!username||username.includes(':')))throw Error('Beta password must be 20–256 characters; valid username required');
 const expected=password?digest('Basic '+Buffer.from(username+':'+password).toString('base64')):null;
 return http.createServer(async(req,res)=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 const send=(code,body='',extra={})=>{res.writeHead(code,{...headers,'Content-Type':'text/plain; charset=utf-8',...extra});res.end(req.method==='HEAD'?undefined:body)};
 try{
 if(!['GET','HEAD'].includes(req.method))return send(405,'Method not allowed',{'Allow':'GET, HEAD'});
 // Only literal allowlisted paths: no decoding, normalization or traversal.
 const p=String(req.url||'').split('?')[0];
 if(p==='/healthz')return send(200,'ok');
 if(expected&&!crypto.timingSafeEqual(digest(String(req.headers.authorization||'')),expected))return send(401,'Beta access required',{'WWW-Authenticate':'Basic realm="PokeMMO Companion beta", charset="UTF-8"'});
 const filename=p==='/'?'/index.html':p;
 if(!asset.test(filename)&&!toolPages.has(filename))return send(404,'Not found');
 const ext=path.extname(filename),file=path.join(root,filename.slice(1)),textAsset=ext==='.html'||ext==='.js';let data,encoding;
 if(precompressed&&textAsset&&acceptsGzip(req.headers['accept-encoding'])){try{data=await fs.readFile(file+'.gz');encoding='gzip'}catch(e){if(e.code!=='ENOENT')throw e}}
 if(!data){try{data=await fs.readFile(file)}catch(e){if(e.code==='ENOENT')return send(404,'Not found');throw e}}
 res.writeHead(200,{...headers,...(precompressed&&textAsset?{'Vary':'Accept-Encoding'}:{}),...(encoding?{'Content-Encoding':encoding}:{}),'Content-Type':mime[ext],'Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);
 }catch{if(!res.headersSent)send(500,'Server error');else res.destroy()}
 });
}
if(require.main===module){const port=Number(process.env.PORT||8765),host=process.env.HOST||'127.0.0.1',password=process.env.BETA_PASSWORD||'';if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');if(host!=='127.0.0.1'&&host!=='::1'&&!password)throw Error('Set BETA_PASSWORD before binding a non-loopback address');createServer({password,username:process.env.BETA_USERNAME||'beta',precompressed:process.env.BETA_PRECOMPRESSED==='1'}).listen(port,host,()=>console.log('Local-first beta listening on '+host+':'+port))}
module.exports={createServer,acceptsGzip};
