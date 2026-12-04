/* Synthetic localhost HTTP load benchmark, no external service, game data or real credentials. Linux cgroup v2 Docker runner required. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{performance}=require('node:perf_hooks');
const container=process.env.BETA_BENCH_CONTAINER||'companion-beta-bench',port=Number(process.env.BETA_BENCH_PORT||18766),password=process.env.BETA_BENCH_PASSWORD||'synthetic-benchmark-only-password',auth='Basic '+Buffer.from('beta:'+password).toString('base64');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),round=n=>Math.round(n*1000)/1000,mb=n=>round(n/1e6);
function request(url,agent,encoding='gzip',collect=false,tag=null){
 if(!/^\/(?:index\.html|v5-[a-z0-9-]+\.js|icon-(?:192|512)\.png)?$/.test(url))throw Error('Unexpected static asset '+url);
 return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port,path:url,agent,headers:{Authorization:auth,'Accept-Encoding':encoding,...(tag?{'If-None-Match':tag}:{})}},res=>{let bytes=0,chunks=[];res.on('data',b=>{bytes+=b.length;if(collect)chunks.push(b)});res.on('end',()=>{if(res.statusCode!==200&&!(tag&&res.statusCode===304))return reject(Error('HTTP '+res.statusCode+' '+url));resolve({bytes,body:collect?Buffer.concat(chunks).toString('utf8'):null,encoding:res.headers['content-encoding']||'identity',status:res.statusCode,tag:res.headers.etag||null})});res.on('error',reject)});req.setTimeout(20000,()=>req.destroy(Error('Request timeout '+url)));req.on('error',reject)});
}
function metricReader(){
 const pid=Number(execFileSync('docker',['inspect','--format','{{.State.Pid}}',container],{encoding:'utf8'}).trim());assert.ok(pid>0);
 const rel=fs.readFileSync('/proc/'+pid+'/cgroup','utf8').split('\n').find(x=>x.startsWith('0::'))?.slice(3);assert.ok(rel,'cgroup v2 required');
 const root=path.join('/sys/fs/cgroup',rel),read=f=>fs.readFileSync(path.join(root,f),'utf8'),fields=s=>Object.fromEntries(s.trim().split('\n').map(l=>l.trim().split(/\s+/)));
 return ()=>{const memory=Number(read('memory.current')),cpu=Number(fields(read('cpu.stat')).usage_usec),cache=Number(fields(read('memory.stat')).inactive_file||0),rss=Number(fs.readFileSync('/proc/'+pid+'/status','utf8').match(/^VmRSS:\s+(\d+) kB/m)?.[1])*1024;assert.ok([memory,cpu,cache,rss].every(Number.isFinite));return {cpu,memory,working:Math.max(0,memory-cache),rss}};
}
async function session(assets,encoding='gzip'){
 const start=performance.now(),agent=new http.Agent({keepAlive:true,maxSockets:6});try{
  const home=await request('/',agent,encoding);let next=0,bytes=home.bytes;
  await Promise.all(Array.from({length:6},async()=>{while(next<assets.length){const i=next++,response=await request(assets[i],agent,encoding);bytes+=response.bytes}}));
  return {bytes,ms:performance.now()-start};
 }finally{agent.destroy()}
}
async function measure(read,label,fn){
 const start=read(),t=performance.now();let peak={...start},samples=0;
 const sample=()=>{const x=read();samples++;for(const k of ['memory','working','rss'])peak[k]=Math.max(peak[k],x[k]);return x};
 const timer=setInterval(sample,100);let result,end;try{result=await fn();end=sample()}finally{clearInterval(timer)}
 const seconds=(performance.now()-t)/1000,cpuSeconds=(end.cpu-start.cpu)/1e6;
 return {label,seconds:round(seconds),cpuSeconds:round(cpuSeconds),avgVcpu:round(cpuSeconds/seconds),startMemoryMB:mb(start.memory),peakMemoryMB:mb(peak.memory),peakWorkingSetMB:mb(peak.working),peakNodeRSSMB:mb(peak.rss),endMemoryMB:mb(end.memory),samples,result};
}
(async()=>{
 const read=metricReader(),agent=new http.Agent({keepAlive:true,maxSockets:6});let html;
 try{html=(await request('/',agent,'identity',true)).body}finally{agent.destroy()}
 const assets=[...new Set([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi),...html.matchAll(/<link\b[^>]*\bhref="(icon-(?:192|512)\.png)"/gi)].map(x=>'/'+x[1].replace(/^\.\//,'')))];assert.ok(assets.length>=5&&assets.length<70,'Expected reduced hosted startup script count');
 console.log('HOSTING_BENCHMARK_SCOPE '+JSON.stringify({assets:assets.length+1,include:'main HTML and unique startup scripts/icon',exclude:'browser execution, game data, TLS, HTTP headers, proxy, health probes',cpuLimit:1,memoryLimitMB:536.870912}));
 // Warm one complete visit to compare identity and gzip transfer sizes, then measure steady idle.
 const plain=await session(assets,'identity'),compressed=await session(assets),brotli=await session(assets,'br, gzip');console.log('HOSTING_BENCHMARK_TRANSFER '+JSON.stringify({identityBytes:plain.bytes,gzipBytes:compressed.bytes,brotliBytes:brotli.bytes,savingsPct:round(100*(1-compressed.bytes/plain.bytes)),brotliSavingsPct:round(100*(1-brotli.bytes/plain.bytes))}));
 // Simulate a repeat browser visit with private cached JS and icons; HTML must be fresh.
 const repeatAgent=new http.Agent({keepAlive:true,maxSockets:6});
 try{const tags=new Map();for(const url of assets){const first=await request(url,repeatAgent,'br, gzip');assert.ok(first.tag,'missing validator '+url);tags.set(url,first.tag)}
 const main=await request('/',repeatAgent,'br, gzip'),repeat=await Promise.all(assets.map(url=>request(url,repeatAgent,'br, gzip',false,tags.get(url))));
 assert.ok(repeat.every(x=>x.status===304&&x.bytes===0),'Unexpected repeat body');
 console.log('HOSTING_BENCHMARK_REPEAT '+JSON.stringify({firstVisitBodyBytes:brotli.bytes,repeatVisitBodyBytes:main.bytes,revalidated:repeat.length,bodySavingsPct:round(100*(1-main.bytes/brotli.bytes))}));
 }finally{repeatAgent.destroy()}
 const idle=await measure(read,'idle-after-warmup',()=>sleep(10000));delete idle.result;console.log('HOSTING_BENCHMARK_IDLE '+JSON.stringify(idle));
 for(const count of [1,3,20,50,100]){
  const phase=await measure(read,'concurrent-startup-'+count,()=>Promise.all(Array.from({length:count},()=>session(assets,'br, gzip'))));
  const rows=phase.result,ms=rows.map(x=>x.ms).sort((a,b)=>a-b);delete phase.result;
  assert.ok(rows.every(x=>x.bytes===brotli.bytes),'Unexpected response sizes');
  console.log('HOSTING_BENCHMARK_LOAD '+JSON.stringify({...phase,sessions:count,requests:count*(assets.length+1),totalBodyBytes:rows.reduce((a,b)=>a+b.bytes,0),cpuSecondsPerSession:round(phase.cpuSeconds/count),medianMs:Math.round(ms[Math.ceil(ms.length*.5)-1]),p95Ms:Math.round(ms[Math.ceil(ms.length*.95)-1]),errors:0}));
  await sleep(1000);
 }
 console.log('HOSTING_BENCHMARK_COMPLETE');
})().catch(e=>{console.error(e);process.exitCode=1});
