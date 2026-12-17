'use strict';
const a=require('node:assert/strict'),{test}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../v5-dex-detail.js');

test('retired and temporary Pokémon distinguish official TM history from teachable moves',()=>{
 const get=id=>D.selectLearnset(id,null,new Map(),{includeSelectedMethods:true});
 const k=get(647),r=get(384);
 a.deepEqual(k.nonLevelReview.documentedTMs,["Body Slam","Earth Power","Headbutt","Ice Beam","Light Screen","Skull Bash","Stealth Rock","Waterfall","Whirlpool","Zen Headbutt"]);
 a.deepEqual(r.nonLevelReview.documentedTMs,['Whirlwind']);
 for(const ref of [k,r]){
  a.ok(ref.rows.every(m=>m.method==='level'));
  a.equal(ref.selectedMethods,undefined);
  a.ok(ref.sourceURLs.some(u=>u.includes('/196308-')));
 }
 a.match(get(202).nonLevelReview.note,/Tickle.*current acquisition method was not verified/);
 a.match(get(360).nonLevelReview.note,/Tickle.*historical/);
 a.equal(get(360).nonLevelReview.documentedTMs,undefined);
 a.equal(D.selectLearnset(647,[],new Map(),{includeSelectedMethods:true}).nonLevelReview,undefined);
});

test('Learnable Moves displays patch records separately and does not make a TM button',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../v5-starter-dex-ui.js'),'utf8');
 const start=ui.indexOf('function importedLearnset('),end=ui.indexOf('\nfunction encounterRequirements',start);
 const html=vm.runInNewContext(ui.slice(start,end)+'\nimportedLearnset(null,{id:647})',{
  V:()=>({ui:{}}),V5DexDetail:D,v5Data:()=>[],empty:[],learnsetCatalog:()=>new Map(),
  esc:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
  L:(url,label)=>'<a href="'+url+'">'+label+'</a>',speciesTypeColors:{},speciesTypeChips:()=>'',dexPublicEntry:()=>null
 });
 a.match(html,/Documented TM changes/);
 a.match(html,/Waterfall/);
 a.match(html,/does not establish a current way/);
 a.doesNotMatch(html,/data-dex-move-method="MACHINE"|data-dex-move-group="MACHINE"/);
});
