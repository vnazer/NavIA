// Lee una polar pegada como texto (planilla, CSV, ORC, Expedition…).
//
// Formato esperado: primera fila con los ángulos (TWA) y luego una fila por
// viento (TWS) con las velocidades. También acepta la tabla traspuesta
// (vientos en la primera fila y ángulos en la primera columna). Separadores:
// ; , tabulador o espacios; decimales con punto o coma.

import type { Polar } from "@/features/polar/types";

function numeros(linea: string, sep: RegExp, comaDecimal: boolean): Array<number | null> {
  return linea
    .trim()
    .split(sep)
    .map((c) => c.trim())
    .map((c) => {
      if (!c) return null;
      const n = Number(comaDecimal ? c.replace(",", ".") : c);
      return Number.isFinite(n) ? n : null;
    });
}

export function importarPolar(texto: string): { polar?: Polar; error?: string } {
  const lineas = texto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  if (lineas.length < 3) return { error: "Faltan filas: pega la fila de ángulos y al menos dos vientos." };

  const muestra = lineas[0];
  const sep = muestra.includes("\t") ? /\t/ : muestra.includes(";") ? /;/ : muestra.includes(",") && !/\d,\d/.test(muestra) ? /,/ : /\s+/;
  const comaDecimal = sep.source !== ",";
  const tabla = lineas.map((l) => numeros(l, sep, comaDecimal));

  // Primera celda suele ser un rótulo ("twa/tws"): se descarta.
  const cabecera = tabla[0].slice(1).filter((n): n is number => n != null);
  const filas = tabla.slice(1).filter((f) => f[0] != null);
  if (cabecera.length < 3 || filas.length < 2) {
    return { error: "No reconocí la tabla: revisa que la primera fila tenga los ángulos o vientos." };
  }

  const pareceAngulos = (v: number[]) => v.every((x) => x >= 20 && x <= 180);
  const pareceVientos = (v: number[]) => v.every((x) => x > 0 && x <= 60);
  const primeraCol = filas.map((f) => f[0] as number);

  let tws: number[];
  let twa: number[];
  let bsp: number[][];
  if (pareceAngulos(cabecera) && pareceVientos(primeraCol)) {
    twa = cabecera;
    tws = primeraCol;
    bsp = filas.map((f) => cabecera.map((_, j) => f[j + 1] ?? 0));
  } else if (pareceVientos(cabecera) && pareceAngulos(primeraCol)) {
    tws = cabecera;
    twa = primeraCol;
    bsp = cabecera.map((_, i) => filas.map((f) => f[i + 1] ?? 0));
  } else {
    return { error: "Los encabezados no parecen ángulos (20–180°) y vientos (1–60 kt)." };
  }

  const creciente = (v: number[]) => v.every((x, i) => i === 0 || x > v[i - 1]);
  if (!creciente(tws) || !creciente(twa)) {
    return { error: "Los vientos y ángulos deben ir de menor a mayor." };
  }
  if (bsp.some((f) => f.some((v) => !(v >= 0 && v < 60)))) {
    return { error: "Hay velocidades vacías o fuera de rango (0–60 kt)." };
  }
  return { polar: { tws, twa, bsp } };
}
