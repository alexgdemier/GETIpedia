# GETIp�dia

Web en catal� per explorar el **Grau en Enginyeria en Tecnologies Industrials (GETI) de l'ETSEIB - UPC**, consultar les assignatures i organitzar el recorregut acad�mic.

El projecte reuneix el pla d'estudis, les guies docents, els horaris i els resultats acad�mics en una web est�tica amb fonts consultables i abs�ncies de dades expl�cites. El context del cat�leg �s el **centre 240, titulaci� 1340, pla 2010**: 240 ECTS distribu�ts en 210 obligatoris, 18 optatius i 12 de TFG.

## Funcionalitats

- **Cat�leg de 92 assignatures**, amb 52 optatives, cerca per nom, codi o sigles i filtres per curs, quadrimestre, tipus i departament.
- **Fitxes d'assignatura** amb objectius, temari, dedicaci�, metodologia, compet�ncies, avaluaci�, professorat, bibliografia i programari, quan les fonts en contenen dades.
- **Comparador de fins a quatre assignatures**, amb selecci� compartible mitjan�ant l'URL.
- **Planificador personal** amb estats pendent, seleccionada i superada, distribuci� per quadrimestre i recompte d'ECTS. Permet exportar i importar el pla en JSON.
- **Horaris i ex�mens**, amb c�pies locals dels PDF d'horaris i franges d'examen estructurades.
- **Resultats acad�mics** amb recomptes i taxes, conservant els per�odes i les definicions de la font.
- P�gines de **recursos, professorat, fonts i dades pendents**, amb inventari descarregable en Markdown i JSON.

El planificador i la selecci� del comparador es desen al `localStorage` del navegador. No hi ha comptes d'usuari ni sincronitzaci� entre dispositius; exporta el pla per conservar-ne una c�pia o traslladar-lo.

## Posada en marxa

La via principal de compilaci� i servidor utilitza m�duls natius de Node.js i no necessita instal�lar les depend�ncies d'Astro. Es pot utilitzar **Node.js 24**, versi� amb qu� s'ha comprovat el projecte.

```sh
git clone https://github.com/alexgdemier/GETIpedia.git
cd GETIpedia
npm run build
npm run dev
```

Obre l'adre�a que indiqui el terminal, inicialment **http://127.0.0.1:4321/**. Si el port est� ocupat, el servidor prova els ports seg�ents, fins a 20 m�s. Per especificar un port a PowerShell:

```powershell
$env:PORT = '4322'
npm run dev
```

**`npm run dev` serveix els fitxers de `dist/`; no observa els canvis ni recompila autom�ticament.** Si `dist/index.html` no existeix, genera el web en iniciar-se. Despr�s de modificar codi, estils o dades, executa `npm run build` i recarrega el navegador.

## Ordres disponibles

| Ordre | Funci� |
| --- | --- |
| `npm run build` | Valida el cat�leg, regenera els informes de cobertura i genera el web a `dist/`. |
| `npm run dev` | Serveix el web generat en local. |
| `npm run preview` | Executa el mateix servidor que `dev`. |
| `npm run validate` | Comprova codis, cr�dits, fonts, relacions i coher�ncia de les dades. |
| `npm test` | Executa les proves amb el runner natiu de Node.js. |
| `npm run dev:astro` | Inicia el servidor de desenvolupament d'Astro. Requereix `npm install`. |
| `npm run build:astro` | Genera el web amb Astro. Requereix `npm install`. |

La via alternativa utilitza **Astro 5, TypeScript 5 i Tailwind CSS 4**. Comparteix el renderitzador amb la compilaci� nativa. Per regenerar els informes de cobertura abans d'utilitzar-la, executa `node scripts/report-coverage.mjs`.

## Estructura del projecte

| Ruta | Contingut |
| --- | --- |
| `data/raw/` | Documents i captures d'origen: guies, horaris i exportacions de rendiment. |
| `data/normalized/catalogue.json` | Cat�leg central que consumeix el web, amb assignatures, fonts i dades relacionades. |
| `data/normalized/guides.json` | Informaci� normalitzada de les guies docents. |
| `data/normalized/performance.json` | Context i registres normalitzats de rendiment acad�mic. |
| `src/lib/core.mjs` | Cerca, validaci�, planificador i l�gica de c�lcul. |
| `src/lib/render.mjs` | Rutes i generaci� de l'HTML. |
| `src/lib/enriched.mjs` | Presentaci� de guies, professorat, cobertura i resultats. |
| `src/lib/coverage.mjs` | Criteris i resum de cobertura de les dades. |
| `src/pages/[...path].astro` | Entrada de les rutes est�tiques per a Astro. |
| `src/types.ts` | Tipus per a per�odes, fonts, avaluacions i observacions. |
| `public/assets/` | Estils i interaccions del navegador. |
| `public/documents/` | Horaris en PDF i informes p�blics de cobertura. |
| `scripts/` | Compilaci�, servidor, normalitzaci� i validaci�. |
| `tests/core.test.mjs` | Proves de dades, cerca, planificador, c�lcul i p�gines generades. |
| `DADES_PENDENTS.md` | Informe generat de dades pendents per assignatura. |
| `dist/` | Web generat, excl�s de Git. |

`src/lib/core.mjs` t� una c�pia a `public/assets/core.mjs` per al navegador. Si es modifica el nucli, cal actualitzar tamb� aquesta c�pia; les proves comproven que siguin id�ntiques.

## Fonts i cobertura

Les dades s�n una **fotografia consultada el 5 de desembre de 2026**, amb refer�ncia general al curs **2026-2027**. Provenen de fonts oficials de la UPC, incloent-hi el cat�leg, les guies docents, els horaris de l'ETSEIB i el BI de rendiment acad�mic. Cada recurs conserva el seu per�ode: la refer�ncia general no converteix les guies hist�riques ni les estad�stiques en dades del curs actual.

| Dades incorporades | Cobertura de la fotografia actual |
| --- | --- |
| Guies docents | 83 de 92 assignatures; inclouen dues guies hist�riques. |
| Horaris | 48 assignatures, curs 2026-2027 Q1. |
| Dates d'examen | 45 assignatures, Q1. |
| Rendiment acad�mic | 110 registres de 66 assignatures, curs 2025-2026; fotografia del BI de juny de 2026. |
| Calculadores d'avaluaci� validades | Cap habilitada. |

Les regles d'avaluaci� recuperades es poden consultar, per� les calculadores continuen desactivades fins que es modelin i es provin totes les condicions aplicables. El nucli de c�lcul disposa de proves, per� aix� no equival a tenir models validats per a les assignatures.

No s'han verificat els horaris de Q2 ni les dates futures de reavaluaci�. Les estad�stiques no incorporen encara cursos anteriors, grups estad�stics, distribucions de notes ni mitjanes; el filtre GETI del BI no diferencia expl�citament el pla. Una dada absent descriu el que s'ha pogut recuperar, no acredita que la informaci� o l'oferta no existeixi.

Consulta [DADES_PENDENTS.md](DADES_PENDENTS.md) per veure el detall complet i les limitacions. El planificador �s orientatiu: per prendre decisions de matr�cula, cal contrastar la normativa, les fonts oficials i el potencial de matr�cula de l'e-Secretaria.

## Actualitzaci� i comprovacions

La compilaci� treballa amb dades locals i no fa peticions a la UPC. L'actualitzaci� de fonts �s un proc�s expl�cit:

1. Revisa les fonts oficials i incorpora les captures a `data/raw/`, conservant-ne el context i el per�ode.
2. Per a les guies, prepara els textos extrets dels PDF i executa `python scripts/normalize-guides.py`. El normalitzador consumeix fitxers locals; l'extracci� pr�via amb `pypdf` �s un pas separat.
3. Per al rendiment, revisa l'exportaci� local i executa `node scripts/normalize-performance.mjs`. Si es regeneren les guies, aplica despr�s aquest pas per reincorporar el rendiment i les seves limitacions.
4. Revisa els canvis a les dades normalitzades i executa:

```sh
npm run validate
npm test
npm run build
```

Els normalitzadors estan adaptats a la fotografia actual; un canvi de curs o de format de les fonts pot requerir modificar-los. `npm run build` regenera `DADES_PENDENTS.md`, `public/documents/dades-pendents.md` i `public/documents/coverage.json`; evita editar aquests informes a m�.

Les proves cobreixen la coher�ncia del cat�leg, els filtres, la importaci� del pla, les restriccions del c�lcul, les rutes, els enlla�os interns, la tra�abilitat i la paritat del nucli compartit. El client no fa peticions remotes program�tiques per obtenir dades acad�miques.

## Publicaci�

`npm run build` genera **101 p�gines est�tiques**. Es pot publicar el contingut de `dist/` en un allotjament est�tic, sense servidor d'aplicaci� ni base de dades. Les rutes i els recursos utilitzen camins des de l'arrel (`/assets/`, `/assignatures/`, etc.); per publicar sota un subdirectori cal adaptar aquests camins. Configura la p�gina d'error de l'allotjament amb `404/index.html`.

## Contribucions i llic�ncia

Les correccions de dades han d'incloure la font oficial, el per�ode i el context de la consulta. Per als canvis de codi, executa les comprovacions anteriors i revisa les p�gines afectades.

El codi es distribueix sota la [llic�ncia MIT](LICENSE). Els documents acad�mics de tercers mantenen els drets i les condicions de les seves fonts.
