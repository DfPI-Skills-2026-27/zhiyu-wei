import sqlite3
from pathlib import Path
db=sqlite3.connect(Path(__file__).resolve().parents[1]/'Metadata'/'archive.sqlite3')
for sql in ('select kind,status,count(*) from media group by kind,status','select error,count(*) from media where error is not null group by error order by count(*) desc limit 8','select count(*) from categories'):
    print(db.execute(sql).fetchall())
