/* Local-only Chromium test. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createServer}=require('../beta-server.cjs');
async function flow(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.evaluate(()=>go('Adventure','Find items & moves'));
 const f=page.locator('form[data-wiki-acquisition-search]'),main=page.locator('#content');
 await f.locator('[name=query]').fill('false swipe');await f.locator('[name=kind]').selectOption('move');
 await f.getByRole('button',{name:'Search',exact:true}).click();
 const move=main.getByRole('button',{name:'False Swipe',exact:true});
 await move.focus();await page.keyboard.press('Enter');
 await main.getByText('False Swipe · move',{exact:true}).waitFor();
 assert.equal(await main.locator('[data-wiki-acquisition-title]').evaluate(x=>x===document.activeElement),true);
 await main.getByRole('button',{name:'TM - False Swipe',exact:true}).click();
 await main.getByText('TM - False Swipe · item',{exact:true}).waitFor();
 await main.getByRole('button',{name:'Unova · Shopping Mall Nine',exact:true}).click();
 await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();
 await main.getByRole('button',{name:'TM - False Swipe',exact:true}).waitFor();
 await page.reload();await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();
 await main.getByRole('button',{name:'Open area reference',exact:true}).click();
 await main.getByRole('heading',{name:'Shopping Mall Nine',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),'unova:shopping-mall-nine');
 await page.evaluate(()=>go('Adventure','Find items & moves'));
 await main.getByText('Shopping Mall Nine · Unova',{exact:true}).waitFor();
 for(let i=0;i<2;i++)await main.getByRole('button',{name:'Back to previous entry',exact:true}).click();
 await main.getByRole('button',{name:'Back to search results',exact:true}).click();
 assert.equal(await f.locator('[name=query]').inputValue(),'false swipe');
 assert.equal(await f.locator('[name=kind]').inputValue(),'move');
 assert.equal(await move.evaluate(x=>x===document.activeElement),true);
 await f.locator('[name=query]').fill('does not exist');await f.getByRole('button',{name:'Search',exact:true}).click();
 await main.getByText('No local matches. This does not mean the item or move is unavailable.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
 assert.deepEqual(errors,[]);
}
(async()=>{
 const server=createServer();await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 let browser;
 try{
  browser=await chromium.launch();
  for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
   const page=await browser.newPage({viewport});page.setDefaultTimeout(9000);
   try{await flow(page,'http://127.0.0.1:'+server.address().port);console.log(viewport.width+'px: move → item → shop and route link, reverse link, focus and search restored')}
   finally{await page.close()}
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
