import { readFileSync } from 'node:fs';
import { validateData } from '../src/lib/core.mjs';
const data=JSON.parse(readFileSync(new URL('../data/normalized/catalogue.json',import.meta.url),'utf8'));
const errors=validateData(data);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log(`Dades vàlides: ${data.courses.length} assignatures; 210 ECTS obligatoris + 18 optatius + 12 TFG. ${data.observations.length} observacions; ${data.courses.filter(c=>c.evaluation).length} calculadores habilitades.`);
