"""Resumable, local CLIP image embeddings and explicitly model-derived scores."""
import argparse, json, sqlite3, time
from pathlib import Path
import numpy as np
import torch, open_clip
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'Metadata'
MODEL='openclip-ViT-B-32-openai-local'
PROMPTS={
 'nature':('a photograph of a natural landscape with plants or wildlife','a photograph with no visible natural landscape'),
 'culture':('a photograph of art, heritage, cultural objects or a cultural place','a photograph without visible art or cultural objects'),
 'urban':('a photograph of a city street, buildings or urban life','a photograph away from urban buildings and streets'),
 'adventure':('a photograph suggesting outdoor exploration or adventure','a photograph suggesting a familiar indoor setting'),
 'scale':('a photograph of a confined, enclosed space','a photograph of a wide, open space'),
 'sensory':('a visually calm, simple scene','a visually busy, complex scene'),
 'temporal':('a place that visually suggests staying and pausing','a place that visually suggests movement and passing through'),
 'social':('a place that visually suggests solitude','a place that visually suggests a gathering of people')}

def main():
 p=argparse.ArgumentParser(); p.add_argument('--all',action='store_true',help='Process all available previews, resumably'); p.add_argument('--per-category',type=int,default=8); args=p.parse_args()
 checkpoint=next(iter((Path.home()/'.cache'/'huggingface'/'hub'/'models--timm--vit_base_patch32_clip_224.openai').rglob('open_clip_model.safetensors')),None)
 if not checkpoint: raise SystemExit('Cached CLIP weights not found; no download attempted.')
 db=sqlite3.connect(OUT/'archive.sqlite3',timeout=120)
 db.execute('CREATE TABLE IF NOT EXISTS perception_progress (id INTEGER PRIMARY KEY CHECK (id=1), state TEXT, completed INTEGER, total INTEGER, message TEXT, updated REAL)')
 rows=db.execute("SELECT id,category,thumbnail,kind,COALESCE(live_photo_group,id),path FROM media WHERE status='ok' AND thumbnail IS NOT NULL ORDER BY category,CASE kind WHEN 'image' THEN 0 ELSE 1 END,path").fetchall()
 grouped={}
 for row in rows: grouped.setdefault(row[1],{}).setdefault(row[4],row)
 selected=[]
 for cat,items in grouped.items():
  values=list(items.values()); count=len(values) if args.all else min(max(args.per_category,1),len(values))
  indexes=np.linspace(0,len(values)-1,count,dtype=int) if count else []
  selected.extend(values[i] for i in indexes)
 existing={r[0] for r in db.execute('SELECT media_id FROM embeddings WHERE model=?',(MODEL,))}
 scored={r[0] for r in db.execute('SELECT media_id FROM semantic_predictions WHERE model=?',(MODEL,))}
 pending=[r for r in selected if r[0] not in existing or r[0] not in scored]
 def progress(done,state='running',message=''):
  db.execute('INSERT OR REPLACE INTO perception_progress VALUES (1,?,?,?,?,?)',(state,done,len(selected),message,time.time())); db.commit()
 progress(len(selected)-len(pending),message='Loading cached CLIP model')
 print(f'{len(selected)} selected; {len(pending)} need processing',flush=True)
 if pending:
  torch.set_num_threads(min(4,torch.get_num_threads()))
  model,_,preprocess=open_clip.create_model_and_transforms('ViT-B-32',pretrained=str(checkpoint),device='cpu'); model.eval(); tokenizer=open_clip.get_tokenizer('ViT-B-32')
  with torch.inference_mode():
   text=model.encode_text(tokenizer([s for pair in PROMPTS.values() for s in pair])); text=text/text.norm(dim=-1,keepdim=True)
   done=len(selected)-len(pending)
   for ident,cat,thumb,kind,group,path in pending:
    try:
     with Image.open(OUT/thumb) as im: tensor=preprocess(im.convert('RGB')).unsqueeze(0)
     vec=model.encode_image(tensor); vec=vec/vec.norm(dim=-1,keepdim=True)
     similarities=(vec@text.T).reshape(-1,2)
     scores=(torch.softmax(similarities*10,dim=1)[:,0]*100).round().int().tolist()
     pred={'interests':dict(zip(list(PROMPTS)[:4],scores[:4])),'dimensions':dict(zip(list(PROMPTS)[4:],scores[4:])), 'method':'CLIP zero-shot contrastive prompt scores; relative estimates, not measured conditions', 'prompts':PROMPTS}
     with db:
      db.execute('INSERT OR REPLACE INTO embeddings VALUES (?,?,?)',(ident,MODEL,json.dumps(vec[0].tolist())))
      db.execute('INSERT OR REPLACE INTO semantic_predictions VALUES (?,?,?)',(ident,MODEL,json.dumps(pred)))
    except Exception as exc: print(f'Failed {path}: {exc}',flush=True)
    done+=1; progress(done,message=cat); print(f'{done}/{len(selected)} {cat}',flush=True)
 # PCA is computed from the currently cached archive, not from synthetic coordinates.
 vectors=db.execute('SELECT media_id,vector_json FROM embeddings WHERE model=? ORDER BY media_id',(MODEL,)).fetchall()
 if len(vectors)>=3:
  x=np.array([json.loads(v) for _,v in vectors]); x-=x.mean(axis=0); u,s,_=np.linalg.svd(x,full_matrices=False); xyz=u[:,:3]*s[:3]
  span=np.max(np.abs(xyz)) or 1; xyz=xyz/span*80
  db.execute('CREATE TABLE IF NOT EXISTS atlas_coordinates (media_id TEXT PRIMARY KEY, model TEXT, x REAL, y REAL, z REAL)')
  with db:
   db.execute('DELETE FROM atlas_coordinates WHERE model=?',(MODEL,))
   db.executemany('INSERT OR REPLACE INTO atlas_coordinates VALUES (?,?,?,?,?)',[(row[0],MODEL,*map(float,xyz[i])) for i,row in enumerate(vectors)])
 progress(len(selected),'complete','Balanced sample complete' if not args.all else 'Archive pass complete')
 report={'scope':'all' if args.all else 'balanced','per_category':args.per_category,'selected':len(selected),'cached_embeddings':len(vectors),'cached_predictions':db.execute('SELECT count(*) FROM semantic_predictions WHERE model=?',(MODEL,)).fetchone()[0], 'model':MODEL,'method':'CLIP contrastive text prompts; scores are estimates, not measured environmental conditions','category_counts':{k:sum(x[1]==k for x in selected) for k in grouped}}
 (OUT/'perception_statistics.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8'); print(json.dumps(report,ensure_ascii=False,indent=2)); db.close()
if __name__=='__main__': main()
