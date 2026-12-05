const test=require('node:test'),a=require('node:assert/strict'),S=require('../v5-artwork-sources.js');
test('source status distinguishes original bundled content from unresolved or private artwork',()=>{
 a.equal(S.bundled('interface'),true);a.equal(S.bundled('maps'),true);a.equal(S.status('maps'),'bundled-partial');
 for(const id of ['local','pokeapi','provider','unknown'])a.equal(S.bundled(id),false);
 a.equal(S.status('pokeapi'),'rights-review');a.equal(S.status('local'),'private-only');
 const rows=S.catalog();a.equal(new Set(rows.map(x=>x.id)).size,rows.length);rows[0].status='changed';a.equal(S.status('interface'),'bundled');
});
