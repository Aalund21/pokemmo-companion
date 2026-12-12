const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
function setup(id,fields){
 function node(){return {children:[],textContent:'',handlers:{},append(n){this.children.push(n)},replaceChildren(){this.children=[]},addEventListener(k,fn){this.handlers[k]=fn}};}
 const form=node(),result=node(),sources=node(),els=Object.fromEntries(Object.entries(fields).map(([k,value])=>[k,{...node(),value,checked:false}]));
 form.elements={namedItem:k=>els[k]};
 const document={getElementById:k=>k===id?form:k.endsWith('Sources')?sources:result,createElement:node};
 const FormData=function(){this.get=k=>k==='eligible'?(els[k].checked?'on':null):els[k].value};
 return {document,FormData,form,result,sources,els,submit:()=>form.handlers.submit({preventDefault(){}}),edit:name=>form.handlers.input({target:{name}}),text:()=>result.children.map(n=>n.textContent).join(' ')};
}
test('reference scripts load in correct order on all three pages',()=>{
 for(const [page,model,ui] of [['ev-preparation.html','v5-ev-item-reference.js','v5-ev-item-reference-ui.js'],['ev-party.html','v5-ev-item-reference.js','v5-ev-item-reference-ui.js'],['item-drop-review.html','v5-fossil-revival-evidence.js','v5-fossil-revival-ui.js']]){
 const h=read(page);assert.ok(h.indexOf('src="./'+model+'"')>=0);assert.ok(h.indexOf('src="./'+model+'"')<h.indexOf('src="./'+ui+'"'));assert.ok(h.includes(ui));}
});
test('EV reference shows reviewed raw award and clears old review on changes',()=>{
 const q=setup('evItemReference',{baseEV:'10',held:'training-link',reamplifier:'off',participated:'no',eligible:''});
 new Function('document','FormData','globalThis',read('v5-ev-item-reference-ui.js'))(q.document,q.FormData,{V5EVItemReference:require('../v5-ev-item-reference.js')});
 q.els.eligible.checked=true;q.submit();assert.match(q.text(),/20 modeled raw EVs/);assert.match(q.text(),/blocks experience/);
 q.els.reamplifier.value='on';q.edit('reamplifier');assert.equal(q.els.eligible.checked,false);assert.equal(q.text(),'');q.submit();assert.match(q.text(),/separate review/);assert.doesNotMatch(q.text(),/modeled raw EVs/);
 q.els.reamplifier.value='off';q.els.eligible.checked=true;q.els.baseEV.value='';q.submit();assert.match(q.text(),/nonnegative whole/);
});
test('fossil reference shows compatibility without access and withholds unconfirmed station',()=>{
 const q=setup('fossilReference',{fossil:'Dome Fossil',station:'kanto:cinnabar-island'});
 const routes=[{id:'kanto:cinnabar-island',name:'Cinnabar Island',region:'Kanto'}];
 new Function('document','FormData','globalThis','V5Routes',read('v5-fossil-revival-ui.js'))(q.document,q.FormData,{V5FossilRevivalEvidence:require('../v5-fossil-revival-evidence.js')},routes);
 assert.equal(q.els.station.children.length,5);q.submit();assert.match(q.text(),/compatible — check access/);assert.match(q.text(),/remain unverified/);
 q.els.station.value='johto:ruins-of-alph';q.edit('station');assert.equal(q.text(),'');q.submit();assert.match(q.text(),/No local revival station confirmed/);
});
