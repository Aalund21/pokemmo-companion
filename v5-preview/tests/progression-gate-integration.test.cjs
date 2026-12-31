const test=require('node:test'),assert=require('node:assert/strict'),G=require('../v5-path-graph.js'),A=require('../v5-route-alternatives.js'),P=require('../v5-progression-gates.js'),S=require('../v5-unova-story-gates.js');
const row=(id,name,connections=[])=>({id:'unova:'+id,name,region:'Unova',connections,source:{url:'fixture'}});
const rows=[row('route-8','Route 8',[{name:'Tubeline Bridge',direction:'east',requires:null}]),row('tubeline-bridge','Tubeline Bridge',[{name:'Route 8',direction:'west',requires:[]}])],g=G.graph(rows),from=G.key('Unova','Route 8'),to=G.key('Unova','Tubeline Bridge');
const ctx=(storyReview={},character='A')=>({storyReview,character});
const review=()=>P.record(P.record({},'A','first','dark-stone-nacrene',true,S),'A','first','bianca-route-8',true,S);
test('only exact directed canonical connection receives story annotation',()=>{assert.equal(g.edges.filter(e=>e.storyGate).length,1);assert.equal(g.edges.find(e=>e.storyGate).from,from);assert.equal(G.graph([...rows,rows[0]]).edges.some(e=>e.storyGate),false);assert.equal(G.graph([rows[0]]).edges.some(e=>e.storyGate),false);});
test('all three route solvers explain same missing checkpoints and retain unknown crossing after confirmation',()=>{for(const c of [ctx(),ctx(review())]){const a=A.areas(g,from,to,c),d=A.directionalAreas(g,from,to,c),f=A.flyOptions(g,from,to,c);assert.equal(a.available.length,0);assert.equal(d.best,null);assert.equal(f.best,null);for(const r of [a.locked[0],d.arrivals[0].conditional,f.ground.conditional]){assert.equal(r.requirements.filter(x=>x.kind==='story-checkpoint').length,2);assert.equal(r.missing.some(x=>x.kind==='unreviewed'),true);assert.equal(r.missing.filter(x=>x.kind==='story-checkpoint').length,c.storyReview.run?0:2);}}});
test('character/run isolation, explicit revocation and conflicting evidence',()=>{const e=g.edges.find(e=>e.storyGate),v=review();assert.equal(P.requirements(e,ctx(v,'B')).every(x=>!x.available),true);const changed=P.record(v,'A','second','bianca-route-8',true,S);assert.equal(P.requirements(e,ctx(changed)).filter(x=>x.available).length,1);const revoked=P.record(v,'A','first','bianca-route-8',false,S);assert.equal(P.requirements(e,ctx(revoked)).filter(x=>x.available).length,1);assert.equal(P.requirements(e,ctx({...v,evidence:[...v.evidence,{...v.evidence[0],state:'unconfirmed'}]})).filter(x=>x.available).length,1);});
test('independent personally reviewed connection remains separate, no automatic reverse',()=>{const h=G.graph(rows,[{fromRegion:'Unova',toRegion:'Unova',from:'Route 8',to:'Tubeline Bridge',requires:[],source:'fixture',direction:'confirmed private crossing'}]);assert.equal(A.areas(h,from,to,ctx()).available.length,1);assert.equal(A.areas(h,from,to,ctx(),false).available.length,0);});

test('shared canonical matcher preserves provider-region and global ambiguity rules',()=>{
 const providers=[S,require('../v5-sinnoh-story-gates.js'),require('../v5-western-story-gates.js')];
 const foreign={...rows[0],region:'Kanto'};
 assert.equal(P.annotations([...rows,foreign],providers).length,1);
 assert.equal(P.index([...rows,foreign],providers,G.key).size,0);
 const duplicateName={...rows[1],id:'unova:other-bridge',name:' TUBELINE  BRIDGE '};
 assert.equal(P.annotations([...rows,duplicateName],providers).length,1);
 assert.equal(P.index([...rows,duplicateName],providers,G.key).size,0);
 assert.equal(P.annotations([{...rows[0],connections:[...rows[0].connections,...rows[0].connections]},rows[1]],providers).length,0);
 const changed=[{...rows[0],connections:[{...rows[0].connections[0],direction:'alternate'}]},rows[1]];
 assert.equal(P.annotations(changed,providers)[0].direction,'alternate');
 assert.equal(P.annotations(rows,providers)[0].direction,'east');
});

test('regional gate matching uses one area index and preserves browser load order',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const names=['unova-story-gates','sinnoh-story-gates','western-story-gates','progression-gates'];
 const sandbox=vm.createContext({});
 for(const n of names)vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-'+n+'.js'),'utf8'),sandbox);
 const providers=[sandbox.V5UnovaStoryGates,sandbox.V5SinnohStoryGates,sandbox.V5WesternStoryGates];
 let reads=0;
 const counted=rows.map(r=>({...r,get id(){reads++;return r.id;}}));
 const result=sandbox.V5ProgressionGates.annotations(counted,providers,{character:'A',run:'first',evidence:[]});
 assert.equal(reads,rows.length);
 assert.equal(JSON.stringify(result),JSON.stringify(P.annotations(rows,[S,require('../v5-sinnoh-story-gates.js'),require('../v5-western-story-gates.js')],{character:'A',run:'first',evidence:[]})));
});

test('context-only source reference cannot receive a progression gate or authorize a route',()=>{
 const changed=[{...rows[0],connections:[{...rows[0].connections[0],referenceOnly:true,referenceTargetId:rows[1].id}]},rows[1]];
 assert.equal(P.annotations(changed,[S]).length,0);
 assert.equal(P.index(changed,[S],G.key).size,0);
 assert.equal(G.graph(changed).edges.some(e=>e.from===from&&e.to===to),false);
});
