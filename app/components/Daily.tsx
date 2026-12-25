"use client";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "./Icon";
import type { GameView } from "../../lib/game";

type Props = {
  game: GameView; open: boolean; busy: boolean;
  onOpen: () => void; onClose: () => void;
  onAttend: () => void; onClaim: (id: string) => void; onXmas: () => void;
  onReward: (kind: "weekly" | "badge", id: string) => void;
};

// 오른쪽 아래에 떠다니는 동그란 버튼과, 누르면 열리는 출석·미션 패널
export default function Daily({ game, open, busy, onOpen, onClose, onAttend, onClaim, onXmas, onReward }: Props) {
  const [view, setView] = useState<"daily" | "weekly" | "badge">("daily");
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const xmasTodo = game.xmas.open && !game.xmas.checkedToday;
  const claimable = (list: { done: boolean; claimed: boolean }[]) => list.filter((x) => x.done && !x.claimed).length;
  const weeklyN = claimable(game.weekly), badgeN = claimable(game.badges);
  const todo = !game.checkedToday || xmasTodo || game.missions.some((m) => m.done && !m.claimed) || weeklyN > 0 || badgeN > 0;

  return (
    <>
      <button className={`fab${todo ? " todo" : ""}`} aria-label={todo ? "출석 체크 (받을 보상이 있어요)" : "출석 체크"} onClick={onOpen}>
        <Icon name="gift" size={26} />
        {todo && <span className="fab-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div className="sheet-wrap" onClick={onClose}>
          <aside className="sheet" role="dialog" aria-modal="true" aria-label="출석 체크" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grip" aria-hidden="true" />
            <header className="sheet-head">
              <span className="avatar coin" aria-hidden="true"><Icon name="coin" size={26} /></span>
              <div><h2>출석 체크</h2><small>내 코인 <b className="coins">{game.coins.toLocaleString("ko-KR")}</b></small></div>
              <button className="icon-btn" aria-label="닫기" onClick={onClose}><Icon name="x" /></button>
            </header>

            <div className="tabs" role="tablist" style={{ margin: "0 16px 10px" }}>
              <button role="tab" aria-selected={view === "daily"} onClick={() => setView("daily")}>출석·오늘</button>
              <button role="tab" aria-selected={view === "weekly"} onClick={() => setView("weekly")}>주간 미션{weeklyN ? ` ${weeklyN}` : ""}</button>
              <button role="tab" aria-selected={view === "badge"} onClick={() => setView("badge")}>업적{badgeN ? ` ${badgeN}` : ""}</button>
            </div>

            {view === "weekly" && (
              <div className="sheet-body">
                <section className="inner">
                  <h3>이번 주 미션</h3>
                  <small>월요일 0시(한국 시간)에 새로 시작해요. 조건을 채우면 코인을 받을 수 있어요.</small>
                  <ul className="goals">
                    {game.weekly.map((m) => <Goal key={m.id} g={m} busy={busy} onGet={() => onReward("weekly", m.id)} />)}
                  </ul>
                </section>
              </div>
            )}

            {view === "badge" && (
              <div className="sheet-body">
                <section className="inner">
                  <h3>업적 배지 <small>{game.badges.filter((b) => b.claimed).length}/{game.badges.length}</small></h3>
                  <small>조건을 채우고 "받기"를 누르면 배지와 코인을 받아요. 배지는 한 번만 받을 수 있어요.</small>
                  <ul className="goals badges">
                    {game.badges.map((m) => <Goal key={m.id} g={m} busy={busy} badge onGet={() => onReward("badge", m.id)} />)}
                  </ul>
                </section>
              </div>
            )}

            {view === "daily" && <div className="sheet-body">
              {game.xmas.visible && (
                <section className="inner xmas-attend">
                  <h3>크리스마스 특별 출석</h3>
                  <p className="streak">{game.xmas.complete ? "사흘 출석 완료! 산타 모자를 받았어요" : game.xmas.open ? (game.xmas.checkedToday ? "오늘 특별 출석 완료!" : "트리 앞 도장을 찍고 코인과 가상 현금을 받아요") : "내일(24일)부터 26일까지 특별 출석이 열려요"}</p>
                  <ol className="stamps xmas-stamps">
                    {game.xmas.days.map((d, i) => (
                      <li key={d} className={`${game.xmas.checked[i] ? "done" : ""}${game.xmas.open && !game.xmas.checkedToday && d === game.xmas.days.find((x) => !game.xmas.checked[game.xmas.days.indexOf(x)]) ? " next" : ""}`}>
                        <span className="stamp">{game.xmas.checked[i] ? <Icon name="check" size={18} /> : `+${game.xmas.rewards[i]}`}</span>
                        <small>{Number(d.slice(8))}일</small>
                        <small>{(game.xmas.cashRewards[i] / 10_000).toLocaleString("ko-KR")}만 원</small>
                      </li>
                    ))}
                  </ol>
                  <button className="run big-btn" disabled={busy || !game.xmas.open || game.xmas.checkedToday} onClick={onXmas}>
                    {!game.xmas.open ? "24일에 열려요" : game.xmas.checkedToday ? "오늘 특별 출석 완료" : `특별 출석하고 코인 +${game.xmas.nextReward} · ${(game.xmas.nextCash / 10_000).toLocaleString("ko-KR")}만 원`}
                  </button>
                  <small>일반 출석과 따로 받아요. 24일 100만 원, 25일 500만 원, 26일 300만 원의 가상 현금과 코인을 함께 드려요. 사흘을 모두 채우면 산타 모자도 드려요.</small>
                </section>
              )}

              <section className="inner">
                <p className="streak">{game.checkedToday ? <>오늘 출석 완료! 연속 <b>{game.streak}일째</b></> : game.streak ? <>연속 <b>{game.streak}일째</b>, 오늘도 도장을 찍어요</> : "오늘 첫 도장을 찍어 보세요"}</p>
                <ol className="stamps">
                  {game.rewards.map((r, i) => {
                    const done = i < game.stamped;
                    const next = !game.checkedToday && i === game.stamped;
                    return (
                      <li key={i} className={`${done ? "done" : ""}${next ? " next" : ""}${i === game.rewards.length - 1 ? " last" : ""}`}>
                        <span className="stamp">{done ? <Icon name="check" size={18} /> : `+${r}`}</span>
                        <small>{i + 1}일</small>
                      </li>
                    );
                  })}
                </ol>
                <button className="run big-btn" disabled={busy || game.checkedToday} onClick={onAttend}>
                  {game.checkedToday ? "오늘 출석 완료" : `출석하고 코인 +${game.nextReward}`}
                </button>
                <small>하루에 한 번, 한국 시간 0시에 새로 시작해요. 하루 건너뛰면 1일째부터 다시 시작해요.</small>
              </section>

              <section className="inner">
                <h3>오늘의 미션</h3>
                <ul className="missions">
                  {game.missions.map((m) => (
                    <li key={m.id}>
                      <div><b>{m.title}</b><small>코인 +{m.reward}</small></div>
                      {m.claimed ? <span className="tag-done">받음</span>
                        : m.done ? <button className="run" disabled={busy} onClick={() => onClaim(m.id)}>받기</button>
                        : <span className="tag-wait">진행 중</span>}
                    </li>
                  ))}
                </ul>
                <small>코인은 상점에서 직원을 꾸미는 데 쓰고, 현금으로 바꿀 수 없어요.</small>
              </section>
            </div>}
          </aside>
        </div>
      )}
    </>
  );
}

type Goal = GameView["weekly"][number];

function Goal({ g, busy, badge, onGet }: { g: Goal; busy: boolean; badge?: boolean; onGet: () => void }) {
  const pctDone = Math.round((g.progress / g.goal) * 100);
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  return (
    <li className={`goal${g.claimed ? " got" : g.done ? " ready" : ""}${badge ? " is-badge" : ""}`}>
      <span className="goal-ico"><Icon name={g.icon as IconName} size={22} solid={g.done} /></span>
      <div className="goal-main">
        <b>{g.title}</b>
        <small>{g.desc}</small>
        {!g.claimed && <div className="goal-bar" role="progressbar" aria-valuenow={pctDone} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pctDone}%` }} /></div>}
        {!g.claimed && <small>{fmt(g.progress)} / {g.goal}</small>}
      </div>
      {g.claimed ? <span className="tag-done">받음</span>
        : g.done ? <button className="run" disabled={busy} onClick={onGet}>코인 +{g.reward}</button>
        : <span className="tag-wait">+{g.reward}</span>}
    </li>
  );
}
