/* Classic browser script bindings differ from CommonJS exports. */
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
test('puzzle evidence and readiness resolve the atlas lexical binding in classic browser scripts',()=>{
 const ctx=vm.createContext({});
 for(const name of ['v5-atlas.js','v5-puzzle-evidence.js','v5-puzzle-walkthrough-ui.js','v5-puzzle-references.js','v5-puzzle-readiness.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ctx,{filename:name});
 assert.equal(ctx.V5Atlas,undefined,'The classic global const is not a global object property');
 ctx.fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'../routes/unova-icirrus-city.json'),'utf8'));
 assert.equal(vm.runInContext('V5PuzzleReadiness.inspect(fixture).observationCount',ctx),9);
 assert.equal(vm.runInContext('V5PuzzleReadiness.overview([fixture]).includes("Icirrus City")',ctx),true);
});
