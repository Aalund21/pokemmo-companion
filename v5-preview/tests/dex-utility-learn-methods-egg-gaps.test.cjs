'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const D=require('../v5-dex-detail.js');
test('cross-checked egg moves surface separately without treating older methods as egg sources',()=>{
 const get=(id,imp=null,flag=true)=>D.selectLearnset(id,imp,new Map(),{includeSelectedMethods:true,includeReviewedAdditions:flag});
 const keys=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 for(const [id,names] of [[52,["Assist","Flail","Odor Sleuth","Punishment"]],[54,["Clear Smog","Cross Chop","Foresight","Mud Bomb","Refresh","Synchronoise"]],[60,["Mind Reader","Mist","Refresh","Splash"]],[63,["Barrier","Confusion","Power Trick","Psycho Shift"]],[66,["Meditate","Power Trick","Quick Guard","Rolling Kick","Tickle"]],[92,["Clear Smog","Disable","Grudge","Reflect Type"]],[95,["Flail","Wide Guard"]],[147,["Aqua Jet","Mist","Supersonic"]],[183,["Aqua Jet","Belly Drum","Camouflage","Copycat","Foresight","Perish Song","Present","Refresh","Soak","Supersonic","Tickle"]],[280,["Disable","Grudge","Mean Look","Memento","Shadow Sneak","Synchronoise"]],[328,["Flail","Gust"]],[349,["Mirror Coat","Mist","Mud Sport","Tickle"]],[403,["Double Kick","Howl"]],[443,["Thrash"]],[607,["Acid","Power Split"]],[610,["Harden"]],[633,["Astonish","Head Smash"]]]){
  const final=get(id),pre=get(id,null,false);
  const eggs=final.rows.filter(x=>x.method==='EGG');
  a.equal(new Set(eggs.map(x=>keys(x.name))).size,eggs.length,id);
  for(const name of names){
   const chosen=eggs.find(x=>x.name===name);
   a.equal(chosen?.level,null,name);
   a.equal(pre.rows.some(x=>x.method==='EGG'&&x.name===name),false,name);
  }
  a.deepEqual(final.rows.filter(x=>x.method==='level'),pre.rows.filter(x=>x.method==='level'));
  a.deepEqual(get(id,[]).rows,[]);
 }
 const aq=get(183).rows.find(x=>x.name==='Aqua Jet'&&x.method==='EGG');
 a.deepEqual([aq.power,aq.accuracy,aq.pp],[40,100,20]);
});
