"use client";
import { useEffect, useState } from "react";
import Icon, { IconName } from "./Icon";

export type Tab = "home" | "stock" | "office" | "shop";
export const ITEMS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "home", label: "홈", icon: "home" },
  { id: "stock", label: "주식", icon: "stock" },
  { id: "office", label: "사무실", icon: "office" },
  { id: "shop", label: "상점", icon: "shop" },
];

// 모바일: 화면 아래에 떠 있는 유리 막대. 아래로 스크롤하면 숨고, 위로 올리면 다시 나타난다.
// 넓은 화면: 위쪽 헤더 가운데에 놓이고 숨지 않는다.
export default function Dock({ tab, onChange, away }: { tab: Tab; onChange: (t: Tab) => void; away: boolean }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (y < 0 || y > max) return; // iOS 끝에서 튕기는 구간은 무시
      if (y <= 40) { setHidden(false); last = y; return; }
      const dy = y - last;
      if (Math.abs(dy) < 8) return;
      setHidden(dy > 0);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setHidden(false); }, [tab]);
  // 떠 있는 출석 버튼이 메뉴 막대를 따라 내려가도록 상태를 문서에 표시한다
  useEffect(() => { document.documentElement.dataset.dock = hidden ? "hide" : "show"; }, [hidden]);

  const index = ITEMS.findIndex((i) => i.id === tab);
  return (
    <nav className={`dock${hidden ? " hide" : ""}${away ? " away" : ""}`} aria-label="메뉴" style={{ "--i": index } as React.CSSProperties}>
      <span className="dock-blob" aria-hidden="true" />
      {ITEMS.map((item) => (
        <button key={item.id} aria-current={tab === item.id ? "page" : undefined} onClick={() => onChange(item.id)}>
          <Icon name={item.icon} size={24} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
