const test=require('node:test'),a=require('node:assert/strict'),I=require('../v5-item-art-names.js'),S=require('../v5-artwork-sources.js');
test('exact name catalog resolves classic balls and legacy labels without conflating unknown variants',()=>{
 a.ok(I.count>=2000);
 for(const [name,id] of [['Poké Ball','poke-ball'],['Great Ball','great-ball'],['Ultra Ball','ultra-ball'],['Potion','potion'],['Rare Candy','rare-candy'],['Revive','revive'],['TinyMushroom','tiny-mushroom'],['TwistedSpoon','twisted-spoon'],['Parlyz Heal','paralyze-heal']])a.equal(I.identifier(name),id);
 for(const name of ['S.S. Ticket','TM - Return','<script>','constructor',null])a.equal(I.identifier(name),null);
});
test('item image references use pinned provider paths, attribution and safe missing matches',()=>{
 const r=S.itemReference('Rare Candy',I),h=S.itemMarkup(r);a.match(r.url,/d7b009d97244ac1454f6ef44ed808ad5b9f8edab\/sprites\/items\/rare-candy\.png$/);
 a.match(h,/data-item-art="rare-candy"/);a.match(h,/loading="lazy"/);a.match(h,/referrerpolicy="no-referrer"/);a.match(h,/© Pokémon/);
 a.equal(S.itemReference('unresolved item',I),null);a.equal(S.itemMarkup({...r,url:'https://evil.invalid/a.png'}),'');a.equal(S.itemMarkup(null),'');
});
