"""Launch the local living archive using the indexed database and original media."""
import json, mimetypes, os, re, socket, sqlite3, subprocess, sys, threading, time, urllib.request, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT=Path(__file__).resolve().parent
WEB=ROOT/'The_Distance_Between_Us_v0.1'/'The Distance Between Us'/'web'
OUT=ROOT/'Metadata'; DB=OUT/'archive.sqlite3'; PHOTO=ROOT/'Photography'; MUSIC=ROOT/'bgm'
CONFIG=OUT/'app_settings.json'; MODEL='openclip-ViT-B-32-openai-local'
def connect():
 c=sqlite3.connect(DB,timeout=30); c.row_factory=sqlite3.Row; c.execute('PRAGMA temp_store=MEMORY'); return c
def settings():
 try: data=json.loads(CONFIG.read_text(encoding='utf-8'))
 except (OSError,ValueError): data={}
 data.update(photography=str(PHOTO),bgm=str(MUSIC)); data.setdefault('ollama_model',''); data.setdefault('vision_model','')
 with connect() as db: data['music']={r['agent']:r['track_id'] or '' for r in db.execute('SELECT * FROM agent_tracks')}
 return data
def archive():
 with connect() as db:
  tables={r[0] for r in db.execute('SELECT name FROM sqlite_master WHERE type="table"')}
  if 'atlas_coordinates' not in tables: db.execute('CREATE TABLE IF NOT EXISTS atlas_coordinates (media_id TEXT PRIMARY KEY, model TEXT, x REAL, y REAL, z REAL)')
  rows=db.execute('''SELECT m.*,p.prediction_json,a.x,a.y,a.z FROM media m
    LEFT JOIN semantic_predictions p ON p.media_id=m.id AND p.model=?
    LEFT JOIN atlas_coordinates a ON a.media_id=m.id AND a.model=?
    WHERE m.status='ok' AND m.thumbnail IS NOT NULL ORDER BY m.category,m.path''',(MODEL,MODEL)).fetchall()
  groups={}
  for row in rows: groups.setdefault(row['live_photo_group'] or row['id'],[]).append(row)
  items=[]
  for group,records in groups.items():
   # One destination per potential image/video pair, preserving every source record.
   r=sorted(records,key=lambda x:(not bool(x['prediction_json']),x['kind']!='image',x['path']))[0]
   videos=[x for x in records if x['kind']=='video']; image=next((x for x in records if x['kind']=='image'),None)
   pred=json.loads(r['prediction_json']) if r['prediction_json'] else {}
   features=json.loads(r['measured_json']) if r['measured_json'] else {}
   item={'id':r['id'],'name':r['filename'],'location':r['category'],'date':r['captured_at'] or '', 'width':r['width'],'height':r['height'], 'latitude':r['latitude'],'longitude':r['longitude'], 'kind':r['kind'], 'thumb':'/thumb/'+r['id'], 'video_url':'/original/'+videos[0]['id'] if videos else ('/original/'+r['id'] if r['kind']=='video' else None), 'pair_status':'Filename-matched candidate; asset identifier not verified' if len(records)>1 else None,'media_records':len(records),'features':features,'interests':pred.get('interests'),'dimensions':pred.get('dimensions'),'caption':'','source':'CLIP model-derived estimates; not measured environmental conditions' if pred else 'No model estimates yet','reviewed':False,'pca':[r['x'],r['y'],r['z']] if r['x'] is not None else None}
   items.append(item)
  tracks=[{'id':r['id'],'name':r['filename'],'url':'/audio/'+r['id']} for r in db.execute('SELECT * FROM tracks ORDER BY filename')]
  progress=dict(db.execute('SELECT * FROM perception_progress WHERE id=1').fetchone() or {}) if 'perception_progress' in tables else {}
 return {'items':items,'music':{'tracks':tracks,'mapping':settings()['music']},'errors':[],'scanning':False,'progress':progress}
def memory_schema(db):
 db.execute("CREATE TABLE IF NOT EXISTS city_sessions (id TEXT PRIMARY KEY, created REAL NOT NULL, updated REAL NOT NULL, data TEXT NOT NULL)")
 db.execute("CREATE TABLE IF NOT EXISTS city_memories (id INTEGER PRIMARY KEY AUTOINCREMENT, node_id TEXT NOT NULL, session_id TEXT NOT NULL, created REAL NOT NULL, kind TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL)")

def local_ollama(path,body=None):
 req=urllib.request.Request('http://127.0.0.1:11434'+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=180) as response: return json.load(response)
_clip_lock=threading.Lock()
_clip_model=None
_clip_tokenizer=None
def semantic_search(query):
 global _clip_model,_clip_tokenizer
 import numpy as np, torch, open_clip
 with _clip_lock:
  if _clip_model is None:
   checkpoint=next(iter((Path.home()/'.cache'/'huggingface'/'hub'/'models--timm--vit_base_patch32_clip_224.openai').rglob('open_clip_model.safetensors')),None)
   if checkpoint is None: raise ValueError('Cached CLIP model is unavailable')
   torch.set_num_threads(min(4,torch.get_num_threads()))
   _clip_model,_,_=open_clip.create_model_and_transforms('ViT-B-32',pretrained=str(checkpoint),device='cpu'); _clip_model.eval(); _clip_tokenizer=open_clip.get_tokenizer('ViT-B-32')
  with torch.inference_mode():
   text=_clip_model.encode_text(_clip_tokenizer([query])); text=text/text.norm(dim=-1,keepdim=True); vector=text[0].cpu().numpy()
  with connect() as db: rows=db.execute('SELECT media_id,vector_json FROM embeddings WHERE model=?',(MODEL,)).fetchall()
  results=[]
  for row in rows:
   v=np.asarray(json.loads(row['vector_json']),dtype=np.float32)
   if len(v)==len(vector): results.append({'id':row['media_id'],'similarity':float(np.dot(v,vector)/(np.linalg.norm(v) or 1))})
  return sorted(results,key=lambda x:(-x['similarity'],x['id']))[:120]
class ExclusiveServer(ThreadingHTTPServer):
 allow_reuse_address=False
 def server_bind(self):
  if hasattr(socket,'SO_EXCLUSIVEADDRUSE'): self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
  super().server_bind()

class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args): pass
 def respond(self,data,status=200):
  raw=json.dumps(data,ensure_ascii=False).encode('utf-8'); self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(raw))); self.end_headers(); self.wfile.write(raw)
 def file(self,path):
  if not path or not path.is_file(): self.send_error(404); return
  size=path.stat().st_size; start=0; end=size-1; status=200; range_header=self.headers.get('Range','')
  if range_header.startswith('bytes='):
   match=re.fullmatch(r'bytes=(\d*)-(\d*)',range_header)
   if not match: self.send_error(416); return
   if match[1]: start=int(match[1]); end=min(end,int(match[2])) if match[2] else end
   elif match[2]: start=max(0,size-int(match[2]))
   if start>end or start>=size: self.send_error(416); return
   status=206
  self.send_response(status); self.send_header('Content-Type',mimetypes.guess_type(path.name)[0] or 'application/octet-stream'); self.send_header('Content-Length',str(end-start+1)); self.send_header('Accept-Ranges','bytes')
  if status==206: self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
  self.end_headers()
  try:
   with path.open('rb') as stream:
    stream.seek(start); remaining=end-start+1
    while remaining:
     chunk=stream.read(min(remaining,65536))
     if not chunk: break
     self.wfile.write(chunk); remaining-=len(chunk)
  except (BrokenPipeError,ConnectionResetError): pass
 def do_GET(self):
  path=unquote(urlparse(self.path).path)
  try:
   if path.startswith('/vendor/three/'):
    target=(ROOT/'node_modules'/'three'/path.removeprefix('/vendor/three/')).resolve()
    return self.file(target if target.is_relative_to((ROOT/'node_modules'/'three').resolve()) else None)
   if path=='/api/version': return self.respond({'application':'The City Between Us','semantic_search':True,'version':'2026-12-07'})
   if path=='/api/archive': return self.respond(archive())
   if path=='/api/city':
    with connect() as db:
     memory_schema(db)
     sessions=[json.loads(r['data']) for r in db.execute('SELECT data FROM city_sessions ORDER BY updated DESC')]
     memories=[dict(r) for r in db.execute('SELECT * FROM city_memories ORDER BY id DESC')]
    return self.respond({'sessions':sessions,'memories':memories})
   if path=='/api/experiments':
    saved=[]
    for f in sorted((OUT/'experiments').glob('*.json'),reverse=True):
     try:
      data=json.loads(f.read_text(encoding='utf-8')); j=data.get('journey')
      if isinstance(j,dict) and isinstance(j.get('agents'),list) and isinstance(j.get('steps'),list):
       saved.append({'file':f.name,'journey':j})
     except (OSError,ValueError): continue
    return self.respond({'experiments':saved})
   if path=='/api/settings': return self.respond(settings())
   if path=='/api/models':
    try: return self.respond({'online':True,'models':[x['name'] for x in local_ollama('/api/tags').get('models',[])]})
    except Exception as e: return self.respond({'online':False,'models':[],'message':str(e)})
   if path.startswith(('/thumb/','/original/','/audio/')):
    kind,ident=path.strip('/').split('/',1)
    with connect() as db:
     if kind=='audio': row=db.execute('SELECT path FROM tracks WHERE id=?',(ident,)).fetchone(); base=MUSIC; key='path'
     else: row=db.execute('SELECT path,thumbnail FROM media WHERE id=?',(ident,)).fetchone(); base=OUT if kind=='thumb' else PHOTO; key='thumbnail' if kind=='thumb' else 'path'
    if not row or not row[key]: return self.send_error(404)
    target=(base/row[key]).resolve()
    return self.file(target if target.is_relative_to(base.resolve()) else None)
   target=(WEB/('index.html' if path=='/' else path.lstrip('/'))).resolve()
   return self.file(target if target.is_relative_to(WEB.resolve()) else None)
  except Exception as e: self.respond({'error':str(e)},500)
 def do_POST(self):
  try:
   if int(self.headers.get('Content-Length',0))>2_000_000: raise ValueError('Request too large')
   body=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))) or b'{}'); path=urlparse(self.path).path
   if path=='/api/semantic-search':
    query=str(body.get('query','')).strip()[:300]
    if not query: raise ValueError('Enter a description')
    return self.respond({'results':semantic_search(query),'method':'CLIP text-image cosine similarity; model estimate'})
   if path=='/api/settings':
    config=settings()
    for key in ('ollama_model','vision_model'):
     if key in body: config[key]=str(body[key])
    if 'music' in body:
     with connect() as db:
      for agent,track in body['music'].items():
       if agent not in ('naturalist','observer','wanderer','explorer'): raise ValueError('Unknown agent')
       if track and not db.execute('SELECT 1 FROM tracks WHERE id=?',(track,)).fetchone(): raise ValueError('Unknown track')
       db.execute('UPDATE agent_tracks SET track_id=? WHERE agent=?',(track or None,agent))
    CONFIG.write_text(json.dumps({k:config[k] for k in ('ollama_model','vision_model')},ensure_ascii=False,indent=2),encoding='utf-8'); return self.respond({'ok':True})
   if path=='/api/city/session':
    ident=str(body.get('id',''))
    if not re.fullmatch(r'[a-zA-Z0-9-]{8,80}',ident): raise ValueError('Invalid session id')
    now=time.time()
    with connect() as db:
     memory_schema(db)
     db.execute('INSERT INTO city_sessions VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,data=excluded.data',(ident,now,now,json.dumps(body,ensure_ascii=False)))
    return self.respond({'ok':True})
   if path=='/api/city/memory':
    ident=str(body.get('node_id','')); session=str(body.get('session_id','')); content=str(body.get('text','')).strip()
    if not content or len(content)>1000: raise ValueError('Memory must contain 1?1000 characters')
    if not re.fullmatch(r'[a-zA-Z0-9-]{8,80}',session): raise ValueError('Invalid session id')
    with connect() as db:
     memory_schema(db)
     if not db.execute("SELECT 1 FROM media WHERE id=? AND status='ok'",(ident,)).fetchone(): raise ValueError('Unknown archive experience')
     if not db.execute('SELECT 1 FROM city_sessions WHERE id=?',(session,)).fetchone(): raise ValueError('Unknown session')
     db.execute('INSERT INTO city_memories(node_id,session_id,created,kind,author,text) VALUES (?,?,?,?,?,?)',(ident,session,time.time(),'human','You',content))
    return self.respond({'ok':True})
   if path=='/api/experiment':
    folder=OUT/'experiments'; folder.mkdir(exist_ok=True); target=folder/(time.strftime('%Y%m%d-%H%M%S')+'-'+str(time.time_ns()%1000000)+'.json'); target.write_text(json.dumps(body,ensure_ascii=False,indent=2),encoding='utf-8'); return self.respond({'ok':True,'file':target.name})
   if path=='/api/negotiate':
    model=settings().get('ollama_model','')
    if not model: raise ValueError('No local Ollama model selected')
    prompt='You are the named traveller in a fictional negotiation. Respect your preferences, respond to the human and previous arguments, and explain a specific preference or compromise using only the supplied archive metadata. No visual description was provided: do not infer specific pictured objects, scenery, or events. Treat human reviews as attributed claims, not verified facts. Return English JSON with choice (exact supplied id) and line (one or two natural sentences). '+json.dumps(body,ensure_ascii=False)
    allowed={str(x['id']) for x in body.get('choices',[])}
    if body.get('phase')=='initial':
     required=str(body.get('requiredChoice',''))
     if required not in allowed: raise ValueError('Invalid independent proposal')
     allowed={required}
    prompt += ' Use only the allowed destination ID from the JSON schema. Speak naturally in the first person, do not echo metadata, and do not invent visual or historical details. Return speaker_id exactly as the supplied agent id, a choice, a line, a decision (propose, agree, disagree, or compromise), and a brief reason.'
    if not allowed: raise ValueError('No archive choices provided')
    out=json.loads(local_ollama('/api/generate',{'model':model,'prompt':prompt,'stream':False,'format':{'type':'object','properties':{'speaker_id':{'type':'string','enum':[str(body.get('agent',{}).get('id',''))]},'choice':{'type':'string','enum':sorted(allowed)},'line':{'type':'string'},'decision':{'type':'string','enum':['propose','agree','disagree','compromise']},'reason':{'type':'string'}},'required':['speaker_id','choice','line','decision','reason']},'options':{'temperature':0.3,'num_predict':512}})['response'])
    if str(out.get('speaker_id'))!=str(body.get('agent',{}).get('id','')): raise ValueError('Ollama returned an invalid speaker')
    if str(out.get('choice')) not in allowed: raise ValueError('Ollama returned an invalid choice')
    if out.get('decision') not in ('propose','agree','disagree','compromise') or not str(out.get('line','')).strip(): raise ValueError('Ollama returned an invalid response')
    with connect() as db:
     if not db.execute("SELECT 1 FROM media WHERE id=? AND status='ok'",(str(out['choice']),)).fetchone(): raise ValueError('Choice is not an available archive record')
    return self.respond({'choice':str(out['choice']),'line':str(out.get('line',''))[:450],'decision':out['decision'],'reason':str(out.get('reason',''))[:300],'model':'Ollama / '+model})
   self.respond({'error':'Unknown endpoint'},404)
  except Exception as exc: self.respond({'error':str(exc)},400)
def main():
 if not DB.is_file(): raise SystemExit('Archive database missing. Run phase1/run_index.py first.')
 try: server=ExclusiveServer(('127.0.0.1',8765),Handler)
 except OSError as exc: raise SystemExit('Port 8765 is already in use. Close the previous City Between Us server and run this application again: '+str(exc))
 url='http://127.0.0.1:8765'; print('The Distance Between Us: '+url,flush=True)
 if '--no-browser' not in sys.argv: threading.Timer(.5,lambda:webbrowser.open(url)).start()
 try: server.serve_forever()
 except KeyboardInterrupt: pass
 finally: server.server_close()
if __name__=='__main__': main()

