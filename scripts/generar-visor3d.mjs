// Empaqueta scripts/visor3d/visor.ts (three.js + controles + cargador GLB) en un
// único HTML autocontenido y lo escribe como string en
// features/barcos/visor3d/visorHtml.generated.ts.
//
//   node scripts/generar-visor3d.mjs
//
// Así el visor 3D funciona sin internet (a bordo) dentro del WebView.

import { build } from "esbuild";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const salida = resolve(raiz, "features/barcos/visor3d/visorHtml.generated.ts");

const r = await build({
  entryPoints: [resolve(raiz, "scripts/visor3d/visor.ts")],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2019",
  write: false,
  legalComments: "none",
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#dfeef7}canvas{display:block;width:100vw;height:100vh;touch-action:none}</style>
</head><body><script>${js}</script></body></html>`;

mkdirSync(dirname(salida), { recursive: true });
writeFileSync(
  salida,
  `// ARCHIVO GENERADO por scripts/generar-visor3d.mjs — no editar a mano.\n` +
    `// three.js (MIT) empaquetado para el visor 3D sin conexión.\n` +
    `export const VISOR_HTML = ${JSON.stringify(html)};\n`,
);
console.log(`visor 3D: ${(html.length / 1024).toFixed(0)} KB → ${salida}`);
