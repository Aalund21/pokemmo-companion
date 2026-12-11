const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const A=require('../scripts/audit-v5-hosted-map-assets.cjs');
test('cover hosted-source area references without counting them as distributable images',()=>{
 const x=A.audit(path.join(__dirname,'../v5-preview'));
 assert.equal(x.total.areas,358);
 assert.equal(x.total.externalMapReferences,358);
 assert.equal(x.total.coordinateRecords,0);
 assert.ok(x.total.sourcePanelRecords>0);
 assert.equal(x.total.explicitUnpublishedPanelRecords,x.total.sourcePanelRecords);
 assert.deepEqual(x.copiedImages,{siteIcons:['icon-192.png','icon-512.png'],otherCopiedImages:[]});
});
test('local evidence and unpublished panels remain separate from coordinates or area counts',()=>{
 const r={id:'kanto:fixture',region:'Kanto',map:{status:'external-reference-only',coordinates:null},visualMapEvidence:{artworkPublished:false,file:'unnamed fixture'},gameplayEvidence:{localGrids:[{}]}};
 assert.deepEqual(A.countRoutes([r]).total,{areas:1,externalMapReferences:1,sourcePanelRecords:1,explicitUnpublishedPanelRecords:1,coordinateRecords:0,localGridEvidenceRecords:1});
 assert.throws(()=>A.countRoutes([r,r]),/duplicate/);
 assert.ok(!JSON.stringify(A.countRoutes([r])).includes('unnamed fixture'));
});
test('show additional copied art separately and reject packaging that needs a manual review',()=>{
 const names=['icon-192.png','sample-map.png','beta-server.cjs'];
 const expected={siteIcons:['icon-192.png'],otherCopiedImages:['sample-map.png']};
 assert.deepEqual(A.copiedImages('COPY --chown=node:node icon-192.png v5-*.js sample-map.png beta-server.cjs ./',names),expected);
 for(const line of ['COPY . ./','COPY public/ ./','COPY *.png ./','ADD demo.png ./','COPY ["sample-map.png","./"]','COPY --from=stage sample-map.png ./'])assert.throws(()=>A.copiedImages(line,names),/packaging|copies/);
});
