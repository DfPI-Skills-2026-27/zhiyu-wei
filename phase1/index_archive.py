"""Build a local SQLite inventory. Original media is opened read-only."""
import argparse, hashlib, json, os, sqlite3, sys, traceback
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps, ImageStat, ExifTags

ROOT = Path(__file__).resolve().parents[1]
PHOTO, MUSIC, OUT = ROOT / 'Photography', ROOT / 'bgm', ROOT / 'Metadata'
THUMBS = OUT / 'thumbnails'
IMAGE = {'.jpg', '.jpeg', '.png', '.heic', '.heif', '.tif', '.tiff', '.bmp', '.cr2', '.cr3', '.webp'}
VIDEO = {'.mov', '.mp4', '.m4v', '.avi'}
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

def serial(v):
    if isinstance(v, bytes): return v.hex()
    if isinstance(v, dict): return {str(k): serial(x) for k, x in v.items()}
    if isinstance(v, (tuple, list)): return [serial(x) for x in v]
    if isinstance(v, (str, int, float, bool)) or v is None: return v
    return str(v)

def gps_decimal(gps):
    try:
        def convert(v): return float(v[0]) + float(v[1])/60 + float(v[2])/3600
        lat, lon = convert(gps['GPSLatitude']), convert(gps['GPSLongitude'])
        return (-lat if gps.get('GPSLatitudeRef') == 'S' else lat, -lon if gps.get('GPSLongitudeRef') == 'W' else lon)
    except (KeyError, TypeError, ValueError, ZeroDivisionError): return None, None

def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024*1024), b''): h.update(block)
    return h.hexdigest()

def read_image(path, thumb):
    if path.suffix.lower() in {'.cr2', '.cr3'}:
        try:
            import rawpy
        except ImportError:
            pass
        else:
            with rawpy.imread(str(path)) as raw:
                picture = Image.fromarray(raw.postprocess(use_camera_wb=True, half_size=True))
                width, height = raw.sizes.width, raw.sizes.height
                picture.thumbnail((480, 480)); picture.save(thumb, 'JPEG', quality=80)
                sample = picture.resize((64, 64)); stat = ImageStat.Stat(sample); gray = ImageStat.Stat(sample.convert('L'))
                measured = {'mean_rgb': stat.mean, 'brightness': gray.mean[0], 'contrast_stddev': gray.stddev[0]}
                return width, height, None, None, None, '{}', json.dumps(measured)
    with Image.open(path) as image:
        exif = image.getexif()
        info = {ExifTags.TAGS.get(k, str(k)): serial(v) for k, v in exif.items() if k != 34853}
        try:
            for k, v in exif.get_ifd(34665).items():
                info[ExifTags.TAGS.get(k, str(k))] = serial(v)
        except (KeyError, TypeError, ValueError):
            pass
        try:
            raw_gps = exif.get_ifd(34853)
            gps = {ExifTags.GPSTAGS.get(k, str(k)): v for k, v in raw_gps.items()}
        except Exception: gps = {}
        lat, lon = gps_decimal(gps)
        if gps: info['GPSInfo'] = serial(gps)
        width, height = image.size
        picture = ImageOps.exif_transpose(image).convert('RGB')
        picture.thumbnail((480, 480))
        picture.save(thumb, 'JPEG', quality=80)
        sample = picture.resize ( (64,64) )
        stat = ImageStat.Stat(sample)
        gray = ImageStat.Stat(sample.convert('L'))
        measured = {'mean_rgb': stat.mean, 'brightness': gray.mean[0], 'contrast_stddev': gray.stddev[0]}
        return width, height, info.get('DateTimeOriginal') or info.get('DateTime'), lat, lon, json.dumps(info, ensure_ascii=False), json.dumps(measured)

def read_video(path, thumb):
    cap = cv2.VideoCapture(str(path))
    try:
        if not cap.isOpened(): raise ValueError('Video decoder could not open file')
        width, height = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        frames, fps = cap.get(cv2.CAP_PROP_FRAME_COUNT), cap.get(cv2.CAP_PROP_FPS)
        if frames > 1: cap.set(cv2.CAP_PROP_POS_FRAMES, min(int(frames * .1), int(fps * 5) if fps else 0))
        ok, frame = cap.read()
        if not ok: raise ValueError('Video decoder could not read representative frame')
        image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)); image.thumbnail((480,480)); image.save(thumb, 'JPEG', quality=80)
        return width, height, json.dumps({'duration_seconds': frames/fps if fps > 0 else None, 'fps': fps if fps > 0 else None})
    finally: cap.release()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--shard', type=int, default=0)
    parser.add_argument('--shards', type=int, default=1)
    parser.add_argument('--report-only', action='store_true')
    args = parser.parse_args()
    if args.shards < 1 or not 0 <= args.shard < args.shards: parser.error('Invalid shard')
    OUT.mkdir(exist_ok=True); THUMBS.mkdir(exist_ok=True)
    db = sqlite3.connect(OUT / 'archive.sqlite3', timeout=120)
    db.executescript('''PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS categories(name TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY, path TEXT UNIQUE, category TEXT, filename TEXT, extension TEXT, kind TEXT, bytes INTEGER, modified_utc TEXT, sha256 TEXT, status TEXT, error TEXT, width INTEGER, height INTEGER, captured_at TEXT, latitude REAL, longitude REAL, exif_json TEXT, measured_json TEXT, video_json TEXT, thumbnail TEXT, live_photo_group TEXT);
    CREATE TABLE IF NOT EXISTS tracks(id TEXT PRIMARY KEY, path TEXT UNIQUE, filename TEXT, bytes INTEGER);
    CREATE TABLE IF NOT EXISTS agent_tracks(agent TEXT PRIMARY KEY, track_id TEXT REFERENCES tracks(id));
    CREATE TABLE IF NOT EXISTS embeddings(media_id TEXT, model TEXT, vector_json TEXT, PRIMARY KEY(media_id,model));
    CREATE TABLE IF NOT EXISTS semantic_predictions(media_id TEXT, model TEXT, prediction_json TEXT, PRIMARY KEY(media_id,model));
    CREATE TABLE IF NOT EXISTS spatial_interpretations(media_id TEXT, author TEXT, interpretation_json TEXT, PRIMARY KEY(media_id,author));''')
    paths = sorted((p for p in PHOTO.rglob('*') if p.is_file() and not p.name.lower().endswith('.downloading')), key=lambda p: str(p).casefold())
    # Files with different byte lengths cannot be exact duplicates. Hash all
    # members of size-collision groups, avoiding full reads of unique videos.
    sizes = Counter(p.stat().st_size for p in paths)
    categories = sorted(p.name for p in PHOTO.iterdir() if p.is_dir())
    db.executemany('INSERT OR IGNORE INTO categories VALUES (?)', [(x,) for x in categories])
    db.commit()
    stems = {}
    for p in paths: stems.setdefault((str(p.parent),p.stem.casefold()),set()).add('image' if p.suffix.lower() in IMAGE else 'video' if p.suffix.lower() in VIDEO else 'other')
    for i,p in enumerate(paths,1):
        if args.report_only: break
        if (i-1) % args.shards != args.shard: continue
        rel = p.relative_to(PHOTO).as_posix(); ident = hashlib.sha256(rel.encode('utf-8')).hexdigest()[:24]; s = p.stat(); ext = p.suffix.lower()
        kind = 'image' if ext in IMAGE else 'video' if ext in VIDEO else 'other'
        old = db.execute('SELECT bytes, modified_utc, status, sha256 FROM media WHERE id=?',(ident,)).fetchone()
        modified = datetime.fromtimestamp(s.st_mtime,timezone.utc).isoformat()
        if old and old[0] == s.st_size and old[1] == modified and old[2] == 'ok' and (sizes[s.st_size] == 1 or old[3]): continue
        row = dict.fromkeys(['sha256','error','width','height','captured_at','latitude','longitude','exif_json','measured_json','video_json','thumbnail','live_photo_group'])
        row.update(id=ident,path=rel,category=p.relative_to(PHOTO).parts[0],filename=p.name,extension=ext,kind=kind,bytes=s.st_size,modified_utc=modified,status='ok')
        if {'image','video'} <= stems[(str(p.parent),p.stem.casefold())]: row['live_photo_group'] = hashlib.sha256((str(p.relative_to(PHOTO).parent)+'/'+p.stem.casefold()).encode('utf-8')).hexdigest()[:24]
        try:
            if sizes[s.st_size] > 1: row['sha256'] = digest(p)
            thumb = THUMBS / (ident+'.jpg')
            if kind == 'image':
                values = read_image(p,thumb)
                for k,v in zip(['width','height','captured_at','latitude','longitude','exif_json','measured_json'],values): row[k]=v
                row['thumbnail'] = 'thumbnails/'+thumb.name
            elif kind == 'video':
                row['width'],row['height'],row['video_json'] = read_video(p,thumb); row['thumbnail'] = 'thumbnails/'+thumb.name
            else: row['status']='unsupported'; row['error']='Unrecognized file type'
        except Exception as exc: row['status']='unreadable'; row['error']=f'{type(exc).__name__}: {exc}'
        cols=list(row); db.execute('INSERT OR REPLACE INTO media ('+','.join(cols)+') VALUES ('+','.join('?' for _ in cols)+')',[row[k] for k in cols])
        db.commit()
        if (i-1)%20==args.shard: print(f'Shard {args.shard}: reached {i}/{len(paths)}',flush=True)
    for p in MUSIC.rglob('*'):
        if p.is_file() and p.suffix.lower()=='.mp3':
            rel=p.relative_to(MUSIC).as_posix(); ident=hashlib.sha256(rel.encode('utf-8')).hexdigest()[:24]
            db.execute('INSERT OR REPLACE INTO tracks VALUES (?,?,?,?)',(ident,rel,p.name,p.stat().st_size))
    db.executemany('INSERT OR IGNORE INTO agent_tracks(agent,track_id) VALUES (?,NULL)',[(x,) for x in ('naturalist','observer','wanderer','explorer')]); db.commit()
    report={'indexed':db.execute('SELECT count(*) FROM media').fetchone()[0], 'excluded_incomplete':len(list(PHOTO.rglob('*.downloading'))), 'categories':len(categories), 'by_kind':dict(db.execute('SELECT kind,count(*) FROM media GROUP BY kind')), 'by_status':dict(db.execute('SELECT status,count(*) FROM media GROUP BY status')), 'by_extension':dict(db.execute('SELECT extension,count(*) FROM media GROUP BY extension')), 'live_photo_groups_by_matching_stem':db.execute('SELECT count(DISTINCT live_photo_group) FROM media WHERE live_photo_group IS NOT NULL').fetchone()[0], 'duplicate_content_groups':db.execute('SELECT count(*) FROM (SELECT sha256 FROM media WHERE sha256 IS NOT NULL GROUP BY sha256 HAVING count(*)>1)').fetchone()[0], 'duplicate_files_in_groups':db.execute('SELECT coalesce(sum(n),0) FROM (SELECT count(*) n FROM media WHERE sha256 IS NOT NULL GROUP BY sha256 HAVING count(*)>1)').fetchone()[0], 'gps':db.execute('SELECT count(*) FROM media WHERE latitude IS NOT NULL AND longitude IS NOT NULL').fetchone()[0], 'tracks':db.execute('SELECT count(*) FROM tracks').fetchone()[0], 'errors':dict(db.execute('SELECT coalesce(error,\'\'),count(*) FROM media WHERE status != \'ok\' GROUP BY error'))}
    (OUT/'analysis.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8'); print(json.dumps(report,ensure_ascii=False,indent=2)); db.close()

if __name__=='__main__': main()
