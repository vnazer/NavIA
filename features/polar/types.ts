// Tipos para el módulo de polares.
// Un polar es una matriz que mapea (TWS, TWA) → BSP (velocidad del barco).

/** Velocidad de viento real, en nudos. */
export type TWS = number;

/** Ángulo al viento real, en grados (0=viento por la proa, 180=por la popa). */
export type TWA = number;

/** Velocidad del barco, en nudos. */
export type BSP = number;

/**
 * Polar de un barco: matriz de TWS × TWA → BSP.
 * Los valores TWS y TWA están ordenados de menor a mayor.
 */
export type Polar = {
  /** Valores de TWS en los que está definida la tabla (eje vertical). */
  tws: number[];
  /** Valores de TWA en los que está definida la tabla (eje horizontal). */
  twa: number[];
  /** Matriz de BSP[i][j] correspondiente a tws[i] × twa[j]. */
  bsp: number[][];
};

/** Resultado de cálculo de óptimos para una intensidad de viento dada. */
export type OptimosPolar = {
  twsConsultado: number;
  /** Mejor TWA en zona upwind (ceñida) */
  twaOptimoCenida: number;
  bspCenida: number;
  vmgCenida: number;
  /** Mejor TWA en zona downwind (empopada) */
  twaOptimoEmpopada: number;
  bspEmpopada: number;
  vmgEmpopada: number;
};

/** Familias de barcos del catálogo (filtro y consejos del copiloto). */
export type CategoriaBarco =
  | "monotipo-dinghy"
  | "quilla-deportiva"
  | "crucero-regata"
  | "clasico-grande";

export type Aparejo = "cat" | "sloop" | "fraccionado" | "cutter" | "queche" | "yawl";
export type TipoQuilla = "orza" | "aleta" | "bulbo" | "larga" | "pivotante";
export type Portante = "ninguno" | "spi-simetrico" | "asimetrico";

/** Dimensiones y variables que cambian cómo navega el barco. */
export type Especificaciones = {
  esloraM: number;
  /** Eslora en flotación; si falta se estima como 88 % de la eslora. */
  esloraFlotacionM?: number;
  mangaM: number;
  caladoM: number;
  /** Desplazamiento en orden de navegar, con tripulación promedio (kg). */
  desplazamientoKg: number;
  /** Mayor + foque/génova (ceñida), m². */
  superficieVelicaM2: number;
  /** Spi o gennaker, m² (0 si no tiene). */
  superficiePortanteM2: number;
  portante: Portante;
  aparejo: Aparejo;
  quilla: TipoQuilla;
  tripulantes: number;
  /** Tripulantes en trapecio (dinghies): alargan mucho el brazo adrizante. */
  trapecios?: number;
  /** true si el casco planea (cambia mucho la velocidad con más de ~12 kt). */
  planea: boolean;
  diseñador?: string;
  año?: number;
};

/** Límites operativos que usa el copiloto para avisos de rizos y seguridad. */
export type Limites = {
  /** Viento al que conviene tomar el primer rizo / despotenciar fuerte. */
  rizoKt: number;
  /** Viento en que el barco ya está fuera de su rango cómodo. */
  extremoKt: number;
};

export type MediosBarco = {
  /** Foto o vista previa (require() local o uri de archivo). */
  foto?: number | string;
  /** Modelo 3D .glb (require() local o uri de archivo). */
  modelo3d?: number | string;
  /** De dónde viene el modelo, p. ej. "Bizual Studio". */
  origenModelo?: string;
};

/** De dónde sale la polar: publicada/medida o estimada por NavIA. */
export type FuentePolar = "publicada" | "estimada" | "propia";

/** Definición de un barco con su polar asociado. */
export type Barco = {
  id: string;
  nombre: string;
  clase: string;
  descripcion?: string;
  polar: Polar;
  categoria?: CategoriaBarco;
  especificaciones?: Especificaciones;
  limites?: Limites;
  medios?: MediosBarco;
  fuentePolar?: FuentePolar;
  /** Nota sobre la exactitud de los datos (de dónde salen). */
  fuenteDatos?: string;
  /** true para barcos creados por el usuario. */
  propio?: boolean;
};
