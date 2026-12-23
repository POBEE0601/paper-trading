import dynamic from "next/dynamic";
import AiTeam, { Team } from "../AiTeam";
import { Account, totalValue, START_CASH } from "../../../lib/portfolio";
import { won, price, pct, tone } from "../../../lib/format";
import type { Wear } from "../../../lib/looks";
import type { Holiday } from "../../../lib/holiday";

const Office = dynamic(() => import("../Office"), { ssr: false, loading: () => <div className="office" /> });

type Props = {
  team: Team | null; quote: any; ai: Account; busy: boolean;
  looks: Wear[]; holiday: Holiday | null;
  onAnalyze: () => void; onSearch: () => void; onPick: (symbol: string) => void;
};

export default function OfficeView({ team, quote, ai, busy, looks, holiday, onAnalyze, onSearch, onPick }: Props) {
  const rate = (totalValue(ai) / START_CASH - 1) * 100;
  return (
    <>
      <section>
        <div className="head">
          <h2>AI 분석실</h2>
          {quote
            ? <button className="run" disabled={busy} onClick={onAnalyze}>{quote.name} 분석 맡기기</button>
            : <button className="run" disabled={busy} onClick={onSearch}>분석할 종목 고르기</button>}
        </div>
        <Office team={team} candles={quote?.candles} title={quote ? `${quote.name}  ${price(quote.price, quote.currency)}` : undefined} looks={looks} holiday={holiday} />
        <small>끌어서 사무실을 돌려볼 수 있어요.</small>
        <p role="status" className="note">{team?.note}</p>
        <AiTeam team={team} />
        <small>정해진 규칙으로 계산하는 연습용 의견이며 수익을 보장하지 않아요. 뉴스·공시는 아직 보지 않아요.</small>
      </section>

      <section>
        <div className="head"><h2>AI 팀 계좌</h2><b className={tone(rate)}>{pct(rate)}%</b></div>
        <small>총자산 {won(totalValue(ai))}. 팀장이 매수 의견을 내면 총자산의 10%까지 사고, 매도 의견이면 모두 팔아요.</small>
        {ai.holdings.length ? (
          <div className="chips">
            <small>보유 종목 (눌러서 다시 분석)</small>
            {ai.holdings.map((h) => <button key={h.symbol} disabled={busy} onClick={() => onPick(h.symbol)}>{h.name} {h.qty}주</button>)}
          </div>
        ) : <p className="empty">AI 팀은 아직 보유한 종목이 없어요.</p>}
      </section>
    </>
  );
}
