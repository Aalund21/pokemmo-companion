const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');
test('Built-in room selection restores focus after rerender, without touching tab order',()=>{
 const selector=source.indexOf("const b=e.target.closest('[data-builtin-room],[data-builtin-layer]"),start=source.lastIndexOf("document.addEventListener('click',e=>{",selector),end=source.indexOf('// Source-listed neighbors',start);
 assert.ok(selector>=0&&start>=0&&end>selector);
 const contextStart=source.indexOf('const embeddedMapPrefs='),contextEnd=source.indexOf('// Source-listed reference layers:',contextStart);
 assert.ok(contextStart>=0&&contextEnd>contextStart);
 const u={id:'unova:striaton-city',focusMode:'map'},m={selected:'entry'},r={id:u.id};let handler,saves=0,renders=0,focus=[];
 const api={available:()=>true,room:(id,room)=>['entry','leaders'].includes(room),activeRoom:(id,selected)=>({id:selected})};
 const doc={addEventListener:(name,fn)=>{handler=fn},querySelectorAll:()=>[{dataset:{builtinRoom:'entry'},focus:()=>{throw Error('Wrong room focused')}},{dataset:{builtinRoom:'leaders'},tabIndex:0,focus(opts){focus.push({opts,render:renders,tabIndex:this.tabIndex})}}]};
 new Function('document','prefs','V5BuiltInAreaMaps','V5Atlas','rs','builtInMapPrefs','save','rerender','V','sub',source.slice(contextStart,contextEnd)+source.slice(start,end))(doc,()=>u,api,null,[r],()=>m,()=>saves++,()=>renders++,()=>({ui:{}}),'Route library');
 const click=room=>handler({target:{closest:selector=>selector.startsWith('[data-builtin-room]')?{dataset:{builtinRoom:room},closest:()=>null}:null}});
 click('leaders');assert.equal(m.selected,'leaders');assert.equal(saves,1);assert.deepEqual(focus,[{opts:{preventScroll:true},render:1,tabIndex:0}]);
 click('unknown');assert.equal(renders,1);u.focusMode='overview';click('entry');assert.equal(renders,1);assert.equal(focus.length,1);
});
