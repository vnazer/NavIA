// Fichas técnicas de referencia por clase.
//
// Valores aproximados de reglas de clase y fichas de astillero; el
// desplazamiento incluye la tripulación típica (lo que de verdad mueve el
// viento). Para un barco concreto, edita la ficha o carga tu propio barco.

import type { Especificaciones } from "../types";

// --- Monotipos de orza --------------------------------------------------------

export const ESPEC_ILCA7: Especificaciones = {
  esloraM: 4.23, esloraFlotacionM: 3.81, mangaM: 1.37, caladoM: 0.79,
  desplazamientoKg: 59 + 81, superficieVelicaM2: 7.06, superficiePortanteM2: 0,
  portante: "ninguno", aparejo: "cat", quilla: "orza", tripulantes: 1, planea: true,
  diseñador: "Bruce Kirby", año: 1970,
};

export const ESPEC_ILCA6: Especificaciones = {
  ...ESPEC_ILCA7, desplazamientoKg: 59 + 70, superficieVelicaM2: 5.76,
};

export const ESPEC_ILCA4: Especificaciones = {
  ...ESPEC_ILCA7, desplazamientoKg: 59 + 55, superficieVelicaM2: 4.7,
};

export const ESPEC_OPTIMIST: Especificaciones = {
  esloraM: 2.31, esloraFlotacionM: 1.95, mangaM: 1.13, caladoM: 0.84,
  desplazamientoKg: 35 + 42, superficieVelicaM2: 3.3, superficiePortanteM2: 0,
  portante: "ninguno", aparejo: "cat", quilla: "orza", tripulantes: 1, planea: false,
  diseñador: "Clark Mills", año: 1947,
};

export const ESPEC_420: Especificaciones = {
  esloraM: 4.2, esloraFlotacionM: 3.95, mangaM: 1.63, caladoM: 0.97,
  desplazamientoKg: 80 + 120, superficieVelicaM2: 10.25, superficiePortanteM2: 9,
  portante: "spi-simetrico", aparejo: "sloop", quilla: "orza", tripulantes: 2, trapecios: 1, planea: true,
  diseñador: "Christian Maury", año: 1959,
};

export const ESPEC_470: Especificaciones = {
  esloraM: 4.7, esloraFlotacionM: 4.4, mangaM: 1.68, caladoM: 1.05,
  desplazamientoKg: 120 + 130, superficieVelicaM2: 12.7, superficiePortanteM2: 13,
  portante: "spi-simetrico", aparejo: "fraccionado", quilla: "orza", tripulantes: 2, trapecios: 1, planea: true,
  diseñador: "André Cornu", año: 1963,
};

export const ESPEC_SNIPE: Especificaciones = {
  esloraM: 4.72, esloraFlotacionM: 4.0, mangaM: 1.52, caladoM: 1.0,
  desplazamientoKg: 172 + 150, superficieVelicaM2: 11.9, superficiePortanteM2: 0,
  portante: "ninguno", aparejo: "sloop", quilla: "orza", tripulantes: 2, planea: false,
  diseñador: "William Crosby", año: 1931,
};

export const ESPEC_FINN: Especificaciones = {
  esloraM: 4.5, esloraFlotacionM: 4.0, mangaM: 1.51, caladoM: 0.85,
  desplazamientoKg: 120 + 95, superficieVelicaM2: 10.6, superficiePortanteM2: 0,
  portante: "ninguno", aparejo: "cat", quilla: "orza", tripulantes: 1, planea: true,
  diseñador: "Rickard Sarby", año: 1949,
};

export const ESPEC_49ER: Especificaciones = {
  // Manga de casco 1,93 m; con las alas llega a 2,90 m (la banda va en las alas).
  esloraM: 4.99, esloraFlotacionM: 4.3, mangaM: 2.9, caladoM: 1.37,
  desplazamientoKg: 125 + 150, superficieVelicaM2: 21.2, superficiePortanteM2: 38,
  portante: "asimetrico", aparejo: "fraccionado", quilla: "orza", tripulantes: 2, trapecios: 2, planea: true,
  diseñador: "Julian Bethwaite", año: 1995,
};

// --- Quillas deportivas -------------------------------------------------------

export const ESPEC_J70: Especificaciones = {
  esloraM: 6.93, esloraFlotacionM: 6.25, mangaM: 2.25, caladoM: 1.45,
  desplazamientoKg: 794 + 330, superficieVelicaM2: 31, superficiePortanteM2: 56,
  portante: "asimetrico", aparejo: "fraccionado", quilla: "bulbo", tripulantes: 4, planea: true,
  diseñador: "Rod Johnstone", año: 2012,
};

export const ESPEC_J24: Especificaciones = {
  esloraM: 7.32, esloraFlotacionM: 6.1, mangaM: 2.71, caladoM: 1.22,
  desplazamientoKg: 1406 + 400, superficieVelicaM2: 26, superficiePortanteM2: 37,
  portante: "spi-simetrico", aparejo: "sloop", quilla: "aleta", tripulantes: 5, planea: false,
  diseñador: "Rod Johnstone", año: 1977,
};

export const ESPEC_STAR: Especificaciones = {
  esloraM: 6.92, esloraFlotacionM: 4.72, mangaM: 1.73, caladoM: 1.02,
  desplazamientoKg: 671 + 200, superficieVelicaM2: 26.5, superficiePortanteM2: 0,
  portante: "ninguno", aparejo: "fraccionado", quilla: "bulbo", tripulantes: 2, planea: false,
  diseñador: "Francis Sweisguth", año: 1911,
};

// --- Crucero-regata -----------------------------------------------------------

export const ESPEC_J105: Especificaciones = {
  esloraM: 10.52, esloraFlotacionM: 8.99, mangaM: 3.35, caladoM: 1.98,
  desplazamientoKg: 3538 + 450, superficieVelicaM2: 53.8, superficiePortanteM2: 89,
  portante: "asimetrico", aparejo: "fraccionado", quilla: "bulbo", tripulantes: 5, planea: false,
  diseñador: "Rod Johnstone", año: 1991,
};

export const ESPEC_FIRST367: Especificaciones = {
  esloraM: 10.97, esloraFlotacionM: 9.4, mangaM: 3.62, caladoM: 2.12,
  desplazamientoKg: 5700 + 600, superficieVelicaM2: 72, superficiePortanteM2: 100,
  portante: "spi-simetrico", aparejo: "fraccionado", quilla: "bulbo", tripulantes: 8, planea: false,
  diseñador: "Bruce Farr", año: 2001,
};

export const ESPEC_IRC_CLASICO: Especificaciones = {
  esloraM: 12.0, esloraFlotacionM: 9.4, mangaM: 3.6, caladoM: 2.0,
  desplazamientoKg: 9000, superficieVelicaM2: 78, superficiePortanteM2: 130,
  portante: "spi-simetrico", aparejo: "sloop", quilla: "aleta", tripulantes: 7, planea: false,
  diseñador: "Tipo S&S / Swan / Ohlson", año: 1975,
};

// --- Clásicos grandes ---------------------------------------------------------

/**
 * Swan 65 (Sparkman & Stephens, 1972), queche. Casco, calado y desplazamiento
 * salen del modelo de Bizual Studio leído del plano de formas (10-nov-2026):
 * eslora 19,33 m, flotación 14,33 m, manga 4,92 m, calado 2,92 m y 25,3 t de
 * carena; se suma ~1 t de tripulación y equipo. Velas: estimadas para el queche.
 */
export const ESPEC_SWAN65: Especificaciones = {
  esloraM: 19.33, esloraFlotacionM: 14.33, mangaM: 4.92, caladoM: 2.92,
  desplazamientoKg: 25300 + 1000, superficieVelicaM2: 190, superficiePortanteM2: 300,
  portante: "spi-simetrico", aparejo: "queche", quilla: "aleta", tripulantes: 10, planea: false,
  diseñador: "Sparkman & Stephens", año: 1972,
};
