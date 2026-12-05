import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {matches,validateData,validatePlan,emptyPlan,calculate,validOfficialUrl} from '../src/lib/core.mjs';
import {data,routes,render} from '../src/lib/render.mjs';
test('catàleg complet coherent amb el context i els crèdits oficials',()=>{assert.equal(data.courses.length,92);assert.deepEqual(validateData(data),[]);assert.equal(data.courses.filter(c=>c.type==='Optativa').length,52);});
test('cerca per nom sense accents, codi i filtres combinats',()=>{const c=data.courses.find(c=>c.code==='240012');assert.ok(matches(c,{q:'CALCUL i',semester:'1',year:'1'}));assert.ok(matches(c,{q:'240012'}));assert.ok(!matches(c,{semester:'2'}));assert.ok(!matches(c,{q:'inexistent'}));assert.ok(matches(data.courses.find(c=>c.code==='240649'),{semester:'opt'}));});
test('codis duplicats, relacions trencades i ECTS incorrectes es rebutgen',()=>{const copy=structuredClone(data);copy.courses.push(copy.courses[0]);copy.courses[1].sourceId='inexistent';copy.courses[2].ects=0;assert.ok(validateData(copy).some(e=>e.includes('duplicat')));assert.ok(validateData(copy).some(e=>e.includes('Font trencada')));assert.ok(validateData(copy).some(e=>e.includes('invàlida')));});
test('URL oficial segura, sense protocols executables ni credencials',()=>{assert.ok(validOfficialUrl('https://etseib.upc.edu/ca'));for(const u of ['javascript:alert(1)','https://upc.edu.evil.test','https://user:pass@upc.edu','http://upc.edu'])assert.equal(validOfficialUrl(u),false);});
test('exportació i importació conserven estats, quadrimestre personal i pendents',()=>{const p=emptyPlan();p.entries['240012']={status:'superada',semester:1};p.entries['240649']={status:'seleccionada',semester:8};assert.deepEqual(validatePlan(JSON.parse(JSON.stringify(p)),new Set(data.courses.map(c=>c.code))),p);assert.deepEqual(validatePlan(emptyPlan(),new Set()),emptyPlan());});
test('importació incorrecta no contamina el pla',()=>{for(const entry of [{status:'inventat',semester:1},{status:'seleccionada',semester:9},{status:'superada',semester:'1'}])assert.throws(()=>validatePlan({...emptyPlan(),entries:{'240012':entry}},new Set(['240012'])));assert.throws(()=>validatePlan({...emptyPlan(),plan:'2023'},new Set()));assert.throws(()=>validatePlan({...emptyPlan(),entries:{'999999':{status:'pendent',semester:null}}},new Set()));});
// Models sintètics exclusius de prova. No són dades acadèmiques ni s’inclouen al producte.
const model={kind:'weighted',verified:true,sourceId:'test-only',period:'TEST',originalText:'EXEMPLE SINTÈTIC DE PROVA',mode:'test',recovery:null,rounding:null,components:[{id:'a',label:'A',weight:.4,minimum:4,mandatory:true},{id:'b',label:'B',weight:.6,minimum:null,mandatory:true}]};
test('calculadora: pendent no és zero i genera interval explícit',()=>{const r=calculate(model,{a:5,b:null},new Set(['test-only']));assert.equal(r.value,null);assert.deepEqual(r.range,[2,8]);assert.deepEqual(r.pending,['B']);assert.equal(r.eligible,null);});
test('calculadora: notes mínimes, pesos, límits i absència d’arrodoniment',()=>{const r=calculate(model,{a:3,b:9},new Set(['test-only']));assert.equal(r.value,6.6);assert.equal(r.eligible,false);assert.equal(r.rounded,false);assert.throws(()=>calculate(model,{a:11},new Set(['test-only'])));assert.throws(()=>calculate({...model,verified:false},{},new Set(['test-only'])));assert.throws(()=>calculate({...model,kind:'alternative'},{},new Set(['test-only'])));});
test('cap regla no verificada s’habilita a producció',()=>{assert.ok(data.courses.every(c=>c.evaluation===null));for(const c of data.courses)assert.ok(render(`/assignatures/240/2010/${c.code}/`).includes('Calculadora no habilitada'));});
test('totes les rutes són estàtiques amb un H1 i idioma català',()=>{assert.equal(routes.length,101);for(const route of routes){const html=render(route);assert.ok(html.startsWith('<!doctype html>'));assert.equal((html.match(/<h1>/g)||[]).length,1);assert.ok(html.includes('lang="ca"'));assert.ok(html.includes('id="main"'));assert.ok(!html.includes('undefined'));}});
test('enllaços interns i fragments existeixen en les pàgines generades',()=>{for(const route of routes){const html=render(route);for(const match of html.matchAll(/href="(\/[^"?#]*)(?:[?#][^"]*)?"/g))assert.ok(routes.includes(match[1]) || ((match[1].startsWith('/assets/')||match[1].startsWith('/documents/')) && existsSync(new URL(`../public${match[1]}`,import.meta.url))),`${route}: ${match[1]}`);for(const match of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes(`id="${match[1]}"`),`${route}: #${match[1]}`);}});
test('client sense peticions remotes i paritat del nucli compartit',()=>{const js=readFileSync(new URL('../public/assets/app.mjs',import.meta.url),'utf8');assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket)\s*\(/.test(js));assert.equal(readFileSync(new URL('../public/assets/core.mjs',import.meta.url),'utf8'),readFileSync(new URL('../src/lib/core.mjs',import.meta.url),'utf8'));});

test('selectors amb opcions ben formades',()=>{for(const route of routes){for(const [select] of render(route).matchAll(/<select\b[^>]*>[\s\S]*?<\/select>/g)){assert.equal((select.match(/<option(?:\s[^>]*)?>/g)||[]).length,(select.match(/<\/option>/g)||[]).length,route);assert.ok(!/<\/option\s/.test(select),route);}}});

test('guies i horaris recuperats es mostren amb període, fonts i dates',()=>{
  assert.equal(data.courses.filter(c=>c.guide).length,83);
  assert.equal(data.courses.filter(c=>c.timetable).length,48);
  const c=data.courses.find(c=>c.code==='240012');
  assert.equal(c.hours.total,150);
  assert.equal(c.guide.year,2026);
  assert.ok(c.guide.sections.assessment.includes('0.60*EF'));
  const html=render('/assignatures/240/2010/240012/');
  assert.ok(html.includes('18/01/2027 09:00'));
  assert.ok(html.includes('Ramírez Ros, Rafael'));
  assert.ok(html.includes('150 hores'));
  assert.ok(html.includes('/documents/timetables/240012.pdf'));
  const old=render('/assignatures/240/2010/240624/');
  assert.ok(old.includes('Document històric'));
  assert.ok(old.includes('2024-2025'));
});
test('rendiment: períodes separats, recomptes coherents i valors indefinits absents',()=>{
  assert.equal(data.performance.length,110);
  assert.equal(new Set(data.performance.map(r=>r.courseCode)).size,66);
  for(const r of data.performance){assert.equal(r.enrolled,r.passed+r.notPresented+r.failed);assert.equal(r.plan,null);assert.ok(['Q1','Q2'].includes(r.semester));}
  assert.equal(data.performance.find(r=>r.courseCode==='240660').successRate,null);
  assert.ok(render('/resultats/').includes('110 registres de 66 assignatures'));
  assert.ok(render('/assignatures/240/2010/240012/').includes('43,8 %'));
});
