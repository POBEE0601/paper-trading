import Chart from "../Chart";
import { Account, totalValue, START_CASH } from "../../../lib/portfolio";
import { won, signed, pct, tone } from "../../../lib/format";
import { maskNickname } from "../../../lib/nickname";

type Props = { nickname: string; account: Account; ai: Account; board: any; coins: number; curve: any[]; aiCurve: any[]; holiday: string | null; holidayLabel: string; xmasVisible: boolean };

export default function HomeView({ nickname, account, ai, board, coins, curve, aiCurve, holiday, holidayLabel, xmasVisible }: Props) {
  const rate = (a: Account) => (totalValue(a) / START_CASH - 1) * 100;
  const total = totalValue(account);
  const gain = total - START_CASH;
  const stocks = total - account.cash;

  return (
    <>
      {(holiday || xmasVisible) && (
        <section className="hero season-banner">
          <small>{holiday ? `${holidayLabel} 분위기` : "크리스마스 예고"}</small>
          <p>{holiday === "christmas" ? "트리와 산타 모자로 사무실이 크리스마스 분위기예요. 특별 출석으로 추가 코인을 받아 보세요."
            : holiday === "yearend" ? "한 해를 마무리하는 연말 분위기로 바뀌었어요. 새해 상품도 상점에서 볼 수 있어요."
            : holiday === "newyear" ? "새해 분위기예요. 올해도 가상 투자로 천천히 연습해 보세요."
            : "내일부터 26일까지 크리스마스 특별 출석과 시즌 꾸미기가 열려요."}</p>
        </section>
      )}
      <section className="hero">
        <small>{nickname}님의 총자산</small>
        <p className="big">{won(total)}</p>
        <p className={tone(gain)}>{signed(gain)} ({pct(rate(account))}%)</p>
        <dl className="facts">
          <dt>현금</dt><dd>{won(account.cash)}</dd>
          <dt>주식 평가금액</dt><dd>{won(stocks)}</dd>
          <dt>코인</dt><dd>{coins.toLocaleString("ko-KR")}</dd>
        </dl>
      </section>

      <section>
        <h2>나 vs AI 팀</h2>
        <div className="versus">
          <div><span>나</span><b className={tone(rate(account))}>{pct(rate(account))}%</b><small>{won(total)}</small></div>
          <div><span>AI 팀</span><b className={tone(rate(ai))}>{pct(rate(ai))}%</b><small>{won(totalValue(ai))}</small></div>
        </div>
      </section>

      <section id="ranking">
        {board ? (
          <>
            <div className="rank-head">
              <h2>{board.label} 랭킹</h2>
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
