'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.MAP_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390]){
   const page=await browser.newPage({viewport:{width,height:844}});
   try{
    const refs={region:'Unova',area:'Anville Town',requestedArea:'Anville Town',
     trainers:[{id:'selected',name:'Selected Trainer',team:[{species:'Lillipup',level:10}]}],
     npcs:[{id:'unrelated',name:'Unrelated town NPC',role:'Other town activity'}],
     gifts:[{id:'rare',name:'Rare Candy',location:'From the linked character'},{id:'unrelated',name:'Unrelated gift'}],
     shops:[{name:'Linked shop',floor:'3F',items:['Potion']},{name:'Unrelated shop',floor:'3F',items:['Town-wide stock']}],
     trades:[{id:'unrelated',name:'Unrelated trade'}],randomRewards:[{name:'Unrelated random reward'}],
     scriptLinks:{3097:'selected'},roleLinks:{
      'gift-marker':{kind:'gift',id:'rare',script:9,name:'Linked gift NPC'},
      'floor-only':{kind:'shop',floor:'3F',script:10,name:'Named floor only'},
      'shop-marker':{kind:'shop',floor:'3F',shopName:'Linked shop',script:10,name:'Linked shop'}
     }};
    const regional={...refs,region:'Kanto',area:'Route 3',requestedArea:'Route 3'};
    await page.route('http://fixture.local/**',route=>{
     const url=new URL(route.request().url());
     if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
     if(url.pathname.includes('npc-references'))return route.fulfill({json:url.pathname.includes('/v122/')?refs:regional});
     return route.abort();
    });
    await page.goto('http://fixture.local/');
    await page.addScriptTag({path:path.join(__dirname,'../v5-map-npc-card.js')});
    await page.evaluate(()=>{globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json())});
    const card=page.getByRole('dialog',{name:'NPC card'});
    const open=(type,key,script)=>page.evaluate(marker=>testCard.open('Anville Town',marker),{type,key,script,label:'Native interactable · script 7'});
    const read=async pattern=>{
     const value=await card.innerText();
     assert.match(value,pattern);
     assert.doesNotMatch(value,/Other area references|Unrelated|Town-wide stock|Native record|script 7|Talk \/ show \/ receive|Trades \/ exchanges|Random rewards/i);
     const s=await card.boundingBox(); assert.ok(s.x>=0&&s.x+s.width<=width);
     await card.getByRole('button',{name:'Close NPC card'}).click();
    };
    await open('interactable','418:interactable:1',7);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','trainer-marker',3097);
    await read(/Selected Trainer[\s\S]+Lillipup/);
    await open('actor','gift-marker',9);
    await read(/Linked gift NPC[\s\S]+Rare Candy/);
    await open('actor','gift-marker',8);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','floor-only',10);
    await read(/What happens here hasn’t been verified yet/);
    await open('actor','shop-marker',10);
    await read(/Linked shop[\s\S]+Potion/);
    await page.evaluate(()=>{document.querySelector('main').replaceChildren();globalThis.testCard=V5MapNpcCard.mount(document.querySelector('main'),r=>r.json(),undefined,undefined,'Kanto')});
    await page.evaluate(()=>testCard.open('Route 3',{type:'regional',label:'Native object',section:'Route 3'}));
    await read(/What happens here hasn’t been verified yet/);
    await page.evaluate(()=>testCard.open('Route 3',{type:'regional',nativeTrainerName:'Selected Trainer',section:'Route 3'}));
    await read(/Selected Trainer[\s\S]+Lillipup/);
   }finally{await page.close()}
  }
  console.log('Marker-only dialog passed at 320px and 390px.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
