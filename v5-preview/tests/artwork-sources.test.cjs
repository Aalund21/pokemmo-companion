const test=require('node:test'),a=require('node:assert/strict'),S=require('../v5-artwork-sources.js');
test('source status distinguishes original bundled content from unresolved or private artwork',()=>{
 a.equal(S.bundled('interface'),true);a.equal(S.bundled('maps'),true);a.equal(S.status('maps'),'bundled-partial');
 for(const id of ['local','pokeapi','provider','unknown'])a.equal(S.bundled(id),false);
 a.equal(S.status('pokeapi'),'rights-review');a.equal(S.status('local'),'private-only');
 const rows=S.catalog();a.equal(new Set(rows.map(x=>x.id)).size,rows.length);rows[0].status='changed';a.equal(S.status('interface'),'bundled');
});
test('gallery links are verified exact species references, not guessed URLs or forms',()=>{
 a.equal(S.gallery('Ariados'),'https://pokemondb.net/artwork/ariados');
 a.equal(S.gallery('Lucario'),'https://pokemondb.net/artwork/lucario');
 for(const name of ['Mega Lucario','Ariados shiny','constructor','<script>',null])a.equal(S.gallery(name),null);
});
test('official artwork uses national identity, not local form IDs, and credits the owner',()=>{
 const fs=require('node:fs'),p=require('node:path'),html=fs.readFileSync(p.join(__dirname,'../index.html'),'utf8');
 const names=html.match(/const names=\x60([^\x60]+)\x60/)[1].split(/\s+/).map(x=>x.replaceAll('_',' '));
 a.equal(names.length,649);
 const ariados=S.officialReference('Ariados',names),lucario=S.officialReference('Lucario',names);
 a.equal(ariados.id,168);a.equal(lucario.id,448);
 a.equal(ariados.url,'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/168.png');
 a.match(lucario.credit,/© The Pokémon Company/);
 for(const name of ['Mega Lucario','Shiny Ariados','constructor','<script>'])a.equal(S.officialReference(name,names),null);
 a.equal(S.officialReference('Ariados',names.slice(0,200)),null);
 const duplicate=names.slice();duplicate[0]='Ariados';a.equal(S.officialReference('Ariados',duplicate),null);
});
test('four official artwork variants retain source, use real shiny paths and distinguish Alpha overlay',()=>{
 const fs=require('node:fs'),p=require('node:path'),html=fs.readFileSync(p.join(__dirname,'../index.html'),'utf8');
 const names=html.match(/const names=\x60([^\x60]+)\x60/)[1].split(/\s+/).map(x=>x.replaceAll('_',' '));
 for(const variant of ['normal','shiny','alpha','shiny-alpha']){
  const ref=S.officialReference('Lucario',names,variant),h=S.markup(ref,160);
  a.equal(ref.id,448);a.equal(ref.shiny,variant.includes('shiny'));a.equal(ref.alpha,variant.includes('alpha'));
  a.equal(ref.url.includes('/shiny/'),ref.shiny);a.equal(h.includes('drop-shadow'),ref.alpha);
  a.match(h,/loading="lazy"/);a.match(h,/referrerpolicy="no-referrer"/);a.match(h,/© The Pokémon Company/);
 }
 a.equal(S.officialReference('Lucario',names,'secret'),null);
 a.equal(S.markup({...S.officialReference('Lucario',names),url:'https://evil.invalid/448.png'}),'');
});
