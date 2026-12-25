import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { AccKind, HairStyle, PantsCut, ShirtCut } from "../../lib/looks";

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

export type Look = {
  shirt: string; hair: string; skin: string; pants?: string; style: HairStyle; acc?: AccKind; accColor?: string;
  cut?: ShirtCut; trim?: string; pantsCut?: PantsCut;
};

const box = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, r);

function addHair(head: THREE.Object3D, style: HairStyle, color: string) {
  const cap = mesh(new THREE.SphereGeometry(0.278, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), color, head, 0, 0.25, -0.015);
  cap.rotation.x = -0.35;
  if (style === "bob") for (const x of [-0.22, 0.22]) mesh(new RoundedBoxGeometry(0.1, 0.32, 0.26, 3, 0.05), color, head, x, 0.18, -0.04);
  if (style === "bun") mesh(new THREE.SphereGeometry(0.11, 14, 12), color, head, 0, 0.52, -0.1);
  if (style === "curly") for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.09, 10, 8), color, head, Math.cos(i * 0.7) * 0.18, 0.43 + (i % 2) * 0.04, Math.sin(i * 0.7) * 0.16 - 0.04);
  if (style === "spiky") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = i === 0 ? 0 : 0.17;
      const c = mesh(new THREE.ConeGeometry(0.065, 0.2, 8), color, head, Math.cos(a) * r, 0.5, Math.sin(a) * r - 0.02);
      c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    }
  }
  if (style === "long") {
    mesh(box(0.5, 0.6, 0.12, 0.05), color, head, 0, 0.0, -0.2);
    for (const x of [-0.24, 0.24]) mesh(box(0.08, 0.5, 0.22, 0.04), color, head, x, 0.06, -0.06);
  }
  if (style === "ponytail") {
    mesh(new THREE.SphereGeometry(0.06, 10, 8), "#f8fafc", head, 0, 0.3, -0.29);
    const t = mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 10), color, head, 0, 0.1, -0.36);
    t.rotation.x = 0.25;
  }
  if (style === "twin") {
    for (const x of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.045, 8, 8), "#f8fafc", head, x * 0.25, 0.33, -0.05);
      const t = mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 10), color, head, x * 0.3, 0.13, -0.05);
      t.rotation.z = x * 0.15;
    }
  }
}

function addTop(torso: THREE.Object3D, head: THREE.Object3D, cut: ShirtCut, color: string, trim: string, skin: string) {
  const body = (c: string, w = 0.46, h = 0.52, d = 0.3) => mesh(new RoundedBoxGeometry(w, h, d, 4, 0.13), c, torso, 0, 0.27, 0);
  if (cut === "vest") body(trim); else body(color);
  if (cut === "hoodie") {
    const hood = mesh(new THREE.SphereGeometry(0.2, 14, 10), color, torso, 0, 0.56, -0.12);
    hood.scale.set(1.25, 0.6, 0.7);
    mesh(box(0.28, 0.12, 0.03, 0.03), trim, torso, 0, 0.1, 0.152);
    for (const x of [-0.05, 0.05]) mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 6), trim, torso, x, 0.42, 0.155);
  }
  if (cut === "suit") {
    mesh(box(0.15, 0.3, 0.02, 0.01), "#f8fafc", torso, 0, 0.36, 0.152);
    for (const x of [-1, 1]) { const l = mesh(box(0.1, 0.3, 0.03, 0.01), color, torso, x * 0.09, 0.34, 0.158); l.rotation.z = x * 0.28; }
    mesh(box(0.05, 0.24, 0.015, 0.005), trim, torso, 0, 0.32, 0.17);
    mesh(new THREE.ConeGeometry(0.035, 0.05, 4), trim, torso, 0, 0.47, 0.168).rotation.x = Math.PI;
  }
  if (cut === "vest") {
    for (const x of [-1, 1]) mesh(new RoundedBoxGeometry(0.2, 0.5, 0.32, 3, 0.08), color, torso, x * 0.135, 0.27, 0);
    for (const y of [0.15, 0.27, 0.39]) mesh(new THREE.SphereGeometry(0.015, 6, 6), "#fde68a", torso, 0.03, y, 0.165);
  }
  if (cut === "stripe") for (const y of [0.08, 0.2, 0.32, 0.44]) mesh(box(0.47, 0.045, 0.31, 0.02), trim, torso, 0, y, 0);
  if (cut === "turtle") mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 14), color, torso, 0, 0.56, 0);
  void head; void skin;
}

function addAcc(head: THREE.Object3D, torso: THREE.Object3D, acc: AccKind, c: string) {
  if (acc === "glasses") {
    for (const x of [-0.09, 0.09]) mesh(new THREE.TorusGeometry(0.055, 0.01, 8, 16), c, head, x, 0.23, 0.25);
    mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), c, head, 0, 0.23, 0.25);
  }
  if (acc === "sunglasses") {
    for (const x of [-0.095, 0.095]) mesh(box(0.125, 0.075, 0.02, 0.03), c, head, x, 0.235, 0.252);
    mesh(box(0.07, 0.014, 0.014, 0.005), c, head, 0, 0.255, 0.255);
  }
  if (acc === "santa") {
    mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.08, 16), "#f8fafc", head, 0, 0.42, 0);
    const hat = mesh(new THREE.ConeGeometry(0.22, 0.38, 16), c, head, 0.04, 0.64, -0.02);
    hat.rotation.z = -0.25;
    mesh(new THREE.SphereGeometry(0.06, 10, 8), "#f8fafc", head, 0.16, 0.8, -0.02);
  }
  if (acc === "antler") {
    for (const x of [-0.12, 0.12]) {
      mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 8), c, head, x, 0.52, -0.02);
      mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.12, 8), c, head, x * 1.6, 0.6, -0.02).rotation.z = x > 0 ? -0.7 : 0.7;
    }
  }
  if (acc === "party") {
    mesh(new THREE.ConeGeometry(0.12, 0.28, 12), c, head, 0, 0.58, 0);
    mesh(new THREE.SphereGeometry(0.035, 8, 8), "#fbbf24", head, 0, 0.73, 0);
  }
  if (acc === "headset") {
    mesh(new THREE.TorusGeometry(0.285, 0.018, 8, 28, Math.PI), c, head, 0, 0.23, 0);
    for (const x of [-1, 1]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 14), c, head, x * 0.285, 0.23, 0).rotation.z = Math.PI / 2;
    const arm = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), "#111827", head, 0.22, 0.14, 0.14);
    arm.rotation.set(Math.PI / 2 - 0.2, 0, 0.7);
    mesh(new THREE.SphereGeometry(0.022, 8, 8), "#111827", head, 0.13, 0.12, 0.23);
  }
  if (acc === "cap") {
    mesh(new THREE.SphereGeometry(0.29, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), c, head, 0, 0.27, -0.01);
    const brim = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 18, 1, false, -Math.PI / 2, Math.PI), c, head, 0, 0.36, 0.2);
    brim.rotation.x = 0.18;
    mesh(new THREE.SphereGeometry(0.025, 8, 8), "#f8fafc", head, 0, 0.55, -0.01);
  }
  if (acc === "beret") {
    const b = mesh(new THREE.SphereGeometry(0.3, 20, 12), c, head, -0.04, 0.46, 0);
    b.scale.set(1, 0.32, 1); b.rotation.z = 0.2;
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), c, head, -0.04, 0.56, 0);
  }
  if (acc === "crown") {
    mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 18, 1, true), c, head, 0, 0.54, 0).material = new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mesh(new THREE.ConeGeometry(0.04, 0.12, 6), c, head, Math.cos(a) * 0.19, 0.64, Math.sin(a) * 0.19);
      mesh(new THREE.SphereGeometry(0.02, 6, 6), i % 2 ? "#ef4444" : "#38bdf8", head, Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2);
    }
  }
  if (acc === "catears") {
    for (const x of [-1, 1]) {
      const e = mesh(new THREE.ConeGeometry(0.075, 0.17, 4), c, head, x * 0.16, 0.5, 0);
      e.rotation.z = -x * 0.35;
      const i = mesh(new THREE.ConeGeometry(0.04, 0.1, 4), "#fda4af", head, x * 0.16, 0.49, 0.03);
      i.rotation.z = -x * 0.35;
    }
  }
  if (acc === "halo") {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 10, 30), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.4 }));
    h.position.set(0, 0.78, 0); h.rotation.x = Math.PI / 2; head.add(h);
  }
  if (acc === "ribbon") {
    for (const x of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.06, 0.12, 8), c, head, 0.18 + x * 0.07, 0.45, 0.12); w.rotation.z = x * Math.PI / 2; }
    mesh(new THREE.SphereGeometry(0.035, 8, 8), c, head, 0.18, 0.45, 0.12);
  }
  if (acc === "flower") {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(new THREE.SphereGeometry(0.04, 8, 8), c, head, -0.19 + Math.cos(a) * 0.055, 0.44 + Math.sin(a) * 0.055, 0.14); }
    mesh(new THREE.SphereGeometry(0.03, 8, 8), "#fde047", head, -0.19, 0.44, 0.16);
  }
  if (acc === "scarf") {
    const r = mesh(new THREE.TorusGeometry(0.17, 0.075, 10, 22), c, torso, 0, 0.53, 0); r.rotation.x = Math.PI / 2;
    mesh(box(0.12, 0.32, 0.05, 0.02), c, torso, 0.1, 0.34, 0.17);
    mesh(box(0.12, 0.04, 0.055, 0.01), "#f8fafc", torso, 0.1, 0.2, 0.17);
  }
  if (acc === "bowtie") {
    for (const x of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.06, 0.09, 4), c, torso, x * 0.055, 0.5, 0.165); w.rotation.z = x * -Math.PI / 2; }
    mesh(new THREE.SphereGeometry(0.025, 8, 8), c, torso, 0, 0.5, 0.17);
  }
}

export function createPerson(look: Look) {
  const root = new THREE.Group();
  const hips = joint(root, 0, 0.72);
  const torso = joint(hips, 0, 0);
  const head = joint(torso, 0, 0.54);
  addTop(torso, head, look.cut ?? "tee", look.shirt, look.trim ?? "#f8fafc", look.skin);
  const sleeve = look.cut === "vest" || look.cut === "suit" ? (look.cut === "vest" ? look.trim ?? "#f8fafc" : look.shirt) : look.shirt;
  mesh(new THREE.SphereGeometry(0.26, 24, 18), look.skin, head, 0, 0.23, 0);
  for (const x of [-0.09, 0.09]) {
    mesh(new THREE.SphereGeometry(0.032, 8, 8), "#1f2430", head, x, 0.23, 0.245);
    mesh(new THREE.SphereGeometry(0.04, 8, 8), "#f29c92", head, x * 1.7, 0.15, 0.215).scale.set(1, 0.6, 0.4);
  }
  const mouth = mesh(new THREE.SphereGeometry(0.035, 10, 8), "#9d4b4b", head, 0, 0.12, 0.245);
  mouth.scale.set(1.3, 0.35, 0.4);
  addHair(head, look.style, look.hair);
  addAcc(head, torso, look.acc ?? "none", look.accColor ?? "#1f2937");

  const arm = (side: number) => {
    const shoulder = joint(torso, side * 0.29, 0.46);
    limb(shoulder, sleeve, 0.27, 0.075);
    const elbow = joint(shoulder, 0, -0.27);
    limb(elbow, look.skin, 0.25, 0.06);
    const hand = joint(elbow, 0, -0.27);
    mesh(new THREE.SphereGeometry(0.068, 10, 8), look.skin, hand);
    return { shoulder, elbow, hand };
  };
  const leg = (side: number) => {
    const hip = joint(hips, side * 0.13, 0);
    const pc = look.pantsCut ?? "long", pcol = look.pants ?? "#334155";
    limb(hip, pc === "skirt" ? look.skin : pcol, 0.34, 0.095);
    const knee = joint(hip, 0, -0.34);
    limb(knee, pc === "long" ? pcol : look.skin, 0.33, 0.085);
    mesh(new RoundedBoxGeometry(0.17, 0.1, 0.26, 2, 0.04), "#111827", knee, 0, -0.34, 0.05);
    return { hip, knee };
  };
  if (look.pantsCut === "skirt") mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.3, 20), look.pants ?? "#334155", hips, 0, -0.1, 0);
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
