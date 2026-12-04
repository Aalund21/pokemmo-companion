const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const mon=(id,name,extra={})=>({object_id:id,species_name:name,species_id:1,form_id:0,location:'pc',level:30,gender:0,ev:[0,0,0,0,0,0],...extra});
const q=(area,item,rows,ref=[],options={})=>R.pokemonRequestCandidates(rs,area,item,rows,ref,options);
test('only current character party and PC candidates; duplicate and consumed identities excluded',()=>{
 const rows=[mon('a','Geodude'),mon('b','Geodude',{location:'accountPC'}),mon('c','Geodude'),mon('d','Geodude'),mon('d','Geodude'),mon('e','Onix')],before=JSON.stringify(rows);
 const x=q('sinnoh:oreburgh-city','geodude-heal',rows,[],{consumedIds:['c']});a.equal(x.matched,1);a.equal(x.excluded,4);a.equal(JSON.stringify(rows),before);a.ok(!('object_id' in x.rows[0]));
});
test('female Dragonair trade never presented as safe eligibility and protected records flagged',()=>{
 const rows=[mon('a','Dragonair',{gender:1,shiny:true}),mon('b','Dragonair',{gender:0}),mon('c','Dragonair',{gender:1}),mon('d','Dragonair',{gender:1})];
 const x=q('johto:blackthorn-city','smoke-ball',rows,[],{reservedIds:['d']});a.equal(x.matched,0);a.equal(x.review,3);a.equal(x.rows.filter(r=>r.reasons[0].includes('Protected')).length,2);
});
test('Combee group requires distinct recorded male and female; account-only is not counted',()=>{
 const male=mon('a','Combee'),female=mon('b','Combee',{gender:1}),rows=[male,{...female,location:'accountPC'}];
 a.deepEqual(q('sinnoh:pastoria-city','macho-brace',rows).group,{male:true,female:false,completeInSnapshot:false});
 a.deepEqual(q('sinnoh:pastoria-city','macho-brace',[male,female]).group,{male:true,female:true,completeInSnapshot:true});
});
test('EV totals, exact Charge move, exact level and known base-form type evaluated conservatively',()=>{
 const rows=[mon('a','Geodude',{ev:[252,252,6,0,0,0],moves:[{move_name:'Charge'}]}),mon('b','Geodude',{ev:[252,252,5,0,0,0],moves:[{move_name:'Charge Beam'}],level:31})];
 a.equal(q('hoenn:slateport-city','effort',rows).matched,1);a.equal(q('unova:opelucid-city','battery',rows).matched,1);a.equal(q('unova:driftveil-city','expert',rows).matched,1);
 const ref=[{id:1,name:'Machop',types:['Fighting']}],f=[mon('a','Machop'),mon('b','Machop',{form_id:2}),mon('c','Other')];
 a.equal(q('unova:pinwheel-forest','hard',f,ref).matched,1);a.equal(q('unova:pinwheel-forest','hard',f,[...ref,...ref]).matched,0);
});
test('egg origin, seasonal forms, size and dynamic requirements stay manual',()=>{
 for(const [area,item,name] of [['johto:new-bark-town','elm-everstone','Togepi'],['unova:route-6','leaf-reward','Deerling'],['sinnoh:route-222','net-ball','Remoraid']]){
 const x=q(area,item,[mon('a',name)]);a.equal(x.review,1);a.equal(x.matched,0);}
 a.equal(q('unova:icirrus-city','king',[mon('a','Geodude',{level:100})]).status,'manual-review');
 a.equal(q('sinnoh:oreburgh-city','geodude-heal',undefined).status,'no-snapshot');
});
test('selected collectible candidate panel uses profile-scoped reader and reports snapshot only',()=>{
 const ui=read('v5-route-library-ui.js'),start=ui.indexOf('function ownedRequestCandidatePanel'),end=ui.indexOf('function referenceItemPanel',start),r=rs.find(r=>r.id==='sinnoh:oreburgh-city');
 const panel=new Function('A','rs','V','v5Data','V5Optimizer','v5Loaded','timeText','esc','details','v5ReadNotice',ui.slice(start,end)+';return ownedRequestCandidatePanel;')(R,rs,()=>({drafts:{}}),k=>k==='owned'?{records:[mon('a','Geodude')]}:[],{consumedParents:()=>({owned:new Set()}),reservationIndex:()=>({owned:new Set()})},{owned:{importedAt:'2026-12-01'}},String,String,(t,b)=>t+b,()=> 'No snapshot');
 const text=panel(r,{id:'geodude-heal'});a.ok(text.includes('1 attribute matches'));a.ok(text.includes('2026-12-01'));a.ok(text.includes('no live eligibility'));a.ok(text.includes('Geodude'));
});
