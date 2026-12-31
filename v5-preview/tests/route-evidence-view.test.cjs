const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Atlas=require('../v5-atlas.js'),R=require('../v5-route-tools.js'),factory=require('../v5-atlas-reference-view.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const routes=R.validate(JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const details=(title,body,id)=>'<details id="'+esc(id)+'"><summary>'+esc(title)+'</summary>'+body+'</details>';
function fixture(){
 let current={};const deps={esc,details,getAtlas:()=>Atlas,prefs:()=>current,grid:s=>'<div>'+s+'</div>',select:(name,label,opts,selected)=>'<select name="'+esc(name)+'" aria-label="'+esc(label)+'">'+opts.map(([id,text])=>'<option value="'+esc(id)+'" '+(id===selected?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select>',rosterCards:team=>'<span>'+esc(JSON.stringify(team))+'</span>',money:String};
 return {deps,setPrefs:x=>current=x};
}
test('route evidence view renders all canonical areas in Node and browser with identical output',()=>{
 const {deps}=fixture(),n=factory.routeEvidence(deps),b=vm.runInNewContext(read('v5-atlas-reference-view.js')+'\nV5AtlasReferenceView.routeEvidence;',{URL})(deps);
 let visuals=0,gameplay=0;
 for(const r of routes){const before=JSON.stringify(r);for(const k of ['landmarkQueue','gameplayEvidence','floorEvidenceOverview','visualEvidence'])assert.equal(b[k](r),n[k](r),r.id+' '+k);
  if(r.visualMapEvidence?.panelDetails?.length){visuals++;assert.match(n.visualEvidence(r),/not game tiles/);assert.doesNotMatch(n.visualEvidence(r),/<img|data:image|<iframe/)}
  if(r.gameplayEvidence){gameplay++;assert.match(n.gameplayEvidence(r),/Reviewed gameplay evidence/)}
  assert.equal(JSON.stringify(r),before);
 }
 assert.equal(visuals,50);assert.equal(gameplay,5);
});
test('route evidence uses current preferences and reports reference-only frame and movement data',()=>{
 const {deps,setPrefs}=fixture(),v=factory.routeEvidence(deps),r=routes.find(r=>r.id==='unova:dragonspiral-tower'),nodes=Atlas.gameplaySections(r).nodes;
 const before=v.gameplayEvidence(r);assert.match(before,/Directional recording references only/);assert.match(before,/not exact walking instructions/i);
 const prefs={gameplaySections:{[r.id]:{from:nodes[2],to:nodes[5],strict:true,available:['Surf'],includePostBattle:true}}};
 setPrefs(prefs);const state=JSON.stringify(prefs),after=v.gameplayEvidence(r);
 assert.notEqual(before,after);assert.match(after,/name="strict" checked/);assert.match(after,/name="post" checked/);assert.equal(JSON.stringify(prefs),state);
 assert.match(v.floorEvidenceOverview(r),/Evidence inventory, not a completed area map/);
 assert.equal(v.gameplayEvidence({}), '');assert.equal(v.visualEvidence({}), '');
 const hostile={visualMapEvidence:{status:'<script>',file:'Private source',page:1,panels:['<name>'],panelDetails:[{label:'<label>',width:40,height:30,observation:'<unsafe>',pdfPage:1,imageObject:1,landmarks:[]}]}};
 assert.match(v.visualEvidence(hostile),/&lt;unsafe>/);assert.doesNotMatch(v.visualEvidence(hostile),/<script>|<unsafe>/);
 for(const invalid of [NaN,Infinity,-1,'12',Number.MAX_SAFE_INTEGER])assert.equal(v.evidenceTime(invalid),'Unknown time');
 assert.equal(v.evidenceTime(62.4),'1:02.4');
});
test('route evidence reuses existing startup asset and controller-owned handlers',()=>{
 const html=read('index.html'),ui=read('v5-route-library-ui.js'),view=read('v5-atlas-reference-view.js');
 assert.equal((html.match(/src="v5-atlas-reference-view.js"/g)||[]).length,1);
 assert.ok(html.indexOf('src="v5-atlas-reference-view.js"')<html.indexOf('src="v5-route-library-ui.js"'));
 assert.match(ui,/V5AtlasReferenceView\.routeEvidence\(/);
 for(const name of ['panelEvidence','gameplaySectionPanel','sourceFrameDiagram','floorEvidenceOverview','visualEvidence','gameplayEvidence','landmarkQueue','evidenceTime']){
  assert.doesNotMatch(ui,new RegExp('function '+name+'\\('));assert.match(view,new RegExp('function '+name+'\\('));
 }
 for(const handler of ['data-library-landmarks','data-gameplay-review-export','dataset.gameplaySections']){
  assert.ok(ui.includes(handler),handler);
 }
});

test('map reference layer view is shared and reads each current profile only for displayed records',()=>{
 const M=require('../v5-built-in-area-maps.js'),C=require('../v5-challenge.js'),Area=require('../v5-area-map.js');
 const r=routes.find(r=>r.id==='unova:relic-castle'),opts={referenceLayer:'both',listedFloor:'floor:b1f'};
 const selected=r.trainers.concat(r.items).filter(x=>x.floor?.trim().toLowerCase()==='b1f');
 assert(selected.length>0&&selected.length<r.trainers.length+r.items.length);
 let checks={},records=[],evaluated=[];
 const deps={card:(t,b)=>'<section>'+esc(t)+b+'</section>',esc,checks:()=>checks,getClassifications:()=>records,activeRoom:(r,choice)=>M.activeRoom(r.id,choice,Atlas,r),referenceStatus:(r,k,x,cs,rs)=>{evaluated.push(x);return Area.referenceStatus(r,k,x,cs,R,C,rs)},alphaRows:()=>[]};
 const n=factory.mapReferenceLayers(deps),b=vm.runInNewContext(read('v5-atlas-reference-view.js')+'\nV5AtlasReferenceView.mapReferenceLayers;',{URL})(deps);
 const before=JSON.stringify({r,opts,checks,records}),html=n.mapReferenceLayers(r,opts);assert.equal(evaluated.length,selected.length);assert(evaluated.every(x=>x.floor.trim().toLowerCase()==='b1f'));
 assert.equal(b.mapReferenceLayers(r,opts),html);assert.equal(JSON.stringify({r,opts,checks,records}),before);
 const entry=selected.find(x=>!x.choiceGroup&&!x.reportedUnavailable&&!x.repeat);assert(entry);
 const kind=r.items.includes(entry)?'items':'trainers',key=JSON.stringify([r.id,kind,entry.id]);checks={[key]:true};records=[{key,status:'optional',confirmed:true,evidence:'Test fixture'}];
 const completed=n.mapReferenceLayers(r,opts);assert.notEqual(completed,html);assert.match(completed,/Marked complete/);
 assert.match(n.mapReferenceLayers(r,{...opts,referenceScope:'complete'}),/Marked complete/);
 checks={};records=[];assert.equal(n.mapReferenceLayers(r,opts),html);
 evaluated=[];n.mapReferenceLayers(r,{referenceLayer:'none'});n.mapReferenceLayers(r,{referenceLayer:'alpha'});assert.equal(evaluated.length,0);
 const ui=read('v5-route-library-ui.js');assert.match(ui,/V5AtlasReferenceView\.mapReferenceLayers\(/);assert.doesNotMatch(ui,/function mapReferenceLayers\(/);
 assert.match(ui,/data-map-reference-key/);assert.match(ui,/data-map-reference-listed-floor/);
});
