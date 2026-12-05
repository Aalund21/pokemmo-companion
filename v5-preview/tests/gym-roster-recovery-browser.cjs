/* Run against the rebuilt, disposable hosted server dir: node test.cjs /tmp/host */
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const password='synthetic-roster-recovery-only';
async function run(){
 const host=process.argv[2];if(!host)throw Error('Pass the patched hosted bundle path');
 const {createServer}=require(path.join(path.resolve(host),'beta-server.cjs'));
 const s=createServer({password});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+s.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const c=await b.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
  const p=await c.newPage(),errors=[],alerts=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{alerts.push(d.message());await d.accept()});
  await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  try{
   await p.goto(url);const ready=()=>p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');await ready();
   const routes=()=>p.evaluate(()=>go('Dashboard','Routes'));
   await routes();const title=p.getByText('Gym roster reference & adaptive matching',{exact:true});await title.click();
   const form=x=>p.locator('[data-gym-roster-action="'+x+'"]');
   const submit=async x=>{const button=form(x).locator('button[type=submit]');if(width<500)await button.tap();else await button.click()};
   await form('gym').locator('select').selectOption('Kanto:Pewter City:Rock');await submit('gym');
   await form('observe').locator('select').selectOption('Steelix');await submit('observe');
   await form('observe').locator('select').selectOption('Aerodactyl');await submit('observe');
   await form('observe').locator('select').selectOption('Slowbro');await submit('observe');
   const notes=()=>p.evaluate(()=>V().ui.gymRosterReferenceV5);
   a.deepEqual((await notes()).observed,['Steelix','Aerodactyl','Slowbro']);
   await form('other').locator('input').fill('???');await submit('other');
   a.ok(alerts.includes('Enter an observed Pokémon name.'));
   a.deepEqual((await notes()).observed,['Steelix','Aerodactyl','Slowbro']);
   await form('other').locator('input').fill('Unlisted Pokémon');await submit('other');
   await p.getByText('No matching reference row',{exact:true}).waitFor();
   await p.getByRole('button',{name:'Remove observation: Unlisted Pokémon'}).click();
   await p.getByText(/One matching reference row/).waitFor();
   await p.evaluate(()=>{const u=V().ui.gymRosterReferenceV5;u.observed.splice(1,0,'???');u.championObserved=['Garchomp','???'];save()});
   await p.reload();await ready();await routes();
   await p.locator('[data-gym-roster-notes="gym"]').getByRole('button',{name:'Remove observation: Steelix'}).waitFor();
   a.equal(await p.getByText('Ignored 1 invalid or duplicate saved observations. Valid observations are retained.',{exact:true}).count(),2);
   await p.locator('[data-gym-roster-notes="champ"]').getByRole('button',{name:'Remove observation: Garchomp'}).click();
   a.deepEqual((await notes()).championObserved,[]);
   a.ok((await notes()).observed.includes('Steelix'));
   await p.locator('[data-gym-roster-notes="gym"]').getByRole('button',{name:'Remove observation: Slowbro'}).click();
   a.deepEqual((await notes()).observed,['Steelix','Aerodactyl']);
   await p.getByText('2 possible reference rows',{exact:true}).waitFor();
   await p.reload();await ready();await routes();
   a.deepEqual((await notes()).observed,['Steelix','Aerodactyl']);
   a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
   a.deepEqual(errors,[]);
   console.log(width,'valid match, invalid refusal, legacy recovery, one-note undo, reload and stage isolation passed');
  }finally{await c.close()}
 }}finally{await b.close();await new Promise(r=>s.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
