"use client";
import { useEffect, useState } from "react";
import type { Stock } from "../../lib/stocks";

export default function Search({ disabled, onPick, onClose }: { disabled: boolean; onPick: (symbol: string) => void; onClose?: () => void }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<Stock[] | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    setResults(null);
    if (!text.trim()) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(text)}`, { signal: ctrl.signal })
        .then((r) => r.json()).then((b) => { setResults(b.results); setActive(0); }).catch(() => {});
    }, 200);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [text]);

  const pick = (s: Stock) => { setText(""); onPick(s.symbol); onClose?.(); };

  return (
    <div className="search">
      <input
        value={text} disabled={disabled} autoFocus={Boolean(onClose)} aria-label="종목 검색" placeholder="회사명, 종목코드, 티커 (예: 삼성, 테슬라)"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, (results?.length ?? 1) - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
          if (e.key === "Enter" && results?.[active]) pick(results[active]);
          if (e.key === "Escape") { setText(""); onClose?.(); }
        }}
      />
      {results && (
        <ul>
          {results.length ? results.map((s, i) => (
            <li key={s.symbol}>
              <button className={i === active ? "on" : ""} onClick={() => pick(s)}>
                <b>{s.name}</b><small>{s.symbol.split(".")[0]} · {s.market}</small>
              </button>
            </li>
          )) : <li className="none">검색 결과가 없어요. 미국 종목은 영문명이나 티커로도 찾아보세요.</li>}
        </ul>
      )}
    </div>
  );
}
