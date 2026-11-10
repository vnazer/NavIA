// Selector de barco: muestra el barco actual y abre el catálogo (/barcos),
// donde están todas las categorías, los barcos propios y sus fichas.

import { Pressable, Text } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useBarcoStore } from "../store/useBarcoStore";

export function SelectorBarco() {
  const router = useRouter();
  const barcoActual = useBarcoStore((s) => s.getBarcoActual());
  return (
    <Pressable
      onPress={() => router.push("/barcos" as never)}
      className="flex-row items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-700"
    >
      <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100" numberOfLines={1}>
        {barcoActual.nombre}
      </Text>
      <ChevronRight size={14} color="#334155" />
    </Pressable>
  );
}
