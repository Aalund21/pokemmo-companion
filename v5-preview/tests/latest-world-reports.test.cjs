const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-latest-world-reports.js');
const report=(kind,id,observedAt,area='Ilex Forest')=>({kind,id:String(1234567890123456)+id,observedAt,title:'Fixture',region:'Johto',area,expiresAt:observedAt+10,rawPayload:'must not persist',messageUrl:'must not persist'});
test('latest report persists through expiry, missing snapshots and older reports, and is replaced per kind',()=>{
 const old=report('alpha','01',20),newer=report('alpha','02',40,'Route 30'),swarm=report('swarm','03',45);
 const first=R.choose([newer,swarm,old],null,60);
 a.deepEqual(Object.keys(first),['alpha','swarm']);a.equal(first.alpha.area,'Route 30');a.equal(first.alpha.expiresAt,50);
 a.equal(first.alpha.messageUrl,undefined);a.equal(first.alpha.rawPayload,undefined);
 a.deepEqual(R.choose([],first,70),first);a.deepEqual(R.choose([old],first,70),first);
 const replacement=R.choose([report('alpha','04',55,'Route 31')],first,70);
 a.equal(replacement.alpha.area,'Route 31');a.equal(replacement.swarm.id,swarm.id);
});
test('future and malformed reports cannot replace a verified latest entry; known rotation sections are kept',()=>{
 const old=report('alpha','01',20);
 const all=R.choose([old,report('alpha','02',80),report('alpha','03',45,''),{...report('rotation','07',50),sections:[{name:'Altering Cave',value:'Water'}]}],null,60);
 a.equal(all.alpha.id,old.id);a.deepEqual(all.rotation.sections,[{name:'Altering Cave',value:'Water',undiscovered:false}]);
 a.equal(all.pheno,undefined);
});
test('public map filters and verified display facts survive a missing snapshot without private map URLs',()=>{
 const alpha={...report('alpha','08',20,'Route 18'),region:'Unova',species:'Qwilfish',ability:'Intimidate',eggGroup:'Water B',maleRatio:50,shinyTier:'2',
  moves:['Aqua Jet','Poison Jab','Bounce','Swords Dance'],hasRouteIllustration:true,nextAlphaWindow:{from:55,to:75},image:{url:'https://private.invalid/map'}};
 const saved=R.choose([alpha],null,40),r=R.choose([],saved,80).alpha;
 a.deepEqual(R.reportFacts(r),[['Ability','Intimidate'],['Egg group','Water B'],['Male ratio','50%'],['Shiny tier','2']]);
 a.deepEqual(R.alphaWindow(r),{from:55,to:75});a.equal(r.moves.length,4);
 a.equal(R.alphapediaLocationUrl(r),'https://alpha.pokemmotools.org/alpha-list?pokemon=Qwilfish&region=Unova&location=Route+18');
 a.equal(r.image,undefined);a.equal(r.messageUrl,undefined);a.equal(r.hasRouteIllustration,true);
 const swarm={kind:'swarm',region:'Sinnoh',area:'Iron Island',species:'Lucario'};
 a.equal(R.alphapediaLocationUrl(swarm),'https://alpha.pokemmotools.org/swarm-list?pokemon=Lucario&region=Sinnoh&location=Iron+Island');
 const pheno={kind:'pheno',region:'Unova',area:"Challenger's Cave",phenomenonType:'Dust',publicReport:true,phenoMapId:'Wu1Lc1l'};
 a.equal(new URL(R.alphapediaLocationUrl(pheno)).searchParams.get('map'),'Wu1Lc1l');
 a.equal(new URL(R.alphapediaLocationUrl({...pheno,phenoMapId:'https://bad.invalid/'})).searchParams.has('map'),false);
 a.equal(R.alphapediaLocationUrl({...pheno,publicReport:false}),'');
});

test('invalid region and fractional observation time cannot replace the latest report',()=>{const old=report('alpha','01',20),bad=report('alpha','02',40);const q=R.choose([old,{...bad,region:'Unknown'},{...bad,observedAt:40.5}],null,60);a.equal(q.alpha.id,old.id);a.equal(R.clean(old,NaN),null)});
test('expiry normalization follows the provider window and preserves immediate expiry',()=>{const r=report('alpha','01',20);for(const expiresAt of [19,20.5,20+49*3600000])a.equal(R.clean({...r,expiresAt},60).expiresAt,null);a.equal(R.clean({...r,expiresAt:20},60).expiresAt,20);a.equal(R.clean({...r,expiresAt:20+48*3600000},60).expiresAt,20+48*3600000)});
