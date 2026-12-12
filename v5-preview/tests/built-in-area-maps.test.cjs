const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const id='unova:striaton-city';
test('built-in map is exact area only and distinguishes unverified geometry',()=>{
 a.equal(M.available(id),true);a.equal(M.available('unova:route-2'),false);a.equal(M.render('unova:route-2'),'');a.equal(M.room('kanto:striaton-city','entry'),null);
 const h=M.render(id);a.match(h,/post-progression/);a.match(h,/Not to scale/);a.match(h,/not mapped/);a.match(h,/Reception &amp; entrance/);a.match(h,/Leader platform/);a.doesNotMatch(h,/<img|blob:|https?:/);
});
test('selected room and separate layers change only the diagram presentation',()=>{
 const h=M.render(id,{selected:'leaders',symbols:false,landmarks:true});a.match(h,/data-builtin-room="leaders" aria-pressed="true"/);a.match(h,/Type symbols off/);a.match(h,/Landmarks on/);a.match(h,/Raised central platform/);a.doesNotMatch(h,/#70bc6c/);
 const k=M.render(id,{selected:'invalid',symbols:true,landmarks:false});a.match(k,/data-builtin-room="entry" aria-pressed="true"/);a.match(k,/#70bc6c/);a.doesNotMatch(k,/#bd9660/);
});
test('route library loader and view expose built-in maps without imports',()=>{
 const fs=require('node:fs'),p=require('node:path'),read=f=>fs.readFileSync(p.join(__dirname,'..',f),'utf8'),index=read('index.html'),ui=read('v5-route-library-ui.js');
 a.ok(index.indexOf('src="v5-built-in-area-maps.js"')>=0);a.ok(index.indexOf('src="v5-built-in-area-maps.js"')<index.indexOf('src="v5-route-library-ui.js"'));a.match(ui,/mode==='map'\)return focusBar\(area\)\+builtInMapPanel\(area\)/);a.match(ui,/No built-in area map available yet/);
});

const Atlas=require('../v5-atlas.js'),relic='unova:relic-castle';
test('Relic Castle exposes all recorded floors without claiming complete tile geometry',()=>{
 a.equal(M.available(relic,Atlas),true);a.equal(M.available('unova:desert-resort',Atlas),false);
 a.equal(M.room(relic,'rc-c-1f-fossil',Atlas).floor,'1F');a.equal(M.room(id,'rc-c-1f-fossil',Atlas),null);
 const h=M.render(relic,{},Atlas);a.match(h,/11 recorded chamber views across 6 floors/);a.match(h,/1F · Entrance floor/);a.match(h,/not full floors or a walkable grid/);
 for(const floor of ['1F','B1F','B2F','B3F','B4F','B5F'])a.ok(h.includes('>'+floor+'</button>'));
 a.equal((h.match(/data-builtin-view=/g)||[]).length,2);
 a.equal(M.render('unova:desert-resort',{},Atlas),'');
});
test('Relic views isolate chamber and floor, switch projection, and hide landmarks',()=>{
 const h=M.render(relic,{selected:'rc-c-b1-revive'},Atlas);
 a.match(h,/B1F · Revive chamber/);a.match(h,/data-builtin-view="rc-c-b1-revive-ground"/);a.doesNotMatch(h,/data-builtin-view="rc-b5-story-ground"/);a.match(h,/Approximate top-down/);
 const k=M.render(relic,{selected:'rc-c-b1-revive',perspective:true,landmarks:false},Atlas);
 a.match(k,/data-builtin-view="rc-c-b1-revive"/);a.match(k,/Original screen-perspective trace/);a.doesNotMatch(k,/<circle/);a.match(k,/Landmarks off/);
 const f=M.render(relic,{selected:'rc-b3-landing'},Atlas);a.match(f,/No ground projection for this view/);
 a.match(M.render(relic,{selected:'leaders'},Atlas),/1F · Entrance floor/);
});
test('new area preferences preserve the existing gym state and isolate selections',()=>{
 const fs=require('node:fs'),p=require('node:path'),vm=require('node:vm');
 const ui=fs.readFileSync(p.join(__dirname,'../v5-route-library-ui.js'),'utf8');
 const fn=vm.runInNewContext(ui.slice(ui.indexOf('function builtInMapPrefs('),ui.indexOf('function builtInMapPanel('))+'\nbuiltInMapPrefs;');
 const u={builtInMapV5:{selected:'leaders',landmarks:false}};
 fn(u,relic).selected='rc-b5-story';fn(u,relic).perspective=true;
 a.equal(fn(u,id).selected,'leaders');a.equal(fn(u,id).landmarks,false);
 a.equal(fn(u,relic).selected,'rc-b5-story');a.equal(fn(u,id).perspective,undefined);
});

const tower='unova:dragonspiral-tower',record=require('../routes/unova-dragonspiral-tower.json');
test('Dragonspiral built-in map uses exact recorded route and separate local 3F surfaces',()=>{
 a.equal(M.available(tower,Atlas,record),true);a.equal(M.available(tower,Atlas),false);a.equal(M.available('unova:route-8',Atlas,record),false);
 a.equal(M.room(tower,'3f-shiny-platform',Atlas,record).cols,6);
 const h=M.render(tower,{},Atlas,record);a.match(h,/5 separate observed local surfaces/);a.match(h,/not complete floors or a walkable grid/);a.match(h,/Shiny Stone pickup message/);a.match(h,/Requires Surf/);a.match(h,/not an ordinary stair or reversible link/);a.match(h,/5F ring path landmarks/);a.equal((h.match(/data-builtin-view=/g)||[]).length,1);
 const k=M.render(tower,{selected:'3f-lower-central-strip',landmarks:false},Atlas,record);a.match(k,/data-builtin-view="3f-lower-central-strip"/);a.doesNotMatch(k,/<circle/);a.match(k,/Landmarks off/);
 a.equal(M.render(tower,{},Atlas,{...record,id:'unova:route-8'}),'');
});

const celestial='unova:celestial-tower',ct=require('../routes/unova-celestial-tower.json');
test('Celestial Tower uses exact recorded floor links and separate rooftop references',()=>{
 a.equal(M.available(celestial,Atlas,ct),true);a.equal(M.available(celestial,Atlas),false);
 a.equal(M.available(tower,Atlas,ct),false);a.equal(M.room(celestial,'ct-roof',Atlas,ct).floor,'Rooftop');
 a.equal(M.room(tower,'ct-roof',Atlas,record),null);
 const h=M.render(celestial,{},Atlas,ct);
 a.match(h,/data-celestial-floor-map/);a.match(h,/data-builtin-room="ct-1f" aria-pressed="true"/);
 a.match(h,/Directions to the rooftop bell/);a.match(h,/1F:<\/b>.*circular staircase/);
 a.match(h,/Rooftop · HM Defog/);a.match(h,/exact tile not mapped/);
 a.doesNotMatch(h,/<img|data:image|U-video-2|live tracking/);
 const k=M.render(celestial,{selected:'ct-3f',landmarks:false},Atlas,ct);
 a.match(k,/data-builtin-room="ct-3f" aria-pressed="true"/);a.doesNotMatch(k,/<li><b>2F:/);
 a.match(k,/<li><b>3F:/);a.match(k,/<li><b>Rooftop:/);a.doesNotMatch(k,/HM Defog/);
 const roof=M.render(celestial,{selected:'ct-roof'},Atlas,ct);
 a.equal((roof.match(/<li>/g)||[]).length,1);a.match(roof,/<li><b>Rooftop:/);
});
test('Celestial Tower directions stop before an unreviewed forward connection',()=>{
 const interrupted={...ct,gameplayEvidence:{...ct.gameplayEvidence,transitions:ct.gameplayEvidence.transitions.filter(t=>t.from!=='2F')}};
 const h=M.render(celestial,{landmarks:false},Atlas,interrupted);
 a.match(h,/Next connection unverified/);a.match(h,/<li><b>2F:/);a.doesNotMatch(h,/<li><b>3F:/);
 const fromAbove=M.render(celestial,{selected:'ct-3f'},Atlas,interrupted);
 a.match(fromAbove,/<li><b>Rooftop:/);a.doesNotMatch(fromAbove,/<li><b>2F:/);
 const reversed={...ct,gameplayEvidence:{...ct.gameplayEvidence,transitions:ct.gameplayEvidence.transitions.map(t=>({...t,from:t.to,to:t.from}))}};
 a.doesNotMatch(M.render(celestial,{},Atlas,reversed),/<li><b>2F:/);
});

test('historical Route 8 winter traces are separate views, not a shared grid',()=>{
 const r=require('../routes/unova-route-8.json');
 a.equal(M.available(r.id,Atlas,r),true);a.equal(M.available(r.id,Atlas,record),false);
 for(const selected of ['r8-sign','r8-pond','r8-gate']){
  a.equal(M.room(r.id,selected,Atlas,r).id,selected);
  const html=M.render(r.id,{selected},Atlas,r);
  a.match(html,new RegExp('data-builtin-view="'+selected+'"'));a.match(html,/no shared tile origin/);
  a.equal((html.match(/data-builtin-view=/g)||[]).length,1);
 }
 a.doesNotMatch(M.render(r.id,{landmarks:false},Atlas,r),/<ol>/);
});
test('historical Icirrus Gym diagram preserves five observed sections and switch disclosure',()=>{
 const r=require('../routes/unova-icirrus-city.json');
 a.equal(M.available(r.id,Atlas,r),true);a.equal(M.available(r.id,Atlas,record),false);
 for(let n=0;n<5;n++){const selected='ice-'+n,html=M.render(r.id,{selected},Atlas,r);a.match(html,new RegExp('data-builtin-view="'+selected+'"'));a.match(html,/not a calibrated ice puzzle tile map/)}
 a.match(M.render(r.id,{selected:'ice-2'},Atlas,r),/Observed guide rotation/);
 a.doesNotMatch(M.render(r.id,{selected:'ice-2',symbols:false},Atlas,r),/Observed guide rotation/);
});
