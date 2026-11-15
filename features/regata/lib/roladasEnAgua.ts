// Roladas medidas en el agua a partir del rumbo GPS (sin sensor de viento).
//
// Misma lógica que el reloj (ios/NavIAWatch/Managers/TacticaManager.swift):
// en ceñida, con rumbo estable, el viento estimado es el COG medio ± ángulo de
// ceñida. Se compara con una referencia (pronóstico al empezar, luego la
// bisectriz de los dos últimos bordos): positivo = rolada a favor (lift),
// negativo = rolada en contra (header).

export type Amura = "estribor" | "babor";
export type Rumbo = "cenida" | "traves" | "popa";

export type EventoRolada =
  | { tipo: "enContra"; grados: number }
  | { tipo: "aFavor"; grados: number }
  | { tipo: "virada"; amura: Amura };

export type EstadoRoladas = {
  amura: Amura | null;
  rumbo: Rumbo | null;
  /** Rolada actual en grados (+ a favor, − en contra); null si no aplica. */
  borneo: number | null;
  twdReferencia: number | null;
  viradas: number;
};

function normalizar(g: number): number {
  return ((g % 360) + 360) % 360;
}

/** a − b normalizada a (−180, 180], igual que Nautica.diferencia del reloj. */
function diferencia(a: number, b: number): number {
  const d = ((((a - b) % 360) + 540) % 360) - 180;
  return d === -180 ? 180 : d;
}

function mediaCircular(grados: number[]): number | null {
  if (grados.length === 0) return null;
  let x = 0;
  let y = 0;
  for (const g of grados) {
    x += Math.cos((g * Math.PI) / 180);
    y += Math.sin((g * Math.PI) / 180);
  }
  if (Math.hypot(x, y) < 1e-6) return null;
  return normalizar((Math.atan2(y, x) * 180) / Math.PI);
}

function dispersion(grados: number[]): number {
  const media = mediaCircular(grados);
  if (media == null) return 180;
  return Math.max(...grados.map((g) => Math.abs(diferencia(media, g))));
}

export class DetectorRoladas {
  umbral: number;
  private anguloCenida = 42;
  private twdRef: number | null = null;
  private historial: Array<{ ts: number; cog: number }> = [];
  private bordoEstribor: { ts: number; cog: number } | null = null;
  private bordoBabor: { ts: number; cog: number } | null = null;
  private alertaActiva = 0; // −1 en contra avisada, +1 a favor avisada
  private enContraDesde: number | null = null;
  private estado: EstadoRoladas = {
    amura: null,
    rumbo: null,
    borneo: null,
    twdReferencia: null,
    viradas: 0,
  };

  private cenidaMedida = false;

  constructor(umbral = 6, anguloCenida = 42) {
    this.umbral = umbral;
    this.anguloCenida = anguloCenida;
  }

  /** Ángulo de ceñida del barco (de su polar) mientras no se haya medido con dos bordos. */
  usarAnguloCenida(grados: number): void {
    if (!this.cenidaMedida && grados >= 25 && grados <= 60) this.anguloCenida = grados;
  }

  get actual(): EstadoRoladas {
    return this.estado;
  }

  /** Fija la referencia solo si aún no hay una (p. ej. el pronóstico al zarpar). */
  referenciaInicial(twd: number): void {
    if (this.twdRef == null) this.fijarReferencia(twd);
  }

  fijarReferencia(twd: number): void {
    this.twdRef = normalizar(twd);
    this.alertaActiva = 0;
    this.enContraDesde = null;
    this.estado = { ...this.estado, twdReferencia: this.twdRef };
  }

  /** Procesa un punto GPS y devuelve el evento a anunciar, si lo hay. */
  actualizar(cog: number | null, sogKts: number, ts: number): EventoRolada | null {
    if (cog != null) this.historial.push({ ts, cog });
    this.historial = this.historial.filter((h) => ts - h.ts <= 15_000);

    const ref = this.twdRef;
    if (ref == null || cog == null || sogKts < 1) {
      this.estado = { ...this.estado, rumbo: null, borneo: null };
      return null;
    }

    const anguloViento = diferencia(ref, cog); // + viento por estribor
    const amura: Amura = anguloViento >= 0 ? "estribor" : "babor";
    const absTwa = Math.abs(anguloViento);
    const rumbo: Rumbo = absTwa < 70 ? "cenida" : absTwa > 115 ? "popa" : "traves";

    let evento: EventoRolada | null = null;
    let viradas = this.estado.viradas;
    if (this.estado.amura && this.estado.amura !== amura) {
      viradas += 1;
      this.alertaActiva = 0;
      this.enContraDesde = null;
      // Al virar en ceñida con los dos bordos frescos, la bisectriz pasa a ser
      // la referencia: mide el viento real en vez del pronóstico.
      this.referenciaDesdeBordos(ts);
      evento = { tipo: "virada", amura };
    }

    const rumbos = this.historial.map((h) => h.cog);
    const estable = rumbos.length >= 6 && dispersion(rumbos) <= 6;
    const medio = mediaCircular(rumbos);

    if (rumbo !== "cenida" || !estable || medio == null) {
      this.estado = { amura, rumbo, borneo: null, twdReferencia: this.twdRef, viradas };
      return evento;
    }

    if (amura === "estribor") this.bordoEstribor = { ts, cog: medio };
    else this.bordoBabor = { ts, cog: medio };

    const estimado = normalizar(medio + (amura === "estribor" ? this.anguloCenida : -this.anguloCenida));
    // En estribor una rolada horaria es a favor; en babor, al revés.
    const delta = diferencia(estimado, ref);
    const borneo = amura === "estribor" ? delta : -delta;
    this.estado = { amura, rumbo, borneo, twdReferencia: this.twdRef, viradas };
    return evento ?? this.evaluar(borneo, ts);
  }

  private referenciaDesdeBordos(ts: number): void {
    const e = this.bordoEstribor;
    const b = this.bordoBabor;
    if (!e || !b || ts - e.ts > 1_200_000 || ts - b.ts > 1_200_000) return;
    const twd = mediaCircular([e.cog, b.cog]);
    const medio = Math.abs(diferencia(e.cog, b.cog)) / 2;
    if (twd == null || medio < 30 || medio > 60) return;
    this.anguloCenida = medio;
    this.cenidaMedida = true;
    this.fijarReferencia(twd);
  }

  private evaluar(borneo: number, ts: number): EventoRolada | null {
    if (borneo <= -this.umbral) {
      if (this.enContraDesde == null) this.enContraDesde = ts;
      // Debe sostenerse unos segundos para no avisar con cada ola.
      if (this.alertaActiva !== -1 && ts - this.enContraDesde >= 6_000) {
        this.alertaActiva = -1;
        return { tipo: "enContra", grados: Math.round(-borneo) };
      }
    } else if (borneo >= this.umbral) {
      this.enContraDesde = null;
      if (this.alertaActiva !== 1) {
        this.alertaActiva = 1;
        return { tipo: "aFavor", grados: Math.round(borneo) };
      }
    } else if (Math.abs(borneo) < this.umbral / 2) {
      this.alertaActiva = 0;
      this.enContraDesde = null;
    }
    return null;
  }
}
