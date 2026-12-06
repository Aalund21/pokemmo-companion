const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),M=require('../v5-built-in-area-maps.js');
const id='unova:anville-town',route={id};
test('House inspection keeps actual room artwork visible and collapses town overview and room evidence',()=>{
 for(const selected of ['interior-n','interior-sw','interior-se']){
  const h=M.render(id,{selected},null,route);
  const overview=h.indexOf('<details data-anville-town-overview>'),exterior=h.indexOf('data-builtin-view="anville-exterior"'),end=h.indexOf('</details>',overview);
  const drawing=h.indexOf('data-anville-room-drawing="'+selected+'"'),review=h.indexOf('<details data-anville-room-review>');
  assert.ok(overview>=0&&overview<exterior&&exterior<end&&end<drawing&&drawing<review);
  assert.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));
  assert.ok(h.includes('data-anville-next-sections'));
  assert.ok(h.includes('tile routing unavailable'));
 }
});
test('Exterior remains visible and calibration is collapsed',()=>{
 for(const selected of ['town','north-grass','rail-yard','station','south-edge']){
  const h=M.render(id,{selected},null,route);
  assert.ok(h.includes('data-builtin-view="anville-exterior"'));
  assert.ok(!h.includes('data-anville-town-overview'));
  assert.ok(!h.includes('data-anville-room-review'));
  assert.equal(h.includes('<details data-anville-exterior-review data-anville-map-evidence>'),['town','north-grass'].includes(selected));
 }
 assert.equal(M.anvilleCompletionReview(id,route).complete,false);
});
test('Review controls reopen an expanded parent disclosure after rerender',()=>{
 const s=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8'),start=s.indexOf("const reviewSelectors=['details[data-anville-town-overview]'");
 assert.ok(start>=0);
 const end=s.indexOf("if(b.hasAttribute('data-terrain-pilot-action'))",start);
 const reopenSource=s.slice(start,end)+'return reopen;';
 const selection=new Function('u','b',reopenSource);
 const selector='details[data-anville-exterior-review]';
 const button={dataset:{anvillePreviewAction:'progress'},closest:x=>x===selector?{open:true}:null};
 const reopen=selection({id},button);assert.deepEqual(reopen,[selector]);
 assert.deepEqual(selection({id},{...button,dataset:{builtinRoom:'station'}}),[]);
 assert.deepEqual(selection({id:'unova:route-8'},button),[]);
 const after=s.indexOf('for(const selector of reopen){',end),afterEnd=s.indexOf('if(focusAfter)',after);
 assert.ok(after>end&&afterEnd>after);
 const detail={open:false};new Function('reopen','document',s.slice(after,afterEnd))(reopen,{querySelector:q=>q===selector?detail:null});assert.equal(detail.open,true);
});
