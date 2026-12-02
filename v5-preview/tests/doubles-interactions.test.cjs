const test=require('node:test'),assert=require('node:assert/strict'),I=require('../v5-doubles-interactions.js'),D=require('../v5-battle-doubles.js');
const w={recordingRef:'clip',gameVersion:'build'},entry=(slot,individual,label,seconds=0)=>D.event({...w,slot,individual,label,seconds,kind:'enter',note:'reviewed',confirmed:true});
const slots=[entry('player-left','a','Pikachu'),entry('player-right','b','Raichu'),entry('opponent-left','c','Gyarados'),entry('opponent-right','d','Manectric')];
const action={...w,method:'Manually reviewed doubles action',before:4,after:6,actorSlot:'player-left',actor:{individual:'a',label:'Pikachu'},move:{id:1,name:'Thunderbolt'},messageKey:'reviewed',targets:[{slot:'opponent-right',individual:'d',label:'Manectric',outcome:'immune'}]};
const input={...w,actionKey:I.identity(action),kind:'redirection',seconds:5,name:'Lightning Rod',sourceSlot:'opponent-right',recipientSlot:'opponent-right',intendedSlot:'opponent-left',note:'Reviewed original target and redirecting recipient',confirmed:true};
const run=(i=input,e=slots,a=action)=>I.review(i,a,e,D);
test('reviewed redirection preserves original intended target and actual recipient',()=>{
 const q=run();assert.equal(q.intended.individual,'c');assert.equal(q.recipient.individual,'d');assert.equal(q.source.slot,'opponent-right');assert.equal(I.status(q,action,slots,D),'Source retained');assert.equal(I.damageGate(action,[q],slots,D).blocking.length,1);
 assert.throws(()=>run({...input,intendedSlot:'opponent-right'}));assert.throws(()=>run({...input,recipientSlot:'opponent-left'}));assert.throws(()=>run({...input,seconds:3}));assert.throws(()=>run({...input,confirmed:false}));
 const changed=[...slots,entry('opponent-left','e','Dragonite',4.5)];assert.throws(()=>run(input,changed));assert.ok(I.status(q,action,changed,D)!=='Source retained');
});
test('partner support requires stable allied identities and blocks unsupported calculation',()=>{
 const q=run({...input,kind:'partner-boost',seconds:2,name:'Helping Hand',sourceSlot:'player-right',recipientSlot:'player-left',intendedSlot:null});
 assert.equal(q.source.individual,'b');assert.equal(q.recipient.individual,'a');assert.equal(I.damageGate(action,[q],slots,D).blocking.length,1);
 assert.throws(()=>run({...input,kind:'partner-boost',seconds:2,name:'Helping Hand',sourceSlot:'opponent-right',recipientSlot:'player-left',intendedSlot:null}));
 assert.equal(I.forAction({...action,move:{id:2,name:'Other'}},[q],slots,D).length,0);
 assert.throws(()=>run({...input,kind:'partner-boost',seconds:2,sourceSlot:'player-right',recipientSlot:'player-left',intendedSlot:null},[...slots,entry('player-right','b','Raichu',3)]));
});

test('reviewed Helping Hand and Friend Guard apply once to appropriate targets only',()=>{
 const a={...action,targets:[{slot:'opponent-left',individual:'c',label:'Gyarados',outcome:'hit'},{slot:'opponent-right',individual:'d',label:'Manectric',outcome:'hit'}]};
 const make=(extra)=>run({...input,actionKey:I.identity(a),intendedSlot:null,seconds:2,...extra},slots,a);
 const help=make({kind:'partner-boost',name:'Helping Hand',sourceSlot:'player-right',recipientSlot:'player-left'});
 const guard=make({kind:'partner-ability',name:'Friend Guard',sourceSlot:'opponent-right',recipientSlot:'opponent-left'});
 const context={actor:{state:'active',individual:'a',conditions:{ability:{value:'none'}}},targets:[{slot:'opponent-left',individual:{state:'active',individual:'c'}},{slot:'opponent-right',individual:{state:'active',individual:'d',conditions:{ability:{value:'Friend Guard'},suppression:{value:'not suppressed'}}}}],otherSlots:[]};
 const gate=(records,target='opponent-left',c=context)=>I.damageGate(a,records,slots,D,c,target);
 assert.equal(gate([help,guard]).blocking.length,0);assert.equal(gate([help,guard]).modifiers.map(x=>x.name).join(','),'helping hand,friend guard');
 assert.equal(gate([help,guard],'opponent-right').modifiers.map(x=>x.name).join(','),'helping hand');
 assert.equal(gate([help,help]).blocking.length,1);
 assert.equal(gate([guard],'opponent-left',{...context,actor:{conditions:{ability:{value:'Mold Breaker'}}}}).blocking.length,1);
 assert.equal(gate([guard],'opponent-left',{...context,targets:context.targets.map(x=>x.slot==='opponent-right'?{...x,individual:{...x.individual,conditions:{ability:{value:'Friend Guard'},suppression:{value:'suppressed'}}}}:x)}).blocking.length,1);
});
