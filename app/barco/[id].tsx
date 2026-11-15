// Ficha de un barco: foto o modelo 3D, condiciones de hoy (objetivos y
// consejos para este barco), ficha técnica, variables que afectan la
// navegación y polar.

import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, Check, Pencil, Trash2, Wind, Waves, Gauge } from "lucide-react-native";
import { MenuRapido } from "@/components/MenuRapido";
import { useBarcoStore, buscarBarco } from "@/features/polar/store/useBarcoStore";
import { relaciones } from "@/features/polar/lib/estimarPolar";
import { objetivosDia, type EstadoPotencia } from "@/features/polar/lib/optimizacion";
import { VisualizadorPolar } from "@/features/polar/components/VisualizadorPolar";
import { usePronosticoViento } from "@/features/wind/hooks/usePronosticoViento";
import { useVientoActual } from "@/features/wind/lib/vientoActual";
import { Visor3D } from "@/features/barcos/visor3d/Visor3D";
import { ImagenBarco } from "@/features/barcos/components/ImagenBarco";
import {
  NOMBRE_APAREJO,
  NOMBRE_PORTANTE,
  NOMBRE_QUILLA,
  kg,
  leerDl,
  leerSaD,
  num,
} from "@/features/barcos/lib/formato";

const COLOR_POTENCIA: Record<EstadoPotencia, { fondo: string; texto: string; nombre: string }> = {
  liviano: { fondo: "#e0f2fe", texto: "#0369a1", nombre: "Poco viento" },
  potencia: { fondo: "#dcfce7", texto: "#15803d", nombre: "Potencia completa" },
  despotenciar: { fondo: "#fef9c3", texto: "#a16207", nombre: "Despotenciar" },
  rizo: { fondo: "#ffedd5", texto: "#c2410c", nombre: "Viento de rizo" },
  extremo: { fondo: "#fee2e2", texto: "#b91c1c", nombre: "Fuera de rango" },
};

function Fila({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string }) {
  return (
    <View className="flex-row items-start justify-between gap-3 border-b border-slate-100 py-2 dark:border-slate-700">
      <View className="flex-1">
        <Text className="text-sm text-slate-700 dark:text-slate-200">{nombre}</Text>
        {nota && <Text className="text-xs text-slate-500 dark:text-slate-400">{nota}</Text>}
      </View>
      <Text className="text-sm font-semibold text-slate-900 dark:text-white">{valor}</Text>
    </View>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <Text className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {titulo}
      </Text>
      {children}
    </View>
  );
}

export default function FichaBarco() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  useBarcoStore((s) => s.propios); // re-render al editar barcos propios
  const barcoId = useBarcoStore((s) => s.barcoId);
  const seleccionar = useBarcoStore((s) => s.seleccionarBarco);
  const eliminar = useBarcoStore((s) => s.eliminarPropio);
  const barco = buscarBarco(id);

  const { pronostico } = usePronosticoViento();
  const viento = useVientoActual(pronostico);
  const [anchoPolar, setAnchoPolar] = useState(0);

  const tws = viento?.velocidadNudos ?? 10;
  const olas = viento?.olaMt ?? null;
  const objetivos = useMemo(() => (barco ? objetivosDia(barco, tws, olas) : null), [barco, tws, olas]);
  const rel = barco?.especificaciones ? relaciones(barco.especificaciones) : null;

  if (!barco || !objetivos) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-900">
        <Text className="text-slate-600">No encontré ese barco.</Text>
        <Pressable onPress={() => router.back()} className="mt-3">
          <Text className="font-semibold text-mar-700">Volver</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const e = barco.especificaciones;
  const actual = barco.id === barcoId;
  const pot = COLOR_POTENCIA[objetivos.potencia];

  const borrar = () => {
    const hacer = () => {
      eliminar(barco.id);
      router.back();
    };
    if (Platform.OS === "web") {
      if (window.confirm(`¿Eliminar ${barco.nombre}?`)) hacer();
      return;
    }
    Alert.alert(`¿Eliminar ${barco.nombre}?`, "Se borra de tus barcos. Las sesiones guardadas no se borran.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: hacer },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-900">
      <View className="flex-row items-center gap-3 bg-mar-700 p-4">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ChevronLeft size={24} color="white" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-xl font-semibold text-white" numberOfLines={1}>
            {barco.nombre}
          </Text>
          <Text className="text-xs text-white/80" numberOfLines={1}>
            {barco.clase}
          </Text>
        </View>
        <MenuRapido />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4">
        {/* Modelo 3D, foto o silueta */}
        {barco.medios?.modelo3d != null ? (
          <View>
            <Visor3D modelo={barco.medios.modelo3d} alto={320} />
            {barco.medios.origenModelo && (
              <Text className="mt-1 text-center text-xs text-slate-500">
                Modelo 3D: {barco.medios.origenModelo} · arrastra para girar, pellizca para acercar
              </Text>
            )}
          </View>
        ) : (
          <View className="items-center rounded-2xl bg-white p-3 dark:bg-slate-800">
            <ImagenBarco barco={barco} ancho={300} alto={200} />
          </View>
        )}

        {barco.descripcion && (
          <Text className="text-sm text-slate-700 dark:text-slate-200">{barco.descripcion}</Text>
        )}

        <Pressable
          onPress={() => seleccionar(barco.id)}
          disabled={actual}
          className={`flex-row items-center justify-center gap-2 rounded-xl p-4 ${actual ? "bg-mar-50 dark:bg-mar-900" : "bg-mar-700"}`}
        >
          {actual && <Check size={18} color="#0a4d7a" />}
          <Text className={`text-base font-semibold ${actual ? "text-mar-700 dark:text-mar-100" : "text-white"}`}>
            {actual ? "Navegando con este barco" : "Navegar con este barco"}
          </Text>
        </Pressable>

        {barco.propio && (
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => router.push(`/barco/nuevo?id=${barco.id}` as never)}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-white p-3 dark:bg-slate-800"
            >
              <Pencil size={16} color="#0a4d7a" />
              <Text className="text-sm font-semibold text-mar-700 dark:text-mar-100">Editar</Text>
            </Pressable>
            <Pressable
              onPress={borrar}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-red-50 p-3 dark:bg-red-950/30"
            >
              <Trash2 size={16} color="#dc2626" />
              <Text className="text-sm font-semibold text-red-600">Eliminar</Text>
            </Pressable>
          </View>
        )}

        {/* Condiciones de hoy */}
        <Seccion titulo={`Hoy con ${Math.round(tws)} kt${olas ? ` y ola de ${num(olas)} m` : ""}`}>
          <View className="mt-1 flex-row items-center gap-2">
            <View style={{ backgroundColor: pot.fondo, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
              <Text style={{ color: pot.texto, fontWeight: "700", fontSize: 12 }}>{pot.nombre}</Text>
            </View>
            {objetivos.planeando && (
              <View style={{ backgroundColor: "#ede9fe", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                <Text style={{ color: "#6d28d9", fontWeight: "700", fontSize: 12 }}>Planea</Text>
              </View>
            )}
            {!viento && <Text className="text-xs text-slate-500">(sin pronóstico: 10 kt de ejemplo)</Text>}
          </View>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-mar-50 p-3 dark:bg-mar-900">
              <View className="flex-row items-center gap-1">
                <Wind size={12} color="#0a4d7a" />
                <Text className="text-xs font-semibold uppercase text-mar-700 dark:text-mar-100">Ceñida</Text>
              </View>
              <Text className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {Math.round(objetivos.optimos.twaOptimoCenida)}°
              </Text>
              <Text className="text-sm text-slate-700 dark:text-slate-200">
                objetivo {num(objetivos.objetivoCenidaKt)} kt
              </Text>
              <Text className="text-xs text-mar-700 dark:text-mar-100">VMG {num(objetivos.optimos.vmgCenida)} kt</Text>
            </View>
            <View className="flex-1 rounded-xl bg-slate-100 p-3 dark:bg-slate-700">
              <View className="flex-row items-center gap-1">
                <Gauge size={12} color="#334155" />
                <Text className="text-xs font-semibold uppercase text-slate-700 dark:text-slate-200">Popa</Text>
              </View>
              <Text className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {Math.round(objetivos.optimos.twaOptimoEmpopada)}°
              </Text>
              <Text className="text-sm text-slate-700 dark:text-slate-200">
                objetivo {num(objetivos.objetivoPopaKt)} kt
              </Text>
              <Text className="text-xs text-slate-600 dark:text-slate-300">VMG {num(objetivos.optimos.vmgEmpopada)} kt</Text>
            </View>
          </View>
          <View className="mt-3 gap-1.5">
            {objetivos.consejos.map((c) => (
              <Text key={c} className="text-sm text-slate-700 dark:text-slate-200">
                • {c}
              </Text>
            ))}
          </View>
        </Seccion>

        {/* Ficha técnica */}
        {e && (
          <Seccion titulo="Ficha técnica">
            <Fila nombre="Eslora total" valor={`${num(e.esloraM, 2)} m`} />
            <Fila nombre="Eslora de flotación" valor={`${num(rel?.esloraFlotacionM ?? e.esloraM * 0.88, 2)} m`} />
            <Fila nombre="Manga" valor={`${num(e.mangaM, 2)} m`} />
            <Fila nombre="Calado" valor={`${num(e.caladoM, 2)} m`} />
            <Fila nombre="Desplazamiento navegando" valor={kg(e.desplazamientoKg)} nota="incluye tripulación" />
            <Fila nombre="Vela en ceñida" valor={`${num(e.superficieVelicaM2, 1)} m²`} nota="mayor + foque" />
            <Fila
              nombre={NOMBRE_PORTANTE[e.portante]}
              valor={e.superficiePortanteM2 > 0 ? `${num(e.superficiePortanteM2, 0)} m²` : "—"}
            />
            <Fila nombre="Aparejo" valor={NOMBRE_APAREJO[e.aparejo]} />
            <Fila nombre="Quilla" valor={NOMBRE_QUILLA[e.quilla]} />
            <Fila
              nombre="Tripulación"
              valor={`${e.tripulantes}${e.trapecios ? ` (${e.trapecios} en trapecio)` : ""}`}
            />
            {(e.diseñador || e.año) && (
              <Fila nombre="Diseño" valor={[e.diseñador, e.año].filter(Boolean).join(", ")} />
            )}
          </Seccion>
        )}

        {/* Variables que afectan la navegación */}
        {e && rel && (
          <Seccion titulo="Variables que afectan cómo navega">
            <Fila
              nombre="Velocidad de casco"
              valor={`${num(rel.velocidadCascoKt)} kt`}
              nota={e.planea ? "Planea: la supera en los largos con viento" : "Casco de desplazamiento: difícil de superar"}
            />
            <Fila
              nombre="Vela / desplazamiento (SA/D)"
              valor={`${num(rel.saD)} · ${leerSaD(rel.saD)}`}
              nota="Potencia para su peso: rinde mejor con poco viento cuanto más alto"
            />
            <Fila
              nombre="Desplazamiento / eslora (D/L)"
              valor={`${Math.round(rel.dL)} · ${leerDl(rel.dL)}`}
              nota="Más bajo = acelera y planea; más alto = cómodo y estable en ola"
            />
            <Fila
              nombre="Manga / eslora"
              valor={`${Math.round(rel.mangaEslora)} %`}
              nota="Estabilidad de forma: más manga aguanta más vela"
            />
            <Fila
              nombre="Despotenciar / rizar desde"
              valor={`${barco.limites?.rizoKt ?? "—"} kt`}
            />
            <Fila nombre="Fuera de rango desde" valor={`${barco.limites?.extremoKt ?? "—"} kt`} />
          </Seccion>
        )}

        {/* Polar */}
        <View
          className="items-center rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800"
          onLayout={(ev) => setAnchoPolar(ev.nativeEvent.layout.width)}
        >
          <Text className="mb-2 self-start text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Polar ·{" "}
            {barco.fuentePolar === "estimada"
              ? "estimada por NavIA"
              : barco.fuentePolar === "propia"
                ? "cargada por ti"
                : "publicada"}
          </Text>
          {anchoPolar > 0 && (
            <VisualizadorPolar
              polar={barco.polar}
              twsActual={tws}
              size={Math.min(360, Math.max(200, anchoPolar - 32))}
            />
          )}
        </View>

        {barco.fuenteDatos && (
          <View className="flex-row gap-2 px-2">
            <Waves size={14} color="#94a3b8" />
            <Text className="flex-1 text-xs text-slate-500 dark:text-slate-400">{barco.fuenteDatos}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
