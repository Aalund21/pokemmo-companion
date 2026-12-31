'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../v5-reader-area-handoff.js'),W=require('../live-contract.js'),Maps=require('../v5-latest-world-reports.js'),catalog=require('../reader-catalog.json');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const now=Date.now(),capture=new Date(now).toISOString(),o=(areaId,x={})=>({areaId,areaEvidence:'explicit-location-label',capturedAt:capture,scene:'exploration',...x});
test('all 398 live candidate IDs match exact normal area catalog and reuse its map URL resolver',()=>{
 assert.equal(catalog.areas.length,routes.length);assert.equal(catalog.areas.length,398);
 for(const a of catalog.areas){
  const r=A.exactArea(routes,a.id);assert.ok(r,a.id);assert.equal(a.name,r.name);assert.equal(a.region,r.region);
  const obs=o(a.id),nav=A.navigation(catalog.areas,obs,now);
  assert.equal(nav.map,Maps.areaMapUrl(r));assert.equal(A.guideArea(routes,nav.guide.split('#')[1]?'#'+nav.guide.split('#')[1]:'',now),r);
  assert.deepEqual(A.viewerNavigation({...obs,areaLabel:a.region+' · '+a.name,areaNavigation:nav},now),nav);
  assert.equal(new URL(nav.map,'https://example.invalid').pathname,'/unova-local-review.html');
 }
 assert.notEqual(A.navigation(catalog.areas,o('unova:route-1'),now).map,A.navigation(catalog.areas,o('kanto:route-1'),now).map);
});
test('freshness, ambiguity, forged URLs and unsupported locations fail closed',()=>{
 const a=catalog.areas[0],obs=o(a.id),nav=A.navigation(catalog.areas,obs,now),label=a.region+' · '+a.name;
 assert.equal(A.MAX_AGE,W.MAX_AGE);assert.equal(A.fresh(capture,now),true);assert.equal(A.fresh(capture,now+10000),W.age(capture,now+10000));assert.equal(A.fresh(capture,now-2000),W.age(capture,now-2000));
 for(const x of [{areaId:null},{areaId:'unova2:route-1'},{scene:'unknown'},{scene:'account'},{areaEvidence:null},{areaEvidence:'verified'},{capturedAt:new Date(now-10001).toISOString()},{capturedAt:new Date(now+2001).toISOString()},{capturedAt:'bad'}])assert.equal(A.navigation(catalog.areas,{...obs,...x},now),null);
 for(const bad of [[a,a],[a,{...a,id:'other'}],[{...a,referenceOnly:true}]])assert.equal(A.navigation(bad,obs,now),null);
 for(const patch of [{map:'https://evil.invalid/'},{guide:'./index.html#readerGuide=wrong'},{name:'Different'},{region:'Hoenn'}])assert.equal(A.viewerNavigation({...obs,areaLabel:label,areaNavigation:{...nav,...patch}},now),null);
 assert.equal(A.viewerNavigation({...obs,areaLabel:label,areaNavigation:nav},now+10001),null);
 const hash=nav.guide.slice(nav.guide.indexOf('#'));
 for(const h of [hash+'&readerGuide='+a.id,hash+'&captured='+encodeURIComponent(capture),hash+'&progress=done','#readerGuide=unova2%3Aroute-1&captured='+encodeURIComponent(capture),'#readerGuide=__proto__&captured='+encodeURIComponent(capture)])assert.equal(A.guideArea(routes,h,now),null);
 assert.equal(A.guideArea(routes,hash,now+10001),null);
 assert.equal(A.navigation(catalog.areas,o(a.id,{areaEvidence:'standalone-area-name'}),now).map,nav.map);
});
