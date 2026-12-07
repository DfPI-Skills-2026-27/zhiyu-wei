"""Save reproducible, source-backed visualizations for the portfolio."""
import json, sqlite3
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'Metadata'; dest=OUT/'portfolio'; dest.mkdir(exist_ok=True)
db=sqlite3.connect(OUT/'archive.sqlite3'); db.execute('PRAGMA temp_store=MEMORY')
rows=db.execute('SELECT m.category,a.x,a.y,a.z FROM atlas_coordinates a JOIN media m ON m.id=a.media_id ORDER BY m.category').fetchall()
colors=plt.colormaps['tab20']
plt.rcParams.update({'figure.facecolor':'#F6F5F0','axes.facecolor':'#F6F5F0','text.color':'#171717','axes.labelcolor':'#171717'})
fig,ax=plt.subplots(figsize=(12,9)); cats=sorted(set(r[0] for r in rows))
for i,c in enumerate(cats):
 points=np.array([[x,y] for cat,x,y,z in rows if cat==c]); ax.scatter(points[:,0],points[:,1],s=24,alpha=.65,color=colors(i%20),label=c)
ax.set(title='A living archive / CLIP embedding PCA',xlabel='Principal component 1',ylabel='Principal component 2'); ax.legend(bbox_to_anchor=(1.02,1),loc='upper left',fontsize=7,frameon=False); ax.grid(alpha=.15); fig.tight_layout();fig.savefig(dest/'clip_pca.png',dpi=180,bbox_inches='tight');plt.close(fig)
counts=db.execute('SELECT category,count(*) FROM media GROUP BY category ORDER BY count(*)').fetchall();fig,ax=plt.subplots(figsize=(11,9));ax.barh([x[0] for x in counts],[x[1] for x in counts],color='#2448DB');ax.set(xlabel='Indexed media files',title='Archive / original categories');fig.tight_layout();fig.savefig(dest/'archive_categories.png',dpi=180,bbox_inches='tight');plt.close(fig)
print(f'Saved two portfolio charts; PCA uses {len(rows)} real previews across {len(cats)} categories.')
