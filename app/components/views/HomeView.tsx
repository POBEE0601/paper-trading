import Chart from "../Chart";
import XmasBanner from "../XmasBanner";
import Icon, { type IconName } from "../Icon";
import type { Tab } from "../Dock";
import { Account, totalValue, stockStats, START_CASH } from "../../../lib/portfolio";
import { won, signed, pct, tone } from "../../../lib/format";
import { maskNickname } from "../../../lib/nickname";

type Props = {
  nickname: string; account: Account; ai: Account; board: any; coins: number; curve: any[]; aiCurve: any[];
  holiday: string | null; holidayLabel: string; xmasVisible: boolean;
  onGo: (tab: Tab) => void; onDaily: () => void;
};

const QUICK: { tab: Tab | "daily"; label: string; hint: string; icon: IconName }[] = [
  { tab: "stock", label: "주식 거래", hint: "시세·매매", icon: "stock" },
  { tab: "office", label: "AI 분석", hint: "팀에게 맡기기", icon: "bot" },
  { tab: "shop", label: "꾸미기", hint: "직원 옷 쇼핑", icon: "shop" },
  { tab: "daily", label: "출석·미션", hint: "코인 받기", icon: "calendar" },
];

export default function HomeView({ nickname, account, ai, board, coins, curve, aiCurve, holiday, holidayLabel, xmasVisible, onGo, onDaily }: Props) {
  const rate = (a: Account) => (totalValue(a) / START_CASH - 1) * 100;
  const total = totalValue(account);
  const st = stockStats(account);
  const bonus = account.bonus ?? 0;
  const stocks = total - account.cash;
  const stockShare = total > 0 ? (stocks / total) * 100 : 0;
  const mine = st.rate, theirs = rate(ai);
  const scale = Math.max(5, Math.abs(mine), Math.abs(theirs));

  return (
    <>
      <header className="greet">
        <div><small>오늘도 연습해 볼까요?</small><h2>{nickname}님</h2></div>
        <button className="coin-pill" onClick={onDaily} aria-label="출석·미션 열기"><Icon name="coin" size={18} solid /> {coins.toLocaleString("ko-KR")}</button>
      </header>

      {(holiday === "christmas" || (!holiday && xmasVisible)) && <XmasBanner live={holiday === "christmas"} />}
      {(holiday === "yearend" || holiday === "newyear") && (
        <section className="hero season-banner">
          <small>{holidayLabel} 분위기</small>
          <p>{holiday === "yearend" ? "한 해를 마무리하는 연말 분위기로 바뀌었어요. 새해 상품도 상점에서 볼 수 있어요."
            : "새해 분위기예요. 올해도 가상 투자로 천천히 연습해 보세요."}</p>
        </section>
      )}

      <section className="hero asset">
        <small>총자산</small>
        <p className="big">{won(total)}</p>
        <div className="rate-row">
          <span className={`rate-pill ${tone(st.gain)}`}>주식 수익률 : {st.rate > 0 ? "+" : ""}{pct(st.rate)}%</span>
          <span className={tone(st.gain)}>{signed(st.gain)}</span>
        </div>
        <div className="alloc" role="img" aria-label={`현금 ${100 - Math.round(stockShare)}%, 주식 ${Math.round(stockShare)}%`}>
          <i style={{ width: `${100 - stockShare}%`, background: "var(--sub)", opacity: 0.55 }} />
          {stockShare > 0 && <i style={{ width: `${stockShare}%`, background: "var(--accent)" }} />}
        </div>
        <div className="tiles">
          <div><span><Icon name="wallet" size={16} /> 현금</span><b>{won(account.cash)}</b></div>
          <div><span><Icon name="stock" size={16} /> 주식</span><b>{won(stocks)}</b></div>
        </div>
        {bonus > 0 && <small>이벤트로 받은 가상 현금 {won(bonus)}은 수익률 계산에서 뺐어요.</small>}
      </section>

      <nav className="quick" aria-label="바로가기">
        {QUICK.map((q) => (
          <button key={q.label} onClick={() => (q.tab === "daily" ? onDaily() : onGo(q.tab))}>
            <span className="quick-ico"><Icon name={q.icon} size={24} solid /></span>
            <b>{q.label}</b><small>{q.hint}</small>
          </button>
        ))}
      </nav>

      <section>
        <h2 className="h-ico"><Icon name="bot" size={18} solid /> 나 vs AI 팀</h2>
        {[["나", mine], ["AI 팀", theirs]].map(([name, v]) => (
          <div className="vs-row" key={name as string}>
            <span>{name}</span>
            <div className="vs-bar"><i className={(v as number) >= 0 ? "pos" : "neg"} style={{ width: `${Math.max(2, (Math.abs(v as number) / scale) * 100)}%` }} /></div>
            <b className={tone(v as number)}>{(v as number) > 0 ? "+" : ""}{pct(v as number)}%</b>
          </div>
        ))}
        <small>수익률은 시작 금액 기준이고, 나는 이벤트 현금을 뺀 주식 수익률이에요.</small>
      </section>

      <section id="ranking">
        {board ? (
          <>
            <div className="rank-head">
              <h2 className="h-ico"><Icon name="trophy" size={18} solid /> {board.label} 랭킹</h2>
              <small>시즌 시작 때 총자산 대비 수익률이에요. 이번 시즌에 {board.minTrades}번 이상 거래하면 순위에 올라가요.</small>
            </div>
            <p className="rank-me">
              {board.me.excluded ? <>이번 시즌은 <b>초기화로 순위에서 제외</b>됐어요. 다음 시즌에 다시 참가할 수 있어요</> : board.me.rank ? <>내 순위 <b>{board.me.rank}위</b></> : board.me.qualified ? <>내 순위 <b>50위 밖</b></> : <>순위에 오르려면 <b>{board.minTrades - board.me.trades}번</b> 더 거래해야 해요</>}
              {!board.me.excluded && <>{" · "}<span className={tone(board.me.pct)}>{board.me.pct > 0 ? "+" : ""}{pct(board.me.pct)}%</span> · 거래 {board.me.trades}회</>}
            </p>
            {board.board.length ? (
              <div className="scroll"><table className="rank">
                <thead><tr><th>순위</th><th>닉네임</th><th>수익률</th><th>거래</th></tr></thead>
                <tbody>{board.board.map((r: any) => (
                  <tr key={r.rank} className={r.me ? "me" : ""}>
                    <td>{r.rank}</td><td>{maskNickname(r.nickname)}{r.me && " (나)"}</td>
                    <td className={tone(r.pct)}>{r.pct > 0 ? "+" : ""}{pct(r.pct)}%</td><td>{r.trades}회</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <p className="empty">아직 순위에 오른 사람이 없어요. 첫 번째가 되어 보세요.</p>}
            <small>수익률은 각자 마지막으로 접속하거나 거래하거나 새로고침했을 때의 시세 기준이에요. 시즌은 매달 1일(한국 시간)에 새로 시작해요.</small>
          </>
        ) : <><h2>시즌 랭킹</h2><p className="empty">불러오는 중...</p></>}
      </section>

      <section>
        <h2>자산 변화</h2>
        {curve.length || aiCurve.length ? (
          <><Chart type="area" data={curve} rival={aiCurve} /><small>보라색은 나, 빨간색은 AI 팀. 앱을 열거나 새로고침한 날만 기록돼요.</small></>
        ) : <p className="empty">첫 주문부터 날짜별 총자산이 기록돼요.</p>}
      </section>
    </>
  );
}
