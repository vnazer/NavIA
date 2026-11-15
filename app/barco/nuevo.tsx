// Agregar o editar un barco propio: medidas, velas, aparejo, límites, foto,
// modelo 3D (.glb) y polar (estimada por NavIA o pegada desde una planilla).

import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput, Switch, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { ChevronLeft, Camera, Box, ClipboardPaste, Sparkles } from "lucide-react-native";
import { useBarcoStore, buscarBarco } from "@/features/polar/store/useBarcoStore";
import { estimarPolar, relaciones } from "@/features/polar/lib/estimarPolar";
import { calcularOptimos } from "@/features/polar/lib/calculos";
import { CATEGORIAS } from "@/features/polar/data/barcos";
import type { Aparejo, Barco, CategoriaBarco, Especificaciones, Polar, Portante, TipoQuilla } from "@/features/polar/types";
import { importarPolar } from "@/features/barcos/lib/importarPolar";
import { NOMBRE_APAREJO, NOMBRE_PORTANTE, NOMBRE_QUILLA, leerDl, leerSaD, num } from "@/features/barcos/lib/formato";
import { SiluetaBarco } from "@/features/barcos/components/SiluetaBarco";

type Campos = {
  nombre: string;
  clase: string;
  categoria: CategoriaBarco;
  esloraM: string;
  esloraFlotacionM: string;
  mangaM: string;
  caladoM: string;
  desplazamientoKg: string;
  superficieVelicaM2: string;
  superficiePortanteM2: string;
  tripulantes: string;
  trapecios: string;
  rizoKt: string;
  extremoKt: string;
  aparejo: Aparejo;
  quilla: TipoQuilla;
  portante: Portante;
  planea: boolean;
  diseñador: string;
  año: string;
};

const VACIO: Campos = {
  nombre: "",
  clase: "",
  categoria: "crucero-regata",
  esloraM: "",
  esloraFlotacionM: "",
  mangaM: "",
  caladoM: "",
  desplazamientoKg: "",
  superficieVelicaM2: "",
  superficiePortanteM2: "",
  tripulantes: "4",
  trapecios: "0",
  rizoKt: "",
  extremoKt: "",
  aparejo: "sloop",
  quilla: "aleta",
  portante: "spi-simetrico",
  planea: false,
  diseñador: "",
  año: "",
};

const n = (s: string) => Number(s.replace(",", "."));

function Campo({
  etiqueta,
  valor,
  onCambio,
  unidad,
  ayuda,
  numerico = true,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (v: string) => void;
  unidad?: string;
  ayuda?: string;
  numerico?: boolean;
}) {
  return (
    <View className="flex-1" style={{ minWidth: 140 }}>
      <Text className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{etiqueta}</Text>
      <View className="flex-row items-center rounded-lg border border-slate-200 bg-slate-50 px-2 dark:border-slate-700 dark:bg-slate-900">
        <TextInput
          value={valor}
          onChangeText={onCambio}
          keyboardType={numerico ? "decimal-pad" : "default"}
          style={{ minWidth: 0, width: "100%" }}
          className="flex-1 py-2 text-sm text-slate-900 dark:text-white"
          placeholderTextColor="#94a3b8"
        />
        {unidad && <Text className="ml-1 text-xs text-slate-500">{unidad}</Text>}
      </View>
      {ayuda && <Text className="mt-0.5 text-[11px] text-slate-400">{ayuda}</Text>}
    </View>
  );
}

function Opciones<T extends string>({
  valor,
  opciones,
  onCambio,
}: {
  valor: T;
  opciones: Array<{ id: T; nombre: string }>;
  onCambio: (v: T) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {opciones.map((o) => (
        <Pressable
          key={o.id}
          onPress={() => onCambio(o.id)}
          className={`rounded-full px-3 py-1.5 ${valor === o.id ? "bg-mar-700" : "bg-slate-100 dark:bg-slate-700"}`}
        >
          <Text className={`text-xs font-semibold ${valor === o.id ? "text-white" : "text-slate-700 dark:text-slate-200"}`}>
            {o.nombre}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{titulo}</Text>
      {children}
    </View>
  );
}

function avisar(titulo: string, mensaje: string) {
  if (Platform.OS === "web") window.alert(`${titulo}\n\n${mensaje}`);
  else Alert.alert(titulo, mensaje);
}

/** Copia un archivo elegido a la carpeta de la app (los temporales se borran). */
async function guardarArchivo(uri: string, idBarco: string, nombre: string): Promise<string> {
  if (Platform.OS === "web" || !FileSystem.documentDirectory) return uri;
  const carpeta = `${FileSystem.documentDirectory}barcos/${idBarco}/`;
  await FileSystem.makeDirectoryAsync(carpeta, { intermediates: true });
  const destino = `${carpeta}${Date.now()}-${nombre}`;
  await FileSystem.copyAsync({ from: uri, to: destino });
  return destino;
}

export default function NuevoBarco() {
  const router = useRouter();
  const { id: idEditar } = useLocalSearchParams<{ id?: string }>();
  const guardarPropio = useBarcoStore((s) => s.guardarPropio);
  const seleccionar = useBarcoStore((s) => s.seleccionarBarco);
  const existente = idEditar ? buscarBarco(idEditar) : undefined;

  const [c, setC] = useState<Campos>(VACIO);
  const [foto, setFoto] = useState<string | undefined>();
  const [modelo, setModelo] = useState<string | undefined>();
  const [textoPolar, setTextoPolar] = useState("");
  const [polarPropia, setPolarPropia] = useState<Polar | undefined>();
  const [errorPolar, setErrorPolar] = useState("");
  const [id] = useState(() => idEditar ?? `propio-${Date.now().toString(36)}`);

  // Precarga al editar
  useEffect(() => {
    if (!existente?.especificaciones) return;
    const e = existente.especificaciones;
    setC({
      nombre: existente.nombre,
      clase: existente.clase,
      categoria: existente.categoria ?? "crucero-regata",
      esloraM: String(e.esloraM),
      esloraFlotacionM: e.esloraFlotacionM != null ? String(e.esloraFlotacionM) : "",
      mangaM: String(e.mangaM),
      caladoM: String(e.caladoM),
      desplazamientoKg: String(e.desplazamientoKg),
      superficieVelicaM2: String(e.superficieVelicaM2),
      superficiePortanteM2: String(e.superficiePortanteM2),
      tripulantes: String(e.tripulantes),
      trapecios: String(e.trapecios ?? 0),
      rizoKt: String(existente.limites?.rizoKt ?? ""),
      extremoKt: String(existente.limites?.extremoKt ?? ""),
      aparejo: e.aparejo,
      quilla: e.quilla,
      portante: e.portante,
      planea: e.planea,
      diseñador: e.diseñador ?? "",
      año: e.año ? String(e.año) : "",
    });
    setFoto(typeof existente.medios?.foto === "string" ? existente.medios.foto : undefined);
    setModelo(typeof existente.medios?.modelo3d === "string" ? existente.medios.modelo3d : undefined);
    if (existente.fuentePolar === "propia") setPolarPropia(existente.polar);
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <K extends keyof Campos>(k: K) => (v: Campos[K]) => setC((p) => ({ ...p, [k]: v }));

  // Ficha válida → especificaciones (y vista previa en vivo de la polar)
  const espec: Especificaciones | null = useMemo(() => {
    const req = [c.esloraM, c.mangaM, c.caladoM, c.desplazamientoKg, c.superficieVelicaM2].map(n);
    if (req.some((v) => !(v > 0))) return null;
    return {
      esloraM: n(c.esloraM),
      esloraFlotacionM: n(c.esloraFlotacionM) > 0 ? n(c.esloraFlotacionM) : undefined,
      mangaM: n(c.mangaM),
      caladoM: n(c.caladoM),
      desplazamientoKg: n(c.desplazamientoKg),
      superficieVelicaM2: n(c.superficieVelicaM2),
      superficiePortanteM2: n(c.superficiePortanteM2) > 0 ? n(c.superficiePortanteM2) : 0,
      portante: n(c.superficiePortanteM2) > 0 ? c.portante : "ninguno",
      aparejo: c.aparejo,
      quilla: c.quilla,
      tripulantes: Math.max(1, Math.round(n(c.tripulantes) || 1)),
      trapecios: Math.max(0, Math.round(n(c.trapecios) || 0)),
      planea: c.planea,
      diseñador: c.diseñador.trim() || undefined,
      año: n(c.año) > 1800 ? Math.round(n(c.año)) : undefined,
    };
  }, [c]);

  const polar = useMemo(() => polarPropia ?? (espec ? estimarPolar(espec) : null), [polarPropia, espec]);
  const vista = useMemo(() => {
    if (!espec || !polar) return null;
    const r = relaciones(espec);
    const o = calcularOptimos(polar, 12);
    return { r, o };
  }, [espec, polar]);

  const elegirFoto = async (camara: boolean) => {
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [4, 3] };
    if (camara) {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) return avisar("Sin permiso", "Autoriza la cámara en Ajustes para fotografiar el barco.");
    }
    const r = camara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (r.canceled || !r.assets[0]) return;
    setFoto(await guardarArchivo(r.assets[0].uri, id, "foto.jpg"));
  };

  const elegirModelo = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (!a.name.toLowerCase().endsWith(".glb")) {
      return avisar("Formato no soportado", "El modelo 3D debe ser un archivo .glb (por ejemplo, exportado desde Bizual Studio o Blender).");
    }
    if ((a.size ?? 0) > 40 * 1024 * 1024) {
      return avisar("Modelo muy pesado", "Usa un .glb de menos de 40 MB para que el visor funcione bien en el teléfono.");
    }
    setModelo(await guardarArchivo(a.uri, id, "modelo.glb"));
  };

  const leerPolar = () => {
    const r = importarPolar(textoPolar);
    if (r.error) {
      setErrorPolar(r.error);
      setPolarPropia(undefined);
    } else {
      setErrorPolar("");
      setPolarPropia(r.polar);
    }
  };

  const guardar = () => {
    if (!c.nombre.trim()) return avisar("Falta el nombre", "Ponle nombre a tu barco.");
    if (!espec || !polar) {
      return avisar("Faltan medidas", "Completa eslora, manga, calado, desplazamiento y vela en ceñida.");
    }
    const r = relaciones(espec);
    const dinghy = espec.quilla === "orza";
    const barco: Barco = {
      id,
      nombre: c.nombre.trim(),
      clase: c.clase.trim() || `${num(espec.esloraM, 1)} m · ${NOMBRE_APAREJO[espec.aparejo]}`,
      categoria: c.categoria,
      especificaciones: espec,
      limites: {
        rizoKt: n(c.rizoKt) > 0 ? n(c.rizoKt) : dinghy ? 15 : Math.round(14 + r.esloraFlotacionM * 0.4),
        extremoKt: n(c.extremoKt) > 0 ? n(c.extremoKt) : dinghy ? 24 : Math.round(24 + r.esloraFlotacionM * 0.6),
      },
      polar,
      fuentePolar: polarPropia ? "propia" : "estimada",
      fuenteDatos: polarPropia
        ? "Polar cargada por ti; ficha con tus medidas."
        : "Ficha con tus medidas; polar estimada por NavIA ±10–20 % (pega la polar real cuando la tengas).",
      medios: { foto, modelo3d: modelo, origenModelo: modelo ? "cargado por ti" : undefined },
      propio: true,
    };
    guardarPropio(barco);
    seleccionar(barco.id);
    router.replace(`/barco/${barco.id}` as never);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-900">
      <View className="flex-row items-center gap-3 bg-mar-700 p-4">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ChevronLeft size={24} color="white" />
        </Pressable>
        <Text className="flex-1 text-xl font-semibold text-white">{existente ? "Editar barco" : "Agregar mi barco"}</Text>
        <Pressable onPress={guardar} className="rounded-lg bg-white/20 px-3 py-1.5">
          <Text className="text-sm font-semibold text-white">Guardar</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4" keyboardShouldPersistTaps="handled">
        <Bloque titulo="Identidad">
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Nombre" valor={c.nombre} onCambio={set("nombre")} numerico={false} />
            <Campo etiqueta="Modelo / clase" valor={c.clase} onCambio={set("clase")} numerico={false} ayuda="p. ej. Soto 40, Bavaria 37" />
          </View>
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Diseñador" valor={c.diseñador} onCambio={set("diseñador")} numerico={false} />
            <Campo etiqueta="Año" valor={c.año} onCambio={set("año")} />
          </View>
          <Opciones valor={c.categoria} onCambio={set("categoria")} opciones={CATEGORIAS.map((x) => ({ id: x.id, nombre: x.nombre }))} />
        </Bloque>

        <Bloque titulo="Casco">
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Eslora total" unidad="m" valor={c.esloraM} onCambio={set("esloraM")} />
            <Campo etiqueta="Eslora de flotación" unidad="m" valor={c.esloraFlotacionM} onCambio={set("esloraFlotacionM")} ayuda="Si no la sabes, se usa 88 %" />
            <Campo etiqueta="Manga" unidad="m" valor={c.mangaM} onCambio={set("mangaM")} />
            <Campo etiqueta="Calado" unidad="m" valor={c.caladoM} onCambio={set("caladoM")} />
            <Campo etiqueta="Desplazamiento navegando" unidad="kg" valor={c.desplazamientoKg} onCambio={set("desplazamientoKg")} ayuda="Barco + tripulación + equipo" />
          </View>
          <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300">Quilla</Text>
          <Opciones valor={c.quilla} onCambio={set("quilla")} opciones={(Object.keys(NOMBRE_QUILLA) as TipoQuilla[]).map((k) => ({ id: k, nombre: NOMBRE_QUILLA[k] }))} />
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">Casco planeador</Text>
              <Text className="text-xs text-slate-500">Dinghies, skiffs y quillas livianas que planean con viento.</Text>
            </View>
            <Switch value={c.planea} onValueChange={set("planea")} trackColor={{ true: "#0e6ba8" }} />
          </View>
        </Bloque>

        <Bloque titulo="Velas y tripulación">
          <Text className="text-xs font-semibold text-slate-600 dark:text-slate-300">Aparejo</Text>
          <Opciones valor={c.aparejo} onCambio={set("aparejo")} opciones={(Object.keys(NOMBRE_APAREJO) as Aparejo[]).map((k) => ({ id: k, nombre: NOMBRE_APAREJO[k] }))} />
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Vela en ceñida" unidad="m²" valor={c.superficieVelicaM2} onCambio={set("superficieVelicaM2")} ayuda="Mayor + foque/génova" />
            <Campo etiqueta="Spi / gennaker" unidad="m²" valor={c.superficiePortanteM2} onCambio={set("superficiePortanteM2")} ayuda="0 si no lleva" />
          </View>
          <Opciones
            valor={c.portante}
            onCambio={set("portante")}
            opciones={(["spi-simetrico", "asimetrico"] as Portante[]).map((k) => ({ id: k, nombre: NOMBRE_PORTANTE[k] }))}
          />
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Tripulantes" valor={c.tripulantes} onCambio={set("tripulantes")} />
            <Campo etiqueta="En trapecio" valor={c.trapecios} onCambio={set("trapecios")} ayuda="Solo dinghies" />
          </View>
        </Bloque>

        <Bloque titulo="Límites de viento (opcional)">
          <View className="flex-row flex-wrap gap-3">
            <Campo etiqueta="Rizar / despotenciar desde" unidad="kt" valor={c.rizoKt} onCambio={set("rizoKt")} />
            <Campo etiqueta="Fuera de rango desde" unidad="kt" valor={c.extremoKt} onCambio={set("extremoKt")} />
          </View>
          <Text className="text-xs text-slate-500">
            Si los dejas vacíos, NavIA los calcula según el tamaño del barco. El copiloto avisa por voz al llegar a ellos.
          </Text>
        </Bloque>

        <Bloque titulo="Foto y modelo 3D">
          <View className="flex-row flex-wrap gap-2">
            {Platform.OS !== "web" && (
              <Pressable onPress={() => elegirFoto(true)} className="flex-row items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-700">
                <Camera size={16} color="#0a4d7a" />
                <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">Tomar foto</Text>
              </Pressable>
            )}
            <Pressable onPress={() => elegirFoto(false)} className="flex-row items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-700">
              <Camera size={16} color="#0a4d7a" />
              <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">{foto ? "Cambiar foto" : "Elegir foto"}</Text>
            </Pressable>
            <Pressable onPress={elegirModelo} className="flex-row items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-700">
              <Box size={16} color="#0a4d7a" />
              <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">{modelo ? "Cambiar modelo .glb" : "Cargar modelo 3D (.glb)"}</Text>
            </Pressable>
          </View>
          <Text className="text-xs text-slate-500">
            {foto ? "✓ Foto lista. " : ""}
            {modelo ? "✓ Modelo 3D listo. " : ""}
            El modelo puede venir de Bizual Studio (salidas/planos3d/modelo.glb), Blender o cualquier programa que exporte glTF binario.
          </Text>
        </Bloque>

        <Bloque titulo="Polar">
          <Text className="text-xs text-slate-600 dark:text-slate-300">
            Sin polar, NavIA la estima con un VPP simplificado a partir de tus medidas (±10–20 %). Si tienes la polar real
            (certificado ORC, velero o planilla), pégala: primera fila con los ángulos y una fila por viento.
          </Text>
          <TextInput
            value={textoPolar}
            onChangeText={setTextoPolar}
            multiline
            placeholder={"twa/tws\t40\t52\t60\t75\t90\t110\t135\t150\n6\t4.6\t5.2\t5.4\t5.6\t5.6\t5.3\t4.6\t3.9\n10\t6.1\t6.6\t6.8\t7.0\t7.1\t7.0\t6.4\t5.6"}
            placeholderTextColor="#94a3b8"
            className="min-h-[96px] rounded-lg border border-slate-200 bg-slate-50 p-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <View className="flex-row flex-wrap gap-2">
            <Pressable onPress={leerPolar} className="flex-row items-center gap-2 rounded-lg bg-mar-700 px-3 py-2">
              <ClipboardPaste size={16} color="white" />
              <Text className="text-sm font-semibold text-white">Usar esta polar</Text>
            </Pressable>
            {polarPropia && (
              <Pressable
                onPress={() => {
                  setPolarPropia(undefined);
                  setTextoPolar("");
                }}
                className="flex-row items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-700"
              >
                <Sparkles size={16} color="#0a4d7a" />
                <Text className="text-sm font-semibold text-slate-800 dark:text-slate-100">Volver a la estimada</Text>
              </Pressable>
            )}
          </View>
          {errorPolar ? <Text className="text-xs text-red-600">{errorPolar}</Text> : null}
          {polarPropia && (
            <Text className="text-xs text-green-700">
              ✓ Polar propia: {polarPropia.tws.length} vientos × {polarPropia.twa.length} ángulos.
            </Text>
          )}
        </Bloque>

        {espec && vista && (
          <Bloque titulo="Así lo ve NavIA">
            <View className="items-center">
              <SiluetaBarco e={espec} ancho={260} alto={170} />
            </View>
            <Text className="text-sm text-slate-700 dark:text-slate-200">
              Velocidad de casco {num(vista.r.velocidadCascoKt)} kt · SA/D {num(vista.r.saD)} ({leerSaD(vista.r.saD)}) · D/L{" "}
              {Math.round(vista.r.dL)} ({leerDl(vista.r.dL)}).
            </Text>
            <Text className="text-sm text-slate-700 dark:text-slate-200">
              Con 12 kt: ceñida a {Math.round(vista.o.twaOptimoCenida)}° a {num(vista.o.bspCenida)} kt, popa a{" "}
              {Math.round(vista.o.twaOptimoEmpopada)}° a {num(vista.o.bspEmpopada)} kt
              {polarPropia ? " (tu polar)." : " (estimado)."}
            </Text>
          </Bloque>
        )}

        <Pressable onPress={guardar} className="items-center rounded-xl bg-mar-700 p-4">
          <Text className="text-base font-semibold text-white">Guardar y navegar con este barco</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
