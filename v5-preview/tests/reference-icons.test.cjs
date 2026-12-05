const test=require('node:test'),assert=require('node:assert/strict'),I=require('../v5-reference-icons.js');
test('original built-in icons use local inline SVG and explicit neutral labels',()=>{
 for(const kind of ['item','hidden','gift','reward','trainer','species','alpha','swarm','pheno','rotation']){
  const h=I.icon(kind);assert.ok(h.includes('data-reference-icon="'+kind+'"'));assert.match(h,/interface symbol, not game artwork/);assert.match(h,/<svg/);assert.doesNotMatch(h,/<img|https?:|blob:|<script/);
 }
 assert.equal(I.icon('constructor'),'');assert.equal(I.icon('<img onerror=x>'),'');
});
test('collectible category fallback preserves known categories and ignores untrusted markup',()=>{
 for(const kind of ['item','hidden','gift','reward'])assert.equal(I.collectible({kind}),I.icon(kind));
 assert.equal(I.collectible({kind:'<script>'}),I.icon('item'));assert.equal(I.collectible(null),I.icon('item'));
});
test('hosted loader precedes artwork UI and reference fallback retains reviewed sprite preference',()=>{
 const fs=require('node:fs'),p=require('node:path'),read=x=>fs.readFileSync(p.join(__dirname,'..',x),'utf8');
 const html=read('index.html'),ui=read('v5-art-ui.js');
 assert.ok(html.indexOf('src="v5-reference-icons.js"')>=0);
 assert.ok(html.indexOf('src="v5-reference-icons.js"')<html.indexOf('src="v5-art-ui.js"'));
 assert.ok(ui.includes("return path?compact(path):V5ReferenceIcons.collectible(item)"));
 assert.ok(ui.includes("return path?compact(path):V5ReferenceIcons.icon('trainer')"));
});
