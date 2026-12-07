"""Embed one readable photograph per category with locally cached CLIP weights."""
import argparse, json, sqlite3, sys
from pathlib import Path
import numpy as np
import torch
import open_clip
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'Metadata'
def main():
    parser=argparse.ArgumentParser(); parser.add_argument('--checkpoint',type=Path); args=parser.parse_args()
    candidates=list((Path.home()/'.cache'/'huggingface'/'hub'/'models--timm--vit_base_patch32_clip_224.openai').rglob('open_clip_model.safetensors'))
    checkpoint=args.checkpoint or next(iter(candidates),None)
    if not checkpoint or not checkpoint.is_file(): raise SystemExit('No local CLIP checkpoint found. Supply --checkpoint; no download is attempted.')
    db=sqlite3.connect(OUT/'archive.sqlite3')
    rows=db.execute("SELECT category,id,thumbnail,kind FROM media WHERE kind IN ('image','video') AND status='ok' AND thumbnail IS NOT NULL ORDER BY category,CASE kind WHEN 'image' THEN 0 ELSE 1 END,path").fetchall()
    selected={}
    for category,ident,thumb,kind in rows: selected.setdefault(category,(ident,thumb,kind))
    if not selected: raise SystemExit('No readable image previews indexed yet.')
    print('Loading local model:',checkpoint,flush=True)
    model,_,preprocess=open_clip.create_model_and_transforms('ViT-B-32',pretrained=str(checkpoint),device='cpu'); model.eval()
    name='openclip-ViT-B-32-openai-local'
    results=[]
    with torch.inference_mode():
        for category,(ident,thumb,kind) in selected.items():
            with Image.open(OUT/thumb) as im: tensor=preprocess(im.convert('RGB')).unsqueeze(0)
            vector=model.encode_image(tensor); vector=vector/vector.norm(dim=-1,keepdim=True)
            values=vector[0].tolist()
            results.append((ident,name,json.dumps(values)))
            print(f'{len(values)} dimensions: {category}',flush=True)
    with db:
        db.execute('DELETE FROM embeddings WHERE model=?',(name,))
        db.executemany('INSERT INTO embeddings VALUES (?,?,?)',results)
    all_categories={r[0] for r in db.execute('SELECT name FROM categories')}
    report={'model':name,'checkpoint':str(checkpoint),'device':'cpu','sample_count':len(selected),'categories_sampled':list(selected),'categories_without_readable_previews':sorted(all_categories-set(selected)), 'categories_sampled_with_video_frames':[c for c,(_,_,kind) in selected.items() if kind=='video'], 'input':'480px JPEG previews; one first readable photograph per category, or a video frame where no photograph is readable, sorted by path', 'semantic_predictions':'not generated', 'spatial_interpretations':'not generated'}
    (OUT/'embedding_sample.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8'); db.close(); print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__': main()
