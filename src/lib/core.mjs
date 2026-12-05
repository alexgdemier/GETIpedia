export const fold = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const coursePath = code => `/assignatures/240/2010/${encodeURIComponent(code)}/`;
export const matches = (course, filters = {}) => {
  const text = fold([course.name, course.code, course.acronym].join(' '));
  return (!filters.q || fold(filters.q).split(/\s+/).every(word => text.includes(word)))
    && (!filters.year || (course.semester && Math.ceil(course.semester / 2) === Number(filters.year)))
    && (!filters.semester || (filters.semester === 'opt' ? course.semester === null : course.semester === Number(filters.semester)))
    && (!filters.type || course.type === filters.type)
    && (!filters.department || course.department === filters.department);
};
export function validOfficialUrl(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && (u.hostname === 'upc.edu' || u.hostname.endsWith('.upc.edu')) && !u.username && !u.password; } catch { return false; }
}
export function validateData(data) {
  const errors = [], seen = new Set(), sources = new Set(data.sources.map(s => s.id));
  const fail = text => errors.push(text);
  if(data.centre !== '240' || data.degree !== '1340' || data.plan !== '2010') fail('Context de titulació incorrecte');
  for(const s of data.sources) { if(!validOfficialUrl(s.url)) fail(`URL no oficial: ${s.id}`); if(!s.consultedAt || !s.origin || !s.status) fail(`Traçabilitat incompleta: ${s.id}`); }
  const codes = new Set(data.courses.map(c => c.code));
  if(sources.size!==data.sources.length) fail('Identificadors de font duplicats');
  for(const c of data.courses) {
    if(seen.has(c.code)) fail(`Codi duplicat: ${c.code}`); seen.add(c.code);
    if(!/^240[A-Z\d]+$/.test(c.code) || !c.name || !Number.isFinite(c.ects) || c.ects <= 0) fail(`Assignatura invàlida: ${c.code}`);
    if(c.semester !== null && (!Number.isInteger(c.semester) || c.semester < 1 || c.semester > 8)) fail(`Quadrimestre invàlid: ${c.code}`);
    if(c.type === 'Optativa' && c.semester !== null) fail(`Optativa fixada sense justificació: ${c.code}`);
    if(!sources.has(c.sourceId)) fail(`Font trencada: ${c.code}`);
    if(c.editionId && !data.editions.some(e=>e.id===c.editionId && e.courseCode===c.code)) fail(`Edició trencada: ${c.code}`);
    for(const id of c.resources) if(!data.resources.some(r=>r.id===id && r.courseCode===c.code)) fail(`Recurs trencat: ${id}`);
    if(c.evaluation) { try { validateEvaluation(c.evaluation, sources); } catch(e) { fail(`${c.code}: ${e.message}`); } }
    if(c.guide && (!sources.has(c.guide.sourceId)||!validOfficialUrl(c.guide.url)||!/^\d{4}-\d{4}$/.test(c.guide.period))) fail(`Guia invàlida: ${c.code}`);
    for(const t of c.teachers??[]) if(!t.name||!sources.has(t.sourceId)) fail(`Professorat sense font: ${c.code}`);
    for(const e of c.examDates??[]) if(!sources.has(e.sourceId)||!/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(e.start)||!/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(e.end)) fail(`Data d'examen invàlida: ${c.code}`);
    if(c.timetable && (!sources.has(c.timetable.sourceId)||!validOfficialUrl(c.timetable.url))) fail(`Horari sense font: ${c.code}`);
  }
  for(const e of data.editions) if(!codes.has(e.courseCode) || !sources.has(e.sourceId) || !/^\d{4}-\d{4}$/.test(e.period)) fail(`Edició invàlida: ${e.id}`);
  for(const r of data.resources) if(!codes.has(r.courseCode) || !sources.has(r.sourceId) || !validOfficialUrl(r.url)) fail(`Recurs invàlid: ${r.id}`);
  const performanceIds=new Set();
  for(const r of data.performance??[]){
    if(performanceIds.has(r.id)||!codes.has(r.courseCode)||!sources.has(r.sourceId)||r.enrolled!==r.passed+r.notPresented+r.failed) fail(`Rendiment invàlid: ${r.id}`);
    performanceIds.add(r.id);
    for(const key of ['performanceRate','successRate','presentationRate']) if(r[key]!==null&&(!Number.isFinite(r[key])||r[key]<0||r[key]>100)) fail(`Taxa invàlida: ${r.id} ${key}`);
  }
  for(const c of data.courses)for(const id of c.statistics??[]) if(!performanceIds.has(id)) fail(`Estadística trencada: ${c.code} ${id}`);
  for(const o of data.observations) {
    if(!codes.has(o.courseCode) || !sources.has(o.sourceId) || !o.definition || !o.period || !['matrícules','persones','crèdits'].includes(o.unit)) fail(`Observació invàlida: ${o.id}`);
    if(o.denominator !== null && (o.denominator <= 0 || o.numerator === null || o.numerator < 0 || o.numerator > o.denominator)) fail(`Denominador invàlid: ${o.id}`);
  }
  if(data.courses.filter(c=>c.type==='Obligatòria').reduce((n,c)=>n+c.ects,0)!==210) fail('Els ECTS obligatoris no sumen 210');
  if(data.courses.filter(c=>c.type==='TFG').reduce((n,c)=>n+c.ects,0)!==12) fail('Els ECTS del TFG no sumen 12');
  for(let q=1;q<=7;q++) if(data.courses.filter(c=>c.semester===q).reduce((n,c)=>n+c.ects,0)!==30) fail(`Q${q} no suma 30 ECTS`);
  if(data.mandatoryCredits + data.optionalCredits + data.thesisCredits !== data.totalCredits) fail('Total de crèdits incoherent');
  return errors;
}
export function validateEvaluation(model, sources) {
  if(!model.verified || !model.originalText || !model.period || !sources.has(model.sourceId)) throw Error('Avaluació sense verificació o font');
  // Només aquest model està implementat. Alternatives, substitucions i bonificacions necessiten un model específic.
  if(model.kind !== 'weighted' || model.recovery !== null || model.rounding !== null) throw Error('Model amb condicions no implementades');
  if(!model.components?.length || Math.abs(model.components.reduce((s,c)=>s+c.weight,0)-1)>1e-8) throw Error('Model ponderat invàlid');
  if(new Set(model.components.map(c=>c.id)).size!==model.components.length) throw Error('Components duplicats');
  for(const c of model.components) if(!Number.isFinite(c.weight)||c.weight<0 || (c.minimum!==null && (!Number.isFinite(c.minimum)||c.minimum<0||c.minimum>10))) throw Error('Component invàlid');
}
export function calculate(model, grades, sources) {
  validateEvaluation(model, sources);
  let low=0, high=0; const pending=[], unmet=[];
  for(const c of model.components) {
    const g=grades[c.id];
    if(g===null || g===undefined || g==='') { pending.push(c.label); low+=0; high+=10*c.weight; continue; }
    const n=Number(g); if(!Number.isFinite(n)||n<0||n>10) throw Error('Les notes han d’estar entre 0 i 10');
    low+=n*c.weight; high+=n*c.weight;
    if(c.minimum!==null && n<c.minimum) unmet.push(`${c.label}: mínim ${c.minimum}`);
  }
  return {value:pending.length?null:low,range:[low,high],pending,unmet,eligible:pending.length?null:unmet.length===0,rounded:false};
}
export function validatePlan(input, codes) {
  if(!input || input.version!==1 || input.centre!=='240' || input.plan!=='2010' || !input.entries || typeof input.entries!=='object' || Array.isArray(input.entries)) throw Error('Fitxer de planificació incompatible');
  const entries={};
  for(const [code,entry] of Object.entries(input.entries)) {
    if(!codes.has(code) || !entry || !['pendent','seleccionada','superada'].includes(entry.status) || (entry.semester!==null && (!Number.isInteger(entry.semester)||entry.semester<1||entry.semester>8))) throw Error(`Entrada invàlida: ${code}`);
    entries[code]={status:entry.status,semester:entry.semester};
  }
  return {version:1,centre:'240',plan:'2010',entries};
}
export const emptyPlan = () => ({version:1,centre:'240',plan:'2010',entries:{}});
