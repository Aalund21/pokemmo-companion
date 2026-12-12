'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{areaOrientationMarkup:H}=require('../v5-area-browser.js');
test('area search guidance points to the existing single area entry',()=>{a.match(H('search'),/Choose a region and area/);a.match(H('search'),/map, trainers, Pokémon, items and exits/);});
test('area guidance explains existing map return without adding actions',()=>{const h=H('area');a.match(h,/Map Overview/);a.match(h,/Return to area reference/);a.match(h,/selected section and filters/);a.ok(!/<button|<a |<form/.test(h));});
test('orientation omitted from trainer or unsupported screens',()=>{a.equal(H('trainer'),'');a.equal(H('other'),'');});
