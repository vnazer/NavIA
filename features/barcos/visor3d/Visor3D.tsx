// Visor 3D del barco (iOS/Android): three.js dentro de un WebView, sin
// internet. El .glb se lee del paquete de la app (require) o de un archivo
// cargado por el usuario y se pasa en base64.

import { useCallback, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system";
import { VISOR_HTML } from "./visorHtml.generated";
import { BarraVisor, type ComandoVisor } from "./BarraVisor";

type Props = {
  /** require("…/modelo.glb") o uri de archivo local. */
  modelo: number | string;
  alto?: number;
};

async function leerBase64(modelo: number | string): Promise<string> {
  let uri: string;
  if (typeof modelo !== "string") {
    const asset = Asset.fromModule(modelo);
    await asset.downloadAsync();
    uri = asset.localUri ?? asset.uri;
  } else {
    uri = modelo;
  }
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

export function Visor3D({ modelo, alto = 320 }: Props) {
  const web = useRef<WebView>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  const [error, setError] = useState("");
  const [tieneVelas, setTieneVelas] = useState(false);

  const enviar = useCallback((m: ComandoVisor | Record<string, unknown>) => {
    web.current?.injectJavaScript(`window.navia && window.navia.recibir(${JSON.stringify(m)}); true;`);
  }, []);

  const alMensaje = useCallback(
    async (e: WebViewMessageEvent) => {
      let m: { tipo?: string; velas?: boolean; mensaje?: string };
      try {
        m = JSON.parse(e.nativeEvent.data);
      } catch {
        return;
      }
      if (m.tipo === "listo") {
        try {
          const base64 = await leerBase64(modelo);
          enviar({ tipo: "modelo", base64 });
        } catch (err) {
          setEstado("error");
          setError(String((err as Error)?.message ?? err));
        }
      } else if (m.tipo === "cargado") {
        setEstado("listo");
        setTieneVelas(!!m.velas);
      } else if (m.tipo === "error") {
        setEstado("error");
        setError(m.mensaje ?? "");
      }
    },
    [modelo, enviar],
  );

  return (
    <View style={{ height: alto, borderRadius: 16, overflow: "hidden", backgroundColor: "#dfeef7" }}>
      <WebView
        ref={web}
        source={{ html: VISOR_HTML }}
        originWhitelist={["*"]}
        onMessage={alMensaje}
        javaScriptEnabled
        scrollEnabled={false}
        bounces={false}
        style={{ backgroundColor: "transparent" }}
      />
      {estado === "cargando" && (
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#0a4d7a" />
          <Text style={{ marginTop: 8, fontSize: 12, color: "#334155" }}>Cargando modelo 3D…</Text>
        </View>
      )}
      {estado === "error" && (
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", padding: 16 }}>
          <Text style={{ fontSize: 13, color: "#b91c1c", textAlign: "center" }}>
            No se pudo abrir el modelo 3D. {error}
          </Text>
          <Pressable onPress={() => web.current?.reload()} style={{ marginTop: 8 }}>
            <Text style={{ color: "#0a4d7a", fontWeight: "600" }}>Reintentar</Text>
          </Pressable>
        </View>
      )}
      {estado === "listo" && <BarraVisor enviar={enviar} tieneVelas={tieneVelas} />}
    </View>
  );
}
