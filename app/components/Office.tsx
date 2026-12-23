"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createPerson, pose, type Person } from "./person";
import { buildRoom, DESKS, SEAT_Z, AISLE_Z, SPOTS } from "./room";
import type { Team } from "./AiTeam";
import { lookOf, type Wear } from "../../lib/looks";
import type { Holiday } from "../../lib/holiday";

type Candle = { open: number; high: number; low: number; close: number };
type Actor = Person & {
  path: THREE.Vector2[]; face: number; action: string; job: string; until: number; wait: number;
  say: string; sayUntil: number; after?: { action: string; face: number };
};

const NAMES = ["차트 담당", "재무 담당", "시황 담당", "팀장"];
const SKIN = ["#f2c5a0", "#e8b58f", "#f6cfae", "#dda77f"];
const FALLBACK: Wear[] = [
  { hair: "hair-short", shirt: "shirt-indigo", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-bob", shirt: "shirt-teal", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-curly", shirt: "shirt-amber", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-bun", shirt: "shirt-rose", pants: "pants-slate", acc: "acc-none" },
];
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export default function Office({ team, candles, title, looks, holiday }: { team: Team | null; candles?: Candle[]; title?: string; looks?: Wear[]; holiday?: Holiday | null }) {
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const wear = looks?.length === 4 ? looks : FALLBACK;
  const props = useRef({ team, candles, title, wear, holiday: holiday ?? null });
  props.current = { team, candles, title, wear, holiday: holiday ?? null };
  const lookKey = wear.map((w) => `${w.hair}${w.shirt}${w.pants}${w.acc}`).join("|") + (holiday ?? "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 16 / 10, 0.1, 100);
    camera.position.set(0, 9.2, 13);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.6, -0.4);
    Object.assign(controls, { enablePan: false, enableZoom: false, minAzimuthAngle: -0.6, maxAzimuthAngle: 0.6, minPolarAngle: 0.7, maxPolarAngle: 1.2 });
    controls.update();

    scene.add(new THREE.HemisphereLight("#ffffff", "#5b5470", 1.7));
    const sun = new THREE.DirectionalLight("#fff1dc", 1.6);
    sun.position.set(5, 10, 6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8 });
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const room = buildRoom(scene, props.current.holiday);
    const actors: Actor[] = props.current.wear.map((w, i) => {
      const p = createPerson({ ...lookOf(w), skin: SKIN[i] }) as Actor;
      p.root.position.set(DESKS[i], 0, SEAT_Z);
      Object.assign(p, { path: [], face: 0, action: "sitType", job: "", until: 0, wait: 2 + i * 1.7, say: "", sayUntil: 0 });
      scene.add(p.root);
      return p;
    });

    const speak = (a: Actor, text: string, t: number, sec = 2.6) => { a.say = text; a.sayUntil = t + sec; };
    const walk = (a: Actor, x: number, z: number, action: string, face = 0) => {
      const p = a.root.position;
      a.path = [new THREE.Vector2(p.x, AISLE_Z), new THREE.Vector2(x, AISLE_Z), new THREE.Vector2(x, z)];
      a.after = { action, face };
      a.action = "walk";
    };
    const sit = (a: Actor, i: number, action: string) => {
      const p = a.root.position;
      if (!a.path.length && Math.hypot(p.x - DESKS[i], p.z - SEAT_Z) < 0.1) { a.action = action; a.face = 0; }
      else walk(a, DESKS[i], SEAT_Z, action);
    };

    let finishedAt = 0;
    const jobOf = (i: number, t: number) => {
      const s = props.current.team;
      if (!s) return "free";
      if (s.step >= 4) return t - finishedAt < 9 ? "final" : "free";
      return s.step === i ? "work" : s.step > i ? "report" : "ready";
    };

    function direct(a: Actor, i: number, t: number) {
      const job = jobOf(i, t);
      if (job !== a.job) {
        a.job = job;
        const s = props.current.team;
        if (job === "work") { sit(a, i, ["sitType", "sitRead", "sitType", "sitThink"][i]); speak(a, ["차트 뜯어볼게요", "결산표 확인합니다", "지수부터 볼게요", "의견 모아볼게요"][i], t); }
        if (job === "ready") { sit(a, i, i === 3 ? "sitThink" : "sitType"); speak(a, i === 3 ? "다들 자리로!" : "네, 준비할게요", t, 2); }
        if (job === "report") { walk(a, DESKS[3] - 1.1 - i * 1.15, AISLE_Z + (i % 2) * 0.55, "present", 1.2); speak(a, "팀장님, 보고드려요", t, 3.2); }
        if (job === "final") {
          if (i === 3) { walk(a, DESKS[3], AISLE_Z, "point", -0.5); speak(a, `결론은 ${s!.verdict}!`, t, 7); }
          else {
            walk(a, DESKS[3] - 1.5 - i * 1.5, AISLE_Z - 0.3 - (i % 2) * 0.7, s!.verdict === "매수" ? "cheer" : s!.verdict === "매도" ? "shake" : "nod", 0.3);
            speak(a, pick(s!.verdict === "매수" ? ["좋아요!", "가봅시다!"] : s!.verdict === "매도" ? ["아쉽네요", "정리하죠"] : ["지켜보죠", "알겠습니다"]), t + 1, 3);
          }
        }
        if (job === "free") a.wait = 1 + Math.random() * 3;
      }
      if (a.job !== "free" || a.path.length) return;
      if (t < a.wait) return;
      a.wait = t + 5 + Math.random() * 5;
      const seated = a.action.startsWith("sit");
      if (seated && Math.random() < 0.45) {
        a.action = pick(["sitType", "sitRead", "sitThink", "stretch"]);
        if (a.action === "stretch") speak(a, "으, 뻐근해", t);
        return;
      }
      if (!seated && Math.random() < 0.5) return sit(a, i, "sitType");
      const busy = actors.map((o) => o.path.at(-1) ?? new THREE.Vector2(o.root.position.x, o.root.position.z));
      const free = SPOTS.filter((s) => busy.every((b) => Math.hypot(b.x - s.x, b.y - s.z) > 0.9));
      if (!free.length) return;
      const spot = pick(free);
      walk(a, spot.x, spot.z, spot.action, spot.face);
      speak(a, pick(spot.say), t + 0.3);
    }

    const clock = new THREE.Clock();
    const v = new THREE.Vector3();
    let time = 0, lastStep = -1;

    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      time += dt;
      const step = props.current.team?.step ?? -1;
      if (step !== lastStep) { if (step >= 4) finishedAt = time; lastStep = step; }

      actors.forEach((a, i) => {
        direct(a, i, time);
        const p = a.root.position;
        let target = a.face;
        const next = a.path[0];
        if (next) {
          const dx = next.x - p.x, dz = next.y - p.z, dist = Math.hypot(dx, dz);
          const s = (a.job === "free" ? 1.4 : 3.2) * dt;
          if (dist <= s) {
            p.x = next.x; p.z = next.y; a.path.shift();
            if (!a.path.length) { a.action = a.after!.action; a.face = a.after!.face; }
          } else { p.x += (dx / dist) * s; p.z += (dz / dist) * s; target = Math.atan2(dx, dz); }
        }
        const turn = Math.atan2(Math.sin(target - a.root.rotation.y), Math.cos(target - a.root.rotation.y));
        a.root.rotation.y += turn * Math.min(1, dt * 10);
        pose(a, a.action, time + i * 1.3, dt);
      });

      room.update(time, props.current.candles, props.current.title, actors.map((a) => a.action.startsWith("sit")));
      controls.update();
      const w = el.clientWidth, h = Math.round((w * 10) / 16);
      const size = renderer.getSize(new THREE.Vector2());
      if (size.x !== w || size.y !== h) renderer.setSize(w, h);
      renderer.render(scene, camera);

      actors.forEach((a, i) => {
        const tag = tags.current[i];
        if (!tag) return;
        a.head.getWorldPosition(v);
        v.y += 0.55;
        v.project(camera);
        tag.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        const bubble = tag.firstChild as HTMLElement;
        const text = time < a.sayUntil && time > a.sayUntil - 8 ? a.say : "";
        if (bubble.textContent !== text) bubble.textContent = text;
        bubble.hidden = !text;
      });
    });

    return () => {
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        [m.material].flat().forEach((x: any) => { x?.map?.dispose(); x?.dispose(); });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [lookKey]);

  if (failed) return <p className="empty">이 브라우저에서는 3D 화면(WebGL)을 사용할 수 없어요.</p>;
  return (
    <div ref={host} className="office" role="img" aria-label="AI 분석팀이 일하는 3D 사무실">
      {NAMES.map((n, i) => (
        <div key={n} ref={(d) => { tags.current[i] = d; }} className="tag">
          <span className="say" hidden />
          <span className="name" style={{ background: lookOf(wear[i]).shirt }}>{n}</span>
        </div>
      ))}
    </div>
  );
}
