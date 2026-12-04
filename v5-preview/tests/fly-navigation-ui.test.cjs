'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verify({routes,G,R,F,A,uiSource,indexSource}){
 const assert=(x,m)=>{if(!x)throw Error(m)};let count=0;const check=(m,fn)=>{fn();count++};
 const regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'],profiles=[{drafts:{},ui:{},checks:{}},{drafts:{},ui:{},checks:{}}];let active=0,nav=[],alerts=[],events={};
 const globalThis={},document={addEventListener:(k,fn)=>(events[k]??=[]).push(fn)},moduleTabs={Adventure:[]},renderers={'Route library':()=>'<p>Existing library</p>','Map connections':()=>'<p>Existing connections</p>'};
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const select=(n,l,opts,val)=>'<select name="'+n+'">'+opts.map(o=>{let [k,t]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(k)+'" '+(k===val?'selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select>';
 const V=()=>profiles[active],p=V,grid=s=>s,card=(t,b)=>'<h2>'+t+'</h2>'+b,section=(t,b)=>'<h1>'+t+'</h1>'+b,btn=(a,l)=>'<button>'+l+'</button>',save=()=>{},go=(m,t)=>nav.push([m,t]),rerender=()=>{},alert=x=>alerts.push(x),formData=f=>f.values,V5TilePath={regionalAccess:records=>({status:records}),fieldAbilities:['Fly','Rock Smash']},V5HMReference={entries:[]};
 const globals={globalThis,document,moduleTabs,renderers,V5FlyAreaAdapter:A,V5PathGraph:G,V5RouteAlternatives:R,V5FlyApproach:F,V5Routes:routes,V5TilePath,V5HMReference,V,p,regions,esc,select,grid,card,section,btn,save,go,rerender,alert,formData};
 new Function(...Object.keys(globals),uiSource)(...Object.values(globals));
 const submit=(kind,values)=>{const e={target:{dataset:{flyApproach:kind},values},preventDefault(){}};for(const fn of events.submit)fn(e)};
 const panel=()=>renderers['Walking & Fly'](),key=(r,a)=>G.key(r,a);
 check('loaders ordered',()=>{let prev=-1;for(const p of ['v5-path-graph.js','v5-fly-approach.js','v5-fly-area-adapter.js','v5-fly-approach-ui.js']){let at=indexSource.indexOf('<script src="'+p+'"></script>');assert(at>prev,'loader '+p);prev=at}});
 check('full catalog and each region',()=>{const engine=A.buildFlyAreaPlanner({routes,graphApi:G,alternativesApi:R,flyApi:F});assert(engine.nodes.length>=routes.length,'node count');for(const region of regions){const a=routes.find(r=>r.region===region&&r.connections?.length);assert(engine.plan({from:key(region,a.name),to:key(region,a.connections[0].name)}).options.length>0,'region '+region)}});
 check('fresh defaults',()=>{assert(moduleTabs.Adventure.includes('Walking & Fly')&&panel().includes('Not confirmed')&&!panel().includes('Approaches to'),'defaults')});
 check('exact target without guessed origin',()=>{assert(globalThis.V5FlyNavigation.openTarget('Unova','Tubeline Bridge'),'target');assert(V().drafts.flyApproachV5.to===key('Unova','Tubeline Bridge')&&V().drafts.flyApproachV5.from===''&&nav.at(-1)[1]==='Walking & Fly','handoff')});
 check('unknown real Route 8 crossing',()=>{submit('plan',{from:key('Unova','Route 8'),to:key('Unova','Tubeline Bridge'),departure:'unknown'});const html=panel();assert(/Access or route not confirmed \([1-9]/.test(html)&&html.includes('Available under recorded access (0)')&&html.includes('No actionable area chain shown'),'unknown')});
 check('landing exact ID',()=>{submit('landing',{area:key('Unova','Icirrus City'),state:'yes'});assert(V().drafts.flyApproachV5.landings.length===1&&panel().includes('Fly to Icirrus City'),'landing')});
 check('landing replaces',()=>{submit('landing',{area:key('Unova','Icirrus City'),state:'no'});assert(V().drafts.flyApproachV5.landings.length===1&&V().drafts.flyApproachV5.landings[0].state==='no','replace')});
 check('origin resets departure',()=>{const form={elements:{departure:{value:'yes'}}};for(const fn of events.change)fn({target:{name:'from',closest:()=>form}});assert(form.elements.departure.value==='unknown','reset')});
 check('profile isolation',()=>{active=1;assert(!panel().includes('Approaches to')&&V().drafts.flyApproachV5.landings.length===0,'second');active=0;assert(V().drafts.flyApproachV5.landings.length===1,'first')});
 check('library handoff',()=>{V().ui.routeLibraryV5={id:'unova:route-8'};const html=renderers['Route library']();assert(html.includes('Unova · Route 8')&&html.includes('Existing library'),'library')});
 check('map handoff',()=>{V().drafts.pathGraphV5={to:key('Unova','Route 8')};const html=renderers['Map connections']();assert(html.includes('Unova · Route 8')&&html.includes('Existing connections'),'map')});
 check('cross-region landing rejected',()=>{const before=V().drafts.flyApproachV5.landings.length;submit('landing',{area:key('Kanto','Route 1'),state:'yes'});assert(alerts.length===1&&V().drafts.flyApproachV5.landings.length===before,'cross-region')});
 return count;
}
test('Fly navigation catalog and UI contract',()=>{const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');verify({routes:new Function(read('v5-route-data.js')+'\nreturn V5Routes')(),G:require('../v5-path-graph.js'),R:require('../v5-route-alternatives.js'),F:require('../v5-fly-approach.js'),A:require('../v5-fly-area-adapter.js'),uiSource:read('v5-fly-approach-ui.js'),indexSource:read('index.html')})});
