'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verify({routes,G,R,F,A,T,M,uiSource,indexSource}){
 let count=0;const check=(m,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)};
 const profiles=[{drafts:{},checks:{}},{drafts:{},checks:{}}],regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];let active=0,events={},alerts=[],nav=[];
 const V=()=>profiles[active],document={addEventListener:(k,f)=>(events[k]??=[]).push(f)},moduleTabs={Adventure:[]},renderers={'Walking & Fly':()=>'<p>Existing walking panel</p>'};
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),select=(n,l,opts)=>'<select name="'+n+'">'+opts.map(o=>'<option>'+esc(Array.isArray(o)?o[1]:o)+'</option>').join('')+'</select>',field=(n,l)=>'<input name="'+n+'">',grid=x=>x,card=(t,b)=>'<h2>'+t+'</h2>'+b,section=card,btn=(a,l)=>'<button>'+l+'</button>';
 const deps={V5FlyTargets:T,V5Routes:routes,V5PathGraph:G,V5RouteAlternatives:R,V5FlyApproach:F,V5FlyAreaAdapter:A,V5MultiStop:M,V5TilePath:{regionalAccess:r=>({status:r}),fieldAbilities:['Fly','Surf']},V5HMReference:{entries:[]},V,p:V,document,moduleTabs,renderers,esc,select,field,grid,card,section,btn,regions,save:()=>{},rerender:()=>{},go:(m,t)=>nav.push([m,t]),alert:x=>alerts.push(x),confirm:()=>true,formData:f=>f.values};
 new Function(...Object.keys(deps),uiSource)(...Object.values(deps));
 const submit=(k,values)=>{for(const fn of events.submit)fn({target:{dataset:{multiStop:k},values},preventDefault(){}})},click=dataset=>{for(const fn of events.click)fn({target:{closest:()=>({dataset})}})},panel=()=>renderers['Multi-stop trips'](),key=(r,a)=>G.key(r,a);
 check('loader order',()=>assert(indexSource.indexOf('src="v5-multi-stop.js"')>indexSource.indexOf('src="v5-fly-target-links-ui.js"')&&indexSource.indexOf('src="v5-multi-stop-ui.js"')>indexSource.indexOf('src="v5-multi-stop.js"'),'loader'));
 check('registered tab',()=>assert(moduleTabs.Adventure.includes('Multi-stop trips')&&panel().includes('Trip builder'),'tab'));
 check('exact handoff',()=>{V().drafts.flyApproachV5={region:'Unova',from:key('Unova','Route 8'),to:key('Unova','Tubeline Bridge')};assert(renderers['Walking & Fly']().includes('Add Tubeline Bridge to multi-stop trip'),'button');click({multiTarget:key('Unova','Tubeline Bridge')});assert(V().drafts.multiStopV5.region==='Unova'&&nav.at(-1)[1]==='Multi-stop trips','handoff')});
 check('add two activities in same area',()=>{submit('add',{area:key('Unova','Route 8'),label:'Collect item'});submit('add',{area:key('Unova','Route 8'),label:'Hunt Pokémon'});assert(V().drafts.multiStopV5.stops.length===3,'activities')});
 check('plan preserves unknown and starting area',()=>{submit('plan',{origin:key('Unova','Route 8')});const html=panel();assert(html.includes('1 confirmed stop areas · 1 not included')&&html.includes('Collect item')&&html.includes('Hunt Pokémon')&&html.includes('Not included in confirmed trip'),'plan')});
 check('cross region handoff cannot erase trip',()=>{click({multiTarget:key('Kanto','Route 1')});assert(alerts.length===1&&V().drafts.multiStopV5.stops.length===3,'protect')});
 check('profile scope',()=>{active=1;assert(!panel().includes('Collect item'),'second');active=0;assert(panel().includes('Collect item'),'first')});
 check('remove invalidates plan',()=>{click({multiRemove:'0'});assert(V().drafts.multiStopV5.stops.length===2&&!V().drafts.multiStopV5.planned,'remove')});
 return count;
}
test('multi-stop UI contracts',()=>{const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');verify({routes:new Function(read('v5-route-data.js')+'\nreturn V5Routes')(),G:require('../v5-path-graph.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),A:require('../v5-fly-area-adapter.js'),T:require('../v5-fly-target-links.js'),M:require('../v5-multi-stop.js'),uiSource:read('v5-multi-stop-ui.js'),indexSource:read('index.html')})});
