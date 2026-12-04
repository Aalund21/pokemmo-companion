const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-fly-area-adapter.js'),R=require('../v5-route-alternatives.js'),F=require('../v5-fly-approach.js');
const region='Kanto',key=(r,a)=>JSON.stringify([r,a]),n=a=>key(region,a),edge=(name,requires=[],extra={})=>({name,requires,direction:'East',...extra});
const routes=[{name:'A',connections:[edge('B'),edge('C',['Surf']),edge('X',[],{requirementsUnknown:true}),edge('Y',[],{direction:'Fly'})]},{name:'B',connections:[edge('D')]},{name:'C',connections:[edge('D')]},{name:'D',connections:[]},{name:'E',connections:[]},{name:'X',connections:[]},{name:'Y',connections:[]}].map(x=>({...x,region,source:{url:'test'}}));
const engine=(status=[],data=routes)=>A.buildFlyAreaPlanner({routes:data,graphApi:{key},alternativesApi:R,flyApi:F,context:{status}}),stops=(...names)=>names.map(x=>({id:n(x),count:1})),fly=[{region,ability:'Fly',available:true}];
test('directed order preserves unplaced stops and does not treat unknown or Fly edges as walking',()=>{
 const q=engine(fly).itinerary({from:n('A'),stops:stops('B','C','D','E','X','Y'),departureAccess:true,landings:[{areaId:n('C'),unlocked:true}]});
 a.equal(JSON.stringify(q.legs.map(x=>x.to)),JSON.stringify([n('B'),n('D')]));a.equal(q.unplaced.length,4);a.equal(q.flights,0);
 a.equal(q.legs[1].from,n('B'));a.equal(q.walkingTransitions,2);
});
test('Fly requires regional field use, departure and landing; later legs walk',()=>{
 const input={from:n('A'),stops:[{id:n('C'),count:2},{id:n('D'),count:1}],departureAccess:true,landings:[{areaId:n('C'),unlocked:true}]};
 const q=engine(fly).itinerary(input);a.equal(q.legs[0].method,'fly');a.equal(q.legs[1].method,'walk');a.equal(q.flights,1);a.equal(q.walkingTransitions,1);
 for(const v of [engine().itinerary(input),engine(fly).itinerary({...input,departureAccess:false}),engine(fly).itinerary({...input,landings:[{areaId:n('C'),unlocked:false}]})])a.equal(v.flights,0);
});
test('bounded itinerary keeps later stops and respects regional Surf access',()=>{
 const q=engine().itinerary({from:n('A'),stops:stops('B','C','D'),maxStops:1});a.equal(q.legs.length,1);a.ok(q.unplaced.every(x=>x.status==='limit'));
 const v=engine([{region,ability:'Surf',available:true}]).itinerary({from:n('A'),stops:stops('C')});a.equal(v.legs[0].to,n('C'));
});
test('divided area review is reused for crossings and future departure side is unknown',()=>{
 const data=[{name:'A',connections:[edge('B')]},{name:'B',connections:[edge('C')],throughReview:[{from:'A',to:'C',requirementMode:'mandatory',requires:['Surf']}]},{name:'C',connections:[]}].map(x=>({...x,region,source:{url:'test'}}));
 const e=engine([{region,ability:'Surf',available:true}],data),q=e.itinerary({from:n('A'),stops:stops('C')});a.equal(q.legs[0].steps.length,2);a.ok(q.legs[0].steps[1].requires.includes('Surf'));
 const v=e.itinerary({from:n('A'),stops:stops('B','C')});a.equal(v.legs.length,1);a.equal(v.unplaced[0].id,n('C'));
 a.equal(engine([],data).itinerary({from:n('A'),stops:stops('C')}).legs.length,0);
 a.ok(e.routeOptions(n('A'),n('C')).available.length>0);
});
