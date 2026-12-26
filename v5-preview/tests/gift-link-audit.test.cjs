const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{auditGiftLinks}=require('../tools/gift-link-audit.cjs'),A=require('../v5-route-tools.js');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
test('audit accounts for every current gift and separately retains linked source conflicts',()=>{
 const before=JSON.stringify(rows),q=auditGiftLinks(rows);a.equal(q.auditedAreas,rows.length);a.equal(q.gifts,rows.reduce((n,r)=>n+r.items.filter(i=>i.kind==='gift'&&!A.reportedUnavailable(i)).length,0));a.equal(q.linked+q.unlinked.length,q.gifts);a.equal(q.review.length,q.unlinked.length+q.linkedConflicts);a.deepEqual(q.invalid,[]);a.ok(q.review.some(x=>x.areaId==='unova:route-15'&&x.linked));a.ok(!q.review.some(x=>x.areaId==='kanto:cerulean-city'&&x.itemId==='softboiled'));a.ok(q.review.some(x=>x.areaId==='kanto:celadon-city'&&x.itemId==='softboiled'&&x.linked));a.equal(JSON.stringify(rows),before);
});
test('duplicate and missing identities fail visibly without inflating coverage',()=>{
 const r=JSON.parse(JSON.stringify(rows.find(x=>x.id==='unova:route-15')));a.equal(auditGiftLinks([r,r]).auditedAreas,0);a.equal(auditGiftLinks([r,r]).invalid[0].kind,'duplicate-area');r.items.push({...r.items[0]});a.equal(auditGiftLinks([r]).invalid[0].kind,'duplicate-item');
});
