"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { XMAS_CASH, XMAS_REWARDS } from "../../lib/holiday";

const KEY = "xmas-banner-open";
const DAYS = [24, 25, 26];

export default function XmasBanner({ live }: { live: boolean }) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try { if (localStorage.getItem(KEY) === "0") setOpen(false); } catch {}
  }, []);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      try { localStorage.setItem(KEY, next ? "1" : "0"); } catch {}
      return next;
    });
  };

  return (
    <section className={`hero season-banner xmas-card${open ? "" : " closed"}`}>
      <div className="xmas-lights" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
      </div>
      <button type="button" className="xmas-toggle" aria-expanded={open} aria-controls="xmas-card-body" onClick={toggle}>
        <span className="xmas-tree" aria-hidden="true"><i /><i /><i /><b /></span>
        <span className="xmas-copy">
          <small>{live ? "크리스마스 분위기" : "크리스마스 예고"}</small>
          <strong>{live ? "메리 크리스마스" : "곧 크리스마스예요"}</strong>
        </span>
        <span className="xmas-fold">{open ? "접기" : "펼치기"}</span>
      </button>
      {open && (
        <div id="xmas-card-body" className="xmas-body">
          <p>{live
            ? "트리와 산타 모자로 사무실이 크리스마스 분위기예요. 특별 출석으로 추가 코인과 가상 현금을 받아 보세요."
            : "내일부터 26일까지 크리스마스 특별 출석과 시즌 꾸미기가 열려요."}</p>
          <ol className="xmas-gifts">
            {DAYS.map((day, i) => (
              <li key={day}>
                <span className="gift-ico" aria-hidden="true"><Icon name="gift" size={22} solid /></span>
                <b>{day}일</b>
                <small>코인 +{XMAS_REWARDS[i]}</small>
                <small>{(XMAS_CASH[i] / 10_000).toLocaleString("ko-KR")}만 원</small>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="xmas-snow" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
    </section>
  );
}
