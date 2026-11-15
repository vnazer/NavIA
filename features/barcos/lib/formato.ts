// Formato de números y textos de la ficha (coma decimal, como en Chile).

import type { Aparejo, Portante, TipoQuilla } from "@/features/polar/types";

export function num(n: number, decimales = 1): string {
  return n.toFixed(decimales).replace(".", ",");
}

export function kg(n: number): string {
  return n >= 10000 ? `${num(n / 1000, 1)} t` : `${Math.round(n).toLocaleString("es-CL")} kg`;
}

export const NOMBRE_APAREJO: Record<Aparejo, string> = {
  cat: "Cat (vela única)",
  sloop: "Sloop a tope",
  fraccionado: "Sloop fraccionado",
  cutter: "Cúter",
  queche: "Queche",
  yawl: "Yawl",
};

export const NOMBRE_QUILLA: Record<TipoQuilla, string> = {
  orza: "Orza abatible",
  aleta: "Quilla de aleta",
  bulbo: "Quilla con bulbo",
  larga: "Quilla larga",
  pivotante: "Quilla pivotante",
};

export const NOMBRE_PORTANTE: Record<Portante, string> = {
  ninguno: "Sin spi",
  "spi-simetrico": "Spi simétrico",
  asimetrico: "Gennaker asimétrico",
};

/** Lectura de la relación vela/desplazamiento. */
export function leerSaD(v: number): string {
  if (v >= 30) return "muy potente";
  if (v >= 22) return "potente";
  if (v >= 17) return "equilibrado";
  return "conservador";
}

/** Lectura de la relación desplazamiento/eslora. */
export function leerDl(v: number): string {
  if (v < 90) return "ultraliviano";
  if (v < 160) return "liviano";
  if (v < 250) return "medio";
  return "pesado";
}
