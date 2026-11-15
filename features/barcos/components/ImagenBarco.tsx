// Foto del barco si la tiene; si no, su silueta dibujada desde la ficha.

import { Image, View } from "react-native";
import { Sailboat } from "lucide-react-native";
import type { Barco } from "@/features/polar/types";
import { SiluetaBarco } from "./SiluetaBarco";

export function ImagenBarco({ barco, ancho, alto }: { barco: Barco; ancho: number; alto: number }) {
  const foto = barco.medios?.foto;
  if (foto != null) {
    return (
      <Image
        // En web require() devuelve un objeto; en iOS un número: solo un string es uri.
        source={typeof foto === "string" ? { uri: foto } : foto}
        style={{ width: ancho, height: alto, borderRadius: 12 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={{ width: ancho, height: alto, borderRadius: 12, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}
    >
      {barco.especificaciones ? (
        <SiluetaBarco e={barco.especificaciones} ancho={ancho} alto={alto} />
      ) : (
        <Sailboat size={Math.min(ancho, alto) * 0.5} color="#0a4d7a" />
      )}
    </View>
  );
}
