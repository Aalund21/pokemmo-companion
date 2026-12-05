// Run with Playwright Chromium available: node scripts/check-v5-keyboard-navigation.cjs [checkout].
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(process.argv[2]??path.join(__dirname,".."));
const {createServer}=require(path.join(root,"v5-preview","beta-server.cjs"));

async function inspect(browser,origin,width,height){
 const page=await browser.newPage({viewport:{width,height}});
 page.setDefaultTimeout(12000);
 const problems=[];
 page.on("pageerror",error=>problems.push(error.message));
 const env=()=>page.evaluate(()=>{
  const scrolling=document.scrollingElement,active=document.activeElement;
  return {focus:active?.id||active?.tagName,focusValue:active?.dataset?.value,activeModule:document.querySelector("#nav button.active")?.textContent.trim(),
   activeSection:document.querySelector("#vsub button.active")?.textContent.trim(),
   currentModule:document.querySelector("#nav button.active")?.getAttribute("aria-current"),
   currentSection:document.querySelector("#vsub button.active")?.getAttribute("aria-current"),
   selectedSection:document.querySelector("#vsub button.active")?.getAttribute("aria-selected"),
   horizontalOverflow:scrolling.scrollWidth-scrolling.clientWidth};
 });
 async function activate(selector,expected){
  const control=page.locator(selector);
  await control.focus();
  assert.equal(await control.evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press("Enter");
  await page.locator(expected).waitFor();
  // Wait until the navigation frame and scroll restoration complete.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  return env();
 }
 try{
  await page.goto(origin);
  await page.locator('#nav button[data-value="Dashboard"].active').waitFor();
  const adventure=await activate('#nav button[data-value="Adventure"]','#nav button[data-value="Adventure"].active');
  // Secondary tools are deliberately collapsed; exercise the keyboard disclosure before activating one.
  const disclosure=page.locator('#vsub .vsub-more summary');
  await disclosure.focus();
  assert.equal(await disclosure.evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press("Enter");
  assert.equal(await page.locator('#vsub .vsub-more').getAttribute('open'),'');
  await page.locator('#vsub [data-vsub-search]').focus();
  await page.keyboard.type('playthrough');
  await page.locator('#vsub button[data-value="Adventure|Playthrough"]').waitFor({state:'visible'});
  const playthrough=await activate('#vsub button[data-value="Adventure|Playthrough"]','#vsub button[data-value="Adventure|Playthrough"].active');
  assert.equal(adventure.focusValue,"Adventure");
  assert.equal(adventure.currentModule,"true");
  assert.equal(playthrough.activeSection,"Playthrough");
  assert.equal(playthrough.focusValue,"Adventure|Playthrough");
  assert.equal(playthrough.currentSection,"page");
  assert.equal(playthrough.currentModule,"true");
  assert.equal(playthrough.horizontalOverflow,0);
  await page.keyboard.press("Tab");
  const nextFocus=await page.evaluate(()=>document.activeElement?.id||document.activeElement?.textContent.trim()||document.activeElement?.tagName);
  assert.notEqual(nextFocus,"Guide");
  assert.notEqual(nextFocus,"BODY");
  await page.reload();
  await page.locator('#vsub button[data-value="Adventure|Playthrough"].active').waitFor();
  const reloaded=await env();
  assert.equal(reloaded.currentSection,"page");
  assert.equal(reloaded.currentModule,"true");
  assert.equal(reloaded.horizontalOverflow,0);
  assert.equal(await page.locator("#nav [aria-current]").count(),1);
  assert.equal(await page.locator("#vsub [aria-current]").count(),1);
  assert.deepEqual(problems,[]);
  return {width,height,adventure,playthrough,nextFocus,reloaded};
 }finally{await page.close()}
}
(async()=>{
 const server=createServer();
 await new Promise((res,rej)=>{server.once("error",rej);server.listen(0,"127.0.0.1",res)});
 let browser;
 try{
  browser=await chromium.launch();
  for(const [w,h] of [[320,740],[390,844],[1280,900]])console.log(JSON.stringify(await inspect(browser,"http://127.0.0.1:"+server.address().port,w,h)));
 }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
