"use client";
import { useEffect, useState } from "react";
import Logo from "./Logo";

// 앱처럼 처음 열 때 잠깐 보이는 시작 화면. 서버가 그린 HTML에 이미 들어 있어서 로딩 중 흰 화면이 보이지 않는다.
export default function Splash() {
  const [phase, setPhase] = useState<"show" | "out" | "gone">("show");
  useEffect(() => {
    const out = setTimeout(() => setPhase("out"), 1500);
    const gone = setTimeout(() => setPhase("gone"), 1950);
    return () => { clearTimeout(out); clearTimeout(gone); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div className={`splash ${phase}`} role="status" aria-label="불러오는 중">
      <div className="splash-glow" aria-hidden="true" />
      <Logo size={92} />
      <h1>가상투자 연습장</h1>
      <p>진짜 시세로, 가상의 돈으로</p>
      <span className="splash-bar" aria-hidden="true"><i /></span>
    </div>
  );
}
