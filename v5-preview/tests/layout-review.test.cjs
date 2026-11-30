const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-layout-review.js');test('shared layout keeps unique building and gym state evidence separate',()=>{const layouts=R.addLayout([],{name:'Synthetic room',type:'House',source:'Synthetic video',note:'Review floor',confirmed:true},'layout');const p={layoutId:'layout',region:'Unova',location:'Synthetic town',name:'House A',source:'Synthetic video',geometryConfirmed:true,confirmed:true};a.throws(()=>R.addPlace([],layouts,{...p,geometryConfirmed:false},'a'));let places=R.addPlace([],layouts,p,'a');places=R.addPlace(places,layouts,{...p,name:'House B'},'b');const input={placeId:'a',state:'After gym completion',kind:'NPC dialogue',label:'Synthetic NPC',source:'Synthetic video',seconds:10,note:'Observed dialogue',confirmed:true};const e=R.addEvidence([],places,input,'e');a.equal(R.view(places[0],e,'Before gym completion').matching.length,0);a.equal(R.view(places[0],e,'After gym completion').matching.length,1);a.equal(R.view(places[1],e,'After gym completion').matching.length,0);a.equal(R.view(places[0],e,'After gym completion').routeVerified,false);a.throws(()=>R.addEvidence(e,places,{...input,state:'Assumed'},'f'));});
test('private interior matching distinguishes geometry, ambiguity and incompatible crops',()=>{
 const make=(offset=0,aspect=1)=>{const d=new Uint8ClampedArray(R.size*R.size*4);for(let y=0;y<R.size;y++)for(let x=0;x<R.size;x++){let z=((Math.floor((x+offset)/4)+Math.floor(y/4))%2+2)%2?220:30;d.set([z,z,z,255],(y*R.size+x)*4)}return R.signature(d,240,Math.round(240/aspect))};
 const layouts=[{id:'a',name:'House A'},{id:'b',name:'House B'}],sig=make(),different=make(4);
 let examples=R.addExample([],layouts,{layoutId:'a',signature:sig,confirmed:true},'e1');
 examples=R.addExample(examples,layouts,{layoutId:'b',signature:different,confirmed:true},'e2');
 a.equal(R.suggest(sig,examples,layouts).status,'Candidate — manual review');a.equal(R.suggest(sig,examples,layouts).candidates[0].layoutId,'a');
 a.equal(R.suggest(make(0,2),examples,layouts).status,'No compatible example');
 const ambiguous=R.addExample(examples,layouts,{layoutId:'b',signature:sig,confirmed:true},'e3');a.equal(R.suggest(sig,ambiguous,layouts).status,'Ambiguous');
 a.throws(()=>R.signature(new Uint8ClampedArray(R.size*R.size*4),240,240));
 a.throws(()=>R.addExample([],layouts,{layoutId:'a',signature:sig,confirmed:false},'bad'));
 a.equal(R.suggest(sig,examples,[layouts[1]]).status,'No close match');
});
