'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const cases=[
 ['twist-mountain','Twist Mountain','cheren',/Skyla.*Route 7.*stairs outside.*Cheren.*HM Surf.*on foot/],
 ['route-8','Route 8','bianca',/Dark Stone.*Nacrene.*Icirrus.*Bianca.*Tubeline Bridge.*Route 9/],
 ['route-10','Route 10','cheren',/final badge.*Cheren before the Badge Check Gates.*Bianca.*two Max Revives.*separate from the battle payout.*Victory Road/]
];
for(const [slug,area,rival,pattern] of cases)test(area+' rival card shows the story handoff',()=>{
 const id='npc:unova:'+slug+':rival-'+rival;
 const card=lookup(area,'Unova').trainers.find(t=>t.id===id);
 assert.match(card.location,pattern);
 assert.match(card.source,/pokemmo-farm-guide-walkthrough-unova/);
 assert.equal(card.rematchListed,false);
 assert.equal(card.teamVariants.length,3);
});
