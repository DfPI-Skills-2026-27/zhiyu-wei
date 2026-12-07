"""Local archive and optional Ollama bridge. All media stays on this computer."""
from __future__ import annotations
import base64, hashlib, json, mimetypes, os, re, sys, threading, time, urllib.request, webbrowser
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, unquote
from io import BytesIO
from PIL import Image, ImageOps, ImageFilter, ImageStat
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError: pass
ROOT=Path(__file__).resolve().parent
WEB=ROOT/'web'; CACHE=ROOT/'.cache'; CACHE.mkdir(exist_ok=True)
CONFIG=ROOT/'config.json'; DB=CACHE/'archive.json'; LOCK=threading.RLock()
CONF=json.loads(CONFIG.read_text(encoding='utf-8-sig'))
EXT={'.jpg','.jpeg','.png','.webp','.heic','.heif','.tif','.tiff','.bmp'}
AUDIO={'.mp3','.wav','.ogg','.m4a','.aac','.flac'}
CATS=['nature','culture','urban','adventure']; DIMS=['scale','sensory','temporal','social']
STATE={'items':[], 'errors':[], 'music':{}, 'root':'', 'scanning':False,'total':0,'processed':0}
FILES={}; MUSIC={}
def clamp(v): return max(0,min(100,float(v)))
def stable_id(p): return hashlib.sha1(str(p).encode('utf-8')).hexdigest()[:16]
def load_cache():
    try: return json.loads(DB.read_text(encoding='utf-8'))
    except Exception: return {}
def save_cache():
    with LOCK:
        old=load_cache(); old.update({x['id']:x for x in STATE['items']}); tmp=DB.with_suffix('.tmp'); tmp.write_text(json.dumps(old,ensure_ascii=False),encoding='utf-8'); tmp.replace(DB)
def extract(p,root):
    ident=stable_id(p); stat=p.stat(); fingerprint=f'{stat.st_mtime_ns}:{stat.st_size}'; rel=p.relative_to(root)
    with Image.open(p) as raw:
        im=ImageOps.exif_transpose(raw).convert('RGB'); w,h=im.size
        thumb=im.copy(); thumb.thumbnail((640,640)); thumb.save(CACHE/(ident+'.jpg'),quality=84,optimize=True)
        tiny=im.resize((96,96)); gray=tiny.convert('L'); lum=ImageStat.Stat(gray).mean[0]/255
        contrast=ImageStat.Stat(gray).stddev[0]/128
        edges=ImageStat.Stat(gray.filter(ImageFilter.FIND_EDGES)).mean[0]/255
        pix=list(tiny.getdata()); green=sum(g>r*1.12 and g>b*1.08 for r,g,b in pix)/len(pix); blue=sum(b>r*1.12 and b>g*1.03 for r,g,b in pix)/len(pix)
        rgb=[round(x) for x in ImageStat.Stat(tiny).mean]
        # Pixel descriptors only: not calibrated spatial measurements.
        exif=raw.getexif(); date=str(exif.get(36867,exif.get(306,'')))
    folder=str(rel.parent).replace('\\','/'); folder=folder if folder!='.' else 'Unsorted'
    return dict(id=ident,fingerprint=fingerprint,name=p.name,location=folder,date=date,width=w,height=h,thumb='/thumb/'+ident+'.jpg',features={'brightness':round(lum*100,1),'contrast':round(contrast*100,1),'edge_intensity':round(edges*100,1),'green_pixels':round(green*100,1),'blue_pixels':round(blue*100,1),'mean_rgb':rgb},interests=None,dimensions=None,caption='',source='pixel descriptors only',reviewed=False)
def scan():
    global FILES,MUSIC
    with LOCK:
        if STATE['scanning']: return
        STATE.update(scanning=True,errors=[],total=0,processed=0)
    try:
        root=Path(CONF['photography']).expanduser(); bg=Path(CONF['bgm']).expanduser(); STATE['root']=str(root)
        paths=sorted((p for p in root.rglob('*') if p.is_file() and p.suffix.lower() in EXT),key=lambda p:str(p).lower()) if root.is_dir() else []
        if not root.is_dir(): STATE['errors'].append('Photography folder not found. Set the local path in Settings.')
        cached=load_cache(); found=[]; local={}; STATE['total']=len(paths)
        for i,p in enumerate(paths):
            try:
                ident=stable_id(p); s=p.stat(); f=f'{s.st_mtime_ns}:{s.st_size}'; item=cached.get(ident)
                if not item or item.get('fingerprint')!=f or not (CACHE/(ident+'.jpg')).exists(): item=extract(p,root)
                found.append(item); local[ident]=p
            except Exception as e:
                if len(STATE['errors'])<30: STATE['errors'].append(f'{p.name}: {e}')
            STATE['processed']=i+1
        aud=sorted([p for p in bg.rglob('*') if p.is_file() and p.suffix.lower() in AUDIO],key=lambda p:p.name.lower()) if bg.is_dir() else []
        MUSIC={stable_id(p):p for p in aud}; tracks=[{'id':k,'name':p.name,'url':'/audio/'+k} for k,p in MUSIC.items()]
        with LOCK:
            FILES=local; STATE.update(items=found,music={'tracks':tracks,'mapping':CONF.get('music',{})}); save_cache()
    except Exception as e: STATE['errors'].append(str(e))
    finally: STATE['scanning']=False

def ollama(path, data=None, timeout=12):
    url=CONF.get('ollama_url','http://127.0.0.1:11434').rstrip('/')+path
    req=urllib.request.Request(url,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=timeout) as resp: return json.load(resp)
def models():
    try: return {'online':True,'models':[m['name'] for m in ollama('/api/tags',timeout=3).get('models',[])]}
    except Exception as e: return {'online':False,'models':[],'message':str(e)}
def infer_model():
    m=CONF.get('ollama_model'); return m or next(iter(models()['models']),'')
def generate(model,prompt,images=None):
    if not model: raise ValueError('Select an installed Ollama model in Settings.')
    data={'model':model,'prompt':prompt,'stream':False,'format':'json','options':{'temperature':0.4,'num_predict':350}}
    if images: data['images']=images
    return json.loads(ollama('/api/generate',data,timeout=180)['response'])
def analyse(ident):
    item=next((i for i in STATE['items'] if i['id']==ident),None)
    if not item: raise ValueError('Unknown archive image.')
    model=CONF.get('vision_model','')
    prompt='''Analyse the visible photograph only. Reply in English JSON: {"caption":"one factual sentence", "interests":{"nature":0,"culture":0,"urban":0,"adventure":0},"dimensions":{"scale":0,"sensory":0,"temporal":0,"social":0}}. Scores 0–100, independent. Scale 0 open 100 enclosed. Sensory 0 visually stimulating 100 visually quiet (do not infer sound). Temporal 0 invites moving 100 invites dwelling. Social 0 invites collective 100 invites individual. The last two are estimated affordances, not observed behaviour. Adventure means visible exploration affordance, not actual remoteness. If uncertain use 50. Do not invent facts or locations.'''
    out=generate(model,prompt,[base64.b64encode((CACHE/(ident+'.jpg')).read_bytes()).decode()]); return annotate(ident,out,'Ollama vision estimate: '+model,False)
def annotate(ident,body,source='Manual annotation',reviewed=True):
    with LOCK:
        item=next((i for i in STATE['items'] if i['id']==ident),None)
        if not item: raise ValueError('Unknown archive image.')
        for key,keys in [('interests',CATS),('dimensions',DIMS)]:
            val=body.get(key); item[key]={k:round(clamp(val[k])) for k in keys} if isinstance(val,dict) else None
        item.update(caption=str(body.get('caption',''))[:1200],source=source,reviewed=reviewed); save_cache(); return item

def negotiate(body):
    # Model gets only supplied choices, preferences and current event. Decisions are validated in UI.
    model=infer_model(); choices=body.get('choices',[])[:8]; agent=body.get('agent',{}); event=body.get('event',''); history=body.get('history',[])[-4:]
    if not choices: raise ValueError('No choices provided.')
    prompt='You are a fictional traveller in a spatial design experiment. Use only the supplied nodes and scores. Never invent a place. Reply in English JSON {"choice":"node id","line":"one brief natural first-person sentence"}. Choose a node fitting your preferences. Acknowledge the event and past choices when relevant. No markdown.\n'+json.dumps(dict(agent=agent,event=event,choices=choices,history=history),ensure_ascii=False)
    out=generate(model,prompt); valid={str(c['id']) for c in choices}; choice=str(out.get('choice',''))
    if choice not in valid: raise ValueError('Model returned an invalid node; use rule fallback.')
    return {'choice':choice,'line':str(out.get('line',''))[:450],'model':model}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def respond(self,obj,status=200):
        b=json.dumps(obj,ensure_ascii=False).encode(); self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def file(self,p):
        if not p or not p.is_file(): self.send_error(404); return
        size=p.stat().st_size; start=0; end=size-1; status=200; r=self.headers.get('Range','')
        if r.startswith('bytes='):
            m=re.fullmatch(r'bytes=(\d*)-(\d*)',r)
            if m:
                if m.group(1): start=int(m.group(1)); end=min(end,int(m.group(2))) if m.group(2) else end
                elif m.group(2): start=max(0,size-int(m.group(2)))
                if start>end or start>=size: self.send_error(416); return
                status=206
        self.send_response(status); self.send_header('Content-Type',mimetypes.guess_type(p.name)[0] or 'application/octet-stream'); self.send_header('Content-Length',str(end-start+1)); self.send_header('Accept-Ranges','bytes'); self.send_header('Cache-Control','no-cache')
        if status==206: self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        try:
            with p.open('rb') as f:
                f.seek(start); remain=end-start+1
                while remain:
                    b=f.read(min(remain,65536));
                    if not b: break
                    self.wfile.write(b); remain-=len(b)
        except (BrokenPipeError,ConnectionResetError): pass
    def do_GET(self):
        path=unquote(urlparse(self.path).path)
        if path=='/api/archive':
            with LOCK: self.respond(STATE)
        elif path=='/api/settings': self.respond(CONF)
        elif path=='/api/models': self.respond(models())
        elif path.startswith('/thumb/') and re.fullmatch(r'[a-f0-9]{16}\.jpg',path[7:]): self.file(CACHE/path[7:])
        elif path.startswith('/audio/'): self.file(MUSIC.get(path[7:]))
        elif path.startswith('/original/'): self.file(FILES.get(path[10:]))
        else:
            p=(WEB/('index.html' if path=='/' else path.lstrip('/'))).resolve(); self.file(p if p.is_relative_to(WEB) else None)
    def do_POST(self):
        try:
            if int(self.headers.get('Content-Length',0))>2_000_000: raise ValueError('Request too large.')
            body=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))) or b'{}'); path=urlparse(self.path).path
            if path=='/api/settings':
                for k in ['photography','bgm','ollama_model','vision_model','music']:
                    if k in body: CONF[k]=body[k]
                CONFIG.write_text(json.dumps(CONF,indent=2,ensure_ascii=False),encoding='utf-8'); STATE['music']['mapping']=CONF.get('music',{}); self.respond({'ok':True})
            elif path=='/api/rescan': threading.Thread(target=scan,daemon=True).start(); self.respond({'ok':True})
            elif path=='/api/annotate': self.respond(annotate(body['id'],body))
            elif path=='/api/analyse': self.respond(analyse(body['id']))
            elif path=='/api/negotiate': self.respond(negotiate(body))
            else: self.respond({'error':'Unknown endpoint'},404)
        except Exception as e: self.respond({'error':str(e)},400)
if __name__=='__main__':
    port=int(CONF.get('port',8765)); threading.Thread(target=scan,daemon=True).start(); url=f'http://127.0.0.1:{port}'
    print('THE DISTANCE BETWEEN US\n'+url+'\nKeep this window open. Ctrl+C to stop.',flush=True)
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    if '--no-browser' not in sys.argv: threading.Timer(.6,lambda:webbrowser.open(url)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
