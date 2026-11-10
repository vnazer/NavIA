// Catálogo de barcos por categoría, con ficha técnica, límites y polar.
//
// Los ILCA y el IRC clásico traen polar publicada/compilada; el resto usa la
// polar estimada por el VPP simplificado (features/polar/lib/estimarPolar.ts)
// a partir de su ficha. El usuario selecciona uno y se persiste en AsyncStorage.

import type { Barco, CategoriaBarco } from "../types";
import { estimarPolar } from "../lib/estimarPolar";
import { POLAR_ILCA4 } from "./ilca4";
import { POLAR_ILCA6 } from "./ilca6";
import { POLAR_ILCA7 } from "./ilca7";
import { POLAR_IRC_CLASICO } from "./ircClasico";
import * as E from "./especificaciones";

export const CATEGORIAS: Array<{ id: CategoriaBarco; nombre: string; detalle: string }> = [
  { id: "monotipo-dinghy", nombre: "Dinghies", detalle: "Monotipos de orza, 1–2 tripulantes" },
  { id: "quilla-deportiva", nombre: "Quillas deportivas", detalle: "Monotipos de quilla de 6–8 m" },
  { id: "crucero-regata", nombre: "Crucero-regata", detalle: "Barcos de 30–45 pies con tripulación" },
  { id: "clasico-grande", nombre: "Clásicos y grandes", detalle: "Yates de más de 50 pies" },
];

const REFERENCIA =
  "Ficha de referencia de la clase (valores aproximados); polar estimada por NavIA ±10–20 %.";

export const BARCOS: Barco[] = [
  // --- Dinghies ---------------------------------------------------------------
  {
    id: "ilca7",
    nombre: "ILCA 7",
    clase: "Monotipo olímpico",
    descripcion: "Ex Laser Standard. Vela única 7.06 m². Para piloto 78-85 kg en aguas planas.",
    polar: POLAR_ILCA7,
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_ILCA7,
    limites: { rizoKt: 16, extremoKt: 25 },
    fuentePolar: "publicada",
    fuenteDatos: "Polar compilada de flota internacional; ficha de la regla de clase.",
  },
  {
    id: "ilca6",
    nombre: "ILCA 6",
    clase: "Monotipo olímpico (Radial)",
    descripcion: "Ex Laser Radial. Vela única 5.76 m². Para piloto 65-75 kg.",
    polar: POLAR_ILCA6,
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_ILCA6,
    limites: { rizoKt: 15, extremoKt: 24 },
    fuentePolar: "publicada",
    fuenteDatos: "Polar compilada de flota internacional; ficha de la regla de clase.",
  },
  {
    id: "ilca4",
    nombre: "ILCA 4",
    clase: "Monotipo juvenil (4.7)",
    descripcion: "Ex Laser 4.7. Vela única 4.70 m². Para piloto 45-60 kg.",
    polar: POLAR_ILCA4,
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_ILCA4,
    limites: { rizoKt: 13, extremoKt: 22 },
    fuentePolar: "publicada",
    fuenteDatos: "Polar compilada de flota internacional; ficha de la regla de clase.",
  },
  {
    id: "optimist",
    nombre: "Optimist",
    clase: "Monotipo infantil",
    descripcion: "Escuela y regata hasta 15 años. Vela tipo abanico de 3,3 m².",
    polar: estimarPolar(E.ESPEC_OPTIMIST),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_OPTIMIST,
    limites: { rizoKt: 12, extremoKt: 20 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "420",
    nombre: "420",
    clase: "Dinghy doble con trapecio y spi",
    descripcion: "Juvenil de dos tripulantes; trapecio para el proel.",
    polar: estimarPolar(E.ESPEC_420),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_420,
    limites: { rizoKt: 14, extremoKt: 22 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "470",
    nombre: "470",
    clase: "Dinghy olímpico doble",
    descripcion: "Mixto olímpico; trapecio y spi simétrico.",
    polar: estimarPolar(E.ESPEC_470),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_470,
    limites: { rizoKt: 15, extremoKt: 24 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "snipe",
    nombre: "Snipe",
    clase: "Dinghy doble clásico",
    descripcion: "Sin spi ni trapecio; muy táctico y popular en Sudamérica.",
    polar: estimarPolar(E.ESPEC_SNIPE),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_SNIPE,
    limites: { rizoKt: 15, extremoKt: 23 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "finn",
    nombre: "Finn",
    clase: "Dinghy individual pesado",
    descripcion: "Para pilotos de 90+ kg; vela de 10,6 m² muy exigente.",
    polar: estimarPolar(E.ESPEC_FINN),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_FINN,
    limites: { rizoKt: 17, extremoKt: 27 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "49er",
    nombre: "49er",
    clase: "Skiff olímpico",
    descripcion: "Doble trapecio y gennaker de 38 m²; planea desde ~8 kt.",
    polar: estimarPolar(E.ESPEC_49ER),
    categoria: "monotipo-dinghy",
    especificaciones: E.ESPEC_49ER,
    limites: { rizoKt: 15, extremoKt: 24 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },

  // --- Quillas deportivas ---------------------------------------------------------
  {
    id: "j70",
    nombre: "J/70",
    clase: "Quilla deportiva con gennaker",
    descripcion: "Monotipo de 23 pies, 4 tripulantes; planea con gennaker.",
    polar: estimarPolar(E.ESPEC_J70),
    categoria: "quilla-deportiva",
    especificaciones: E.ESPEC_J70,
    limites: { rizoKt: 18, extremoKt: 26 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "j24",
    nombre: "J/24",
    clase: "Quilla deportiva clásica",
    descripcion: "El monotipo de quilla más difundido; 5 tripulantes, spi simétrico.",
    polar: estimarPolar(E.ESPEC_J24),
    categoria: "quilla-deportiva",
    especificaciones: E.ESPEC_J24,
    limites: { rizoKt: 16, extremoKt: 25 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "star",
    nombre: "Star",
    clase: "Quilla de bulbo para dos",
    descripcion: "Clásico olímpico; mucha vela, sin spi.",
    polar: estimarPolar(E.ESPEC_STAR),
    categoria: "quilla-deportiva",
    especificaciones: E.ESPEC_STAR,
    limites: { rizoKt: 16, extremoKt: 25 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },

  // --- Crucero-regata -------------------------------------------------------------
  {
    id: "j105",
    nombre: "J/105",
    clase: "Crucero-regata 35 pies",
    descripcion: "Gennaker con botalón retráctil; monotipo de flota grande.",
    polar: estimarPolar(E.ESPEC_J105),
    categoria: "crucero-regata",
    especificaciones: E.ESPEC_J105,
    limites: { rizoKt: 18, extremoKt: 28 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "first367",
    nombre: "Beneteau First 36.7",
    clase: "Crucero-regata 36 pies",
    descripcion: "Diseño Farr; monotipo y regatas IRC/ORC.",
    polar: estimarPolar(E.ESPEC_FIRST367),
    categoria: "crucero-regata",
    especificaciones: E.ESPEC_FIRST367,
    limites: { rizoKt: 17, extremoKt: 28 },
    fuentePolar: "estimada",
    fuenteDatos: REFERENCIA,
  },
  {
    id: "irc-clasico",
    nombre: "IRC Clásico (genérico)",
    clase: "IRC ~40 pies, casco clásico",
    descripcion:
      "Polar genérico tipo S&S/Swan/Ohlson de los 70-80. Reemplazar con datos del barco real para uso de regata.",
    polar: POLAR_IRC_CLASICO,
    categoria: "crucero-regata",
    especificaciones: E.ESPEC_IRC_CLASICO,
    limites: { rizoKt: 17, extremoKt: 28 },
    fuentePolar: "publicada",
    fuenteDatos: "Polar genérica de referencia para barcos IRC clásicos de ~40 pies.",
  },

  // --- Clásicos y grandes ---------------------------------------------------------
  {
    id: "swan65",
    nombre: "Swan 65",
    clase: "Queche clásico de 65 pies",
    descripcion:
      "Sparkman & Stephens, 1972. Ganador de la Whitbread 1973-74 (Sayula II). Modelo 3D del plano de formas.",
    polar: estimarPolar(E.ESPEC_SWAN65),
    categoria: "clasico-grande",
    especificaciones: E.ESPEC_SWAN65,
    limites: { rizoKt: 20, extremoKt: 35 },
    medios: {
      foto: require("../../../assets/barcos/swan65/foto.jpg"),
      modelo3d: require("../../../assets/barcos/swan65/modelo.glb"),
      origenModelo: "Bizual Studio · plano de formas (10-nov-2026)",
    },
    fuentePolar: "estimada",
    fuenteDatos:
      "Casco, calado y desplazamiento medidos en el modelo de Bizual Studio; velas estimadas para el queche. Polar estimada por NavIA ±10–20 %.",
  },
];

export const BARCO_DEFAULT_ID = "ilca7";
