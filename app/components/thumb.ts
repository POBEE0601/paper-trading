import * as THREE from "three";
import { createPerson } from "./person";
import { DEFAULT_WEAR, lookOf, type Slot, type Wear } from "../../lib/looks";

// 상점 상품 사진: 보이지 않는 3D 화면 하나로 상품마다 한 장씩 찍어서 이미지로 저장해 둔다.
const SIZE = 224;
const cache = new Map<string, string>();
let ctx: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;
let failed = false;

// 칸마다 비추는 부분이 다르다: 머리·소품은 얼굴, 상의는 상체, 하의는 다리
const FRAME: Record<Slot, { y: number; dist: number }> = {
  hair: { y: 1.5, dist: 1.5 },
  acc: { y: 1.55, dist: 2.1 },
  shirt: { y: 1.08, dist: 2.15 },
  pants: { y: 0.46, dist: 1.85 },
};

function setup() {
  if (ctx) return ctx;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#8b95a8", 1.5));
  const sun = new THREE.DirectionalLight("#ffffff", 2.2);
  sun.position.set(2, 3.5, 3);
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#b7c4ff", 0.9);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  ctx = { renderer, scene, camera };
  return ctx;
}

export function thumbOf(slot: Slot, id: string): string | null {
  const key = `${slot}:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (failed || typeof document === "undefined") return null;
  try {
    const { renderer, scene, camera } = setup();
    const wear: Wear = { ...DEFAULT_WEAR[0], acc: "acc-none", [slot]: id };
    const person = createPerson({ ...lookOf(wear), skin: "#f2c5a0" });
    person.root.rotation.y = -0.5;
    person.cup.visible = false; // 사진에는 컵과 서류를 빼고 옷만 보이게 한다
    person.paper.visible = false;
    scene.add(person.root);
    const f = FRAME[slot];
    camera.position.set(0, f.y + 0.05, f.dist);
    camera.lookAt(0, f.y, 0);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL("image/png");
    scene.remove(person.root);
    person.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mt = m.material as THREE.Material | undefined;
      if (mt) mt.dispose();
    });
    cache.set(key, url);
    return url;
  } catch {
    failed = true; // WebGL을 못 쓰는 기기에서는 색 동그라미로 대신한다
    return null;
  }
}
