import {readFileSync,writeFileSync} from 'node:fs';
const data=JSON.parse(readFileSync('data/normalized/catalogue.json','utf8'));
const sourceId='bi-performance';
const url='https://www.upc.edu/indicadors/ca/docencia/continguts/bi-rendiment-academic-de-grau-i-master';
const context={sourceUrl:url,consultedAt:'2026-12-05',dataAsOf:'2026-06',view:"Taxa de rendiment i d’èxit per assignatures",filters:{Curs:'25-26',Centres:'240 ETSEIB',Titulacio:'ENGINYERIA EN TECNOLOGIES INDUSTRIALS',Estudiantat:'Oficial',QM:'All',Convocatoria:'All',Genere:'All',NivellQM:'All',TipusAssignatura:'All'},planFilter:null,method:'Transcripció de les files visibles de la matriu; exportació CSV i XLSX intentada sense fitxer retornat.',note:'La matriu inclou aprovats per compensació en les taxes. No especifica un filtre de pla. No s’agreguen quadrimestres, persones ni percentatges. Les dades a juny de 2026 no es presenten com a resultats definitius de tot el curs.'};
writeFileSync('data/raw/performance-context.json',JSON.stringify(context,null,2)+'\n');
data.sources=data.sources.filter(s=>s.id!==sourceId&&s.id!=='bi-manual');
data.sources.push({id:sourceId,url,title:'BI rendiment acadèmic UPC · GETI · fotografia juny de 2026',period:'2025-2026',consultedAt:'2026-12-05',origin:'oficial',status:'verificat',formula:null,section:context.view,note:context.note});
data.sources.push({id:'bi-manual',url:'https://www.upc.edu/indicadors/ca/manuals-bi/manual-rendiment-academic-business-intelligence.pdf/@@download/file/Manual%20Rendiment%20acad%C3%A8mic%20-%20Business%20Intelligence.pdf',title:'Manual de rendiment acadèmic · versió 1.02',period:null,consultedAt:'2026-12-05',origin:'oficial',status:'verificat',formula:null,section:'Apartat 4.9 · rendiment per assignatura i grup',note:'Defineix els recomptes, les taxes i el tractament dels aprovats per compensació.'});
const number=s=>s==='NaN'||s===''?null:Number(s.replaceAll(',','').replace('%',''));
const seen=new Set();
data.performance=[];
data.observations=data.observations.filter(o=>o.sourceId!==sourceId);
for(const c of data.courses)c.statistics=[];
for(const line of readFileSync('data/raw/performance-2025-2026.psv','utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/)){
  const cells=line.split('|');
  if(cells.length!==13)throw Error(`Fila estadística incompleta: ${line}`);
  const [term,courseCode,ects,type,...values]=cells;
  const [enrolled,passed,notPresented,failed,passedFirst,firstPassRate,performanceRate,successRate,presentationRate]=values.map(number);
  if(enrolled!==passed+notPresented+failed)throw Error(`Recomptes incoherents: ${term} ${courseCode}`);
  const id=`${sourceId}-${term}-${courseCode}`;
  if(seen.has(id))throw Error(`Registre duplicat: ${id}`);seen.add(id);
  const course=data.courses.find(c=>c.code===courseCode);
  if(!course)throw Error(`Codi estadístic fora del catàleg: ${courseCode}`);
  const record={id,courseCode,period:'2025-2026',semester:`Q${term.slice(-1)}`,sourceTerm:term,centre:'240',degree:'GETI',plan:null,sourceId,dataAsOf:'2026-06',ects:number(ects),type,enrolled,passed,notPresented,failed,passedFirst,firstPassRate,performanceRate,successRate,presentationRate};
  data.performance.push(record);course.statistics.push(id);
  for(const [indicator,value,unit,definition] of [
    ['matriculats',enrolled,'persones','Recompte d’estudiantat matriculat a la fila del BI per codi i quadrimestre. No implica persones úniques entre quadrimestres.'],
    ['aprovats',passed,'persones','Recompte d’aprovats publicat pel BI per codi i quadrimestre.'],
    ['no-presentats',notPresented,'persones','Recompte de no presentats publicat pel BI per codi i quadrimestre.'],
    ['suspesos',failed,'persones','Recompte de suspesos publicat pel BI per codi i quadrimestre.'],
    ['rendiment',performanceRate,'crèdits','Percentatge publicat: crèdits ordinaris superats respecte dels matriculats. Inclou compensacions segons la font.'],
    ['exit',successRate,'crèdits','Percentatge publicat: crèdits ordinaris superats respecte dels presentats. Inclou compensacions segons la font.'],
    ['presentats',presentationRate,'crèdits','Percentatge publicat: crèdits ordinaris presentats respecte dels matriculats.']
  ])data.observations.push({id:`${id}-${indicator}`,courseCode,period:record.period,semester:record.semester,indicator,value,unit,numerator:unit==='persones'?value:null,denominator:null,definition,sourceId,note:'Denominadors numèrics de crèdits no exportats; percentatges conservats tal com els publica la font, sense recalcular-los.'});
}
data.limitations=data.limitations.filter(s=>!s.includes('sèries estadístiques'));
data.limitations.push('110 registres de rendiment de 66 codis, curs 2025-2026, fotografia del BI a juny de 2026. El filtre GETI no diferencia explícitament el pla. No s’han incorporat encara els cursos anteriors, grups estadístics, distribucions de notes ni mitjanes. Els denominadors numèrics de les taxes en crèdits no s’han exportat.');
const indicators=data.sources.find(s=>s.id==='indicators');if(indicators)indicators.note='S’ha localitzat el BI específic de rendiment i recuperat la matriu GETI 2025-2026; aquesta pàgina d’indicadors generals no conté aquella matriu.';
writeFileSync('data/normalized/catalogue.json',JSON.stringify(data,null,2)+'\n');
writeFileSync('data/normalized/performance.json',JSON.stringify({context,records:data.performance},null,2)+'\n');
console.log(`${data.performance.length} registres de rendiment · ${new Set(data.performance.map(r=>r.courseCode)).size} assignatures.`);
