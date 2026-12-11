const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),A=require('../v5-route-tools');
const dir=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('official November 19 Defog pickups appear once per region without inferring gates',()=>{
 const expected=new Map([['kanto:pokemon-tower','1F'],['hoenn:rusturf-tunnel',null],['johto:route-28',null],['unova:celestial-tower','Rooftop']]);
 const hits=A.acquisition(routes,'HM - Defog');
 a.equal(hits.length,5);
 for(const [id,floor] of expected){const r=routes.find(x=>x.id===id),c=JSON.parse(fs.readFileSync(path.join(dir,'routes',id.replace(':','-')+'.json'),'utf8'));a.equal(JSON.stringify(r),JSON.stringify(c));const picks=r.items.filter(x=>x.id==='hm-defog');a.equal(picks.length,1);const p=picks[0];a.equal(p.floor??null,floor);a.equal(p.quantity,1);a.equal(p.requires,null);a.equal(p.requirementsUnknown,true);a.match(p.source,/201822-changelog-november-19th-2026/);}
 a.ok(routes.find(r=>r.id==='sinnoh:solaceon-ruins').items.some(i=>i.id==='hm-defog'&&i.floor==='Deep Room'));
});
