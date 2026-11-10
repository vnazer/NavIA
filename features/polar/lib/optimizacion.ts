// Optimización según el barco y las condiciones: perfil para el copiloto y
// objetivos del día (ángulos, velocidades objetivo, rizos, ola, planeo).

import type { Barco, OptimosPolar } from "../types";
import { calcularOptimos } from "./calculos";
import { relaciones } from "./estimarPolar";

/** Un decimal con coma (6,4). */
const dec = (n: number | null | undefined) => (n ?? 0).toFixed(1).replace(".", ",");

/** Lo que el copiloto necesita saber del barco para dar consejos útiles. */
export type PerfilBarco = {
  nombre: string;
  /** Vela única sin tripulación (ILCA, Finn, Optimist): consejos de vang/cunningham. */
  unaVela: boolean;
  /** Dinghy de orza: se adriza con el peso de la tripulación. */
  dinghy: boolean;
  tripulantes: number;
  trapecio: boolean;
  portante: "ninguno" | "spi-simetrico" | "asimetrico";
  planea: boolean;
  /** Viento al que conviene rizar / despotenciar fuerte. */
  rizoKt: number;
  /** Viento fuera del rango cómodo del barco. */
  extremoKt: number;
};

export function perfilBarco(barco: Barco): PerfilBarco {
  const e = barco.especificaciones;
  const esIlca = barco.id.startsWith("ilca");
  const dinghy = e ? e.quilla === "orza" : esIlca;
  return {
    nombre: barco.nombre,
    unaVela: e ? e.aparejo === "cat" && e.tripulantes === 1 : esIlca,
    dinghy,
    tripulantes: e?.tripulantes ?? 1,
    trapecio: (e?.trapecios ?? 0) > 0,
    portante: e?.portante ?? "ninguno",
    planea: e?.planea ?? esIlca,
    rizoKt: barco.limites?.rizoKt ?? (dinghy ? 15 : 18),
    extremoKt: barco.limites?.extremoKt ?? 22,
  };
}

export type EstadoPotencia = "liviano" | "potencia" | "despotenciar" | "rizo" | "extremo";

export type ObjetivosDia = {
  tws: number;
  optimos: OptimosPolar;
  /** Velocidad objetivo en ceñida/popa ya corregida por ola (kt). */
  objetivoCenidaKt: number;
  objetivoPopaKt: number;
  /** Pérdida estimada por ola en ceñida (0–1). */
  perdidaOla: number;
  potencia: EstadoPotencia;
  /** true si con este viento el barco planea en los largos. */
  planeando: boolean;
  /** Consejos concretos para este barco y estas condiciones. */
  consejos: string[];
};

/**
 * Pérdida de velocidad en ceñida por ola: más grande en barcos cortos y
 * livianos (golpean más), casi nada en un yate grande y pesado.
 */
export function perdidaPorOla(barco: Barco, olasMt: number | null): number {
  if (!olasMt || olasMt <= 0.2 || !barco.especificaciones) return 0;
  const r = relaciones(barco.especificaciones);
  const largo = Math.sqrt(4 / Math.max(r.esloraFlotacionM, 2));
  const peso = Math.pow(150 / Math.max(r.dL, 50), 0.3);
  return Math.min(0.3, 0.07 * olasMt * largo * peso);
}

export function objetivosDia(barco: Barco, tws: number, olasMt: number | null = null): ObjetivosDia {
  const perfil = perfilBarco(barco);
  const optimos = calcularOptimos(barco.polar, tws);
  const perdidaOla = perdidaPorOla(barco, olasMt);
  const potencia: EstadoPotencia =
    tws >= perfil.extremoKt
      ? "extremo"
      : tws >= perfil.rizoKt
        ? "rizo"
        : tws >= perfil.rizoKt * 0.75
          ? "despotenciar"
          : tws >= 6
            ? "potencia"
            : "liviano";
  const planeando = perfil.planea && tws >= (perfil.dinghy ? 11 : 14);
  const consejos: string[] = [];

  // Ángulos
  consejos.push(
    `Ceñida a ${Math.round(optimos.twaOptimoCenida)}° del viento real a ${dec(optimos.bspCenida)} kt (VMG ${dec(optimos.vmgCenida)}).`,
  );
  if (perfil.portante === "asimetrico" || planeando) {
    consejos.push(
      `En popa no vayas a favor: trasluchada en ángulos a ~${Math.round(optimos.twaOptimoEmpopada)}° (${dec(optimos.bspEmpopada)} kt).`,
    );
  } else {
    consejos.push(
      `Empopada óptima a ${Math.round(optimos.twaOptimoEmpopada)}° (${dec(optimos.bspEmpopada)} kt).`,
    );
  }

  // Potencia según el barco
  if (potencia === "liviano") {
    consejos.push(
      perfil.unaVela
        ? "Poco viento: escota suelta, vang suave, peso adelante y escorado a sotavento."
        : "Poco viento: velas con bolsa, tripulación adelante y a sotavento, maniobras suaves.",
    );
  } else if (potencia === "potencia") {
    consejos.push(
      perfil.unaVela
        ? "Potencia completa: barco plano con la banda; cunningham solo para quitar arrugas."
        : perfil.dinghy
          ? `Potencia completa: barco plano${perfil.trapecio ? ", proel al trapecio" : " con la banda"}.`
          : "Potencia completa: génova cazada, carro arriba y tripulación en la banda.",
    );
  } else if (potencia === "despotenciar") {
    consejos.push(
      perfil.unaVela
        ? "Empieza a despotenciar: cunningham y vang firmes, outhaul cazado."
        : perfil.dinghy
          ? "Empieza a despotenciar: cunningham, vang y driza firmes; trabaja la escota en las rachas."
          : `Cerca del viento de rizo (${perfil.rizoKt} kt): baja el carro, aplana la mayor y alista el rizo.`,
    );
  } else if (potencia === "rizo") {
    consejos.push(
      perfil.dinghy
        ? `Sobre ${perfil.rizoKt} kt para tu ${perfil.nombre}: todo despotenciado y fila escota en las rachas.`
        : `Viento de rizo para tu ${perfil.nombre} (${perfil.rizoKt} kt): primer rizo en la mayor y foque más chico.`,
    );
  } else {
    consejos.push(
      `Fuera del rango cómodo del ${perfil.nombre} (≥${perfil.extremoKt} kt): reduce al mínimo y prioriza la seguridad.`,
    );
  }

  if (planeando) {
    consejos.push("Con este viento planea: en los largos busca la ola y orza en las rachas para entrar en planeo.");
  }
  if (perdidaOla >= 0.04) {
    consejos.push(
      `Ola de ${dec(olasMt)} m: en ceñida abre 2–4° y espera ~${Math.round(perdidaOla * 100)} % menos de velocidad.`,
    );
  }

  return {
    tws,
    optimos,
    objetivoCenidaKt: optimos.bspCenida * (1 - perdidaOla),
    objetivoPopaKt: optimos.bspEmpopada * (1 - perdidaOla * 0.3),
    perdidaOla,
    potencia,
    planeando,
    consejos,
  };
}
