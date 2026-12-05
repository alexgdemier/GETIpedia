# GETIpèdia

Web en català per explorar el **Grau en Enginyeria en Tecnologies Industrials (GETI) de l’ETSEIB — UPC**, consultar les assignatures i organitzar el recorregut acadèmic.

El projecte reuneix el pla d’estudis, les guies docents, els horaris i els resultats acadèmics en una web estàtica amb fonts consultables i absències de dades explícites. El context del catàleg és el **centre 240, titulació 1340, pla 2010**: 240 ECTS distribuïts en 210 obligatoris, 18 optatius i 12 de TFG.

## Funcionalitats

- **Catàleg de 92 assignatures**, amb 52 optatives, cerca per nom, codi o sigles i filtres per curs, quadrimestre, tipus i departament.
- **Fitxes d’assignatura** amb objectius, temari, dedicació, metodologia, competències, avaluació, professorat, bibliografia i programari, quan les fonts en contenen dades.
- **Comparador de fins a quatre assignatures**, amb selecció compartible mitjançant l’URL.
- **Planificador personal** amb estats pendent, seleccionada i superada, distribució per quadrimestre i recompte d’ECTS. Permet exportar i importar el pla en JSON.
- **Horaris i exàmens**, amb còpies locals dels PDF d’horaris i franges d’examen estructurades.
- **Resultats acadèmics** amb recomptes i taxes, conservant els períodes i les definicions de la font.
- Pàgines de **recursos, professorat, fonts i dades pendents**, amb inventari descarregable en Markdown i JSON.

El planificador i la selecció del comparador es desen al `localStorage` del navegador. No hi ha comptes d’usuari ni sincronització entre dispositius; exporta el pla per conservar-ne una còpia o traslladar-lo.

## Posada en marxa

La via principal de compilació i servidor utilitza mòduls natius de Node.js i no necessita instal·lar les dependències d’Astro. Es pot utilitzar **Node.js 24**, versió amb què s’ha comprovat el projecte.

```sh
git clone https://github.com/alexgdemier/GETIpedia.git
cd GETIpedia
npm run build
npm run dev
```

Obre l’adreça que indiqui el terminal, inicialment **http://127.0.0.1:4321/**. Si el port està ocupat, el servidor prova els ports següents, fins a 20 més. Per especificar un port a PowerShell:

```powershell
$env:PORT = '4322'
npm run dev
```

**`npm run dev` serveix els fitxers de `dist/`; no observa els canvis ni recompila automàticament.** Si `dist/index.html` no existeix, genera el web en iniciar-se. Després de modificar codi, estils o dades, executa `npm run build` i recarrega el navegador.

## Ordres disponibles

| Ordre | Funció |
| --- | --- |
| `npm run build` | Valida el catàleg, regenera els informes de cobertura i genera el web a `dist/`. |
| `npm run dev` | Serveix el web generat en local. |
| `npm run preview` | Executa el mateix servidor que `dev`. |
| `npm run validate` | Comprova codis, crèdits, fonts, relacions i coherència de les dades. |
| `npm test` | Executa les proves amb el runner natiu de Node.js. |
| `npm run dev:astro` | Inicia el servidor de desenvolupament d’Astro. Requereix `npm install`. |
| `npm run build:astro` | Genera el web amb Astro. Requereix `npm install`. |

La via alternativa utilitza **Astro 5, TypeScript 5 i Tailwind CSS 4**. Comparteix el renderitzador amb la compilació nativa. Per regenerar els informes de cobertura abans d’utilitzar-la, executa `node scripts/report-coverage.mjs`.

## Estructura del projecte

| Ruta | Contingut |
| --- | --- |
| `data/raw/` | Documents i captures d’origen: guies, horaris i exportacions de rendiment. |
| `data/normalized/catalogue.json` | Catàleg central que consumeix el web, amb assignatures, fonts i dades relacionades. |
| `data/normalized/guides.json` | Informació normalitzada de les guies docents. |
| `data/normalized/performance.json` | Context i registres normalitzats de rendiment acadèmic. |
| `src/lib/core.mjs` | Cerca, validació, planificador i lògica de càlcul. |
| `src/lib/render.mjs` | Rutes i generació de l’HTML. |
| `src/lib/enriched.mjs` | Presentació de guies, professorat, cobertura i resultats. |
| `src/lib/coverage.mjs` | Criteris i resum de cobertura de les dades. |
| `src/pages/[...path].astro` | Entrada de les rutes estàtiques per a Astro. |
| `src/types.ts` | Tipus per a períodes, fonts, avaluacions i observacions. |
| `public/assets/` | Estils i interaccions del navegador. |
| `public/documents/` | Horaris en PDF i informes públics de cobertura. |
| `scripts/` | Compilació, servidor, normalització i validació. |
| `tests/core.test.mjs` | Proves de dades, cerca, planificador, càlcul i pàgines generades. |
| `DADES_PENDENTS.md` | Informe generat de dades pendents per assignatura. |
| `dist/` | Web generat, exclòs de Git. |

`src/lib/core.mjs` té una còpia a `public/assets/core.mjs` per al navegador. Si es modifica el nucli, cal actualitzar també aquesta còpia; les proves comproven que siguin idèntiques.

## Fonts i cobertura

Les dades són una **fotografia consultada el 5 de desembre de 2026**, amb referència general al curs **2026-2027**. Provenen de fonts oficials de la UPC, incloent-hi el catàleg, les guies docents, els horaris de l’ETSEIB i el BI de rendiment acadèmic. Cada recurs conserva el seu període: la referència general no converteix les guies històriques ni les estadístiques en dades del curs actual.

| Dades incorporades | Cobertura de la fotografia actual |
| --- | --- |
| Guies docents | 83 de 92 assignatures; inclouen dues guies històriques. |
| Horaris | 48 assignatures, curs 2026-2027 Q1. |
| Dates d’examen | 45 assignatures, Q1. |
| Rendiment acadèmic | 110 registres de 66 assignatures, curs 2025-2026; fotografia del BI de juny de 2026. |
| Calculadores d’avaluació validades | Cap habilitada. |

Les regles d’avaluació recuperades es poden consultar, però les calculadores continuen desactivades fins que es modelin i es provin totes les condicions aplicables. El nucli de càlcul disposa de proves, però això no equival a tenir models validats per a les assignatures.

No s’han verificat els horaris de Q2 ni les dates futures de reavaluació. Les estadístiques no incorporen encara cursos anteriors, grups estadístics, distribucions de notes ni mitjanes; el filtre GETI del BI no diferencia explícitament el pla. Una dada absent descriu el que s’ha pogut recuperar, no acredita que la informació o l’oferta no existeixi.

Consulta [DADES_PENDENTS.md](DADES_PENDENTS.md) per veure el detall complet i les limitacions. El planificador és orientatiu: per prendre decisions de matrícula, cal contrastar la normativa, les fonts oficials i el potencial de matrícula de l’e-Secretaria.

## Actualització i comprovacions

La compilació treballa amb dades locals i no fa peticions a la UPC. L’actualització de fonts és un procés explícit:

1. Revisa les fonts oficials i incorpora les captures a `data/raw/`, conservant-ne el context i el període.
2. Per a les guies, prepara els textos extrets dels PDF i executa `python scripts/normalize-guides.py`. El normalitzador consumeix fitxers locals; l’extracció prèvia amb `pypdf` és un pas separat.
3. Per al rendiment, revisa l’exportació local i executa `node scripts/normalize-performance.mjs`. Si es regeneren les guies, aplica després aquest pas per reincorporar el rendiment i les seves limitacions.
4. Revisa els canvis a les dades normalitzades i executa:

```sh
npm run validate
npm test
npm run build
```

Els normalitzadors estan adaptats a la fotografia actual; un canvi de curs o de format de les fonts pot requerir modificar-los. `npm run build` regenera `DADES_PENDENTS.md`, `public/documents/dades-pendents.md` i `public/documents/coverage.json`; evita editar aquests informes a mà.

Les proves cobreixen la coherència del catàleg, els filtres, la importació del pla, les restriccions del càlcul, les rutes, els enllaços interns, la traçabilitat i la paritat del nucli compartit. El client no fa peticions remotes programàtiques per obtenir dades acadèmiques.

## Publicació

`npm run build` genera **101 pàgines estàtiques**. Es pot publicar el contingut de `dist/` en un allotjament estàtic, sense servidor d’aplicació ni base de dades. Les rutes i els recursos utilitzen camins des de l’arrel (`/assets/`, `/assignatures/`, etc.); per publicar sota un subdirectori cal adaptar aquests camins. Configura la pàgina d’error de l’allotjament amb `404/index.html`.

## Contribucions i llicència

Les correccions de dades han d’incloure la font oficial, el període i el context de la consulta. Per als canvis de codi, executa les comprovacions anteriors i revisa les pàgines afectades.

El codi es distribueix sota la [llicència MIT](LICENSE). Els documents acadèmics de tercers mantenen els drets i les condicions de les seves fonts.
