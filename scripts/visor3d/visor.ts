// Visor 3D de barcos (three.js) que corre dentro de un WebView / iframe.
// Se empaqueta con scripts/generar-visor3d.mjs en un único HTML sin
// dependencias externas: funciona sin internet (a bordo).
//
// Mensajes que recibe (postMessage o window.navia.*):
//   { tipo: "modelo", base64 } | { tipo: "modelo", url }
//   { tipo: "vista", vista: "3/4" | "perfil" | "proa" | "planta" }
//   { tipo: "velas", visible } | { tipo: "agua", visible } | { tipo: "girar", activo }
//   { tipo: "escora", grados }   escora el barco (p. ej. según el viento)
// Mensajes que envía a la app: { tipo: "listo" | "cargado" | "error", ... }

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type Vista = "3/4" | "perfil" | "proa" | "planta";
type Mensaje =
  | { tipo: "modelo"; base64?: string; url?: string }
  | { tipo: "vista"; vista: Vista }
  | { tipo: "velas"; visible: boolean }
  | { tipo: "agua"; visible: boolean }
  | { tipo: "girar"; activo: boolean }
  | { tipo: "escora"; grados: number };

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (m: string) => void };
    navia?: { recibir: (m: Mensaje) => void };
  }
}

function avisar(m: Record<string, unknown>) {
  const texto = JSON.stringify(m);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(texto);
  else if (window.parent !== window) window.parent.postMessage(texto, "*");
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
// Cielo: degradado en una esfera grande (sin texturas externas).
const cielo = new THREE.Mesh(
  new THREE.SphereGeometry(3000, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { arriba: { value: new THREE.Color(0x5d9fd6) }, horizonte: { value: new THREE.Color(0xdfeef7) } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader:
      "uniform vec3 arriba; uniform vec3 horizonte; varying vec3 p; void main(){ float t = pow(max(p.y,0.0), 0.55); gl_FragColor = vec4(mix(horizonte, arriba, t), 1.0); }",
  }),
);
scene.add(cielo);
// Reflejos del cielo en el casco y el agua (entorno precalculado del degradado).
{
  const escenaCielo = new THREE.Scene();
  escenaCielo.add(cielo.clone());
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(escenaCielo, 0.02).texture;
}
scene.fog = new THREE.Fog(0xdfeef7, 200, 1800);

scene.add(new THREE.HemisphereLight(0xe6f2ff, 0x3d5a6c, 1.3));
const sol = new THREE.DirectionalLight(0xfff4e0, 2.4);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
scene.add(sol, sol.target);

// Agua: plano con brillo animado por el shader (ondas suaves, sin texturas).
const aguaMat = new THREE.MeshPhysicalMaterial({
  color: 0x2f7fae,
  roughness: 0.08,
  metalness: 0.0,
  transparent: true,
  opacity: 0.9,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  envMapIntensity: 1.2,
});
const aguaGeo = new THREE.PlaneGeometry(4000, 4000, 160, 160);
const agua = new THREE.Mesh(aguaGeo, aguaMat);
agua.rotation.x = -Math.PI / 2;
agua.receiveShadow = true;
scene.add(agua);
const aguaBase = (aguaGeo.attributes.position.array as Float32Array).slice();

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 5000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;

let modelo: THREE.Object3D | null = null;
let pivote = new THREE.Group(); // escora alrededor de la crujía
scene.add(pivote);
let tam = new THREE.Vector3(10, 10, 10);
let centro = new THREE.Vector3();
let eslora = 10;
let altura = 10;
let girar = false;
let escoraObjetivo = 0;
let anim: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; ini: number } | null = null;

function base64ABuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function montar(obj: THREE.Object3D) {
  if (modelo) pivote.remove(modelo);
  modelo = obj;
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const caja = new THREE.Box3().setFromObject(obj);
  caja.getSize(tam);
  caja.getCenter(centro);
  // Eje largo horizontal = eslora (x o z según el modelo).
  eslora = Math.max(tam.x, tam.z);
  // Si el modelo cruza y = 0 se toma como flotación (convención de Bizual
  // Studio); si no, se apoya en el agua.
  const flotacion = caja.min.y < -0.05 && caja.max.y > 0.05 ? 0 : caja.min.y;
  obj.position.y -= flotacion;
  pivote.position.set(centro.x, 0, centro.z);
  obj.position.x -= centro.x;
  obj.position.z -= centro.z;
  pivote.add(obj);
  altura = caja.max.y - flotacion;
  centro.set(centro.x, altura * 0.42, centro.z);
  scene.fog = new THREE.Fog(0xdfeef7, Math.max(eslora, altura) * 3, Math.max(eslora, altura) * 14);

  const r = Math.max(tam.x, tam.y, tam.z);
  sol.position.set(centro.x + r * 0.9, r * 1.6, centro.z + r * 0.7);
  sol.target.position.copy(centro);
  const s = sol.shadow.camera as THREE.OrthographicCamera;
  s.left = -r;
  s.right = r;
  s.top = r;
  s.bottom = -r;
  s.near = 0.1;
  s.far = r * 6;
  s.updateProjectionMatrix();
  controls.minDistance = eslora * 0.4;
  controls.maxDistance = eslora * 8;
  vista("3/4", true);
}

function cargar(m: { base64?: string; url?: string }) {
  const loader = new GLTFLoader();
  const ok = (g: { scene: THREE.Object3D }) => {
    montar(g.scene);
    const nombres: string[] = [];
    g.scene.traverse((o) => o.name && nombres.push(o.name));
    avisar({ tipo: "cargado", velas: nombres.some((n) => /^vela/i.test(n)), eslora: Number(eslora.toFixed(2)) });
  };
  const error = (e: unknown) => avisar({ tipo: "error", mensaje: String((e as Error)?.message ?? e) });
  try {
    if (m.base64) loader.parse(base64ABuffer(m.base64), "", ok, error);
    else if (m.url) loader.load(m.url, ok, undefined, error);
  } catch (e) {
    error(e);
  }
}

function vista(v: Vista, inmediata = false) {
  // Distancia para que entren eslora y palo completos en la pantalla.
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const alto = Math.max(altura * 1.05, eslora / Math.max(camera.aspect, 0.3));
  const d = Math.max((alto / 2 / Math.tan(fov / 2)) * 1.4, eslora * 1.3);
  const largoEnX = tam.x >= tam.z;
  const ejeLargo = largoEnX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const ejeCorto = largoEnX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  let dir: THREE.Vector3;
  if (v === "perfil") dir = ejeCorto.clone().add(new THREE.Vector3(0, 0.08, 0));
  else if (v === "proa") dir = ejeLargo.clone().add(new THREE.Vector3(0, 0.15, 0));
  else if (v === "planta") dir = new THREE.Vector3(0, 1, 0).add(ejeCorto.clone().multiplyScalar(0.02));
  else dir = ejeLargo.clone().multiplyScalar(0.75).add(ejeCorto.clone().multiplyScalar(0.85)).add(new THREE.Vector3(0, 0.22, 0));
  const destino = centro.clone().add(dir.normalize().multiplyScalar(v === "planta" ? d * 1.4 : d));
  if (inmediata) {
    camera.position.copy(destino);
    controls.target.copy(centro);
    controls.update();
    return;
  }
  anim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: destino, t1: centro.clone(), ini: performance.now() };
}

function visibles(patron: RegExp, visible: boolean) {
  modelo?.traverse((o) => {
    if (patron.test(o.name)) o.visible = visible;
  });
}

function recibir(m: Mensaje) {
  switch (m.tipo) {
    case "modelo":
      cargar(m);
      break;
    case "vista":
      vista(m.vista);
      break;
    case "velas":
      visibles(/^vela/i, m.visible);
      break;
    case "agua":
      agua.visible = m.visible;
      break;
    case "girar":
      girar = m.activo;
      controls.autoRotate = m.activo;
      controls.autoRotateSpeed = 0.8;
      break;
    case "escora":
      escoraObjetivo = THREE.MathUtils.degToRad(Math.max(-35, Math.min(35, m.grados)));
      break;
  }
}

window.navia = { recibir };
window.addEventListener("message", (e) => {
  try {
    recibir(typeof e.data === "string" ? JSON.parse(e.data) : e.data);
  } catch {
    // mensaje ajeno
  }
});
// iOS WKWebView entrega los postMessage de la app en document.
document.addEventListener("message", ((e: MessageEvent) => {
  try {
    recibir(JSON.parse(e.data));
  } catch {
    // mensaje ajeno
  }
}) as EventListener);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const reloj = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = reloj.getElapsedTime();
  // Ondas suaves del agua (escala según la eslora del barco).
  const pos = aguaGeo.attributes.position.array as Float32Array;
  const k = Math.max(eslora, 4);
  for (let i = 0; i < pos.length; i += 3) {
    const x = aguaBase[i];
    const y = aguaBase[i + 1];
    pos[i + 2] = 0.012 * k * (Math.sin(x / (k * 0.9) + t * 0.9) + 0.6 * Math.sin(y / (k * 0.55) - t * 1.3));
  }
  aguaGeo.attributes.position.needsUpdate = true;
  aguaGeo.computeVertexNormals();

  // Balanceo leve + escora pedida.
  const balanceo = 0.015 * Math.sin(t * 0.8);
  const ejeLargoX = tam.x >= tam.z;
  const actual = ejeLargoX ? pivote.rotation.x : pivote.rotation.z;
  const nuevo = actual + (escoraObjetivo + balanceo - actual) * 0.05;
  if (ejeLargoX) pivote.rotation.x = nuevo;
  else pivote.rotation.z = nuevo;
  pivote.position.y = 0.006 * k * Math.sin(t * 1.1);

  if (anim) {
    const u = Math.min(1, (performance.now() - anim.ini) / 900);
    const s = u * u * (3 - 2 * u);
    camera.position.lerpVectors(anim.p0, anim.p1, s);
    controls.target.lerpVectors(anim.t0, anim.t1, s);
    if (u >= 1) anim = null;
  }
  if (girar && !anim) controls.update();
  controls.update();
  renderer.render(scene, camera);
});

avisar({ tipo: "listo" });
