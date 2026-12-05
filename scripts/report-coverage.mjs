import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {courseCoverage,coverageSummary} from '../src/lib/coverage.mjs';
const data=JSON.parse(readFileSync(new URL('../data/normalized/catalogue.json',import.meta.url),'utf8'));
const report={consultedAt:data.collectedAt,referencePeriod:data.referenceYear,summary:coverageSummary(data),limitations:data.limitations,courses:data.courses.map(c=>({code:c.code,name:c.name,guidePeriod:c.guide?.period??null,guideUrl:c.guide?.url??data.sources.find(s=>s.id===c.guideSourceId)?.url??null,timetableUrl:c.timetable?.url??null,fields:courseCoverage(c)}))};
const md=['# Dades pendents d’GETIpèdia','',`Consulta: ${report.consultedAt}. Referència: ${report.referencePeriod}.`,'','Les absències descriuen les fonts consultades. No equivalen a inexistència de la dada. Les guies s’han comprovat per a tots els codis amb enllaç al catàleg. El TFG té procediment propi.','', '## Cobertura','', '| Camp | Amb dades | Sense dada incorporada |','| --- | ---: | ---: |',...report.summary.map(s=>`| ${s.label} | ${s.available}/${s.total} | ${s.total-s.available} |`),'','## Limitacions transversals','',...data.limitations.map(x=>`- ${x}`),'','## Assignatures',''];
for(const c of report.courses){md.push(`### ${c.code} · ${c.name}`,'',`Guia: ${c.guidePeriod??'no recuperada en format de guia'}.`,...(c.guideUrl?[`Font: ${c.guideUrl}`]:[]),...(c.timetableUrl?[`Horari: ${c.timetableUrl}`]:[]),'',...c.fields.filter(f=>!['disponible','pagina-especifica'].includes(f.status)).map(f=>`- **${f.label}** [${f.status}]: ${f.reason}`),'');}
mkdirSync('public/documents',{recursive:true});
writeFileSync('public/documents/coverage.json',JSON.stringify(report,null,2)+'\n');
writeFileSync('public/documents/dades-pendents.md',md.join('\n'));
writeFileSync('DADES_PENDENTS.md',md.join('\n'));
console.log(`Inventari de cobertura generat: ${report.courses.length} assignatures.`);
