import json, sqlite3
from pathlib import Path
root=Path(__file__).resolve().parents[1]; out=root/'Metadata'
db=sqlite3.connect(out/'archive.sqlite3')
files=[p for p in (root/'Photography').rglob('*') if p.is_file() and not p.name.lower().endswith('.downloading')]
indexed={row[0] for row in db.execute('SELECT path FROM media')}
actual={p.relative_to(root/'Photography').as_posix() for p in files}
missing_thumbnails=[p for (p,) in db.execute("SELECT thumbnail FROM media WHERE status='ok' AND kind IN ('image','video')") if not p or not (out/p).is_file()]
print(json.dumps({'actual_files':len(actual),'indexed_files':len(indexed),'missing_from_index':len(actual-indexed),'stale_records':len(indexed-actual),'missing_thumbnails':len(missing_thumbnails),'unreadable_by_extension':db.execute("SELECT extension,count(*) FROM media WHERE status != 'ok' GROUP BY extension").fetchall(),'preview_count':db.execute('SELECT count(*) FROM media WHERE thumbnail IS NOT NULL').fetchone()[0],'capture_timestamps':db.execute('SELECT count(*) FROM media WHERE captured_at IS NOT NULL').fetchone()[0],'gps_coordinates':db.execute('SELECT count(*) FROM media WHERE latitude IS NOT NULL AND longitude IS NOT NULL').fetchone()[0],'tracks':db.execute('SELECT count(*) FROM tracks').fetchone()[0],'agent_slots':db.execute('SELECT count(*) FROM agent_tracks').fetchone()[0],'embeddings':db.execute('SELECT count(*) FROM embeddings').fetchone()[0],'integrity':db.execute('PRAGMA integrity_check').fetchone()[0]},ensure_ascii=False,indent=2))
if actual != indexed or missing_thumbnails: raise SystemExit(1)
