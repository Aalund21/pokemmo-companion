const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const {leads}=require('../reference/historical-item-review-20261206.json');
test('historical item review ledger is sourced, unique, and separate from canonical objectives',()=>{
 a.equal(leads.length,91);a.equal(new Set(leads.map(x=>x.area)).size,17);a.equal(new Set(leads.map(x=>x.area+'/'+x.historicalId)).size,91);
 for(const x of leads){const r=rows.find(r=>r.id===x.area);a.ok(r);a.ok(x.name&&x.location&&x.source?.startsWith('https://'));a.equal(x.status,'historical-review-only');a.equal(r.items.some(i=>i.id===x.historicalId),false,'review ledger needs reconciliation when restoring '+x.area+'/'+x.historicalId);}
});
