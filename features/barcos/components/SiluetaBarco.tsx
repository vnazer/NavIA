// Silueta de perfil del barco dibujada a partir de su ficha (para barcos sin
// foto): casco, quilla u orza, palo(s) y velas a escala aproximada.

import Svg, { Path, Line, Rect } from "react-native-svg";
import type { Especificaciones } from "@/features/polar/types";

type Props = {
  e: Especificaciones;
  ancho?: number;
  alto?: number;
  color?: string;
  colorVela?: string;
};

export function SiluetaBarco({ e, ancho = 120, alto = 90, color = "#0a4d7a", colorVela = "#cbd5e1" }: Props) {
  const eslora = e.esloraM;
  // Altura de palo ≈ √(2,2 · área) (triángulo de proporción ~3:1).
  const palo = Math.sqrt(e.superficieVelicaM2 * 2.2) * (e.aparejo === "queche" || e.aparejo === "yawl" ? 0.85 : 1);
  const calado = e.caladoM;
  const total = palo + calado + eslora * 0.12;
  const escala = Math.min((ancho * 0.86) / eslora, (alto * 0.94) / total);
  const L = eslora * escala;
  const x0 = (ancho - L) / 2;
  const flot = alto * 0.94 - (calado + eslora * 0.02) * escala;
  const franco = Math.max(eslora * 0.07, 0.25) * escala;
  const prof = Math.max(eslora * 0.035, 0.15) * escala;

  // Casco: proa lanzada a la derecha, espejo a la izquierda.
  const casco = `M ${x0} ${flot - franco} L ${x0 + L} ${flot - franco * 1.15} Q ${x0 + L * 0.93} ${flot + prof * 0.6} ${x0 + L * 0.82} ${flot + prof} L ${x0 + L * 0.12} ${flot + prof * 0.8} Q ${x0 + L * 0.03} ${flot + prof * 0.4} ${x0} ${flot - franco} Z`;

  const xPalo = x0 + L * (e.aparejo === "cat" ? 0.78 : 0.6);
  const tope = flot - franco - palo * escala;
  const baseVela = flot - franco - Math.max(0.6, palo * 0.08) * escala;
  const botavara = L * (e.aparejo === "cat" ? 0.62 : 0.38);

  // Quilla / orza
  const xQ = x0 + L * 0.5;
  const cuerda = Math.max(L * (e.quilla === "orza" ? 0.07 : e.quilla === "larga" ? 0.45 : 0.14), 2);
  const fondo = flot + calado * escala;
  const quilla =
    e.quilla === "larga"
      ? `M ${xQ - cuerda / 2} ${flot + prof * 0.7} L ${xQ + cuerda / 2} ${flot + prof * 0.8} L ${xQ + cuerda * 0.3} ${fondo} L ${xQ - cuerda * 0.45} ${fondo} Z`
      : `M ${xQ - cuerda / 2} ${flot + prof * 0.8} L ${xQ + cuerda / 2} ${flot + prof * 0.85} L ${xQ + cuerda * 0.15} ${fondo} L ${xQ - cuerda * 0.55} ${fondo} Z`;
  const bulbo = e.quilla === "bulbo";

  const velaMayor = `M ${xPalo - 1} ${tope + 2} L ${xPalo - 1} ${baseVela} L ${xPalo - botavara} ${baseVela} Z`;
  const foque =
    e.aparejo === "cat"
      ? null
      : `M ${xPalo + 1} ${e.aparejo === "fraccionado" ? tope + (baseVela - tope) * 0.15 : tope + 2} L ${x0 + L * 0.97} ${flot - franco * 1.2} L ${xPalo + 1} ${baseVela + franco * 0.3} Z`;
  const mesana =
    e.aparejo === "queche" || e.aparejo === "yawl"
      ? (() => {
          const xm = x0 + L * (e.aparejo === "queche" ? 0.24 : 0.1);
          const tm = flot - franco - palo * 0.6 * escala;
          return { xm, tm, vela: `M ${xm - 1} ${tm + 2} L ${xm - 1} ${baseVela} L ${xm - L * 0.18} ${baseVela} Z` };
        })()
      : null;

  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`}>
      <Rect x={0} y={flot} width={ancho} height={alto - flot} fill="#dbeafe" opacity={0.6} />
      <Path d={velaMayor} fill={colorVela} />
      {foque && <Path d={foque} fill={colorVela} opacity={0.85} />}
      {mesana && <Path d={mesana.vela} fill={colorVela} />}
      <Line x1={xPalo} y1={tope} x2={xPalo} y2={flot - franco} stroke={color} strokeWidth={1.4} />
      {mesana && <Line x1={mesana.xm} y1={mesana.tm} x2={mesana.xm} y2={flot - franco} stroke={color} strokeWidth={1.2} />}
      <Path d={quilla} fill={color} />
      {bulbo && (
        <Rect x={xQ - cuerda * 0.9} y={fondo - Math.max(2, cuerda * 0.25)} width={cuerda * 1.6} height={Math.max(3, cuerda * 0.35)} rx={2} fill={color} />
      )}
      <Path d={casco} fill={color} />
    </Svg>
  );
}
