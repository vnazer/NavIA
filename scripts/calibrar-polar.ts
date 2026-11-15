// Calibra las constantes de features/polar/lib/estimarPolar.ts contra las
// polares conocidas del catálogo (Nelder–Mead sobre el error cuadrático).
//
//   npx esbuild scripts/calibrar-polar.ts --bundle --platform=node --outfile=/tmp/cal.js && node /tmp/cal.js
//
// Imprime el error por barco y las constantes nuevas para pegarlas en PARAMETROS.

import { PARAMETROS, velocidadEstimada } from "../features/polar/lib/estimarPolar";
import { POLAR_ILCA4 } from "../features/polar/data/ilca4";
import { POLAR_ILCA6 } from "../features/polar/data/ilca6";
import { POLAR_ILCA7 } from "../features/polar/data/ilca7";
import { POLAR_IRC_CLASICO } from "../features/polar/data/ircClasico";
import { ESPEC_ILCA4, ESPEC_ILCA6, ESPEC_ILCA7, ESPEC_IRC_CLASICO } from "../features/polar/data/especificaciones";
import type { Especificaciones, Polar } from "../features/polar/types";

type Param = typeof PARAMETROS;
const CLAVES = Object.keys(PARAMETROS) as (keyof Param)[];

import * as E from "../features/polar/data/especificaciones";

type Caso = { nombre: string; e: Especificaciones; puntos: Array<[number, number, number]>; peso: number };

function dePolar(p: Polar): Array<[number, number, number]> {
  return p.tws.flatMap((tws, i) => p.twa.map((twa, j) => [tws, twa, p.bsp[i][j]] as [number, number, number]));
}

/** Velocidades objetivo aproximadas por clase (tws, twa, kt): poco, medio y mucho viento. */
function objetivos(t: Record<number, [number, number, number, number]>): Array<[number, number, number]> {
  // columnas: ceñida (≈42°), través (90°), largo (135°), popa (165°)
  return Object.entries(t).flatMap(([tws, v]) =>
    [42, 90, 135, 165].map((twa, j) => [Number(tws), twa, v[j]] as [number, number, number]),
  );
}

const CASOS: Caso[] = [
  // Las polares de ILCA son conservadoras (casi no planean) y los ILCA usan su
  // polar publicada: se informan pero no entran a la calibración (peso 0).
  { nombre: "ILCA 7", e: ESPEC_ILCA7, puntos: dePolar(POLAR_ILCA7), peso: 0 },
  { nombre: "ILCA 6", e: ESPEC_ILCA6, puntos: dePolar(POLAR_ILCA6), peso: 0 },
  { nombre: "ILCA 4", e: ESPEC_ILCA4, puntos: dePolar(POLAR_ILCA4), peso: 0 },
  { nombre: "IRC clásico 40'", e: ESPEC_IRC_CLASICO, puntos: dePolar(POLAR_IRC_CLASICO), peso: 1 },
  { nombre: "Optimist (ref)", e: E.ESPEC_OPTIMIST, peso: 0.7, puntos: objetivos({ 6: [2.5, 2.8, 2.6, 2.2], 12: [3.2, 3.6, 3.5, 3.2], 20: [3.0, 4.0, 4.2, 3.9] }) },
  { nombre: "49er (ref)", e: E.ESPEC_49ER, peso: 0.7, puntos: objetivos({ 6: [6.0, 7.5, 9.0, 6.5], 12: [8.0, 13.0, 15.0, 11.0], 20: [9.0, 18.0, 22.0, 16.0] }) },
  { nombre: "J/70 (ref)", e: E.ESPEC_J70, peso: 0.7, puntos: objetivos({ 6: [4.6, 5.2, 5.0, 3.9], 12: [5.9, 7.0, 8.0, 6.5], 20: [6.3, 9.0, 13.5, 10.0] }) },
  { nombre: "J/24 (ref)", e: E.ESPEC_J24, peso: 0.7, puntos: objetivos({ 6: [4.3, 5.3, 4.9, 3.9], 12: [5.6, 6.6, 6.6, 5.9], 20: [5.9, 7.2, 7.8, 7.5] }) },
  { nombre: "J/105 (ref)", e: E.ESPEC_J105, peso: 0.7, puntos: objetivos({ 6: [5.0, 6.0, 5.2, 4.0], 12: [6.6, 7.6, 7.6, 6.6], 20: [7.0, 8.3, 10.5, 8.8] }) },
  { nombre: "Swan 65 (ref)", e: E.ESPEC_SWAN65, peso: 0.7, puntos: objetivos({ 6: [5.8, 6.8, 6.0, 4.7], 12: [8.0, 9.5, 9.0, 8.0], 20: [8.6, 10.5, 10.6, 9.8] }) },
];

function errores(p: Param) {
  return CASOS.map(({ nombre, e, puntos, peso }) => {
    let suma = 0;
    let max = 0;
    for (const [tws, twa, real] of puntos) {
      const rel = (velocidadEstimada(e, tws, twa, p) - real) / real;
      suma += rel * rel;
      max = Math.max(max, Math.abs(rel));
    }
    return { nombre, rms: Math.sqrt(suma / puntos.length), max, peso };
  });
}

function costo(v: number[]): number {
  const p = Object.fromEntries(CLAVES.map((c, i) => [c, v[i]])) as Param;
  // Rangos físicos razonables para cada constante.
  const rangos: Record<keyof Param, [number, number]> = {
    betaFlamea: [8, 24], betaPlena: [20, 40], clMax: [0.9, 1.8], cd0: [0.03, 0.3], kInducido: [0.03, 0.3], cdPopa: [0.5, 1.4],
    cSpi: [0.5, 1.6], cOla: [0.003, 0.05], cPlaneo: [0.05, 0.25], envergadura: [0.8, 2.5], expOla: [0, 1.2], brazoQuilla: [0.08, 0.45],
    alturaVelica: [0.4, 1.4], kgTripulante: [65, 90],
  };
  for (const c of CLAVES) {
    const [a, b] = rangos[c];
    if (!(p[c] >= a && p[c] <= b)) return 1e9;
  }
  if (p.betaPlena < p.betaFlamea + 6) return 1e9;
  // Ángulo óptimo de ceñida con 12 kt: ~40–45° de viento real en estas clases.
  let angulos = 0;
  for (const c of CASOS) {
    if (c.peso === 0) continue;
    let mejor = 0;
    let twaMejor = 0;
    for (let a = 30; a <= 60; a += 1) {
      const vmg = velocidadEstimada(c.e, 12, a, p) * Math.cos((a * Math.PI) / 180);
      if (vmg > mejor) [mejor, twaMejor] = [vmg, a];
    }
    angulos += Math.pow(Math.max(0, Math.abs(twaMejor - 42.5) - 2.5) / 6, 2) * 0.02;
  }
  return errores(p).reduce((s, x) => s + x.peso * x.rms * x.rms, 0) + angulos;
}

function nelderMead(f: (v: number[]) => number, x0: number[], iter = 1500): number[] {
  const n = x0.length;
  let simplex = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v * 1.1 + 0.01 : v)))];
  let valores = simplex.map(f);
  for (let k = 0; k < iter; k++) {
    const orden = valores.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    simplex = orden.map((i) => simplex[i]);
    valores = orden.map((i) => valores[i]);
    const centro = x0.map((_, j) => simplex.slice(0, n).reduce((s, p) => s + p[j], 0) / n);
    const peor = simplex[n];
    const mover = (t: number) => centro.map((c, j) => c + t * (peor[j] - c));
    const r = mover(-1);
    const fr = f(r);
    if (fr < valores[0]) {
      const ex = mover(-2);
      const fe = f(ex);
      [simplex[n], valores[n]] = fe < fr ? [ex, fe] : [r, fr];
    } else if (fr < valores[n - 1]) {
      [simplex[n], valores[n]] = [r, fr];
    } else {
      const c = mover(0.5);
      const fc = f(c);
      if (fc < valores[n]) {
        [simplex[n], valores[n]] = [c, fc];
      } else {
        simplex = simplex.map((p) => p.map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j])));
        valores = simplex.map(f);
      }
    }
  }
  return simplex[0];
}

const antes = errores(PARAMETROS);
// Varios arranques: el simplex se queda en mínimos locales.
let mejor = CLAVES.map((c) => PARAMETROS[c]);
for (let r = 0; r < 6; r++) {
  const inicio = r === 0 ? mejor : mejor.map((v) => v * (0.85 + Math.random() * 0.3));
  const x = nelderMead(costo, inicio);
  if (costo(x) < costo(mejor)) mejor = x;
}
const nuevos = Object.fromEntries(CLAVES.map((c, i) => [c, Math.round(mejor[i] * 1000) / 1000])) as Param;
const despues = errores(nuevos);
const fmt = (x: { nombre: string; rms: number; max: number }) =>
  `${x.nombre.padEnd(16)} rms ${(x.rms * 100).toFixed(1)} %  máx ${(x.max * 100).toFixed(0)} %`;
console.log("Antes:\n" + antes.map(fmt).join("\n"));
console.log("Después:\n" + despues.map(fmt).join("\n"));
console.log(JSON.stringify(nuevos, null, 2));

// Revisión de sensatez en barcos sin polar en el catálogo.
const revisar: Array<[string, Especificaciones]> = [
  ["Optimist", E.ESPEC_OPTIMIST], ["49er", E.ESPEC_49ER], ["J/24", E.ESPEC_J24],
  ["J/70", E.ESPEC_J70], ["J/105", E.ESPEC_J105], ["Swan 65", E.ESPEC_SWAN65],
];
console.log("barco        tws  ceñida45  través90  largo135  popa165");
for (const [nombre, e] of revisar) {
  for (const tws of [6, 12, 20]) {
    const v = [45, 90, 135, 165].map((a) => velocidadEstimada(e, tws, a, nuevos).toFixed(1).padStart(8));
    let mejor = 0, twaMejor = 0;
    for (let a = 30; a <= 60; a++) {
      const vmg = velocidadEstimada(e, tws, a, nuevos) * Math.cos((a * Math.PI) / 180);
      if (vmg > mejor) [mejor, twaMejor] = [vmg, a];
    }
    console.log(`${nombre.padEnd(12)} ${String(tws).padStart(3)} ${v.join("  ")}   ceñida óptima ${twaMejor}°`);
  }
}
