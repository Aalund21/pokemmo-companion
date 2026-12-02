const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-evidence.js');
test('owned name mapping never guesses form IDs or original trainer',()=>{const r=A.ownedFlags(['Bulbasaur','Ivysaur'],[{species_name:'Bulbasaur',species_id:999,shiny:true,alpha:false},{species_name:'Ivysaur',alpha:true,shiny:'false'},{species_name:'Unknown form'}]);assert.deepEqual(r.flags,{1:{seen:true,shiny:true},2:{seen:true,alpha:true}});assert.deepEqual(r.unmatched,['unknown form']);assert.deepEqual(A.mergeFlags({1:{ot:true,alpha:true},3:{seen:true}},r.flags),{1:{ot:true,alpha:true,seen:true,shiny:true},2:{seen:true,alpha:true},3:{seen:true}})});
test('log scanning creates candidates only and excludes obvious private lines',()=>{const r=A.scan('whisper: Alpha secret\nTrainer defeated\nBerry watered\nnoise');assert.equal(r.matched,2);assert.equal(r.rows[0].line,2);assert.deepEqual(r.rows[1].kinds,['berry']);assert.equal(r.skipped,1);assert.throws(()=>A.scan('x'.repeat(12000001)))});
test('reviewed event dedupes and excludes raw source text',()=>{const input={kind:'battle',label:'Reviewed trainer victory',at:'2020-01-01T00:00:00Z',raw:'secret'};const a=A.append([],input);assert.equal(a.rows.length,1);assert.equal(A.append(a.rows,input).duplicate,true);assert.ok(!JSON.stringify(a).includes('secret'));assert.throws(()=>A.append([], {...input,kind:'invalid'}));assert.throws(()=>A.append([], {...input,at:'invalid'}))});

test('strict log preview admits only recognized channel envelopes, never private or unknown channels',()=>{
 const x=A.structuredScan('[12:34:56] [Battle] Trainer defeated!\r\n[Whisper] Alpha secret\n[Global] I caught Pikachu\n[System] Berry watered\nTrainer defeated\n[Battle] Pikachu used Thunderbolt!\n[Battle] incomplete');
 assert.equal(x.rows.length,3);assert.equal(x.rows[0].printedTime,'12:34:56');assert.deepEqual(x.rows.map(r=>r.channel),['battle','system','battle']);assert.equal(x.partial,true);
 assert.ok(!JSON.stringify(x).includes('Alpha secret'));assert.ok(!JSON.stringify(x).includes('I caught Pikachu'));
});
test('incremental parser retains partial lines, handles split CRLF and discards oversized lines until newline',()=>{
 let q=A.streamChunk(A.streamState(),'[Battle] Trainer def');assert.equal(q.rows.length,0);
 q=A.streamChunk(q.state,'eated!\r');assert.equal(q.rows.length,0);
 q=A.streamChunk(q.state,'\n[System] '+ 'x'.repeat(2100));assert.equal(q.rows.length,1);assert.equal(q.rows[0].line,1);assert.equal(q.state.discard,true);
 q=A.streamChunk(q.state,'[Battle] Trainer defeated\n[System] Berry watered\n');assert.equal(q.rows.length,1);assert.equal(q.rows[0].line,3);
});
