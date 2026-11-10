// Modo bolsa estanca: con el iPhone guardado, NavIA avisa por voz las roladas
// medidas en el agua (rumbo GPS en ceñida) y dice la velocidad cada minuto.
// Se monta una sola vez, en la pantalla de regata.

import { useEffect, useRef, useState } from "react";
import { DetectorRoladas, type EstadoRoladas } from "../lib/roladasEnAgua";
import type { PuntoTrack } from "../types";
import {
  anunciarRolada,
  anunciarVelocidad,
  useVozStore,
  vozOcupadaConPrioridad,
} from "@/lib/voz/servicio";

const INTERVALO_VELOCIDAD_MS = 60_000;

type Opciones = {
  activo: boolean;
  ultimoPunto: PuntoTrack | null;
  /** Dirección del viento del pronóstico: referencia inicial de las roladas. */
  twdPronostico: number | null;
  /** Ángulo óptimo de ceñida del barco elegido (de su polar). */
  anguloCenida?: number | null;
};

export function useModoBolsa({ activo, ultimoPunto, twdPronostico, anguloCenida }: Opciones): EstadoRoladas | null {
  const modoBolsa = useVozStore((s) => s.modoBolsa);
  const detector = useRef<DetectorRoladas | null>(null);
  const ultimaVelocidad = useRef(0);
  const [estado, setEstado] = useState<EstadoRoladas | null>(null);
  const encendido = activo && modoBolsa;

  // Cada sesión parte con un detector nuevo.
  useEffect(() => {
    if (!encendido) {
      detector.current = null;
      setEstado(null);
      return;
    }
    detector.current = new DetectorRoladas();
    ultimaVelocidad.current = Date.now();
  }, [encendido]);

  useEffect(() => {
    if (encendido && twdPronostico != null) detector.current?.referenciaInicial(twdPronostico);
  }, [encendido, twdPronostico]);

  useEffect(() => {
    if (encendido && anguloCenida != null) detector.current?.usarAnguloCenida(anguloCenida);
  }, [encendido, anguloCenida]);

  useEffect(() => {
    const d = detector.current;
    if (!encendido || !d || !ultimoPunto) return;
    const evento = d.actualizar(ultimoPunto.cogGrados, ultimoPunto.sogKts, ultimoPunto.ts);
    setEstado(d.actual);

    if (evento && evento.tipo !== "virada") {
      anunciarRolada(evento.tipo, evento.grados);
      return;
    }
    const ahora = Date.now();
    if (
      ahora - ultimaVelocidad.current >= INTERVALO_VELOCIDAD_MS &&
      ultimoPunto.sogKts >= 0.5 &&
      !vozOcupadaConPrioridad()
    ) {
      ultimaVelocidad.current = ahora;
      anunciarVelocidad(ultimoPunto.sogKts);
    }
  }, [encendido, ultimoPunto]);

  return estado;
}
