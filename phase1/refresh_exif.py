"""Refresh image EXIF, including the nested EXIF IFD, without re-encoding previews."""
import json, sqlite3
from pathlib import Path
from PIL import Image, ExifTags
from index_archive import PHOTO, OUT, serial, gps_decimal
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError: pass
db=sqlite3.connect(OUT/'archive.sqlite3',timeout=120)
rows=db.execute("SELECT id,path FROM media WHERE kind='image' AND status='ok'").fetchall()
for ident,rel in rows:
    try:
        with Image.open(PHOTO/rel) as im:
            ex=im.getexif(); info={ExifTags.TAGS.get(k,str(k)):serial(v) for k,v in ex.items() if k!=34853}
            try: info.update({ExifTags.TAGS.get(k,str(k)):serial(v) for k,v in ex.get_ifd(34665).items()})
            except (KeyError,TypeError,ValueError): pass
            try: gps={ExifTags.GPSTAGS.get(k,str(k)):v for k,v in ex.get_ifd(34853).items()}
            except Exception: gps={}
            lat,lon=gps_decimal(gps)
            if gps: info['GPSInfo']=serial(gps)
            db.execute('UPDATE media SET captured_at=?,latitude=?,longitude=?,exif_json=? WHERE id=?',(info.get('DateTimeOriginal') or info.get('DateTime'),lat,lon,json.dumps(info,ensure_ascii=False),ident))
    except Exception as exc: print(f'EXIF refresh failed for {rel}: {exc}')
db.commit(); print(f'Refreshed EXIF for {len(rows)} images'); db.close()
