// Visor 3D del barco en la versión web: el mismo HTML en un iframe.

import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { Asset } from "expo-asset";
import { VISOR_HTML } from "./visorHtml.generated";
import { BarraVisor, type ComandoVisor } from "./BarraVisor";

type Props = {
  modelo: number | string;
  alto?: number;
};

export function Visor3D({ modelo, alto = 320 }: Props) {
  const marco = useRef<HTMLIFrameElement | null>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  const [tieneVelas, setTieneVelas] = useState(false);

  const enviar = useCallback((m: ComandoVisor | Record<string, unknown>) => {
    marco.current?.contentWindow?.postMessage(JSON.stringify(m), "*");
  }, []);

  useEffect(() => {
    const alMensaje = (e: MessageEvent) => {
      if (e.source !== marco.current?.contentWindow) return;
      let m: { tipo?: string; velas?: boolean };
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.tipo === "listo") {
        const url = typeof modelo === "string" ? modelo : Asset.fromModule(modelo).uri;
        enviar({ tipo: "modelo", url });
      } else if (m.tipo === "cargado") {
        setEstado("listo");
        setTieneVelas(!!m.velas);
      } else if (m.tipo === "error") {
        setEstado("error");
      }
    };
    window.addEventListener("message", alMensaje);
    return () => window.removeEventListener("message", alMensaje);
  }, [modelo, enviar]);

  return (
    <View style={{ height: alto, borderRadius: 16, overflow: "hidden", backgroundColor: "#dfeef7" }}>
      <iframe
        ref={marco}
        srcDoc={VISOR_HTML}
        title="Modelo 3D del barco"
        style={{ border: "none", width: "100%", height: "100%" }}
      />
      {estado === "cargando" && (
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#0a4d7a" />
          <Text style={{ marginTop: 8, fontSize: 12, color: "#334155" }}>Cargando modelo 3D…</Text>
        </View>
      )}
      {estado === "error" && (
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 13, color: "#b91c1c" }}>No se pudo abrir el modelo 3D.</Text>
        </View>
      )}
      {estado === "listo" && <BarraVisor enviar={enviar} tieneVelas={tieneVelas} />}
    </View>
  );
}
