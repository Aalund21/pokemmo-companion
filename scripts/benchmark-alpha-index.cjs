/* node scripts/benchmark-alpha-index.cjs /path/to/integrated-checkout */
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
if(!process.argv[2])throw Error('Pass the integrated checkout with historical Alpha references');
const from=path.resolve(process.argv[2],'v5-preview');
const I=require('../v5-preview/v5-alpha-reference-index'),R=require(path.join(from,'v5-community-historical-reference.js'));
const routes=JSON.parse(fs.readFileSync(path.join(from,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const old=rs=>({index:R.alphaAreaIndex(rs),links:R.alpha.map(x=>R.resolveAlphaArea(x,rs))});
const improved=rs=>{const {byRecord,...index}=I.build(R.alpha,rs);return {index,links:R.alpha.map(x=>byRecord.get(x))}};
a.deepEqual(old(routes),improved(routes));
let oldReads=0,newReads=0;
const measured=(legacy)=>routes.map(({id,...rest})=>({...rest,get id(){if(legacy)oldReads++;else newReads++;return id}}));
a.deepEqual(old(measured(true)),improved(measured(false)));
const samples=[[],[]];for(let i=0;i<8;i++){old(routes);improved(routes)}
for(let i=0;i<25;i++)for(const j of i%2?[1,0]:[0,1]){const start=performance.now();[old,improved][j](routes);samples[j].push(performance.now()-start)}
const median=xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)],q=improved(routes).index;
console.log({routes:routes.length,rows:R.alpha.length,matched:q.matched,unresolved:q.unresolved.length,oldReads,newReads,oldMedianMs:median(samples[0]),newMedianMs:median(samples[1])});
