'use strict';
const test=require('node:test');
const verifyMachines=require('./helpers/dex-machine-fixture.cjs');

test('Kanto fossils and battle cards show sourced TMs and HMs for the selected species',()=>{
 verifyMachines([[125,12],[126,11],[128,12],[137,12],[138,10],[139,12],[140,12],[141,14],[142,13],[143,13]],
  [[125,'Volt Switch',70,100,20],[126,'Heat Wave',95,90,10],[128,'Earthquake',100,100,10],[137,'Trick Room',null,null,5],[138,'Dive',80,100,10],[139,'Waterfall',80,100,15],[140,'Stone Edge',100,80,5],[141,'Cut',50,95,30],[142,'Fly',90,95,15],[143,'Surf',90,100,15]]);
});
