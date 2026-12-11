const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
test('item acquisition labels safely distinguish unknown, none, and alternative field access',()=>{
 assert.equal(A.acquisitionRequirementText({requires:null}),'Requirements unknown');
 assert.equal(A.acquisitionRequirementText({}),'Requirements unknown');
 assert.equal(A.acquisitionRequirementText({requires:[],requirementsUnknown:true}),'Requirements unknown');
 assert.equal(A.acquisitionRequirementText({requires:[],identityUnknown:true}),'Requirements unknown');
 assert.equal(A.acquisitionRequirementText({requires:[]}),'No field requirements listed');
 assert.equal(A.acquisitionRequirementText({requires:['Surf']}),'Listed field access: Surf');
 assert.equal(A.acquisitionRequirementText({requires:['Surf'],alternativeRequires:[['Dive'],['Waterfall']]}),'Listed field access: Surf + Dive OR Surf + Waterfall');
 const ui=fs.readFileSync(require.resolve('../v5-reference-ui.js'),'utf8');assert.match(ui,/V5RouteTools\.acquisitionRequirementText\(y\)/);assert.doesNotMatch(ui,/y\.requires\.join/);
});
