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
