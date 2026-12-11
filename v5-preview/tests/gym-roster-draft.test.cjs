const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-gym-roster-draft');
test('legacy recovery preserves valid observations and never mutates stored values',()=>{
 const old=['Steelix','???','Aerodactyl',null,'  Slowbro','slowbro',{},'Unknown species'];const before=JSON.stringify(old);
 a.deepEqual(D.recover(old),{names:['Steelix','Aerodactyl','Slowbro','Unknown species'],ignored:4});a.equal(JSON.stringify(old),before);
 a.deepEqual(D.recover('Steelix'),{names:[],ignored:1});
});
test('reject invalid input before callers save and keep unknown but well-formed observations',()=>{
 for(const bad of ['???',' '.repeat(70),'x'.repeat(61),'\x00a',42])a.equal(D.add(['Steelix'],bad).ok,false);
 a.deepEqual(D.add(['Steelix'],'Unlisted Pokémon').names,['Steelix','Unlisted Pokémon']);
});
test('duplicates normalize like the matcher, and one note can be undone',()=>{
 const c=D.add(['Farfetch’d'],' FARFETCH’D ');a.equal(c.added,false);
 a.equal(D.add(['Farfetch’d'],"farfetch'd").added,true);
 a.equal(D.add(['Frost Rotom'],'rotom-frost').added,false);
 a.equal(D.add(['Frost Rotom'],'Rotom').added,true);
 a.deepEqual(D.remove(['??','Steelix','Aerodactyl'],1),{ok:true,names:['Steelix']});
 a.equal(D.remove(['Steelix'],NaN).ok,false);
});
test('six-name limit is based on recovered distinct entries',()=>{
 const old=['one','two','three','four','five','six','???','SEVEN'];
 a.equal(D.add(old,'eight').ok,false);a.equal(D.recover(old).ignored,2);
 const shorter=D.remove(old,2).names;a.equal(D.add(shorter,'eight').added,true);
});
