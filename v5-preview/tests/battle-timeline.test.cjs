const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-timeline.js');
const base={recordingRef:'clip A',gameVersion:'build A',before:10,after:15,moveId:1,critical:'yes',result:'hit',isolated:true,actor:'Pikachu',target:'Opponent',confirmed:true};
function msg(seconds,kind,other={}){return {recordingRef:'clip A',gameVersion:'build A',seconds,text:kind,method:'Manually confirmed visible battle message',event:{kind,...(kind==='move'?{actor:'Pikachu',move:{id:1,name:'Thunderbolt'}}:{}),...other}}}
test('scope and order link one matching move with reviewed modifier messages',()=>{
 const rows=[msg(12,'move'),msg(13,'critical'),msg(14,'super-effective'),{...msg(12,'move'),gameVersion:'build B'},{...msg(12,'move'),recordingRef:'clip B'},msg(9,'heal')];
 const q=A.correlate(base,rows);assert.equal(q.candidate,true);assert.equal(q.matches.length,3);assert.equal(q.moves,1);
 const link=A.confirmLink(base,rows);assert.equal(link.moveId,1);assert.equal(link.messages.length,3);assert.equal(link.actor,'Pikachu');
 assert.throws(()=>A.confirmLink({...base,actor:'Raichu'},rows));assert.throws(()=>A.confirmLink({...base,confirmed:false},rows));assert.throws(()=>A.confirmLink({...base,isolated:false},rows));assert.throws(()=>A.confirmLink({...base,result:null},rows));assert.throws(()=>A.confirmLink({...base,critical:'no'},rows));
});
test('mixed events, repeated displays, incorrect move, ambiguous order and invalid intervals block links',()=>{
 const one=msg(12,'move');
 for(const rows of [[one,msg(13,'recoil')],[one,msg(13,'heal')],[one,msg(13,'move')],[one,msg(11,'critical')],[one,msg(12,'critical')],[one,msg(13,'super-effective'),msg(14,'not-very-effective')],[msg(12,'move',{move:{id:2}})],[]])assert.equal(A.correlate(base,rows).candidate,false);
 assert.throws(()=>A.window({...base,before:15}));assert.throws(()=>A.window({...base,after:131}));assert.throws(()=>A.window({...base,recordingRef:''}));
});
