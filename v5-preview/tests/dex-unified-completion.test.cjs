const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),D=require('../v5-starter-dex.js'),F=require('../v5-fossils.js'),E=require('../v5-fossil-revival-evidence.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const h=read('index.html'),s=h.indexOf('const names='),e=h.indexOf(';',s),names=new Function(h.slice(s,e)+';return names;')();
const imports=[{id:9001,name:'Eevee',obtainable:true,locations:[{location_name:'Test'}],evolutions:[{id:9002,name:'Vaporeon',type:'ITEM',val:1}]},{id:9002,name:'Vaporeon',obtainable:true,locations:[]},{id:9003,name:'Bulbasaur',obtainable:false,locations:[]}],dex={9001:{seen:true},9002:{ot:true},1:{ot:true}},I=D.build(names,imports,rs),dir=R.npcAcquisitionDirectory(rs,F,E),q=D.completionDirectory(I,dir,dex),row=n=>q.rows.get([...I.values()].find(x=>x.name===n).id);
test('unified directory retains national identities and independent imported tracker status',()=>{
 a.equal(q.counts.total,649);a.equal(q.counts.ot,1);a.equal(q.counts.seen,1);a.equal(q.counts.unresolved,646);a.equal(row('Bulbasaur').status,'unmarked');a.equal(q.counts.withEvidence+q.counts.noEvidence,649);a.equal(row('Ivysaur').status,'unresolved');
});
test('source directory preserves exact method categories and unresolved conflicts',()=>{
 a.equal(dir.size,42);a.equal([...dir.values()].reduce((n,r)=>n+r.length,0),44);
 a.ok(row('Eevee').methods.includes('gift'));a.ok(row('Eevee').methods.includes('encounter'));a.ok(row('Vaporeon').methods.includes('evolution'));a.ok(row('Farfetch’d').methods.includes('trade'));a.ok(row('Omanyte').methods.includes('fossil'));a.equal(row('Wynaut').methods.length,0);a.ok(row('Oshawott').methods.includes('starter'));a.ok(row('Panpour').methods.includes('gift'));a.ok(row('Emolga').methods.includes('trade'));
});
test('completion filters separate unknown identities and explicitly unmarked availability',()=>{
 a.ok(D.completionFilter(row('Eevee'),'pending'));a.ok(!D.completionFilter(row('Bulbasaur'),'pending'));a.ok(D.completionFilter(row('Bulbasaur'),'not-marked'));a.ok(D.completionFilter(row('Ivysaur'),'identity'));a.ok(D.completionFilter(row('Eevee'),'alternatives'));a.ok(D.completionFilter(row('Vaporeon'),'ot'));a.ok(!D.completionFilter(row('Omanyte'),'pending'));
});
test('comparison is advisory, includes conditional breeding without counting it as a guaranteed method',()=>{
 const before=JSON.stringify(dex),ev={status:'reference-only',paths:[{ownedCount:1,protectedCount:1,warnings:[]}],roots:[{name:'Eevee',review:'preview-required'}]};
 const rows=D.acquisitionComparison(row('Vaporeon'),ev);a.ok(rows.every(x=>x.status==='review-required'));a.ok(rows.some(x=>x.method==='breeding'));a.ok(rows.some(x=>x.method==='evolution'&&x.detail.includes('protection/build warnings')));
 a.ok(D.acquisitionComparison(row('Omanyte')).some(x=>x.detail.includes('Helix Fossil')));a.equal(JSON.stringify(dex),before);a.ok(!row('Vaporeon').methods.includes('breeding'));
});
