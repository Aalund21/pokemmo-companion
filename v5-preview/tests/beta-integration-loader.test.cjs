const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('combined beta shell retains farming and loads reporting and community features in order',()=>{
 const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(scripts).size,scripts.length);
 for(const f of scripts)assert.ok(fs.existsSync(path.join(root,f)),f);
 for(const [before,after] of [['v5-unova-story-gates.js','v5-progression-gates.js'],['v5-sinnoh-story-gates.js','v5-progression-gates.js'],['v5-western-story-gates.js','v5-progression-gates.js'],['v5-progression-gates.js','v5-path-graph.js'],['v5-wiki-acquisition.js','v5-wiki-acquisition-ui.js'],['v5-wiki-navigation.js','v5-wiki-acquisition-ui.js'],['v5-route-data.js','v5-starter-dex.js'],['v5-starter-dex.js','v5-starter-dex-ui.js'],['v5-breeding-ability-reference.js','v5-starter-dex-ui.js'],['v5-ability-items.js','v5-starter-dex-ui.js'],['v5-challenge-ui.js','v5-community.js'],['v5-community.js','v5-community-ui.js'],['v5-beta.js','v5-beta-ui.js'],['v5-beta-ui.js','v5-context-feedback.js'],['v5-context-feedback.js','v5-context-feedback-ui.js']]){
  assert.ok(scripts.indexOf(before)>=0&&scripts.indexOf(before)<scripts.indexOf(after),before+' before '+after);
 }
 assert.match(html,/Farming & training beta tools/);
 assert.ok(html.indexOf('src="v5-context-feedback-ui.js"')<html.lastIndexOf('restoreProfile();'));
});
