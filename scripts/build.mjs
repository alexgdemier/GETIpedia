import { mkdirSync, writeFileSync, copyFileSync, cpSync } from 'node:fs';
import { routes, render } from '../src/lib/render.mjs';
import './validate.mjs';
if(process.exitCode) process.exit(process.exitCode);
await import('./report-coverage.mjs');
mkdirSync('dist/assets',{recursive:true});
cpSync('public','dist',{recursive:true});
for(const route of routes){const path=`dist${route}`;mkdirSync(path,{recursive:true});writeFileSync(`${path}index.html`,render(route));}
for(const file of ['app.css','app.mjs','core.mjs'])copyFileSync(file==='core.mjs'?'src/lib/core.mjs':`public/assets/${file}`,`dist/assets/${file}`);
console.log(`Compilació local completada: ${routes.length} pàgines estàtiques. Cap petició a la UPC.`);
