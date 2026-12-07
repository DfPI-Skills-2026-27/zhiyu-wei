"""List tracks/slots or assign an existing track ID to an agent slot."""
import argparse, sqlite3
from pathlib import Path
p=argparse.ArgumentParser(); p.add_argument('--agent',choices=['naturalist','observer','wanderer','explorer']); p.add_argument('--track',help='Track ID, or clear'); args=p.parse_args()
db=sqlite3.connect(Path(__file__).resolve().parents[1]/'Metadata'/'archive.sqlite3'); db.execute('PRAGMA foreign_keys=ON')
if bool(args.agent) != bool(args.track): p.error('Specify both --agent and --track')
if args.agent:
    track=None if args.track=='clear' else args.track
    if track and not db.execute('SELECT 1 FROM tracks WHERE id=?',(track,)).fetchone(): p.error('Unknown track ID')
    db.execute('UPDATE agent_tracks SET track_id=? WHERE agent=?',(track,args.agent)); db.commit()
print('Tracks:')
for ident,name in db.execute('SELECT id,filename FROM tracks ORDER BY filename'): print(ident,name)
print('\nAgent assignments:')
for agent,name in db.execute('SELECT a.agent,t.filename FROM agent_tracks a LEFT JOIN tracks t ON t.id=a.track_id ORDER BY a.agent'): print(agent,':',name or '(unassigned)')
