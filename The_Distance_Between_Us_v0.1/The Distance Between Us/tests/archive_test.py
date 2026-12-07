from pathlib import Path
import sys,tempfile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from PIL import Image
with tempfile.TemporaryDirectory() as folder:
 root=Path(folder); photos=root/'照片'; nested=photos/'地点'; nested.mkdir(parents=True); music=root/'bgm'; music.mkdir();cache=root/'cache';cache.mkdir()
 Image.new('RGB',(128,96),(34,150,85)).save(nested/'photo.jpg')
 Image.new('RGB',(80,100),(170,170,170)).save(nested/'another.png')
 (music/'naturalist.mp3').write_bytes(b'test placeholder, not playable audio')
 server.CACHE=cache;server.DB=cache/'archive.json';server.CONF.update(photography=str(photos),bgm=str(music));server.scan()
 assert len(server.STATE['items'])==2,server.STATE
 n=next(x for x in server.STATE['items'] if x['name']=='photo.jpg');assert n['location']=='地点';assert n['interests'] is None;assert n['features']['green_pixels']>90
 assert (cache/(n['id']+'.jpg')).exists(); assert len(server.STATE['music']['tracks'])==1
 server.annotate(n['id'],{'caption':'A green test fixture','interests':dict.fromkeys(server.CATS,50),'dimensions':dict.fromkeys(server.DIMS,50)})
 server.scan();assert next(x for x in server.STATE['items'] if x['id']==n['id'])['caption']=='A green test fixture'
 print('PASS: nested Unicode folder, JPEG/PNG, thumbnails, pixel descriptors, audio indexing, annotations, cache reuse.')
