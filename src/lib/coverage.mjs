export const coverageFields = [
  ['guide','Guia docent',c=>Boolean(c.guide)],
  ['objectives','Objectius',c=>Boolean(c.objectives)],
  ['methodology','Metodologia',c=>Boolean(c.methodology)],
  ['competences','Competències',c=>Boolean(c.competences)],
  ['contents','Temari',c=>Boolean(c.guide?.sections.contents || c.topics?.length)],
  ['hours','Dedicació total',c=>Number.isFinite(c.hours?.total)],
  ['assessment','Regles d’avaluació publicades',c=>Boolean(c.guide?.sections.assessment)],
  ['bibliography','Bibliografia',c=>Boolean(c.bibliography)],
  ['software','Programari esmentat en la docència',c=>Boolean(c.software?.length)],
  ['recommendations','Coneixements previs recomanats',c=>Boolean(c.recommendations)],
  ['teachers','Professorat de la guia',c=>Boolean(c.teachers?.length)],
  ['timetable','Horari Q1',c=>Boolean(c.timetable)],
  ['examDates','Dates d’examen Q1',c=>Boolean(c.examDates?.length)],
  ['statistics','Estadístiques per assignatura',c=>Boolean(c.statistics?.length)],
  ['calculator','Calculadora validada',c=>Boolean(c.evaluation)],
];

export function courseCoverage(course) {
  return coverageFields.map(([key,label,check])=>{
    const available=check(course);
    let status=available?'disponible':'no-localitzat';
    let reason=available?'Dada incorporada amb font.':'No s’ha localitzat informació específica verificable en les fonts consultades.';
    if(key==='guide' && course.guideStatus==='no-publicada') {
      status='no-publicat';reason='El portal declara explícitament que no disposa de fitxa docent.';
    }else if(key==='guide' && course.type==='TFG') {
      status='pagina-especifica';reason='El TFG disposa de pàgina de procediment; no d’una guia del mateix format.';
    }else if(available && course.guide && ['guide','objectives','methodology','competences','contents','hours','assessment','bibliography','teachers'].includes(key) && course.guide.period!=='2026-2027') {
      status='historic';reason=`Disponible per a ${course.guide.period}; no s’ha verificat una guia 2026-2027.`;
    }else if(!available && ['timetable','examDates'].includes(key)) {
      status='no-publicat';reason=course.timetable?'El calendari consultat no publica cap data d’examen per a aquesta assignatura.':'El catàleg consultat no enllaça un horari Q1; no implica que l’assignatura no s’ofereixi.';
    }else if(key==='calculator' && !available) {
      status='pendent-modelar';reason=course.guide?.sections.assessment?'Regles disponibles a la guia; falta modelar i provar totes les condicions per activar el càlcul.':'Sense regla completa recuperada per modelar.';
    }else if(!available && course.guide && key!=='statistics') {
      status='no-publicat';reason='Camp no identificat en la guia recuperada; la font completa continua enllaçada.';
    }
    return {key,label,status,reason};
  });
}

export function coverageSummary(data) {
  return coverageFields.map(([key,label,check])=>({key,label,available:data.courses.filter(check).length,total:data.courses.length}));
}
