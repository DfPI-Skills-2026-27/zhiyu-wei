"""Run the notebook's code cells without changing the saved notebook."""
import os, json
from pathlib import Path
os.environ['MPLBACKEND']='Agg'
root=Path(__file__).resolve().parents[1]
os.chdir(root)
book=json.loads((root/'Metadata'/'archive_inspection.ipynb').read_text(encoding='utf-8'))
scope={}
for cell in book['cells']:
    if cell['cell_type']=='code': exec(compile(''.join(cell['source']),'archive_inspection.ipynb','exec'),scope)
print('Notebook code cells executed successfully.')
