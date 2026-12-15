from pathlib import Path
import json,zipfile,sys,csv,math
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda s:json.JSONDecoder().raw_decode(s[s.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v121.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'railBridgeReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
r=d['railBridgeReview'];t=d['railTerrainReview']['zones']['249'];assert r['stats']==dict(clearTiles=1223,nodes=1223,additional=175,local=1983,seams=135,components=2,largest=1222,steps=392,unresolved=4)
rows={int(x['tile']):x for x in csv.DictReader((Q/'v120_rail_tile_audit.csv').open()) if x['zone']=='249'};edges={tuple(sorted((a,b))) for a,b,_,_ in r['edges']};assert len(edges)==2118
for i,p in r['nodes'].items():
 row=rows[int(i)];assert row['word']=='0x800000';assert -32.001<=p[1]-float(row['y'])<=4.001
for a,b,kind,err in r['edges']:
 x,y=r['nodes'][str(a)],r['nodes'][str(b)];assert math.dist(x,y)<=24.001 and abs(x[1]-y[1])<=16.001 and err<=8.001
 if kind=='local':assert rows[a]['line']==rows[b]['line'] and abs(int(rows[a]['front'])-int(rows[b]['front']))+abs(int(rows[a]['side'])-int(rows[b]['side']))==1
 else:assert rows[a]['line']!=rows[b]['line']
assert all(tuple(sorted((a,b))) in edges for a,b in zip(r['path'],r['path'][1:]));assert len(set(r['path']))==393;assert all(a['word']!='0x800000' for a in r['unresolved'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);width,height=(390,844) if sys.argv[1:]==['mobile'] else (1280,900)
 page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
 page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
 checks=page.evaluate('''async()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'default graph');ck($('w8Mode').value==='walk','default mode');ck($('rbWarp').options.length===4,'unresolved records');ck(RB.path.length===393,'bridge path');ck(RB.path[0]===883&&RB.path.at(-1)===853,'endpoints');ck(!$('rbNetwork').checked,'network hidden default');for(let i=0;i<4;i++){$('rbWarp').value=i;rbDraw();const x=JSON.parse($('rbDetail').textContent);ck(x.id===RB.unresolved[i].id,'record');ck(x.word!=='0x800000','not clear');ck(x.residual>16,'raw residual');ck(x.nearest.length>0,'approach only')}$('rbNetwork').checked=true;rbDraw();ck($('rbNetwork').checked,'network toggle');const im=new Image();im.src=RT.zones[249].image;await im.decode();ck(im.naturalWidth===512,'artwork');ck($('rwZone').options.length===4,'prior inspector');return n}''')
 page.wait_for_timeout(300);from io import BytesIO;from PIL import Image
 im=Image.open(BytesIO(page.locator('#rbCanvas').screenshot(timeout=15000))).convert('RGB');assert len(im.getcolors(1000000))>50;checks+=1;assert not errors,errors;print(width,height,checks,'PASS',flush=True);b.close()
