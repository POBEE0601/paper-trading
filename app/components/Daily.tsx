"use client";
import { useEffect } from "react";
import Icon from "./Icon";
import type { GameView } from "../../lib/game";

type Props = {
  game: GameView; open: boolean; busy: boolean;
  onOpen: () => void; onClose: () => void;
  onAttend: () => void; onClaim: (id: string) => void;
};

// 오른쪽 아래에 떠다니는 동그란 버튼과, 누르면 열리는 출석·미션 패널
export default function Daily({ game, open, busy, onOpen, onClose, onAttend, onClaim }: Props) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const todo = !game.checkedToday || game.missions.some((m) => m.done && !m.claimed);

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

            <div className="sheet-body">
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
                <small>코인은 곧 열리는 상점에서 직원과 사무실을 꾸미는 데 쓰고, 현금으로 바꿀 수 없어요.</small>
              </section>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
