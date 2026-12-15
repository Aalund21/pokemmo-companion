from pathlib import Path
import json,zipfile,sys,math,collections
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v118.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'railGeometryReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
r=d['railGeometryReview'];assert r['stats']==dict(zones=4,lines=50,points=55,tiles=6138,records=81,curves=13)
assert {a['id'] for z in r['zones'].values() for a in z['records']}=={a['id'] for a in d['overlayChunkRecovery']['rail']}
for z in r['zones'].values():
 for l in z['lines']:
  assert len(l['tiles'])==l['width']*l['length'] and len(l['centerline'])==l['length']+1
  assert math.dist(l['a'],l['centerline'][0])<.001 and math.dist(l['b'],l['centerline'][-1])<.001
 for a in z['records']:
  l=z['lines'][a['line']];assert a['tileWord']==l['tiles'][a['front']*l['width']+a['side']+l['width']//2] and all(math.isfinite(x) for x in a['world'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);width,height=(390,844) if sys.argv[1:]==['mobile'] else (1280,900)
 page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
 page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
 checks=page.evaluate('''()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'default graph');ck($('w8Mode').value==='walk','default mode');ck($('rgZone').options.length===4,'four zones');ck(RR.stats.railRecords===81,'prior record preservation');for(const z of Object.values(RG.zones)){$('rgZone').value=z.zone;rgChange();ck(rgZone()===z,'zone');ck($('rgRecord').options.length===z.records.length,'records');for(const r of z.records){$('rgRecord').value=r.id;rgDraw();const a=JSON.parse($('rgInfo').textContent);ck(a.id===r.id&&a.line===r.line,'record id');ck(a.world.join(',')===r.world.join(','),'world');ck(a.rawTileHex==='0x'+r.tileWord.toString(16).padStart(8,'0'),'attribute');ck(a.status.includes('candidate'),'disclaimer')}}ck($('rgCanvas').getContext('2d').getImageData(0,0,640,480).data.some((v,i)=>i%4===0&&v>100),'rendered canvas');return n}''')
 assert not errors,errors;print(width,height,checks,'PASS',flush=True);b.close()
