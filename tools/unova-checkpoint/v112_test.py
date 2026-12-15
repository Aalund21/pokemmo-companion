from pathlib import Path
import json,zipfile
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v111.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'winterSlopeContinuityReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
w=d['winterTransitionReview'];assert len(w['shore'])==88 and len(w['slopes'])==823 and len(w['seams'])==18;assert sum(x['intermediateSupport'] for x in w['shore'])==56;assert sum(x['intermediateSupport'] and x['matchingIceTraces']>0 for x in w['shore'])==34;assert all(x['activation'].startswith('unverified') for x in w['shore'])
w11=d['winterSlopePlaneReview'];assert len(w11['rows'])==823;assert sum(x['plane'] is not None for x in w11['rows'])==138;assert len(w11['edges'])==248;assert sum(x['kind']=='slope-flat' for x in w11['edges'])==152;assert sum(x['kind']=='slope-slope' for x in w11['edges'])==96
w12=d['winterSlopeContinuityReview'];rows=w12['rows'];edges=w12['edges'];assert len(rows)==823;assert sum(x['plane'] is not None for x in rows)==330;assert sum(x['plane'] is not None and not x['priorSeed'] for x in rows)==205;assert len(edges)==363;assert sum(x['newEndpoint'] for x in edges)==278
accepted={(x['model'],x['layer'],x['tile']):x for x in rows if x['plane'] is not None};adj={k:[] for k in accepted}
for e in edges:
 a=(e['model'],e['layer'],e['start']);b=(e['model'],e['layer'],e['end']);assert a in accepted and b in accepted;assert abs(a[2]%32-b[2]%32)+abs(a[2]//32-b[2]//32)==1;adj[a].append(b);adj[b].append(a)
for k,r in accepted.items():
 assert r['reachableCount']==1
 if r['depth']==0:assert r['priorSeed']
 else:assert any(accepted[q]['depth']==r['depth']-1 for q in adj[k])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(390,844),(1280,900)]:
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  assert page.evaluate('buildManualGraph().adj.size===82629 && !$ ("manualWarpEnable").checked && $("w8Mode").value==="walk"');n=3
  for r in d['seasonReview']['records']:
   page.select_option('#w10Chunk',r['key']);layers=len(d['winterPermissionReview']['models'][str(r['model'])]['layers'])
   for j in range(layers):
    page.select_option('#w10Layer',str(j))
    for mode in ('planes','continuity'):
     page.select_option('#w10Mode',mode);rows=page.evaluate('w10Rows().map(x=>[x.tile,x.good])');expected=(len({i for i,g in rows}),len({i for i,g in rows if g}));assert f'{expected[0]} highlighted tiles · {expected[1]} geometry-supported' in page.locator('#w10Summary').inner_text();n+=1
     if rows:
      cv=page.locator('#w10Canvas');cv.scroll_into_view_if_needed();box=cv.bounding_box();i=rows[0][0];cv.click(position={'x':(i%32+.5)*box['width']/32,'y':(i//32+.5)*box['height']/32});assert page.evaluate('w10Selected')==i;assert 'Tap a highlighted tile' not in page.locator('#w10Tile').inner_text();n+=2
  assert not errors,errors;print(width,height,n,'PASS',flush=True);page.close()
 b.close()
