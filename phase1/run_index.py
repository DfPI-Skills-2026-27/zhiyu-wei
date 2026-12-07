"""Run independent shards, then refresh the consolidated report."""
import subprocess, sys
from pathlib import Path
script=Path(__file__).with_name('index_archive.py')
workers=[subprocess.Popen([sys.executable,str(script),'--shards','4','--shard',str(i)]) for i in range(4)]
codes=[p.wait() for p in workers]
if any(c != 0 for c in codes): raise SystemExit('Index worker failure: '+str(codes))
print('All workers finished; refreshing final report.',flush=True)
raise SystemExit(subprocess.call([sys.executable,str(script)]))
