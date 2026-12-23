import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// 관절이 있는 캐릭터. 모든 동작은 관절 각도로 만든다.
const mat = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });

function mesh(geo: THREE.BufferGeometry, color: string, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const joint = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
const limb = (parent: THREE.Object3D, color: string, len: number, r: number) =>
  mesh(new THREE.CapsuleGeometry(r, len - r, 4, 10), color, parent, 0, -len / 2, 0);

export function createPerson(look: { shirt: string; hair: string; skin: string; pants?: string; style: "short" | "bob" | "curly" | "bun"; acc?: "none" | "glasses" | "santa" | "antler" | "party"; accColor?: string }) {
  const root = new THREE.Group();
  const hips = joint(root, 0, 0.72);
  const torso = joint(hips, 0, 0);
  mesh(new RoundedBoxGeometry(0.46, 0.52, 0.3, 4, 0.13), look.shirt, torso, 0, 0.27, 0);
  const head = joint(torso, 0, 0.54);
  mesh(new THREE.SphereGeometry(0.26, 24, 18), look.skin, head, 0, 0.23, 0);
  for (const x of [-0.09, 0.09]) {
    mesh(new THREE.SphereGeometry(0.032, 8, 8), "#1f2430", head, x, 0.23, 0.245);
    mesh(new THREE.SphereGeometry(0.04, 8, 8), "#f29c92", head, x * 1.7, 0.15, 0.215).scale.set(1, 0.6, 0.4);
  }
  const mouth = mesh(new THREE.SphereGeometry(0.035, 10, 8), "#9d4b4b", head, 0, 0.12, 0.245);
  mouth.scale.set(1.3, 0.35, 0.4);
  const cap = mesh(new THREE.SphereGeometry(0.278, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), look.hair, head, 0, 0.25, -0.015);
  cap.rotation.x = -0.35;
  if (look.style === "bob") for (const x of [-0.22, 0.22]) mesh(new RoundedBoxGeometry(0.1, 0.32, 0.26, 3, 0.05), look.hair, head, x, 0.18, -0.04);
  if (look.style === "bun") mesh(new THREE.SphereGeometry(0.11, 14, 12), look.hair, head, 0, 0.52, -0.1);
  if (look.style === "curly") for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.09, 10, 8), look.hair, head, Math.cos(i * 0.7) * 0.18, 0.43 + (i % 2) * 0.04, Math.sin(i * 0.7) * 0.16 - 0.04);
  const acc = look.acc ?? "none", accColor = look.accColor ?? "#1f2937";
  if (acc === "glasses") {
    for (const x of [-0.09, 0.09]) mesh(new THREE.TorusGeometry(0.055, 0.01, 8, 16), accColor, head, x, 0.23, 0.25);
    mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), accColor, head, 0, 0.23, 0.25);
  }
  if (acc === "santa") {
    mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.08, 16), "#f8fafc", head, 0, 0.42, 0);
    const hat = mesh(new THREE.ConeGeometry(0.22, 0.38, 16), accColor, head, 0.04, 0.64, -0.02);
    hat.rotation.z = -0.25;
    mesh(new THREE.SphereGeometry(0.06, 10, 8), "#f8fafc", head, 0.16, 0.8, -0.02);
  }
  if (acc === "antler") {
    for (const x of [-0.12, 0.12]) {
      mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 8), accColor, head, x, 0.52, -0.02);
      mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.12, 8), accColor, head, x * 1.6, 0.6, -0.02).rotation.z = x > 0 ? -0.7 : 0.7;
    }
  }
  if (acc === "party") {
    mesh(new THREE.ConeGeometry(0.12, 0.28, 12), accColor, head, 0, 0.58, 0);
    mesh(new THREE.SphereGeometry(0.035, 8, 8), "#fbbf24", head, 0, 0.73, 0);
  }

  const arm = (side: number) => {
    const shoulder = joint(torso, side * 0.29, 0.46);
    limb(shoulder, look.shirt, 0.27, 0.075);
    const elbow = joint(shoulder, 0, -0.27);
    limb(elbow, look.skin, 0.25, 0.06);
    const hand = joint(elbow, 0, -0.27);
    mesh(new THREE.SphereGeometry(0.068, 10, 8), look.skin, hand);
    return { shoulder, elbow, hand };
  };
  const leg = (side: number) => {
    const hip = joint(hips, side * 0.13, 0);
    limb(hip, look.pants ?? "#334155", 0.34, 0.095);
    const knee = joint(hip, 0, -0.34);
    limb(knee, look.pants ?? "#334155", 0.33, 0.085);
    mesh(new RoundedBoxGeometry(0.17, 0.1, 0.26, 2, 0.04), "#111827", knee, 0, -0.34, 0.05);
    return { hip, knee };
  };
  const left = arm(-1), right = arm(1);
  const cup = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 12), "#f8fafc", right.hand, 0, -0.04, 0.05);
  const paper = mesh(new THREE.BoxGeometry(0.34, 0.015, 0.24), "#ffffff", left.hand, 0.16, 0, 0.08);
  paper.rotation.x = -0.6;
  return { root, hips, torso, head, mouth, left, right, legs: [leg(-1), leg(1)], cup, paper };
}

export type Person = ReturnType<typeof createPerson>;

type Arm = [number, number, number, number]; // 어깨 x, 어깨 z, 팔꿈치 x, 팔꿈치 z

export function pose(p: Person, action: string, t: number, dt: number) {
  const sin = (speed: number, amp: number, offset = 0) => Math.sin(t * speed + offset) * amp;
  let hipY = 0.72, lean = 0, twist = 0, sway = 0, nod = sin(1.6, 0.03), look = sin(0.7, 0.25), talk = 0;
  let l: Arm = [0, -0.08, -0.12, 0], r: Arm = [0, 0.08, -0.12, 0];
  let legs = [[0, 0], [0, 0]];
  const sitting = action.startsWith("sit") || action === "stretch";
  if (sitting) { hipY = 0.56; legs = [[-1.55, 1.55], [-1.55, 1.55]]; }

  switch (action) {
    case "walk": {
      const s = sin(9, 0.65);
      hipY += Math.abs(sin(9, 0.06)); lean = 0.08; twist = sin(9, 0.1); look = 0;
      legs = [[s, Math.max(0, -sin(9, 1, 1.2))], [-s, Math.max(0, sin(9, 1, 1.2))]];
      l = [-s * 0.8, -0.1, -0.35, 0]; r = [s * 0.8, 0.1, -0.35, 0];
      break;
    }
    case "sitType":
      lean = 0.14; nod = 0.12 + sin(2.3, 0.05); look = sin(0.9, 0.15);
      l = [-0.55 + sin(17, 0.06), -0.06, -1.15 + sin(13, 0.14), 0]; r = [-0.55 + sin(19, 0.06, 2), 0.06, -1.15 + sin(15, 0.14, 1), 0];
      break;
    case "sitRead":
      nod = 0.28 + sin(1.1, 0.05); look = sin(2.2, 0.22); lean = 0.05;
      l = [-0.65, -0.05, -1.3, 0.35]; r = [-0.6 + sin(3.1, 0.1), 0.05, -1.35, -0.35];
      break;
    case "sitThink":
      nod = -0.08 + sin(1.3, 0.08); look = sin(0.8, 0.4); sway = sin(0.8, 0.06);
      l = [-0.5, -0.05, -1.2, 0]; r = [-0.75, 0.15, -2.25, -0.4];
      break;
    case "stretch":
      lean = -0.22; nod = -0.3; sway = sin(1.8, 0.14);
      l = [-2.9, -0.35 + sin(2, 0.1), -0.15, 0]; r = [-2.9, 0.35 - sin(2, 0.1), -0.15, 0];
      break;
    case "drink": {
      const up = Math.max(0, Math.sin(t * 1.7));
      r = [-0.3 - up * 0.75, 0.12, -1.2 - up * 0.9, -up * 0.3]; nod = -up * 0.22; l = [0.1, -0.35, -0.7, 0.9];
      break;
    }
    case "write":
      r = [-1.9 + sin(7, 0.16), 0.2 + sin(2.3, 0.3), -0.5 + sin(9, 0.2), 0]; l = [0.2, -0.3, -0.9, 0.8]; look = 0.1; nod = -0.1;
      break;
    case "browse":
      r = [-1.7 + sin(1.2, 0.6), 0.25, -0.4, 0]; l = [-0.6, -0.1, -1.4, 0.3]; nod = sin(1.2, 0.25); look = sin(0.8, 0.35);
      break;
    case "present":
      r = [-0.85 + sin(5, 0.28), 0.2, -0.9 + sin(4, 0.35), 0]; l = [-0.6, -0.08, -1.3, 0.3]; nod = sin(4, 0.08); talk = 1; look = 0;
      break;
    case "chat":
      r = [-0.45 + sin(3.3, 0.3), 0.18, -1 + sin(4.6, 0.45), 0]; l = [-0.15, -0.15, -0.5 + sin(2.7, 0.3), 0]; nod = sin(3, 0.08); look = sin(1.1, 0.3); talk = 1;
      break;
    case "point":
      r = [-1.55, 0.12 + sin(2.5, 0.12), -0.05, 0]; l = [0.15, -0.5, -1.3, 1.2]; look = sin(1.5, 0.2); talk = 1;
      break;
    case "cheer": {
      const jump = Math.max(0, Math.sin(t * 7));
      hipY += jump * 0.2; legs = [[-jump * 0.3, jump * 0.7], [-jump * 0.3, jump * 0.7]];
      l = [-2.8, -0.45 - jump * 0.2, -0.2, 0]; r = [-2.8, 0.45 + jump * 0.2, -0.2, 0]; nod = -0.15; talk = 1;
      break;
    }
    case "shake":
      lean = 0.22; nod = 0.3; look = sin(5, 0.45); l = [0.05, -0.1, -0.1, 0]; r = [0.05, 0.1, -0.1, 0];
      break;
    case "nod":
      nod = sin(5, 0.2); look = 0; l = [-0.35, -0.05, -1.35, 0.8]; r = [-0.35, 0.05, -1.35, -0.8];
      break;
  }

  const k = Math.min(1, dt * 12);
  const to = (o: THREE.Object3D, x: number, y = 0, z = 0) => {
    o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k;
  };
  p.hips.position.y += (hipY - p.hips.position.y) * k;
  to(p.torso, lean, twist, sway);
  to(p.head, nod, look);
  [[p.left, l], [p.right, r]].forEach(([arm, a]) => {
    const [side, values] = [arm as Person["left"], a as Arm];
    to(side.shoulder, values[0], 0, values[1]);
    to(side.elbow, values[2], 0, values[3]);
  });
  p.legs.forEach((leg, i) => { to(leg.hip, legs[i][0]); to(leg.knee, legs[i][1]); });
  p.mouth.scale.y = talk ? 0.35 + Math.abs(sin(11, 0.7)) : 0.35;
  p.cup.visible = action === "drink";
  p.paper.visible = action === "sitRead" || action === "present";
}
