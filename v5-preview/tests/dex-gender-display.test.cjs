const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('recognized gender ratios have accurate percentages and symbols',()=>{
 for(const [code,label,symbols] of [[0,'100% male / 0% female','♂'],[31,'87.5% male / 12.5% female','♂ ♀'],[63,'75% male / 25% female','♂ ♀'],[127,'50% male / 50% female','♂ ♀'],[191,'25% male / 75% female','♂ ♀'],[254,'0% male / 100% female','♀'],[255,'Genderless','']]){
  a.deepEqual(D.genderProfile(code),{known:true,label,symbols});
 }
 for(const code of [undefined,null,'127',-1,128,256,NaN])a.deepEqual(D.genderProfile(code),{known:false,label:null,symbols:''});
});
