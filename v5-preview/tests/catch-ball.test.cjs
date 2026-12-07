const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const A=require('../v5-catch-ball.js');
const names=x=>A.advise(x).options.map(x=>x.ball);
test('normal recommendations distinguish opening and long battle with an unconditional fallback',()=>{
 assert.deepEqual(names({}),['Ultra Ball','Great Ball or Poké Ball']);
 assert.equal(names({stage:'opening'})[0],'Quick Ball');
 assert(!names({stage:'early'}).includes('Quick Ball'));
 assert.equal(names({stage:'long'})[0],'Timer Ball');
 assert(!names({stage:'long'}).includes('Quick Ball'));
 assert(!names({mode:'roamer'}).includes('Great Ball or Poké Ball'));
 assert(!names({mode:'alpha'}).includes('Great Ball or Poké Ball'));
 assert.match(A.advise({mode:'roamer'}).note,/do|waiting/);
});
test('conditions are explicit and do not imply each other or infer a bonus from mere ownership',()=>{
 assert(names({netTarget:'yes'}).includes('Net Ball'));
 assert(!names({netTarget:'yes'}).includes('Dive Ball'));
 assert(names({waterMethod:'yes'}).includes('Dive Ball'));
 assert(!names({waterMethod:'yes'}).includes('Net Ball'));
 assert(names({dark:'yes'}).includes('Dusk Ball'));
 assert(!names({dark:'unknown'}).includes('Dusk Ball'));
 assert(names({repeat:'yes'}).includes('Repeat Ball'));
 assert(!names({owned:true}).includes('Repeat Ball'));
 assert(!names({netTarget:true}).includes('Net Ball'));
});
test('special modes suppress ordinary battle recommendations even with matching criteria',()=>{
 for(const mode of ['safari','contest','special','invalid']){
  const result=A.advise({mode,stage:'opening',netTarget:'yes',dark:'yes',waterMethod:'yes',repeat:'yes'});
  assert.equal(result.kind,'restricted');assert.deepEqual(result.options,[]);
 }
 assert.match(A.advise({mode:'safari'}).note,/Safari Balls/);
});
test('loads beside the budget planner, links the selected species, and only reads manual input',()=>{
 const source=fs.readFileSync(require.resolve('../v5-catch-ball.js'),'utf8');
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const reference=fs.readFileSync(require.resolve('../v5-reference-ui.js'),'utf8');
 const renderers={'Hunting resources':()=>'<budget-original/>'};
 const c={renderers,select:(n,l,v,d)=>n+':'+d,grid:h=>h,card:(t,h)=>t+h,esc:String,L:(u,l)=>l,document:{addEventListener(){}}};
 vm.runInNewContext(source,c);
 assert.match(renderers['Hunting resources'](),/netTarget:unknown/);
 assert.match(renderers['Hunting resources'](),/<budget-original\/>/);
 assert.match(vm.runInNewContext("V5CatchBallUI.panel(['Water'])",c),/netTarget:yes[\s\S]*Net Ball/);
 assert.match(vm.runInNewContext("V5CatchBallUI.panel(['Normal'])",c),/netTarget:no/);
 assert.match(html,/<script src="v5-catch-ball.js"><\/script>/);
 assert.match(reference,/V5CatchBallUI\.panel\(x\.types\)/);
 assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\(|v5Data\(|\bsave\(/);
});
