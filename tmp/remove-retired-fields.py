from pathlib import Path
import json,re

def edit(path,fn):
 p=Path(path);s=p.read_text(encoding='utf-8-sig');p.write_text(fn(s),encoding='utf8')

def coverage(s):
 s='\n'.join(l for l in s.splitlines() if not re.match(r"\s*\['(?:outcomes|corequisites|prerequisites)'",l))+'\n'
 s=re.sub(r"\s*\}else if\(key==='prerequisites' && !available\) \{\n\s*reason=[^\n]*",'',s)
 return s.replace("!['statistics','prerequisites'].includes(key)","key!=='statistics'")
edit('src/lib/coverage.mjs',coverage)

def detail(s):
 s=re.sub(r"  const list=codes=>[^\n]*\n",'',s)
 s=re.sub(r"\$\{field\('Prerequisits de matrícula contrastats',[\s\S]*?\)\}",'',s)
 s=re.sub(r"\$\{c\.outcomes\?field\('Resultats d’aprenentatge diferenciats',[\s\S]*?:''\}",'',s)
 s=s.replace("c.prerequisiteSourceId??c.fieldSources?.tfgRequirements??c.guideSourceId??'portal'","c.guideSourceId??'portal'")
 return s
edit('src/lib/enriched.mjs',detail)

def render(s):
 s=s.replace(',prerequisites:c.prerequisites','')
 s=s.replace('<div id="prerequisite-warnings" role="status"></div>','')
 s=s.replace(", estat personal i prerequisits de Q3 contrastats", " i estat personal")
 return s
edit('src/lib/render.mjs',render)

def client(s):
 s=s.replace(', prerequisiteWarnings','')
 s='\n'.join(l for l in s.splitlines() if 'const warnings=prerequisiteWarnings' not in l)+'\n'
 s=re.sub(r",\['Prerequisits contrastats',[^\]]*\]",'',s)
 return s
edit('public/assets/app.mjs',client)

def core(s):
 s='\n'.join(l for l in s.splitlines() if 'for(const code of c.prerequisites' not in l)+'\n'
 return s[:s.index('\nexport function prerequisiteWarnings')].rstrip()+'\n' if '\nexport function prerequisiteWarnings' in s else s
edit('src/lib/core.mjs',core)
Path('public/assets/core.mjs').write_bytes(Path('src/lib/core.mjs').read_bytes())

def normalize(s):
 s='\n'.join(l for l in s.splitlines() if not l.startswith('prereqs=') and "c['prerequisites']=prereqs.get(code)" not in l and not l.strip().startswith('outcomes=re.search') and "c['outcomes']=outcomes" not in l and "{'title':'Prerequisits de Q3'" not in l)+'\n'
 s=re.sub(r",prerequisites=None,tfgRequirements='[^']*'",'',s)
 s=s.replace(",'tfgRequirements':'tfg-process'",'')
 s=s.replace('El planificador mostra prerequisits coneguts i comprova aquestes relacions; no substitueix el potencial de matrícula ni valida tota la normativa.','El planificador orienta la distribució d’ECTS; no substitueix el potencial de matrícula ni valida la normativa.')
 # Remove retired fields from older catalogues too when regenerating.
 s=s.replace("code=c['code'];c['acronym']=acronyms.get(code,code)","code=c['code'];c['acronym']=acronyms.get(code,code)\n    for key in ['outcomes','corequisites','prerequisites','prerequisiteSourceId','tfgRequirements']:c.pop(key,None)")
 return s
edit('scripts/normalize-guides.py',normalize)
retired={'outcomes','corequisites','prerequisites','prerequisiteSourceId','tfgRequirements'}
def strip_fields(value):
 if isinstance(value,dict):return {k:strip_fields(v) for k,v in value.items() if k not in retired}
 if isinstance(value,list):return [strip_fields(v) for v in value]
 return value
p=Path('data/normalized/catalogue.json');d=strip_fields(json.loads(p.read_text(encoding='utf8')))
d['academicRules']=[r for r in d.get('academicRules',[]) if r['title']!='Prerequisits de Q3']
d['limitations']=[l.replace('El planificador mostra prerequisits coneguts i comprova aquestes relacions; no substitueix el potencial de matrícula ni valida tota la normativa.','El planificador orienta la distribució d’ECTS; no substitueix el potencial de matrícula ni valida la normativa.') for l in d['limitations']]
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def tests(s):
 s=s.replace(',prerequisiteWarnings','')
 return re.sub(r"\ntest\('avisos de prerequisits[\s\S]*?\n\}\);\n",'\n',s)
edit('tests/core.test.mjs',tests)
