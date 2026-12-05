import sys,pathlib
sys.path.insert(0,'tmp/pypdf.whl')
from pypdf import PdfReader
for p in pathlib.Path('data/raw/timetables').glob('*.pdf'):
    r=PdfReader(p)
    p.with_suffix('.txt').write_text('\n'.join(page.extract_text() for page in r.pages),encoding='utf8')
print('48 horaris extrets')
