// Store del barco seleccionado y de los barcos propios del usuario,
// persistente en AsyncStorage.

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BARCOS, BARCO_DEFAULT_ID } from "../data/barcos";
import type { Barco } from "../types";

type BarcoStore = {
  barcoId: string;
  /** Barcos creados por el usuario (con su polar ya calculada o cargada). */
  propios: Barco[];
  seleccionarBarco: (id: string) => void;
  guardarPropio: (barco: Barco) => void;
  eliminarPropio: (id: string) => void;
  getBarcoActual: () => Barco;
};

export const useBarcoStore = create<BarcoStore>()(
  persist(
    (set, get) => ({
      barcoId: BARCO_DEFAULT_ID,
      propios: [],
      seleccionarBarco: (id) => set({ barcoId: id }),
      guardarPropio: (barco) =>
        set((s) => ({
          propios: [...s.propios.filter((b) => b.id !== barco.id), { ...barco, propio: true }],
        })),
      eliminarPropio: (id) =>
        set((s) => ({
          propios: s.propios.filter((b) => b.id !== id),
          barcoId: s.barcoId === id ? BARCO_DEFAULT_ID : s.barcoId,
        })),
      getBarcoActual: () => buscarBarco(get().barcoId) ?? BARCOS[0],
    }),
    {
      name: "navia-barco",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ barcoId: s.barcoId, propios: s.propios }),
    },
  ),
);

/** Catálogo + barcos propios. */
export function todosLosBarcos(): Barco[] {
  return [...BARCOS, ...useBarcoStore.getState().propios];
}

/** Busca un barco del catálogo o propio por id (p. ej. el de una sesión guardada). */
export function buscarBarco(id: string | null | undefined): Barco | undefined {
  if (!id) return undefined;
  return BARCOS.find((b) => b.id === id) ?? useBarcoStore.getState().propios.find((b) => b.id === id);
}
