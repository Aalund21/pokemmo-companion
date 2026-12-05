/* Original neutral interface symbols, not game sprites. No external resources. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ReferenceIcons=api})(globalThis,function(){
'use strict';
const icons={
 item:['Collectible','<path d="M5 9h14v12H5zM3 5h18v4H3zM12 5v16"/>'],
 hidden:['Hidden collectible','<path d="M4 10h16v10H4zM4 10l2-5h12l2 5M4 14h16"/><path d="M10 8c0-3 4-3 4 0 0 1-2 1-2 3M12 13h.01"/>'],
 gift:['Gift','<path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6C4 6 6 0 9 3l3 3c8 0 6-6 3-3z"/>'],
 reward:['Reward','<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v5M8 21h8"/>'],
 trainer:['Trainer reference','<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3z"/>'],
 species:['Pokémon reference','<path d="M5 6h14v15H5zM8 3h8v3M8 10h8M8 14h8M8 18h4"/>'],
 alpha:['Alpha report','<path d="m12 3 9 18H3zM9 15h6M12 8l-3 7m3-7 3 7"/>'],
 swarm:['Swarm report','<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="12" cy="16" r="3"/>'],
 pheno:['Phenomenon report','<path d="m12 2 2 7 7 3-7 2-2 8-2-8-7-2 7-3z"/>'],
 rotation:['Rotation report','<path d="M20 10a8 8 0 0 0-14-5L3 8m0-5v5h5M4 14a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/>']
};
function icon(kind){if(!Object.hasOwn(icons,kind))return '';const [label,shape]=icons[kind];return '<span data-reference-icon="'+kind+'" title="'+label+' — interface symbol, not game artwork" style="display:inline-flex;vertical-align:middle;align-items:center;justify-content:center;flex:none;width:28px;height:28px;margin:2px 6px 2px 0;border:1px solid currentColor;border-radius:6px;opacity:.85"><svg viewBox="0 0 24 24" width="20" height="20" role="img" aria-label="'+label+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg></span>'}
function collectible(item){return icon(['item','hidden','gift','reward'].includes(item?.kind)?item.kind:'item')}
return {icon,collectible};
});
