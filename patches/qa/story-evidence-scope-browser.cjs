const assert=require('node:assert/strict'), {chromium}=require('playwright');
// Manual browser QA against a hosted-branch checkout; synthetic data only.
const {resolve}=require('node:path');
if (!process.argv[2]) throw Error('Pass the hosted checkout v5-preview directory');
const {createServer}=require(resolve(process.argv[2],'beta-server.cjs'));
(async()=>{
const s=createServer(); await new Promise(ok=>s.listen(0,'127.0.0.1',ok)); let browser;
try{
browser=await chromium.launch();
for(const width of [390,1280]){
const page=await browser.newPage({viewport:{width,height:900}}); let dialogMode='dismiss', dialogs=[], errors=[];
page.on('pageerror', e=>errors.push(e.message));
page.on('dialog',async d=>{dialogs.push(d.message());await d[dialogMode]()});
await page.goto('http://127.0.0.1:'+s.address().port);
const open=()=>page.evaluate(()=>{
const r=V5Routes.find(x=>x.id==='unova:dreamyard');r.trainers=r.trainers.filter(t=>t.id!=='npc:unova:dreamyard:grunt-2');
go('Adventure','Playthrough');
});
await open();
const newForm=page.locator('form[data-challenge=new]');
await newForm.locator('[name=at]').fill('2025-01-01T00:00');
await newForm.locator('button[type=submit]').click();
const area=page.locator('form[data-challenge=area]');
await area.locator('[name=area]').selectOption('unova:dreamyard');
await area.locator('button[type=submit]').click();
const form=page.locator('form[data-v5-story-evidence]');
const opts=await form.locator('[name=objective] option').evaluateAll(ns=>ns.map(n=>[n.value,n.textContent]));
const optsStory=opts.filter(o=>o[1].startsWith('story ·'));
assert.equal(optsStory.length,1,JSON.stringify(opts));
const key=optsStory[0][0];
async function submit(evidence,at){
await form.locator('[name=objective]').selectOption(key);
await form.locator('[name=outcome]').selectOption('story-victory');
await form.locator('[name=at]').fill(at);
await form.locator('[name=evidence]').fill(evidence);
await form.locator('[name=confirmed]').check();
await form.locator('button[type=submit]').click();
}
const history=()=>page.evaluate(()=>V().drafts.storyEvidenceV5);
await submit('Synthetic grunt victory','2025-01-02T00:00');
let [initial]=await history(); assert.equal(typeof initial.scope,'string'); assert.deepEqual(dialogs,[]);
await page.reload(); await open(); assert.deepEqual(await history(),[initial]);
assert.equal(await form.locator('[name=objective] option').evaluateAll((ns,k)=>ns.some(n=>n.value===k),key),false);
await page.evaluate(()=>{delete V().drafts.storyEvidenceV5[0].scope;save();rerender()});
await submit('Synthetic legacy re-review','2025-01-02T00:01');
assert.match(dialogs.at(-1),/Re-review this exact story action/);assert.equal((await history())[0].scope,undefined);
dialogMode='accept';await submit('Synthetic accepted re-review','2025-01-02T00:01');
const h=await history();assert.equal(h.length,1);assert.equal(h[0].scope,initial.scope);assert.match(h[0].evidence,/accepted/);
await page.reload();await open();assert.deepEqual(await history(),h); assert.deepEqual(errors,[]);
console.log('Dreamyard story evidence save, reload, legacy cancel, confirm, and reload passed at '+width+' px');
await page.close();
}
}finally{await browser?.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
