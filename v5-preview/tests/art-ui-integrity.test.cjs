const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-art.js');
test('trainer and area artwork views use exact reviewed associations',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../v5-art-ui.js'),'utf8'),profile={artLinksV5:{},drafts:{},ui:{}},species={id:42,forms:[{form_id:0}]},t={id:'t'},r={id:'r',trainers:[t]},sprite='sprites/monstericons/42.png',npc='sprites/trainersprites/42.png';
 const view=new Function('V5Art','V','moduleTabs','renderers','MutationObserver','document','queueMicrotask','state','v5Data',ui+'\nreturn V5ArtUI;')(A,()=>profile,{Settings:[]},{},class{observe(){}},{addEventListener(){},body:{}},()=>{}, {current:'a'},()=>[species]);
 profile.artLinksV5[A.key(42,0,'normal')]=A.mapping(species,0,'normal',sprite,[sprite]);
 profile.drafts.npcSpriteLinksV5={[JSON.stringify(['r','t'])]:A.npcSpriteLink(r,t,npc,[npc],'Observed',true)};
 assert.ok(view.rosterSprite(species,{}).includes('battle appearance not recorded'));
 assert.ok(view.rosterSprite(species,{shiny:true}).includes('Sprite not linked'));
 assert.ok(view.rosterSprite(species,{shiny:true}).includes('Checking local species icons'));
 assert.ok(!view.rosterSprite(species,{}).includes('Checking local species icons'));
 assert.ok(view.rosterSprite({...species,forms:[{form_id:0},{form_id:1}]},{}).includes('Form artwork not confirmed'));
 assert.ok(view.areaSpecies(42).startsWith('<span'));
 assert.ok(view.linkedNpc(r,t).startsWith('<span'));
 assert.equal(view.linkedNpc({...r,id:'other'},t),'');
 profile.artLinksV5[A.key(42,0,'normal')].path='sprites/monstericons/420.png';
 assert.ok(view.rosterSprite(species,{}).includes('Sprite not linked'));
 assert.ok(view.areaSpecies(42).includes('Checking local species icons'));
 assert.equal(profile.artLinksV5[A.key(42,0,'normal')].path,'sprites/monstericons/420.png');
});
