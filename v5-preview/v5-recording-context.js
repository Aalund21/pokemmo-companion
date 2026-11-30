/* Explicit recording context. Exact geometry is a conservative compatibility gate. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5RecordingContext=a})(globalThis,function(){
'use strict';
const devices=['legacy','PC','iPhone','iPad','Android','Other'],weather=['unknown','Clear','Rain','Snow','Fog','Other'],seasons=['unknown','Spring','Summer','Autumn','Winter'];
function context(f,w,h){const device=f.device||'legacy',condition=f.weather||'unknown',season=f.season||'unknown',layout=String(f.layout||'').trim();if(!devices.includes(device)||!weather.includes(condition)||!seasons.includes(season)||layout.length>60)throw Error('Invalid recording context');if(device==='legacy')return null;if(!layout)throw Error('Enter a layout / zoom identifier');if(!Number.isInteger(w)||!Number.isInteger(h)||w<16||h<16||w>16384||h>16384)throw Error('Wait for decoded recording dimensions');return {device,weather:condition,season,layout,width:w,height:h}}
function compatible(t,c){if(c===null)return t.context==null;const p=t.context;return !!p&&['device','weather','season','layout','width','height'].every(k=>p[k]===c[k])}
function filter(templates,c){return templates.filter(t=>compatible(t,c))}
function label(c){return c?c.device+' · '+c.width+'×'+c.height+' · '+c.layout+' · '+c.weather+' · '+c.season:'Legacy / unclassified'}
return {devices,weather,seasons,context,compatible,filter,label};
});
