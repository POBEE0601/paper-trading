import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const DESKS = [-4.5, -1.5, 1.5, 4.5];
export const SEAT_Z = 1.0;
export const AISLE_Z = -0.6;
export const SPOTS = [
  { x: -5.2, z: -3.1, face: Math.PI, action: "browse", say: ["자료 어디 뒀더라", "지난 분기 보고서가…"] },
  { x: -1.3, z: -3.2, face: Math.PI + 0.35, action: "write", say: ["이 흐름 적어둘게", "회의 안건 정리!"] },
  { x: 5.1, z: -2.9, face: 2.6, action: "drink", say: ["커피가 필요해", "한 잔 하고 올게요"] },
  { x: 2.0, z: -2.0, face: 1.57, action: "chat", say: ["오늘 장 어때요?", "점심 뭐 먹죠?"] },
  { x: 3.0, z: -2.0, face: -1.57, action: "chat", say: ["수고 많아요", "그거 봤어요?"] },
];

type Candle = { open: number; high: number; low: number; close: number };
const mats = new Map<string, THREE.MeshStandardMaterial>();

export function buildRoom(scene: THREE.Scene, holiday: "christmas" | "yearend" | "newyear" | null = null) {
  mats.clear();
  const mat = (color: string) => mats.get(color) ?? mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 })).get(color)!;
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, radius = 0.03) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), mat(color));
    m.position.set(x, y, z);
    m.castShadow = h > 0.05;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const meshStar = (scene: THREE.Scene, x: number, y: number, z: number) => {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat("#fbbf24"));
    star.position.set(x, y, z);
    scene.add(star);
  };
  const screen = (w: number, h: number, pw: number, ph: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = pw; canvas.height = ph;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
    scene.add(plane);
    return { plane, g: canvas.getContext("2d")!, texture, pw, ph };
  };

  // 바닥과 벽
  box(14, 0.2, 9.4, "#b98d66", 0, -0.1, -0.3);
  for (let i = -6; i <= 6; i++) box(0.02, 0.006, 9.4, "#a67c58", i, 0.003, -0.3);
  box(14, 3.6, 0.2, "#39456b", 0, 1.8, -5.1);
  box(0.2, 3.6, 9.4, "#2f3959", -7.1, 1.8, -0.3);
  box(6.4, 0.02, 2.2, "#4b5578", 0, 0.012, -2.2, 0.01);

  // 창문
  for (const z of [-2.6, 0.2]) {
    box(0.06, 1.5, 1.9, "#e8edf5", -6.98, 2.1, z);
    box(0.08, 1.34, 1.74, "#8fc5ee", -6.97, 2.1, z);
    box(0.1, 1.34, 0.06, "#e8edf5", -6.95, 2.1, z);
  }
  // 책장
  box(1.9, 2.3, 0.45, "#7a5236", -5.2, 1.15, -4.75);
  const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#e2e8f0"];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 9; i++) box(0.13, 0.42 + ((i * 7 + row) % 3) * 0.06, 0.2, colors[(i + row * 2) % 5], -5.96 + i * 0.19, 0.55 + row * 0.7, -4.48);
  // 화이트보드
  box(2.3, 1.45, 0.08, "#cbd5e1", -1.5, 1.85, -4.96);
  box(2.15, 1.3, 0.1, "#ffffff", -1.5, 1.85, -4.95);
  [[-2.2, 1.6], [-1.85, 1.85], [-1.5, 1.72], [-1.15, 2.05], [-0.8, 2.25]].forEach(([x, y]) => box(0.12, 0.12, 0.02, "#e5383b", x, y, -4.89, 0.05));
  // 커피 바
  box(1.7, 0.95, 0.7, "#e2e8f0", 5.4, 0.48, -4.4);
  box(0.5, 0.55, 0.4, "#1f2937", 5.1, 1.23, -4.45);
  box(0.12, 0.06, 0.05, "#22c55e", 5.1, 1.36, -4.23);
  for (const x of [5.65, 5.9]) box(0.14, 0.18, 0.14, "#f8fafc", x, 1.05, -4.3, 0.05);
  // 화분
  for (const [x, z] of [[-6.4, -4.4], [6.4, -4.4], [-6.4, 3.4], [6.4, 3.4]]) {
    box(0.55, 0.55, 0.55, "#c2703d", x, 0.28, z, 0.12);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mat(i % 2 ? "#2f8f5b" : "#43a86f"));
      leaf.position.set(x + Math.cos(i) * 0.2, 0.75 + i * 0.13, z + Math.sin(i * 2) * 0.2);
      leaf.castShadow = true;
      scene.add(leaf);
    }
  }
  // 책상과 의자 (캐릭터는 책상 뒤에 앉아 정면을 본다)
  const monitors = DESKS.map((x) => {
    box(0.72, 0.1, 0.66, "#1f2937", x, 0.43, SEAT_Z - 0.06);
    box(0.68, 0.75, 0.1, "#1f2937", x, 0.85, SEAT_Z - 0.38, 0.05);
    box(0.1, 0.4, 0.1, "#475569", x, 0.2, SEAT_Z - 0.06);
    box(1.9, 0.09, 0.95, "#e9d8bd", x, 0.82, SEAT_Z + 0.78);
    for (const dx of [-0.85, 0.85]) box(0.09, 0.8, 0.8, "#6b7280", x + dx, 0.4, SEAT_Z + 0.78);
    box(0.62, 0.03, 0.22, "#334155", x - 0.05, 0.89, SEAT_Z + 0.52);
    const stand = box(0.1, 0.22, 0.1, "#334155", x + 0.62, 0.98, SEAT_Z + 0.78);
    const body = box(0.72, 0.48, 0.06, "#111827", stand.position.x, 1.3, SEAT_Z + 0.8);
    body.rotation.y = -0.65;
    const s = screen(0.66, 0.42, 132, 84);
    s.plane.rotation.y = -0.65;
    s.plane.position.set(body.position.x - Math.sin(0.65) * 0.035, 1.3, body.position.z + Math.cos(0.65) * 0.035);
    return s;
  });
  if (holiday === "christmas") {
    box(0.18, 0.7, 0.18, "#7a5236", 0.1, 0.35, -3.55);
    for (let i = 0; i < 4; i++) {
      const layer = new THREE.Mesh(new THREE.ConeGeometry(0.85 - i * 0.16, 0.55, 10), mat(i % 2 ? "#166534" : "#15803d"));
      layer.position.set(0.1, 0.85 + i * 0.38, -3.55);
      layer.castShadow = true;
      scene.add(layer);
    }
    meshStar(scene, 0.1, 2.45, -3.55);
    for (const [x, z] of [[-2.4, -3.6], [2.6, -3.5], [-4.8, 2.6], [4.6, 2.5]]) {
      box(0.28, 0.22, 0.28, "#dc2626", x, 0.12, z, 0.04);
      box(0.3, 0.04, 0.08, "#f8fafc", x, 0.24, z, 0.02);
    }
    box(2.4, 0.08, 0.08, "#166534", -1.5, 2.7, -4.88, 0.02);
  }
  if (holiday === "yearend" || holiday === "newyear") {
    box(2.6, 0.7, 0.06, holiday === "newyear" ? "#7f1d1d" : "#1e3a8a", 4.6, 2.55, -4.92, 0.02);
    for (const [x, y, c] of [[-5.8, 2.8, "#fbbf24"], [-4.9, 3.05, "#f43f5e"], [5.6, 2.9, "#38bdf8"], [6.2, 2.6, "#a3e635"]] as const) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(c));
      ball.position.set(x, y, -4.7);
      scene.add(ball);
    }
  }

  // 벽 대형 시세판: 조회한 종목의 실제 차트를 보여준다
  box(4.1, 2.05, 0.1, "#0b0f16", 2.1, 2.05, -4.96);
  const wall = screen(3.9, 1.85, 780, 370);
  wall.plane.position.set(2.1, 2.05, -4.9);

  let last = -1, shown: unknown = null;
  return {
    update(t: number, candles: Candle[] | undefined, title: string | undefined, seated: boolean[]) {
      if (candles !== shown || last < 0) {
        shown = candles;
        const { g, pw, ph, texture } = wall;
        g.fillStyle = "#101826"; g.fillRect(0, 0, pw, ph);
        g.fillStyle = "#e2e8f0"; g.font = "600 30px system-ui, sans-serif";
        g.fillText(title ?? "종목을 조회하면 차트가 표시됩니다", 24, 44);
        const data = (candles ?? []).slice(-60);
        if (data.length) {
          const hi = Math.max(...data.map((c) => c.high)), lo = Math.min(...data.map((c) => c.low));
          const y = (v: number) => 70 + ((hi - v) / (hi - lo || 1)) * (ph - 90);
          data.forEach((c, i) => {
            const x = 24 + (i * (pw - 48)) / data.length;
            g.fillStyle = c.close >= c.open ? "#ff5a5f" : "#4f8cff";
            g.fillRect(x + 4, y(c.high), 2, y(c.low) - y(c.high));
            g.fillRect(x, y(Math.max(c.open, c.close)), 10, Math.max(2, Math.abs(y(c.open) - y(c.close))));
          });
        }
        texture.needsUpdate = true;
      }
      if (t - last < 0.25) return;
      last = t;
      monitors.forEach(({ g, pw, ph, texture }, i) => {
        g.fillStyle = seated[i] ? "#0f172a" : "#05070b"; g.fillRect(0, 0, pw, ph);
        if (seated[i]) {
          g.fillStyle = ["#818cf8", "#2dd4bf", "#fbbf24", "#fb7185"][i];
          for (let n = 0; n < 12; n++) {
            const h = 8 + Math.abs(Math.sin(n * 0.8 + t * 2 + i)) * 48;
            g.fillRect(8 + n * 10, ph - 8 - h, 6, h);
          }
        }
        texture.needsUpdate = true;
      });
    },
  };
}
