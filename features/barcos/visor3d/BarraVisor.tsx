// Botones sobre el visor 3D: vistas, velas, agua y giro automático.

import { useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";

export type ComandoVisor =
  | { tipo: "vista"; vista: "3/4" | "perfil" | "proa" | "planta" }
  | { tipo: "velas"; visible: boolean }
  | { tipo: "agua"; visible: boolean }
  | { tipo: "girar"; activo: boolean }
  | { tipo: "escora"; grados: number };

function Boton({ texto, activo, onPress }: { texto: string; activo?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 11,
        paddingVertical: 7,
        borderRadius: 8,
        backgroundColor: activo ? "#0a4d7a" : "rgba(255,255,255,0.88)",
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: activo ? "#ffffff" : "#0f172a" }}>{texto}</Text>
    </Pressable>
  );
}

export function BarraVisor({
  enviar,
  tieneVelas,
}: {
  enviar: (c: ComandoVisor) => void;
  tieneVelas: boolean;
}) {
  const [vista, setVista] = useState<"3/4" | "perfil" | "proa" | "planta">("3/4");
  const [velas, setVelas] = useState(true);
  const [agua, setAgua] = useState(true);
  const [girar, setGirar] = useState(false);

  const verVista = (v: typeof vista) => {
    setVista(v);
    enviar({ tipo: "vista", vista: v });
  };

  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 8 }}>
        <Boton texto="3/4" activo={vista === "3/4"} onPress={() => verVista("3/4")} />
        <Boton texto="Perfil" activo={vista === "perfil"} onPress={() => verVista("perfil")} />
        <Boton texto="Proa" activo={vista === "proa"} onPress={() => verVista("proa")} />
        <Boton texto="Planta" activo={vista === "planta"} onPress={() => verVista("planta")} />
        {tieneVelas && (
          <Boton
            texto="Velas"
            activo={velas}
            onPress={() => {
              enviar({ tipo: "velas", visible: !velas });
              setVelas(!velas);
            }}
          />
        )}
        <Boton
          texto="Agua"
          activo={agua}
          onPress={() => {
            enviar({ tipo: "agua", visible: !agua });
            setAgua(!agua);
          }}
        />
        <Boton
          texto="Girar"
          activo={girar}
          onPress={() => {
            enviar({ tipo: "girar", activo: !girar });
            setGirar(!girar);
          }}
        />
      </ScrollView>
    </View>
  );
}
