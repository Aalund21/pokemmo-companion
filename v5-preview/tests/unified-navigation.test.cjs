'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const G=require('../v5-path-graph.js'),R=require('../v5-route-alternatives.js'),F=require('../v5-fly-approach.js'),A=require('../v5-fly-area-adapter.js');
test('unified navigation loader preserves local feature modules',()=>{
 const html=read('index.html'),scripts=[...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
 assert.equal(new Set(scripts).size,scripts.length);
 for(const s of scripts)assert.ok(fs.existsSync(path.join(root,s)),s);
 for(const [before,after] of [['v5-path-graph-ui.js','v5-fly-approach.js'],['v5-fly-approach.js','v5-fly-area-adapter.js'],['v5-fly-area-adapter.js','v5-fly-approach-ui.js'],['v5-canonical-area-records.js','v5-wiki-acquisition.js'],['v5-canonical-area-records.js','v5-reference-finder.js'],['v5-canonical-area-records.js','v5-npc-reference-records.js'],['v5-route-tools.js','v5-npc-reference-records.js'],['v5-npc-reference-records.js','v5-reference-finder.js'],['v5-npc-reference-records.js','v5-area-browser.js'],['v5-wiki-acquisition.js','v5-wiki-acquisition-ui.js'],['v5-wiki-acquisition-ui.js','v5-reference-finder.js'],['v5-starter-dex.js','v5-starter-dex-ui.js'],['v5-starter-dex.js','v5-reference-finder.js'],['v5-events-ui.js','v5-fly-target-links-ui.js'],['v5-party-compare.js','v5-party-loop-ui.js']])assert.ok(scripts.includes(before)&&scripts.includes(after)&&scripts.indexOf(before)<scripts.indexOf(after),before+' before '+after);
 assert.match(read('v5-wiki-acquisition-ui.js'),/data-fly-route-target/);
 assert.match(read('v5-starter-dex-ui.js'),/data-fly-route-target/);
});
test('unified strict area planner cannot bypass advisory story crossings',()=>{
 const routes=new Function(read('v5-route-data.js')+'\nreturn V5Routes')(),g=G.graph(routes,[]),gates=g.edges.filter(e=>e.storyGate);
 assert.ok(gates.length>0,'expected advisory gates in combined snapshot');
 const engine=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F});
 for(const gate of gates){const options=engine.plan({from:gate.from,to:gate.to}).options;
  assert.ok(!options.some(o=>o.status==='available'&&o.steps.some(s=>s.from===gate.from&&s.to===gate.to&&s.direction===gate.direction)),gate.from+' -> '+gate.to);
 }
});
