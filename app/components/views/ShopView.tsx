"use client";
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { thumbOf } from "../thumb";
import type { Slot } from "../../../lib/looks";
import type { GameView } from "../../../lib/game";

function Thumb({ slot, id, color, name }: { slot: Slot; id: string; color: string; name: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSrc(thumbOf(slot, id)), 0);
    return () => clearTimeout(t);
  }, [slot, id]);
  return (
    <span className="thumb" style={{ "--tint": color } as React.CSSProperties}>
      {src ? <img src={src} alt={name} width={112} height={112} /> : <span className="swatch" style={{ background: color }} aria-hidden="true" />}
    </span>
  );
}

const SLOTS = [["hair", "헤어"], ["shirt", "상의"], ["pants", "하의"], ["acc", "액세서리"]] as const;
const NAMES = ["차트 담당", "재무 담당", "시황 담당", "팀장"];

type Props = {
  game: GameView; busy: boolean;
  onDaily: () => void; onBuy: (id: string) => void; onWear: (member: number, id: string) => void;
};

export default function ShopView({ game, busy, onDaily, onBuy, onWear }: Props) {
  const [slot, setSlot] = useState<(typeof SLOTS)[number][0]>("hair");
  const [member, setMember] = useState(0);
  const wear = game.looks.wear[member];
  const items = game.catalog.filter((i) => i.slot === slot);

  return (
    <>
      <section className="hero">
        <small>내 코인</small>
        <p className="big">{game.coins.toLocaleString("ko-KR")}</p>
        <p>코인으로 팀원 외형을 바꿔요. 산 아이템은 계속 가지고, 시즌 상품은 해당 날짜에만 살 수 있어요. 코인은 현금으로 바꿀 수 없어요.</p>
        <button className="run" onClick={onDaily}>출석·미션 보기</button>
      </section>

      <section>
        <h2>직원 꾸미기</h2>
        <div className="chips">
          {NAMES.map((n, i) => <button key={n} className={member === i ? "run" : ""} onClick={() => setMember(i)}>{n}</button>)}
        </div>
        <div className="tabs" role="tablist">
          {SLOTS.map(([id, label]) => <button key={id} role="tab" aria-selected={slot === id} onClick={() => setSlot(id)}>{label}</button>)}
        </div>
        <div className="shelf">
          {items.map((item) => {
            const on = wear[slot] === item.id;
            return (
              <div key={item.id} className={`slot open${on ? " on" : ""}`}>
                <Thumb slot={slot} id={item.id} color={item.color} name={item.name} />
                <span className="item-name">{item.name}</span>
                {item.owned
                  ? <button className={on ? "run" : ""} disabled={busy || on} onClick={() => onWear(member, item.id)}>{on ? "착용 중" : "입히기"}</button>
                  : item.open
                    ? <button disabled={busy || game.coins < item.price} onClick={() => onBuy(item.id)}>코인 {item.price}</button>
                    : <small>시즌 한정</small>}
              </div>
            );
          })}
        </div>
        {!items.length && <p className="empty">이 칸에 보여 줄 상품이 없어요.</p>}
      </section>

      <section>
        <h2>사무실 꾸미기</h2>
        <small>책상, 바닥, 벽, 소품은 이어서 열 예정이에요. 크리스마스·연말·새해에는 날짜에 맞춰 사무실이 먼저 꾸며져요.</small>
        <div className="shelf">
          {["책상", "바닥", "벽지", "화분·소품"].map((name) => (
            <div key={name} className="slot" aria-disabled="true"><Icon name="lock" size={20} /><span>{name}</span><small>준비 중</small></div>
          ))}
        </div>
      </section>
    </>
  );
}
