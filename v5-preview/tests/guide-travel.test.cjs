'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Travel=require('../v5-travel.js');
const source=fs.readFileSync(require.resolve('../index.html'),'utf8');
const snippet=source.slice(source.indexOf('function guideTravelCard('),source.indexOf('function renderGuide()'));
const render=vm.runInNewContext(snippet+'\nguideTravelCard', {
 V5Travel:Travel, V4_LINKS:{rematch:'https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches'},
 esc:String,card:(title,body)=>title+body,L:(url,label)=>url+' '+label,
 btn:(action,label,dest)=>action+' '+label+' '+dest
});
test('guide displays a source-linked travel card for all five ports',()=>{
 for(const [region,port] of Object.entries(Travel.ports)){
  const html=render(region);
  assert.ok(html.includes(port));
  assert.ok(html.includes(Travel.source));
  assert.match(html,/Adventure\|Regional travel/);
  assert.match(html,/Adventure\|Raid reference/);
 }
 assert.equal(render('constructor'),'');
});
test('guide keeps first travel, Mom return, PC and field rules distinct',()=>{
 const html=render('Unova');
 assert.match(html,/four badges in your starting region/);
 assert.match(html,/region you came from, not to any region/);
 assert.match(html,/shared team higher/);
 assert.match(html,/Ordinary TMs stay in your bag/);
 assert.match(html,/HM items and regional key items stay/);
 assert.match(html,/field .* requires the local unlock/);
 assert.match(html,/Seasonal raids follow separate event rules/);
});
test('guide works before and after private walkthrough import and in built-in Regions',()=>{
 assert.equal((source.match(/\$\{guideTravelCard\(guideRegion\)\}/g)||[]).length,2);
 assert.equal((source.match(/\$\{guideTravelCard\(region\)\}/g)||[]).length,1);
});
