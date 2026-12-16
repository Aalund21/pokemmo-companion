'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {codes,createClient,readJson}=require('../v5-incremental-map-viewer.js');
const release='a'.repeat(64),regions=Object.values(codes),dir={names:{'1':'Town'},groups:{}},p={region:'BPRE',sectionId:'1',section:{cells:[]},images:{}};
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json'}});
test('validated release, all region directories and section identity',async()=>{
 const calls=[],responses=[json({schema:1,release,regions}),...regions.map(region=>json({schema:1,release,region,payload:dir})),json({schema:1,release,region:'BPRE',sectionId:'1',payload:p})],c=createClient(async (url,opts)=>{calls.push({url,opts});return responses.shift()});
 assert.equal(await c.release(),release);for(const region of regions)assert.deepEqual(await c.directory(region,release),dir);
 assert.deepEqual(await c.section('BPRE','1',release),p);
 assert.ok(calls.every(x=>x.opts.credentials==='same-origin'&&x.opts.redirect==='error'&&x.url.startsWith('/api/incremental-map/v1/')));
});
test('mismatched release, region, section and invalid path rejected',async()=>{
 const queue=[json({schema:1,release:'b'.repeat(64),region:'BPRE',payload:dir}),json({schema:1,release,region:'IPKE',payload:dir}),json({schema:1,release,region:'BPRE',sectionId:'1',payload:{...p,sectionId:'2'}})],c=createClient(async()=>queue.shift());
 await assert.rejects(c.directory('BPRE',release),/mismatch/);await assert.rejects(c.directory('BPRE',release),/mismatch/);await assert.rejects(c.section('BPRE','1',release),/mismatch/);await assert.rejects(c.section('BPRE','../secret',release),/Invalid/);await assert.rejects(c.directory('BPRE','bad'),/Invalid/);
});
test('unprovisioned, stale and over-limit responses are not rendered',async()=>{
 const queue=[json({},503),json({},409),new Response('proxy error',{headers:{'content-type':'text/html'}})],c=createClient(async()=>queue.shift());
 await assert.rejects(c.release(),e=>e.status===503);await assert.rejects(c.section('BPRE','1',release),e=>e.status===409);await assert.rejects(c.release(),/Unexpected/);await assert.rejects(readJson(json({data:'123456'}),4),/too large/);
});
