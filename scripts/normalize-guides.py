"""Normalize the official guide text snapshots and the inspected timetable tables.
Run from the project root after extracting the PDFs with pypdf.
This command uses local files only and never downloads academic data.
"""
import json, pathlib, re, unicodedata, hashlib, shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
def read(p): return (ROOT/p).read_text(encoding='utf-8-sig')
def write(p,obj):
    p=ROOT/p;p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def fold(s):return ''.join(c for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c))
HEADINGS={
 'PROFESSORAT':'teachers','CAPACITATS PREVIES':'recommendations','REQUISITS':'requirements',
 'COMPETENCIES DE LA TITULACIO A LES QUALS CONTRIBUEIX L\'ASSIGNATURA':'competences',
 'METODOLOGIES DOCENTS':'methodology',"OBJECTIUS D'APRENENTATGE DE L'ASSIGNATURA":'objectives',
 "HORES TOTALS DE DEDICACIO DE L'ESTUDIANTAT":'hours','CONTINGUTS':'contents',
 'ACTIVITATS':'activities','SISTEMA DE QUALIFICACIO':'assessment',
 'NORMES PER A LA REALITZACIO DE LES PROVES.':'examRules',
 'NORMES PER A LA REALITZACIO DE LES PROVES':'examRules','BIBLIOGRAFIA':'bibliography',
 'RECURSOS':'resources','ALTRES RECURSOS':'resources'}
DATA=json.loads(read('data/normalized/catalogue.json'))
# Preserve independent source material; replace previously generated provenance on reruns.
DATA['sources']=[s for s in DATA['sources'] if not s['id'].startswith(('guide-','timetable-')) and s['id'] not in ['enrolment','tfg-process','assessment-rules']]
DATA['resources']=[r for r in DATA['resources'] if not r['id'].startswith(('guide-','timetable-'))]
DATA['editions']=[e for e in DATA['editions'] if not e['id'].startswith('guide-')]
NOW='2026-12-05'
def source(id,url,title,period=None,note=None,status='verificat'):
    DATA['sources'].append(dict(id=id,url=url,title=title,period=period,status=status,consultedAt=NOW,origin='oficial',formula=None,section=None,note=note))
source('enrolment','https://etseib.upc.edu/ca/curs-actual/matricula/copy3_of_q1-grau-amb-matricula-anterior','Requisits de matrícula GETI · tardor','2026-2027')
source('tfg-process','https://etseib.upc.edu/ca/estudis/treballs-fi-destudis','Procés i modalitats de TFG',None,'Pàgina consultada; aplicar conjuntament amb la normativa i el calendari.')
source('assessment-rules','https://etseib.upc.edu/ca/curs-actual/avaluacio-i-permanencia','Avaluació, reavaluació i permanència ETSEIB')
no_guide=['240PE011','240412','240413','240414','240418','240419','240PE010','240439']
# Catalogue acronyms observed separately from course codes in the rendered table.
acronyms={'240415':'240PE018','240416':'240PE019','240417':'240PE020','240412':'240PE015','240413':'240PE016','240414':'240PE017','240409':'240PE012','240410':'240PE013','240411':'240PE014','240418':'240PE021','240419':'240PE022','240433':'240PE036','240434':'240PE037','240435':'240PE038','240420':'240PE023','240421':'240PE024','240439':'240PE042','240180':'TFG-ETI'}
manifest={g['code']:g for g in json.loads(read('data/raw/guides/manifest.json'))}
guides=[]
for c in DATA['courses']:
    code=c['code'];c['acronym']=acronyms.get(code,code)
    for key in ['outcomes','corequisites','prerequisites','prerequisiteSourceId','tfgRequirements']:c.pop(key,None)
    c['resources']=[r for r in c['resources'] if not r.startswith(('guide-','timetable-'))]
    c['guide']=None;c['bibliography']=None
    if code not in manifest:
        c['guideStatus']='no-publicada' if code in no_guide else 'pagina-especifica-tfg'
        if code in no_guide:
            source('guide-'+code,f'https://estudis.etseib.upc.edu/ca/subject/1340/{code}/syllabus/actual','Guia docent · '+c['name'],note="El portal indica explícitament que l'assignatura no disposa de fitxa docent.",status='no-publicada')
            c['guideSourceId']='guide-'+code
        continue
    text=read(f'data/raw/guides/{code}.txt')
    # Remove repeated page furniture, never the disciplinary text.
    text=re.sub(r'^Data: \d{2}/\d{2}/\d{4}\s+P.gina: \d+ / \d+\s*\n','',text,flags=re.M)
    sections={};key=None;buf=[]
    for line in text.splitlines():
        heading=HEADINGS.get(fold(line.strip()).upper())
        if heading:
            if key:sections[key]='\n'.join(buf).strip()
            key=heading;buf=[]
        elif key:buf.append(line)
    if key:sections[key]='\n'.join(buf).strip()
    year_match=re.search(r'Curs:\s*(\d{4})',text);year=int(year_match[1]) if year_match else None
    period=f'{year}-{year+1}' if year else None
    modified=re.search(r'(?:Última|Ultima) modificació:\s*(\d{2}/\d{2}/\d{4})',text)
    total=re.search(r'Dedicació total:\s*([\d.,]+)\s*h',text)
    hour_rows=[]
    for label,amount,percentage in re.findall(r'^(Hores [^\n]+?)\s+([\d.,]+)\s+([\d.,]+)\s*$',sections.get('hours',''),flags=re.M):
        hour_rows.append({'label':label,'hours':float(amount.replace(',','.')),'percentage':float(percentage.replace(',','.'))})
    topics=[];content_lines=sections.get('contents','').splitlines()
    for i,line in enumerate(content_lines):
        if line.strip()=='Descripció:' and i and content_lines[i-1].strip():topics.append(content_lines[i-1].strip())
    teacher_text=sections.get('teachers','');teacher_records=[];role='Responsable de la guia';teacher_period=period;teacher_semester=None;teacher_notes=[]
    for line in teacher_text.splitlines():
        if line.startswith('Professorat responsable:'):line=line.split(':',1)[1].strip();role='Responsable de la guia'
        if line.startswith('Altres:'):line=line.split(':',1)[1].strip();role='Professorat indicat a la guia'
        if not line:continue
        if line.endswith(':'):
            if 'quadrimestre' in line.lower():
                m=re.search(r'(20\d{2})-(20\d{2})',line)
                if m:teacher_period=m[0]
                teacher_semester='Q1' if 'primer' in line.lower() else 'Q2' if 'segon' in line.lower() else None
            else:role='Professorat · '+line.rstrip(':')
            continue
        if line.startswith('XXX'):
            teacher_notes.append('Nom no especificat a la guia: '+line);continue
        teacher_records.append({'name':line,'role':role,'period':teacher_period,'semester':teacher_semester,'sourceId':'guide-'+code})
    teacher_records=list({(t['name'],t['role'],t['period'],t['semester']):t for t in teacher_records}.values())
    software=[]
    for label,pattern in [('MATLAB',r'\bmatlab\b'),('Octave',r'\boctave\b'),('Python',r'\bpython\b'),('ANSYS',r'\bansys\b'),('Fluent',r'\bfluent\b'),('RStudio',r'\brstudio\b'),('Minitab',r'\bminitab\b'),('SolidWorks',r'\bsolidworks\b'),('AutoCAD',r'\bautocad\b'),('Simulink',r'\bsimulink\b'),('Maple',r'\bmaple\b')]:
        # Bibliography titles alone do not prove that software is used in teaching.
        evidence='\n'.join(v for k,v in sections.items() if k not in ['bibliography','resources'])
        if re.search(pattern,evidence,re.I):software.append(label)
    guide={'sourceId':'guide-'+code,'url':manifest[code]['url'],'year':year,'period':period,'modifiedAt':modified[1] if modified else None,'teacherNotes':teacher_notes,'ects':float(re.search(r'Crèdits ECTS:\s*([\d.]+)',text)[1]),'sections':sections,'sha256':hashlib.sha256((ROOT/manifest[code]['file']).read_bytes()).hexdigest()}
    c.update(guide=guide,guideSourceId=guide['sourceId'],guideStatus='recuperada',objectives=sections.get('objectives') or None,methodology=sections.get('methodology') or None,competences=sections.get('competences') or None,recommendations=sections.get('recommendations') or None,topics=topics or c.get('topics'),hours={'total':float(total[1].replace(',','.')) if total else None,'distribution':hour_rows},teachers=teacher_records,bibliography=sections.get('bibliography') or None)
    if software:c['software']=software
    c['fieldSources']={field:guide['sourceId'] for field in ['objectives','methodology','competences','hours','bibliography','teachers','topics','software','recommendations'] if c.get(field)}
    c['topicSourceId']=guide['sourceId']
    source(guide['sourceId'],guide['url'],'Guia docent · '+c['name'],period,'Curs i data de modificació llegits al PDF; el quadrimestre de la guia no consta explícitament. ECTS del catàleg conservats separadament.')
    rid='guide-'+code
    DATA['resources'].append(dict(id=rid,courseCode=code,type='Guia docent',title='Guia docent · '+c['name'],url=guide['url'],period=period or 'No indicat',semester=None,language='Català',access='Obert',solution=None,sourceId=rid,compatibility='Codi i titulació comprovats; consultar el període indicat.',note='Document oficial recuperat. Modificació: '+str(guide['modifiedAt'])+'. El destí «actual» pot canviar després de la consulta.'))
    c['resources'].append(rid)
    guides.append({'code':code,**guide})
# Timetable images are official PDF exports: keep them intact, with a text table for exam dates.
for row in read('data/raw/timetables/exams-and-groups.psv').strip().splitlines():
    code,groups,exams=row.split('|');c=next(c for c in DATA['courses'] if c['code']==code)
    sid='timetable-'+code;url=f'https://estudis.etseib.upc.edu/ca/subject/1340/{code}/timetable/actual'
    source(sid,url,'Horari i exàmens · '+c['name'],'2026-2027 Q1','Exportació PDF del portal. Franges d’examen publicades, no durades individuals garantides.')
    c['groups']=[{'code':g,'period':'2026-2027','semester':'Q1','sourceId':sid} for g in groups.split(',') if g]
    c['examDates']=[dict(zip(['type','start','end'],exam.split(',')),period='2026-2027',semester='Q1',sourceId=sid,timezone='Europe/Madrid') for exam in exams.split(';') if exam]
    c['timetable']={'sourceId':sid,'period':'2026-2027 Q1','url':url,'snapshotUrl':f'/documents/timetables/{code}.pdf','sessionsFormat':'pdf','note':'Sessions, professorat per grup, aules i excepcions de laboratori disponibles en el PDF. La taula local d’exàmens conserva les franges publicades.'}
    target=ROOT/'public/documents/timetables'/f'{code}.pdf';target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/'data/raw/timetables'/f'{code}.pdf',target)
    DATA['resources'].append(dict(id=sid,courseCode=code,type='Horari i exàmens',title='Horari i exàmens · '+c['name'],url=url,period='2026-2027',semester='Q1',language='Català',access='Obert',solution=None,sourceId=sid,compatibility='Horari publicat 2026-2027 Q1; no extrapolar a Q2.',note='Sessions i aules disponibles al portal i a la còpia PDF de la fitxa.'))
    c['resources'].append(sid)
tfg=next(c for c in DATA['courses'] if c['code']=='240180')
tfg.update(description='Treball individual de síntesi dels coneixements del grau. Pot desenvolupar-se a l’ETSEIB, en una entitat col·laboradora o en mobilitat, segons la modalitat autoritzada.',objectives='Integrar els coneixements de la titulació en un treball acadèmic, de recerca o projecte d’enginyeria i presentar-ne els resultats.',methodology='Tema i direcció acordats; registre, matrícula, desenvolupament, avaluació parcial, dipòsit i defensa.',fieldSources={'description':'tfg-process','objectives':'tfg-process','methodology':'tfg-process'})
DATA['academicRules']=[
 {'title':'Reavaluació','text':'La informació general de l’ETSEIB preveu reavaluació de les obligatòries després dels exàmens ordinaris de primavera. Per a suspeses de tardor cal matrícula al grup REAVA a primavera. Els detalls i límits de qualificació depenen de la guia i de la normativa.','sourceId':'assessment-rules'},
 {'title':'Permanència i fase inicial','text':'La informació general exigeix almenys 12 ECTS aprovats el primer any. La fase inicial és de 60 ECTS, amb termini general de dos anys a temps complet o quatre a temps parcial. Cal consultar excepcions i procediments a la normativa.','sourceId':'assessment-rules'}]
DATA['academicCalendar']={'period':'2026-2027','sourceId':'calendar','terms':[{'semester':'Q1','classesStart':'2026-09-08','classesEnd':'2026-12-22'},{'semester':'Q2','classesStart':'2027-02-15','classesEnd':'2027-05-31'}]}
DATA['limitations']=[
 '8 assignatures del catàleg no disposen de fitxa docent segons el mateix portal; el TFG té una pàgina de procediment pròpia.',
 'Les guies recuperades conserven el curs i la data del document. El període del catàleg general continua sense indicació explícita.',
 '48 horaris 2026-2027 Q1 exportats en PDF: sessions, aules i professorat per grup es consulten al document; grups i franges d’examen també estan estructurats localment.',
 'No s’han verificat horaris 2026-2027 Q2 ni dates futures de reavaluació. Un horari absent no acredita que una optativa no s’ofereixi.',
 'Les regles d’avaluació s’han extret de les guies; les calculadores continuen desactivades fins a modelar i provar totes les condicions aplicables.',
 'No s’han localitzat sèries estadístiques verificables per assignatura amb definicions i denominadors.',
 'El planificador orienta la distribució d’ECTS; no substitueix el potencial de matrícula ni valida la normativa.'
]
for s in DATA['sources']:
    if s['id']=='inf-biblio':s.update(status='verificat',note='Bibliografia recuperada de la guia i pàgina docent accessible.')
    if s['id']=='inf-guide':s.update(url='https://estudis.etseib.upc.edu/ca/subject/1340/240018/syllabus/actual',status='verificat',period='2026-2027',note='PDF recuperat mitjançant l’enllaç real del catàleg; substitueix l’antic enllaç amb identificador intern.')
write('data/normalized/catalogue.json',DATA)
write('data/normalized/guides.json',guides)
print(json.dumps({'guides':len(guides),'timetables':sum(bool(c.get('timetable')) for c in DATA['courses']),'exams':sum(len(c['examDates']) for c in DATA['courses']),'teachers':sum(len(c['teachers']) for c in DATA['courses']),'guideYears':sorted(set(g['year'] for g in guides if g['year'])),'creditConflicts':[(c['code'],c['ects'],c['guide']['ects']) for c in DATA['courses'] if c.get('guide') and c['ects']!=c['guide']['ects']]},ensure_ascii=False))
