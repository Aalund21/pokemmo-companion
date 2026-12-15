from pathlib import Path
import json,zipfile,sys
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v120.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'railWarpReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
r=d['railWarpReview'];assert r['stats']==dict(ports=37,near=37,strict=33,paired=3,journeys=165,unsupported=4)
for k,z in r['zones'].items():
 t=d['railTerrainReview']['zones'][k];edges={tuple(sorted(e)) for e in t['edges']+t['seams']};ports={p['id']:p for p in z['ports']}
 for p in ports.values():
  w=d['nativeWarps']['records'][p['id']];assert p['target']==f"{w['target_zone']}:{w['target_warp']}";assert all(str(a['tile']) in t['nodes'] and a['distance']<=2 for a in p['near']);assert p['strict']==(p['residual'] is not None and p['residual']<=16 and len(p['closest'])==1 and p['closest'][0]['distance']<=1)
  if p['pairedHypothesis']:assert p['strict'] and p['reciprocal'] and len([a for a in p['destinationApproaches'] if a['unique'] and a['size']>1])==1
 for j in z['journeys']:
  assert ports[j['source']]['strict'] and ports[j['destination']]['strict'];assert j['path'][0]==ports[j['source']]['closest'][0]['tile'];assert j['path'][-1]==ports[j['destination']]['closest'][0]['tile'];assert j['steps']==len(j['path'])-1;assert all(tuple(sorted(e)) in edges for e in zip(j['path'],j['path'][1:]));assert len(set(j['path']))==len(j['path'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);width,height=(390,844) if sys.argv[1:]==['mobile'] else (1280,900)
 page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
 page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
 checks=page.evaluate('''async()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'default graph');ck($('w8Mode').value==='walk','default mode');ck($('rwZone').options.length===4,'zones');for(const z of Object.values(RW.zones)){$('rwZone').value=z.zone;rwChange();ck(rwZone()===z,'zone');ck($('rwPort').options.length===z.ports.length,'ports');ck($('rwJourney').options.length===z.journeys.length+1,'journeys');for(const p of z.ports){$('rwPort').value=p.id;rwDraw();const a=JSON.parse($('rwDetail').textContent);ck(a.entrance.id===p.id,'port');ck(a.entrance.target===p.target,'target');ck(a.entrance.strict===p.strict,'strict');ck(a.journey===null,'no auto path')}for(let i=0;i<z.journeys.length;i++){$('rwJourney').value=i;rwDraw();const a=JSON.parse($('rwDetail').textContent);ck(a.journey.steps===z.journeys[i].steps,'steps');ck(a.journey.source===z.journeys[i].source,'source');ck(a.journey.destination===z.journeys[i].destination,'destination')}const im=new Image();im.src=RT.zones[z.zone].image;await im.decode();ck(im.naturalWidth===512,'artwork')}return n}''')
 page.wait_for_timeout(300);from io import BytesIO;from PIL import Image
 im=Image.open(BytesIO(page.locator('#rwCanvas').screenshot(timeout=15000))).convert('RGB');assert len(im.getcolors(1000000))>50;checks+=1;assert not errors,errors;print(width,height,checks,'PASS',flush=True);b.close()
