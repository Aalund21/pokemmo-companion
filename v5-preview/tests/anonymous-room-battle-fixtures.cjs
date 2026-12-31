'use strict';
const U=require('./unova-room-appearance-fixtures.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
const cases=require('./anonymous-room-battle-fixtures.json');
function fixture(c){
 if(c.fixture==='unova'){const f=U.fixture(U.groups.find(row=>row[1]===c.room));return {...f,region:'Unova',id:String(f.zone),r:{name:f.area},isUnova:true};}
 return R.fixture([c.routeId,c.room]);
}
module.exports={cases,fixture};
