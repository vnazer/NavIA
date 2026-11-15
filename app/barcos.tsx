// Catálogo de barcos: categorías, búsqueda, barcos propios y selección del
// barco con que se navega (cambia polar, copiloto y roladas).

import { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Plus, Search, Box, Check } from "lucide-react-native";
import { MenuRapido } from "@/components/MenuRapido";
import { BARCOS, CATEGORIAS } from "@/features/polar/data/barcos";
import { useBarcoStore } from "@/features/polar/store/useBarcoStore";
import type { Barco, CategoriaBarco } from "@/features/polar/types";
import { ImagenBarco } from "@/features/barcos/components/ImagenBarco";
import { kg, num } from "@/features/barcos/lib/formato";

type Filtro = "todos" | CategoriaBarco | "propios";

function Chip({ texto, activo, onPress }: { texto: string; activo: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full px-3 py-1.5 ${activo ? "bg-mar-700" : "bg-white dark:bg-slate-800"}`}
    >
      <Text className={`text-xs font-semibold ${activo ? "text-white" : "text-slate-700 dark:text-slate-200"}`}>
        {texto}
      </Text>
    </Pressable>
  );
}

function Insignia({ texto, color }: { texto: string; color: string }) {
  return (
    <View style={{ backgroundColor: color + "22", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ color, fontSize: 10, fontWeight: "700" }}>{texto}</Text>
    </View>
  );
}

function TarjetaBarco({ barco, actual, onAbrir, onUsar }: { barco: Barco; actual: boolean; onAbrir: () => void; onUsar: () => void }) {
  const e = barco.especificaciones;
  return (
    <Pressable
      onPress={onAbrir}
      className={`flex-row gap-3 rounded-2xl bg-white p-3 shadow-sm dark:bg-slate-800 ${actual ? "border-2 border-mar-500" : ""}`}
    >
      <ImagenBarco barco={barco} ancho={96} alto={72} />
      <View className="flex-1">
        <Text className="text-base font-semibold text-slate-900 dark:text-white">{barco.nombre}</Text>
        <Text className="text-xs text-slate-500 dark:text-slate-400">{barco.clase}</Text>
        {e && (
          <Text className="mt-1 text-xs text-slate-700 dark:text-slate-300">
            {num(e.esloraM, 2)} m · {kg(e.desplazamientoKg)} · {num(e.superficieVelicaM2, e.superficieVelicaM2 < 20 ? 1 : 0)} m²
          </Text>
        )}
        <View className="mt-1.5 flex-row flex-wrap gap-1">
          {barco.fuentePolar === "publicada" && <Insignia texto="Polar publicada" color="#15803d" />}
          {barco.fuentePolar === "estimada" && <Insignia texto="Polar estimada" color="#b45309" />}
          {barco.fuentePolar === "propia" && <Insignia texto="Polar propia" color="#15803d" />}
          {barco.medios?.modelo3d != null && <Insignia texto="3D" color="#0a4d7a" />}
          {barco.propio && <Insignia texto="Mío" color="#7c3aed" />}
        </View>
      </View>
      <Pressable
        onPress={onUsar}
        hitSlop={8}
        className={`self-center rounded-lg px-3 py-2 ${actual ? "bg-mar-50 dark:bg-mar-900" : "bg-mar-700"}`}
      >
        {actual ? (
          <Check size={16} color="#0a4d7a" />
        ) : (
          <Text className="text-xs font-semibold text-white">Usar</Text>
        )}
      </Pressable>
    </Pressable>
  );
}

export default function PantallaBarcos() {
  const router = useRouter();
  const barcoId = useBarcoStore((s) => s.barcoId);
  const propios = useBarcoStore((s) => s.propios);
  const seleccionar = useBarcoStore((s) => s.seleccionarBarco);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busqueda, setBusqueda] = useState("");

  const lista = useMemo(() => {
    const todos = [...BARCOS, ...propios];
    const q = busqueda.trim().toLowerCase();
    return todos.filter((b) => {
      if (filtro === "propios" && !b.propio) return false;
      if (filtro !== "todos" && filtro !== "propios" && b.categoria !== filtro) return false;
      if (!q) return true;
      return `${b.nombre} ${b.clase} ${b.especificaciones?.diseñador ?? ""}`.toLowerCase().includes(q);
    });
  }, [propios, filtro, busqueda]);

  const grupos = useMemo(() => {
    const salida: Array<{ titulo: string; detalle?: string; barcos: Barco[] }> = [];
    const mios = lista.filter((b) => b.propio);
    if (mios.length) salida.push({ titulo: "Mis barcos", barcos: mios });
    for (const c of CATEGORIAS) {
      const barcos = lista.filter((b) => !b.propio && b.categoria === c.id);
      if (barcos.length) salida.push({ titulo: c.nombre, detalle: c.detalle, barcos });
    }
    return salida;
  }, [lista]);

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-900">
      <View className="flex-row items-center gap-3 bg-mar-700 p-4">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ChevronLeft size={24} color="white" />
        </Pressable>
        <Text className="flex-1 text-xl font-semibold text-white">Barcos</Text>
        <MenuRapido />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-3" keyboardShouldPersistTaps="handled">
        <Text className="text-sm text-slate-600 dark:text-slate-300">
          Elige el barco con que navegas: NavIA ajusta la polar, los ángulos óptimos, los avisos de rizo y
          los consejos del copiloto a ese barco y a las condiciones del día.
        </Text>

        <View className="flex-row items-center gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-800">
          <Search size={16} color="#64748b" />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar barco, clase o diseñador"
            placeholderTextColor="#94a3b8"
            className="flex-1 text-sm text-slate-900 dark:text-white"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          <Chip texto="Todos" activo={filtro === "todos"} onPress={() => setFiltro("todos")} />
          {CATEGORIAS.map((c) => (
            <Chip key={c.id} texto={c.nombre} activo={filtro === c.id} onPress={() => setFiltro(c.id)} />
          ))}
          <Chip texto={`Mis barcos (${propios.length})`} activo={filtro === "propios"} onPress={() => setFiltro("propios")} />
        </ScrollView>

        <Pressable
          onPress={() => router.push("/barco/nuevo" as never)}
          className="flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-mar-500 p-3"
        >
          <Plus size={16} color="#0a4d7a" />
          <Text className="text-sm font-semibold text-mar-700 dark:text-mar-100">
            Agregar mi barco (medidas, foto, modelo 3D o polar)
          </Text>
        </Pressable>

        {grupos.map((g) => (
          <View key={g.titulo} className="gap-2">
            <View className="mt-2 flex-row items-baseline justify-between">
              <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {g.titulo}
              </Text>
              {g.detalle && <Text className="text-xs text-slate-400">{g.detalle}</Text>}
            </View>
            {g.barcos.map((b) => (
              <TarjetaBarco
                key={b.id}
                barco={b}
                actual={b.id === barcoId}
                onAbrir={() => router.push(`/barco/${b.id}` as never)}
                onUsar={() => seleccionar(b.id)}
              />
            ))}
          </View>
        ))}

        {grupos.length === 0 && (
          <View className="items-center gap-2 p-6">
            <Box size={28} color="#94a3b8" />
            <Text className="text-sm text-slate-500">No hay barcos con ese filtro.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
