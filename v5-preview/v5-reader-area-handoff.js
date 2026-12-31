/* A live OCR candidate may open a static reference, never establish arrival or progress. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./v5-latest-world-reports.js'):root.V5LatestWorldReports);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ReaderAreaHandoff=api;
})(globalThis,function(Maps){
 'use strict';
 const MAX_AGE=10000,FUTURE=2000;
 const fresh=(capturedAt,now=Date.now())=>{
  if(typeof capturedAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(capturedAt))return false;
  const t=Date.parse(capturedAt),age=now-t;return Number.isFinite(t)&&new Date(t).toISOString()===capturedAt&&Number.isFinite(age)&&age>=-FUTURE&&age<=MAX_AGE;
 };
 function exactArea(areas,id){
  if(typeof id!=='string'||!Array.isArray(areas))return null;
  const hits=areas.filter(a=>a.id===id);
  if(hits.length!==1||hits[0].referenceOnly===true||!Maps?.areaMapUrl(hits[0]))return null;
  const a=hits[0];return areas.filter(b=>b.region===a.region&&b.name===a.name).length===1?a:null;
 }
 function navigation(areas,observation,now=Date.now()){
  if(!observation||!['exploration','battle','dialogue','details'].includes(observation.scene)||!fresh(observation.capturedAt,now)||!['explicit-location-label','standalone-area-name'].includes(observation.areaEvidence))return null;
  const a=exactArea(areas,observation.areaId);if(!a)return null;
  return {region:a.region,name:a.name,map:Maps.areaMapUrl(a),guide:'./index.html#'+new URLSearchParams({readerGuide:a.id,captured:observation.capturedAt})};
 }
 // The fragment has no credentials, raw OCR or progress commands. It is
 // consumed once. The main app still requires a manual navigation decision.
 function guideArea(areas,fragment,now=Date.now()){
  if(typeof fragment!=='string'||!fragment.startsWith('#readerGuide='))return null;
  const q=new URLSearchParams(fragment.slice(1));
  if(q.size!==2||q.getAll('readerGuide').length!==1||q.getAll('captured').length!==1||!fresh(q.get('captured'),now))return null;
  return exactArea(areas,q.get('readerGuide'));
 }
 // Only a freshly derived same-origin static URL can be opened by the viewer.
 // Regenerate from the server's exact canonical fields instead of trusting a URL.
 function viewerNavigation(o,now=Date.now()){
  const a=o?.areaNavigation;
  if(!a||typeof a.region!=='string'||typeof a.name!=='string'||o.areaLabel!==a.region+' · '+a.name)return null;
  const expected=navigation([{id:o.areaId,region:a.region,name:a.name}],o,now);
  return expected&&expected.map===a.map&&expected.guide===a.guide?expected:null;
 }
 return {MAX_AGE,fresh,exactArea,navigation,guideArea,viewerNavigation};
});
