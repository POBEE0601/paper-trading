"use client";
import { useEffect } from "react";
import Icon from "./Icon";
import { Account, totalValue, stockStats, START_CASH } from "../../lib/portfolio";
import { won, signed, pct, tone } from "../../lib/format";

const PALETTE = ["#7c6cf6", "#2dd4bf", "#f59e0b", "#f43f5e", "#38bdf8", "#a3e635"];

type Props = {
  open: boolean; onClose: () => void;
  nickname: string; email: string;
  account: Account; ai: Account; coins: number;
  busy: boolean; onReset: () => void; onLogout: () => void;
};

export default function MyPage({ open, onClose, nickname, email, account, ai, coins, busy, onReset, onLogout }: Props) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;

  const total = totalValue(account);
  const st = stockStats(account);
  const gain = st.gain;
  const rate = (a: Account) => (totalValue(a) / START_CASH - 1) * 100;
  const parts = [
    { key: "cash", name: "현금", value: account.cash, color: "var(--sub)", gain: null as number | null },
    ...account.holdings.map((h, i) => { const value = h.qty * h.price * h.fx; return { key: h.symbol, name: h.name, value, color: PALETTE[i % PALETTE.length], gain: value - h.cost }; }),
  ];
  const sum = parts.reduce((s, p) => s + p.value, 0) || 1;
  const stocks = sum - account.cash;

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-label="마이페이지" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <header className="sheet-head">
          <span className="avatar" aria-hidden="true">{nickname.slice(0, 1)}</span>
          <div><h2>{nickname}</h2><small>{email}</small></div>
          <button className="icon-btn" aria-label="닫기" onClick={onClose}><Icon name="x" /></button>
        </header>

        <div className="sheet-body">
          <section className="inner">
            <small>총자산</small>
            <p className="big">{won(total)}</p>
            <p className={tone(gain)}>주식 수익률 : {st.rate > 0 ? "+" : ""}{pct(st.rate)}% ({signed(gain)})</p>
            <dl className="facts">
              <dt>현금</dt><dd>{won(account.cash)}</dd>
              {(account.bonus ?? 0) > 0 && <><dt>이벤트 지급 현금</dt><dd>{won(account.bonus ?? 0)}</dd></>}
              <dt>주식 평가금액</dt><dd>{won(stocks)}</dd>
              <dt>코인</dt><dd>{coins.toLocaleString("ko-KR")}</dd>
              <dt>AI 팀 수익률</dt><dd className={tone(rate(ai))}>{pct(rate(ai))}%</dd>
            </dl>
          </section>

          <section className="inner">
            <h3>자산 포트폴리오</h3>
            <div className="alloc" role="img" aria-label="자산 비중">
              {parts.filter((p) => p.value > 0).map((p) => <i key={p.key} style={{ width: `${(p.value / sum) * 100}%`, background: p.color }} />)}
            </div>
            <ul className="alloc-list">
              {parts.map((p) => (
                <li key={p.key}>
                  <span className="dot" style={{ background: p.color }} />
                  <span className="nm">{p.name}</span>
                  <span className="pc">{((p.value / sum) * 100).toFixed(1)}%</span>
                  <span className="vl">{won(p.value)}</span>
                  {p.gain != null && <span className={`gn ${tone(p.gain)}`}>{signed(p.gain)}</span>}
                </li>
              ))}
            </ul>
            {!account.holdings.length && <small>아직 보유한 종목이 없어요. 주식 메뉴에서 첫 주문을 해 보세요.</small>}
          </section>

          <section className="inner">
            <h3>계정</h3>
            <div className="actions">
              <button className="danger" disabled={busy} onClick={onReset}><Icon name="refresh" size={18} />계좌 초기화</button>
              <button disabled={busy} onClick={onLogout}><Icon name="logout" size={18} />로그아웃</button>
            </div>
            <small>초기화하면 내 계좌와 AI 계좌가 처음 상태로 돌아가요. 이번 시즌에 거래했다면 이번 시즌 랭킹에서는 제외돼요.</small>
          </section>
        </div>
      </aside>
    </div>
  );
}
