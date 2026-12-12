'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verifyUI({H,R,T,G,routes,source,indexSource}){
 let count=0;const check=(name,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 const profiles={A:{drafts:{patchReviewV5:{currentVersion:'test-patch'}}},B:{drafts:{patchReviewV5:{currentVersion:'test-patch'}}}},state={current:'A'},V=()=>profiles[state.current],events={},alerts=[],renderers={'Map atlas':()=>'<p>Original atlas</p>'},moduleTabs={Adventure:[]};
 let maps=[{id:'map1',owner:'A',region:'Unova',title:'Desert Resort',floor:'Outside',candidateEvidence:{routeId:'unova:desert-resort'},tileGrid:{cols:2,rows:2,cells:['walk','walk','walk','walk'],start:null,end:null,portals:[],revision:'r1'}}];
 const globals={V5AtlasHealerContext:()=>maps},esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),card=(t,b)=>'<h2>'+t+'</h2>'+b,select=(n,l,opts)=>'<select>'+opts.map(o=>'<option>'+esc(o[1])+'</option>').join('')+'</select>';
 const deps={globalThis:globals,V5FieldHealers:H,V5HealerReview:R,V5TilePath:T,V5PathGraph:G,V5Routes:routes,state,V,renderers,moduleTabs,document:{addEventListener:(k,f)=>(events[k]??=[]).push(f)},esc,card,section:card,select,grid:x=>x,field:(n,l)=>'<input name="'+n+'">',btn:(a,l)=>'<button>'+l+'</button>',L:(u,l)=>l,save:()=>{},rerender:()=>{},alert:x=>alerts.push(x),formData:f=>f.values};
 new Function(...Object.keys(deps),source)(...Object.values(deps));
 const api=globals.V5HealerReviewUI,panel=()=>renderers['Field healer review'](),submit=(values)=>events.submit.forEach(fn=>fn({target:{dataset:{healerReview:'save'},values},preventDefault(){}})),values={healerId:'doctor-jerry',mapId:'map1',col:'1',row:'1',duration:'2',confirmed:true,trainerVictory:true},center={kind:'center',label:'Center'},legacy={kind:'field',label:'Unreviewed field'};
 check('loader and atlas entry point',()=>assert(indexSource.indexOf('src="v5-field-healers.js"')<indexSource.indexOf('src="v5-healer-review.js"')&&indexSource.indexOf('src="v5-healer-review.js"')<indexSource.indexOf('src="v5-healer-review-ui.js"')&&moduleTabs.Adventure.includes('Field healer review')&&renderers['Map atlas']().includes('Original atlas'),'loader'));
 check('unreviewed references never included and legacy field excluded',()=>assert(api.stops('Unova',[center,legacy]).length===1&&api.notice('Unova',[legacy]).includes('legacy manual field entries excluded'),'legacy'));
 check('requires exact confirmation',()=>{submit({...values,trainerVictory:false});assert(alerts.length===1&&!api.stops('Unova',[]).length,'gate')});
 check('review handoff to both planners',()=>{submit(values);const x=api.stops('Unova',[center,legacy]);assert(x.length===2&&x[1].fullPartyPP&&x[1].fullPP&&panel().includes('Eligible for field-healer mode'),'review')});
 check('wrong region not included',()=>assert(!api.stops('Kanto',[]).length,'region'));
 check('patch change revalidation',()=>{V().drafts.patchReviewV5.currentVersion='new-patch';assert(!api.stops('Unova',[]).length,'patch');V().drafts.patchReviewV5.currentVersion='test-patch'});
 check('unloaded map invalidates',()=>{const old=maps;maps=null;assert(!api.stops('Unova',[]).length&&panel().includes('Atlas not loaded'),'unloaded');maps=old});
 check('private profile isolation',()=>{state.current='B';assert(!api.stops('Unova',[]).length,'other');state.current='A';assert(api.stops('Unova',[]).length===1,'original')});
 check('remove invalidates handoff',()=>{events.click.forEach(fn=>fn({target:{closest:()=>({dataset:{healerReviewRemove:'doctor-jerry'}})}}));assert(!api.stops('Unova',[]).length,'removed')});
 return count;
}
test('unified field healer review UI handoff',()=>{const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');verifyUI({H:require('../v5-field-healers.js'),R:require('../v5-healer-review.js'),T:require('../v5-tile-path.js'),G:require('../v5-path-graph.js'),routes:new Function(read('v5-route-data.js')+'\nreturn V5Routes')(),source:read('v5-healer-review-ui.js'),indexSource:read('index.html')})});
