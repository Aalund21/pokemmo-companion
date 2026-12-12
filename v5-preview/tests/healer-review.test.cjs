'use strict';
const test=require('node:test'),fs=require('node:fs'),path=require('node:path');
function verify({H,R,T,G,routes}){
 let count=0;const check=(name,fn)=>{fn();count++},assert=(x,m)=>{if(!x)throw Error(m)},throws=fn=>{let ok=false;try{fn()}catch{ok=true}assert(ok,'expected rejection')};
 const scope='Trainer A',patch='test patch',g={cols:2,rows:2,cells:['walk','walk','walk','walk'],start:null,end:null,portals:[],revision:'r1'},map={id:'map1',owner:scope,region:'Unova',title:'Desert Resort',floor:'Outside',candidateEvidence:{routeId:'unova:desert-resort'},tileGrid:g};
 const inputs={catalog:H,routes,graphKey:G.key,tileApi:T,maps:[map],scope,patch,reviews:[]};
 const rows=(extra={})=>R.reviewedHealerRows({...inputs,...extra}),doctor=(extra={})=>rows(extra).find(x=>x.reference.id==='doctor-jerry');
 const make=(extra={})=>R.makeHealerReview({row:doctor(),map,scope,patch,col:0,rowIndex:0,duration:2,confirmed:true,trainerVictory:true,cardKey:false,tileApi:T,...extra}),review=make(),saved={reviews:[review]};
 check('catalog does not automatically qualify',()=>assert(rows().every(x=>!x.stop),'no auto trust'));
 check('specific required victory gate',()=>throws(()=>make({trainerVictory:false})));
 check('exact reviewed field stop qualifies',()=>{const x=doctor(saved);assert(x.status==='eligible'&&x.stop.areaId===G.key('Unova','Desert Resort')&&x.stop.fullPartyPP&&x.stop.fullPP,'eligible')});
 check('patch changes invalidate',()=>assert(!doctor({...saved,patch:'different'}).stop,'patch'));
 check('other character cannot reuse review',()=>assert(!doctor({...saved,scope:'Trainer B'}).stop,'character'));
 check('map not loaded blocks',()=>assert(!doctor({...saved,maps:[]}).stop,'missing'));
 check('map revision changes invalidate',()=>assert(!doctor({...saved,maps:[{...map,tileGrid:{...g,revision:'r2'}}]}).stop,'revision'));
 check('tile correction without revision invalidates',()=>assert(!doctor({...saved,maps:[{...map,tileGrid:{...g,cells:['blocked','walk','walk','walk']}}]}).stop,'tile'));
 check('map floor mismatch invalidates',()=>assert(!doctor({...saved,maps:[{...map,floor:'Different'}]}).stop,'floor'));
 check('conflicting map linkage blocks',()=>assert(!doctor({...saved,maps:[{...map,visualReference:{routeId:'unova:route-4'}}]}).stop,'identity'));
 check('name-only map not eligible',()=>assert(!doctor({...saved,maps:[{...map,candidateEvidence:null}]}).stop,'name'));
 check('repeatability and PP effects required',()=>{for(const delta of [{repeatable:false},{fullPartyPP:false},{restores:{hp:true}},{requiresBattleNow:true},{trainerVictory:false}])assert(!doctor({reviews:[{...review,...delta}]}).stop,'effect')});
 check('duplicates fail closed',()=>assert(!doctor({reviews:[review,review]}).stop,'duplicate'));
 check('story-only healer always excluded',()=>assert(rows().find(x=>x.reference.id==='anne-cabin').status==='story-only','story'));
 check('unknown tile cannot certify',()=>throws(()=>make({map:{...map,tileGrid:{...g,cells:['unknown','walk','walk','walk']}}})));
 check('unconfirmed review rejected',()=>throws(()=>make({confirmed:false})));
 return count;
}
test('current scoped field healer handoff contracts',()=>verify({H:require('../v5-field-healers.js'),R:require('../v5-healer-review.js'),T:require('../v5-tile-path.js'),G:require('../v5-path-graph.js'),routes:new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')()}));
