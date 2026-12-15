from pathlib import Path
import json,zipfile,collections,csv
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v114.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'winterReleaseReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
w=d['winterReleaseReview'];cnt=collections.Counter(x for layers in w['states'].values() for layer in layers for x in layer);assert [cnt[i] for i in range(7)]==w['stats']['counts'];assert cnt[0]==len(d['winterJourneyReview']['walkNodes']);assert cnt[1]==len(d['winterSlopeJourneyReview']['nodes']);assert cnt[2]+cnt[3]==1276;assert cnt[4]==len(d['winterAccessReview']['points']);assert sum(cnt.values())==12288;assert len(w['features'])==54;assert not any(x['exactTile'] for x in w['features']);assert len({x['id'] for x in w['features']})==54
with (Q/'v115_winter_disposition.csv').open() as f:rows=list(csv.DictReader(f));assert len(rows)==12288 and len({(x['chunk'],x['layer'],x['tile']) for x in rows})==12288
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in ([(1280,900)] if __import__("sys").argv[1:]==["desktop"] else [(390,844),(1280,900)]):
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  assert page.evaluate('buildManualGraph().adj.size===82629 && $("w8Mode").value==="walk"');checks=2
  assert page.evaluate('w8Graph("walk").size===2370 && w8Graph("slopes").size===3030');checks+=2
  for key,layers in w['states'].items():
   page.select_option('#w15Chunk',key)
   for j,states in enumerate(layers):
    page.select_option('#w15Layer',str(j));assert page.locator('#w15Legend div').all_text_contents()==[f'{label} · {states.count(i)}' for i,label in enumerate(w['labels'])];checks+=1
    for code in sorted(set(states)):
     page.select_option('#w15Filter',str(code));t=states.index(code);cv=page.locator('#w15Canvas');cv.evaluate("(el,t)=>{const b=el.getBoundingClientRect();el.dispatchEvent(new MouseEvent('click',{clientX:b.left+(t%32+.5)*b.width/32,clientY:b.top+(Math.floor(t/32)+.5)*b.height/32}))}",t);assert w['labels'][code] in page.locator('#w15Tile').inner_text();checks+=1
  for scope in ['current','historical','all']:
   page.select_option('#w15Scope',scope)
   for area in ['']+sorted({x['area'] for x in w['features']}):
    page.select_option('#w15Area',area);expected=[x for x in w['features'] if (not area or area==x['area']) and (scope=='all' or x['historical']==(scope=='historical'))];assert page.locator('#w15Features details').count()==len(expected);checks+=1
  assert not errors,errors;print(width,height,checks,'PASS',flush=True);page.close()
 b.close()
