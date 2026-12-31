'use strict';
// Independent reviewed directory and objective census; no location inferred.
const cases=[
 {region:'Kanto',code:'BPRE',area:'Icefall Cave',route:'kanto:icefall-cave',section:'1_113',label:'Icefall Cave · Back chamber',room:'icefall-lorelei-scene',ids:['team-rocket-grunt-1'],names:['Team Rocket Grunt'],levels:[[38,38,38]],rewards:[1216]},
 {region:'Kanto',code:'BPRE',area:'Mt. Ember',route:'kanto:mt-ember',section:'1_97',label:'Mt. Ember · section 1_97',room:'mt-ember-ruby-guards',ids:['team-rocket-grunt-4','team-rocket-grunt-5'],names:['Team Rocket Grunt','Team Rocket Grunt'],levels:[[35,35,35,35],[37,37]],rewards:[1120,1184]},
 {region:'Sinnoh',code:'CPUE',area:'Stark Mountain',route:'sinnoh:stark-mountain',section:'263',label:'Stark Mountain · Room 1',room:'stark-commanders-scene',ids:['commander-mars','commander-jupiter'],names:['Commander Mars','Commander Jupiter'],levels:[[56,56,55,55,58],[56,56,55,55,58]],rewards:[4640,4640]},
 {region:'Unova',code:'IRBO',area:'Undella Town',route:'unova:undella-town',section:'414',label:'Section 414',room:'riches-villa-scene',ids:['lady-susan','socialite-clairdonna','gentleman-zillion','veteran-trish','rich-boy-miles'],names:['Lady Susan','Socialite Clairdonna','Gentleman Zillion','Veteran Trish','Rich Boy Miles'],levels:[[61,61],[62,62,62],[63,63,63,63],[64,64,64,64,64],[65,65,65,65,65,65]],rewards:[12200,12400,12600,12800,13000]}
].map(c=>({...c,ids:c.ids.map(id=>'npc:'+c.route+':'+id)}));
function directory(c){return {unit:c.region==='Kanto'?1:32,names:Object.fromEntries(cases.filter(x=>x.code===c.code).map(x=>[x.section,x.label])),groups:Object.fromEntries(cases.filter(x=>x.code===c.code).map(x=>[x.area,[x.section]]))}}
function villa(){
 const view={kind:'native',zone:414,matrix:null,label:'Section 414',w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers:[
  {key:'414:0',type:'warp',conditional:false,arrivalKey:'412:1',destination:{name:'Undella Town',zone:412,matrix:'0'},x:.1,y:.2,label:'Exit'},
  {key:'414:actor:0',type:'actor',script:10472,label:'Relic item buyer',x:.3,y:.4},
  {key:'414:actor:1',type:'actor',script:3,label:'Draco (Villa of the Riches)',conditional:true,x:.5,y:.6}
 ]};
 const other={kind:'native',zone:412,matrix:'0',label:'Outdoor map',w:1,h:1,cells:[{x:0,y:0,size:1,id:0}],markers:[]};
 return [other,view];
}
module.exports={cases,directory,villa};
