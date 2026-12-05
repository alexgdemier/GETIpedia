import sys, pathlib, json, re
sys.path.insert(0, 'tmp/pypdf.whl')
from pypdf import PdfReader
out=[]
for p in pathlib.Path('data/raw/guides').glob('*.pdf'):
    reader=PdfReader(p)
    pages=[page.extract_text() for page in reader.pages]
    text='\n'.join(pages)
    p.with_suffix('.txt').write_text(text,encoding='utf8')
    out.append({'code':p.stem,'pages':len(pages),'length':len(text),'first':text[:250]})
pathlib.Path('tmp/guide-extraction.json').write_text(json.dumps(out,ensure_ascii=False),encoding='utf8')
print(json.dumps(out[:3],ensure_ascii=False,indent=2))
print('Extracted',len(out))
