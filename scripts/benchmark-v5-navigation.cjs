#!/usr/bin/env node
// Run outside CI: node scripts/benchmark-v5-navigation.cjs [checkout-root]
const path = require("node:path");
const { performance } = require("node:perf_hooks");
const assert = require("node:assert/strict");
const root = path.resolve(process.argv[2] ?? path.join(__dirname, ".."));
const load = file => require(path.join(root, "v5-preview", file));
const C = load("v5-challenge.js"), R = load("v5-route-tools.js"), T = load("v5-tile-path.js");
const now = Date.UTC(2026, 11, 4), mapId = "synthetic-benchmark";
const run = C.newRun({id:"bench",name:"Synthetic benchmark",at:now-1,mode:"completion"}, now);

function fixture(cols, rows, count, dense) {
  const route = {id:"johto:synthetic-benchmark",name:"Synthetic Benchmark",region:"Johto",
    trainers:[],items:Array.from({length:count},(_,i)=>({id:String(i),name:"Item "+i,requires:[]}))};
  const key = i => JSON.stringify([route.id,"items",String(i)]);
  const g = {...T.create(cols, rows),revision:"synthetic-v1"};
  g.cells.fill("walk");
  // Sparse: two traversable regions separated by a solid horizontal wall.
  // Dense: all candidates reachable, far candidates ordered before the nearest.
  const wall = Math.floor(rows/2);
  if (!dense) g.cells.fill("blocked", cols*wall, cols*(wall+1));
  assert.ok(count-1 <= cols*(rows-wall-1));
  const markers = route.items.map((_,i)=>{
    const col = i === count-1 ? 1 : cols-1-i%cols;
    const row = i === count-1 ? 0 : rows-1-Math.floor(i/cols);
    return {kind:"Item",x:(col+.5)/cols,y:(row+.5)/rows,routeCheckpoint:key(i)};
  });
  const map = {id:mapId,region:route.region,title:route.name,tileGrid:g,markers};
  const start = R.manualNavigationPoint(map,{col:0,row:0},T,now);
  function execute() {
    let batches = [], expanded = 0, prepared = 0;
    const engine = {...T,multiFindBatch(...args){
      const q = T.multiFindBatch(...args);
      batches.push(args[3].length);
      expanded += q.searchStats.expandedTiles;
      prepared += q.searchStats.gridPreparations;
      return q;
    }};
    const before = performance.now();
    const out = C.nextAreaPath(run,route,{}, {}, {},[map],[],start,null,[],R,engine,{},now);
    const ms = performance.now()-before;
    assert.equal(out.objectives.selected.length,count);
    assert.equal(out.missingMarkers.length,0);
    const diagnostics = {selected:out.target?.id ?? null,batches,unreachable:out.unreachable.length,expanded,prepared};
    return {ms,diagnostics};
  }
  const expected = {selected:key(count-1),unreachable:dense?0:count-1};
  return {execute,expected};
}
function round(x){return Number(x.toFixed(2))}
const result = {node:process.version,platform:process.platform,arch:process.arch,cases:[]};
for (const [cols,rows,count,dense] of [
  [30,20,40,false],[100,100,205,false],[200,100,500,false],[200,100,500,true]
]) {
  const {execute,expected} = fixture(cols,rows,count,dense);
  execute();execute();
  const measured = Array.from({length:7},execute);
  const diagnostics = measured[0].diagnostics;
  for (const m of measured) assert.deepEqual(m.diagnostics,diagnostics);
  const sorted = measured.map(m=>m.ms).sort((a,b)=>a-b);
  result.cases.push({tiles:cols*rows,targets:count,shape:dense?"dense":"separated",
    correct:diagnostics.selected===expected.selected && diagnostics.unreachable===expected.unreachable,
    medianMs:round(sorted[3]),maxMs:round(sorted.at(-1)),...diagnostics});
}
process.stdout.write(JSON.stringify(result,null,2)+"\n");
