from pathlib import Path
import json,zipfile,sys,math,csv
from PIL import Image
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v119.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'railTerrainReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
r=d['railTerrainReview'];assert r['stats']==dict(tiles=6138,zeroTypeNoCollisionWord=3336,within4=1218,nodes=3144,edges=5321,seams=478,recordSupport=77)
rows={(int(a['zone']),int(a['tile'])):a for a in csv.DictReader((Q/'v120_rail_tile_audit.csv').open())};assert len(rows)==6138
for z in r['zones'].values():
 assert z['span']==(2048 if z['zone']==249 else 512);assert Image.open(Q/z['image']).size==(512,512)
 assert len(z['nodes'])==z['stats']['nodes'] and len(z['edges'])==z['stats']['edges'] and len(z['seams'])==z['stats']['seams']
 for i,p in z['nodes'].items():
  a=rows[z['zone'],int(i)];assert a['word']=='0x800000' and a['candidate']=='True' and float(a['residual'])<=16
 for es in (z['edges'],z['seams']):
  assert len({tuple(e) for e in es})==len(es)
  for a,b in es:assert math.dist(z['nodes'][str(a)],z['nodes'][str(b)])<=24.00001
 for a,b in z['seams']:assert rows[z['zone'],a]['line']!=rows[z['zone'],b]['line']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);width,height=(390,844) if sys.argv[1:]==['mobile'] else (1280,900)
 page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
 page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
 checks=page.evaluate('''async()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'default graph');ck($('w8Mode').value==='walk','default mode');ck($('rtZone').options.length===4,'zones');ck(RG.stats.records===81,'prior records');for(const z of Object.values(RT.zones)){$('rtZone').value=z.zone;rtChange();ck(rtZone()===z,'zone');ck($('rtRecord').options.length===z.records.length,'records');const im=new Image();im.src=z.image;await im.decode();ck(im.naturalWidth===512,'image');for(const r of z.records){$('rtRecord').value=r.id;rtDraw();const a=JSON.parse($('rtDetail').textContent);ck(a.record.id===r.id,'record');ck(a.record.residual===r.residual,'residual');ck(a.spanComparison.length===7,'comparison');ck($('rtInfo').textContent.includes(z.span+'-unit'),'span')} $('rtShow').checked=false;rtDraw();$('rtShow').checked=true;rtDraw();ck($('rtCanvas').width===512 && $('rtCanvas').height===512,'canvas dimensions')}return n}''')
 page.wait_for_timeout(200);from io import BytesIO
 im=Image.open(BytesIO(page.locator('#rtCanvas').screenshot(timeout=15000))).convert('RGB');assert len(im.getcolors(1000000))>50,'canvas screenshot must contain artwork and overlay';checks+=1
 assert not errors,errors;print(width,height,checks,'PASS',flush=True);b.close()
