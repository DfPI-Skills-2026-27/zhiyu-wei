"""Audit filename-matched candidate pairs without asserting Apple asset identity."""
import json, sqlite3
from pathlib import Path
root=Path(__file__).resolve().parents[1]; out=root/'Metadata'; db=sqlite3.connect(out/'archive.sqlite3'); db.row_factory=sqlite3.Row
groups={}
for r in db.execute('SELECT id,path,kind,bytes,status,live_photo_group FROM media WHERE live_photo_group IS NOT NULL ORDER BY path'):
 groups.setdefault(r['live_photo_group'],[]).append(dict(r))
one_to_one=[]; ambiguous=[]
for ident,rows in groups.items():
 imgs=[r for r in rows if r['kind']=='image']; vids=[r for r in rows if r['kind']=='video']
 entry={'group':ident,'images':len(imgs),'videos':len(vids),'paths':[r['path'] for r in rows],'identity':'unverified: Apple asset identifier not extracted'}
 (one_to_one if len(imgs)==1 and len(vids)==1 else ambiguous).append(entry)
result={'candidate_groups':len(groups),'one_image_one_video':len(one_to_one),'ambiguous_groups':len(ambiguous),'confirmed_apple_live_photos':None,'method':'same folder and filename stem; media count checked; embedded Apple asset identifiers not available, so no candidates are confirmed','groups':one_to_one+ambiguous}
(out/'live_photo_audit.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in result.items() if k!='groups'},ensure_ascii=False,indent=2))
