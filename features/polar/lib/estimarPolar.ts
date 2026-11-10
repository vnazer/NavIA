// Polar estimada a partir de las dimensiones del barco: VPP simplificado.
//
// No reemplaza un VPP de ORC, pero resuelve la misma física: para cada viento
// real (TWS) y ángulo (TWA) busca la velocidad en que el empuje de las velas
// iguala la resistencia del casco.
//
//   Velas:  fuerza = ½ ρaire · Va² · área · C(β), con Va y β del viento aparente
//           (que depende de la propia velocidad del barco). Sustentación hasta
//           ~90° de aparente y arrastre en popa; spi/gennaker en portantes.
//   Escora: si el momento escorante supera el adrizante (tripulación colgada
//           en dinghies, lastre y forma en quillas) el barco se despotencia.
//   Casco:  fricción (ITTC-57 sobre la superficie mojada) + resistencia de ola,
//           que crece fuerte cerca de la velocidad de casco (Fn ≈ 0,4); un casco
//           planeador pasa esa barrera y sigue acelerando.
//
// Las constantes de PARAMETROS se calibran con scripts/calibrar-polar.ts contra
// la polar IRC del catálogo y velocidades objetivo de referencia por clase
// (10-nov-2026). Error rms: J/105 7 %, J/24 9 %, IRC 40' 9 %, Swan 65 13 %,
// J/70 14 %, Optimist 16 %, 49er 22 %; ceñida óptima con 12 kt en 39–44°.
// Los ILCA usan su polar publicada.

import type { Especificaciones, Polar } from "../types";

const G = 9.81;
const RHO_AIRE = 1.225;
const RHO_AGUA = 1025;
const NU_AGUA = 1.19e-6;
const KT = 0.514444; // m/s por nudo
const M_A_PIES = 3.28084;
const KG_A_LB = 2.20462;

export const PARAMETROS = {
  /** Aparente (°) bajo el cual la vela flamea y desde el cual da sustentación plena. */
  betaFlamea: 12.6,
  betaPlena: 35.9,
  /** Sustentación máxima de mayor + foque. */
  clMax: 1.497,
  /** Arrastre parásito de las velas. */
  cd0: 0.043,
  /** Arrastre inducido: CD += kInducido · CL². */
  kInducido: 0.033,
  /** Arrastre en popa (vela atravesada al viento). */
  cdPopa: 0.592,
  /** Coeficiente de empuje del spi/gennaker. */
  cSpi: 1.52,
  /** Resistencia de ola (por unidad de peso) a Fn = 0,4. */
  cOla: 0.019,
  /** Resistencia al planear (por unidad de peso) pasada la joroba. */
  cPlaneo: 0.1,
  /** Envergadura efectiva de orza/quilla, en calados (arrastre inducido). */
  envergadura: 1.459,
  /** Cómo crece la resistencia de ola con el desplazamiento relativo (D/L). */
  expOla: 0.413,
  /** Brazo adrizante de quillas, en mangas. */
  brazoQuilla: 0.081,
  /** Altura del centro vélico, en √área. */
  alturaVelica: 1.4,
  /** Peso por tripulante colgado (kg) en dinghies. */
  kgTripulante: 90,
};

type Param = typeof PARAMETROS;

export type Relaciones = {
  /** Velocidad de casco (kt) = 1,34 · √LWL(pies). */
  velocidadCascoKt: number;
  /** Relación vela/desplazamiento (SA/D): >20 potente, <16 conservador. */
  saD: number;
  /** Relación desplazamiento/eslora (D/L): <100 ultraliviano, >250 pesado. */
  dL: number;
  /** Manga sobre eslora, en %. */
  mangaEslora: number;
  esloraFlotacionM: number;
};

export function relaciones(e: Especificaciones): Relaciones {
  const lwl = e.esloraFlotacionM ?? e.esloraM * 0.88;
  const lwlPies = lwl * M_A_PIES;
  const desplLb = e.desplazamientoKg * KG_A_LB;
  const volPies3 = desplLb / 64; // agua de mar
  const saPies2 = e.superficieVelicaM2 * M_A_PIES * M_A_PIES;
  return {
    velocidadCascoKt: 1.34 * Math.sqrt(lwlPies),
    saD: saPies2 / Math.pow(volPies3, 2 / 3),
    dL: desplLb / 2240 / Math.pow(0.01 * lwlPies, 3),
    mangaEslora: (e.mangaM / e.esloraM) * 100,
    esloraFlotacionM: lwl,
  };
}

function suave(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** Coeficientes de empuje (Cx) y escora (Cy) de mayor + foque según el aparente β (°). */
function velasCenida(beta: number, p: Param): { cx: number; cy: number } {
  const b = (beta * Math.PI) / 180;
  // Sin sustentación bajo ~12° (flamean); máxima desde ~28° hasta el través.
  const cl =
    p.clMax *
    suave((beta - p.betaFlamea) / Math.max(p.betaPlena - p.betaFlamea, 1)) *
    (1 - 0.75 * suave((beta - 95) / 85));
  // Más allá del través la vela se pone atravesada: el arrastre empuja.
  const cd = p.cd0 + p.kInducido * cl * cl + p.cdPopa * suave((beta - 90) / 90);
  return { cx: cl * Math.sin(b) - cd * Math.cos(b), cy: cl * Math.cos(b) + cd * Math.sin(b) };
}

/** Empuje del spi/gennaker (por m² de spi) según el aparente β. */
function velaPortante(beta: number, e: Especificaciones, p: Param): number {
  if (e.portante === "ninguno" || e.superficiePortanteM2 <= 0) return 0;
  const desde = e.portante === "asimetrico" ? 55 : 75;
  // El asimétrico rinde mejor al largo; el simétrico, más abierto.
  const forma = e.portante === "asimetrico" ? 1 - 0.35 * suave((beta - 140) / 40) : 1;
  return p.cSpi * suave((beta - desde) / 30) * forma;
}

type BarcoVpp = {
  e: Especificaciones;
  lwl: number;
  masa: number;
  sMojada: number;
  momentoAdrizante: number; // N·m
  alturaCE: number; // m
  multOla: number;
};

function prepararBarco(e: Especificaciones, p: Param): BarcoVpp {
  const r = relaciones(e);
  const masa = e.desplazamientoKg;
  const vol = masa / RHO_AGUA;
  // Superficie mojada (Mumford) con un extra por orza/quilla y timón.
  const sMojada = 1.25 * 1.7 * Math.sqrt(vol * r.esloraFlotacionM) * 1.5;
  let momentoAdrizante: number;
  if (e.quilla === "orza") {
    // Dinghy: la tripulación colgada hace casi todo el adrizamiento.
    const tripulacion = Math.min(masa * 0.7, p.kgTripulante * e.tripulantes);
    // En trapecio el tripulante cuelga ~1 m más afuera que haciendo banda.
    const trapecio = Math.min(e.trapecios ?? 0, e.tripulantes) / Math.max(e.tripulantes, 1);
    const brazo = e.mangaM / 2 + 0.35 + 0.9 * trapecio;
    momentoAdrizante = tripulacion * G * brazo + (masa - tripulacion) * G * e.mangaM * 0.05;
  } else {
    // Quilla: lastre y forma + algo de la tripulación en la banda.
    const brazo = p.brazoQuilla * e.mangaM + 0.1 * e.caladoM;
    momentoAdrizante = masa * G * brazo + e.tripulantes * p.kgTripulante * G * e.mangaM * 0.45;
  }
  return {
    e,
    lwl: r.esloraFlotacionM,
    masa,
    sMojada,
    momentoAdrizante,
    alturaCE:
      p.alturaVelica * Math.sqrt(e.superficieVelicaM2) +
      0.4 * e.caladoM * (e.quilla === "orza" ? 0.5 : 1),
    multOla: Math.pow(Math.max(r.dL, 40) / 150, p.expOla),
  };
}

/** Resistencia total del casco (N) a velocidad v (m/s). */
function resistencia(b: BarcoVpp, v: number, p: Param): number {
  if (v <= 0) return 0;
  const re = Math.max((v * 0.7 * b.lwl) / NU_AGUA, 1e5);
  const cf = 0.075 / Math.pow(Math.log10(re) - 2, 2);
  const friccion = 0.5 * RHO_AGUA * v * v * b.sMojada * cf;
  const fn = v / Math.sqrt(G * b.lwl);
  let ola: number;
  if (fn <= 0.4) {
    ola = Math.pow(fn / 0.4, 4);
  } else if (b.e.planea) {
    // Joroba de planeo (Fn 0,4–0,55) y luego una resistencia casi constante
    // por unidad de peso: el casco ya va sustentado.
    const olaDesp = b.multOla * p.cOla;
    const plano = p.cPlaneo * Math.pow(Math.max(fn, 0.55) / 0.55, 0.5);
    const rr = fn < 0.55 ? olaDesp + (plano - olaDesp) * suave((fn - 0.4) / 0.15) : plano;
    return friccion + b.masa * G * rr;
  } else {
    // Casco de desplazamiento: muro de ola pasada la velocidad de casco.
    ola = Math.pow(fn / 0.4, 10);
  }
  return friccion + b.masa * G * p.cOla * b.multOla * ola;
}

/** Arrastre inducido (N) de orza/quilla para sostener la fuerza lateral fy. */
function arrastreInducido(b: BarcoVpp, fy: number, v: number, p: Param): number {
  const qAgua = 0.5 * RHO_AGUA * Math.max(v, 0.3) ** 2;
  const span = p.envergadura * b.e.caladoM;
  // Tope ~¼ de la fuerza lateral (≈14° de abatimiento): a muy baja velocidad la
  // fórmula diverge, pero el barco simplemente deriva más.
  return Math.min((fy * fy) / (qAgua * Math.PI * span * span), 0.25 * fy);
}

/** Empuje neto (N) navegando a v (m/s) con viento w (m/s) y ángulo twa:
 *  empuje de velas menos el arrastre inducido de sostener la fuerza lateral. */
function empuje(b: BarcoVpp, w: number, twaRad: number, v: number, p: Param): number {
  const ax = w * Math.cos(twaRad) + v;
  const ay = w * Math.sin(twaRad);
  const va2 = ax * ax + ay * ay;
  const beta = (Math.atan2(ay, ax) * 180) / Math.PI;
  const q = 0.5 * RHO_AIRE * va2;
  const { e } = b;

  // Mayor + foque, limitada por la escora.
  const c = velasCenida(beta, p);
  const escora = q * e.superficieVelicaM2 * Math.max(c.cy, 0) * b.alturaCE;
  const despotencia = escora > b.momentoAdrizante ? b.momentoAdrizante / escora : 1;
  const lateral = q * e.superficieVelicaM2 * Math.max(c.cy, 0) * despotencia;
  const sinSpi =
    q * e.superficieVelicaM2 * c.cx * despotencia - arrastreInducido(b, lateral, v, p);

  // Con spi: mayor (≈60 % del área de ceñida) + spi; el spi escora menos.
  const spi = velaPortante(beta, e, p);
  if (spi <= 0) return sinSpi;
  const area = e.superficieVelicaM2 * 0.6;
  const escoraSpi =
    q * (area * Math.max(c.cy, 0) + e.superficiePortanteM2 * spi * 0.35) * b.alturaCE;
  const despSpi = escoraSpi > b.momentoAdrizante ? b.momentoAdrizante / escoraSpi : 1;
  const lateralSpi = q * (area * Math.max(c.cy, 0) + e.superficiePortanteM2 * spi * 0.35) * despSpi;
  const conSpi =
    q * (area * c.cx + e.superficiePortanteM2 * spi) * despSpi - arrastreInducido(b, lateralSpi, v, p);
  return Math.max(sinSpi, conSpi);
}

export function velocidadEstimada(
  e: Especificaciones,
  tws: number,
  twa: number,
  p: Param = PARAMETROS,
  barco?: BarcoVpp,
): number {
  const b = barco ?? prepararBarco(e, p);
  const w = tws * KT;
  const rad = (twa * Math.PI) / 180;
  const neto = (v: number) => empuje(b, w, rad, v, p) - resistencia(b, v, p);
  const tope = Math.max(w * 2.5, 2);
  if (neto(tope) > 0) return tope / KT;
  // Equilibrio estable más rápido: se recorre de la velocidad alta a la baja
  // hasta encontrar empuje neto positivo, y se afina con bisección.
  const pasos = 48;
  let lo = -1;
  let hi = tope;
  for (let i = pasos - 1; i >= 1; i--) {
    const v = (tope * i) / pasos;
    if (neto(v) > 0) {
      lo = v;
      break;
    }
    hi = v;
  }
  if (lo < 0) return 0;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (neto(m) > 0) lo = m;
    else hi = m;
  }
  return lo / KT;
}

const TWS_TABLA = [4, 6, 8, 10, 12, 14, 16, 18, 20, 25];
const TWA_TABLA = [32, 36, 40, 45, 52, 60, 75, 90, 110, 120, 135, 150, 165, 180];

/** Genera la tabla polar completa (redondeada a 0,1 kt). */
export function estimarPolar(e: Especificaciones, p: Param = PARAMETROS): Polar {
  const b = prepararBarco(e, p);
  return {
    tws: [...TWS_TABLA],
    twa: [...TWA_TABLA],
    bsp: TWS_TABLA.map((tws) =>
      TWA_TABLA.map((twa) => Math.round(velocidadEstimada(e, tws, twa, p, b) * 10) / 10),
    ),
  };
}
