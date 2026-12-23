import { useState } from "react";
import Chart from "../Chart";
import Icon from "../Icon";
import { Account } from "../../../lib/portfolio";
import { won, price, signed, pct, tone } from "../../../lib/format";

type Props = {
  quote: any; account: Account; busy: boolean;
  onPick: (symbol: string) => void; onTrade: (side: "buy" | "sell", qty: number) => void;
  onRefresh: () => void; onSearch: () => void;
};

export default function StockView({ quote, account, busy, onPick, onTrade, onRefresh, onSearch }: Props) {
  const [qty, setQty] = useState("1");
  const [tab, setTab] = useState("hold");

  const held = account.holdings.find((h) => h.symbol === quote?.symbol)?.qty ?? 0;
  const closes = quote?.candles ?? [];
  const change = closes.length > 1 ? quote.price - closes.at(-2).close : 0;
  const unit = quote ? quote.price * quote.fx : 0;
  const maxQty = unit ? Math.floor(account.cash / (unit * 1.003)) : 0;
  const TABS = [["hold", `보유 ${account.holdings.length}`], ["trades", "거래 내역"]];

  return (
    <>
      <section>
        {quote ? (
          <>
            <div className="head">
              <div><h2>{quote.name}</h2><small>{quote.symbol.split(".")[0]}</small></div>
              <button className="icon-btn" aria-label="시세 새로고침" disabled={busy} onClick={onRefresh}><Icon name="refresh" size={20} /></button>
            </div>
            <p className={`price ${tone(change)}`}>{price(quote.price, quote.currency)}</p>
            <p className={tone(change)}>{change > 0 ? "▲" : change < 0 ? "▼" : ""} {price(Math.abs(change), quote.currency)} ({closes.length > 1 ? ((change / closes.at(-2).close) * 100).toFixed(2) : "0.00"}%)</p>
            <Chart type="candle" data={quote.candles} decimals={quote.currency === "USD" ? 2 : 0} />
            <small>{new Date(quote.time).toLocaleString("ko-KR")} 기준{quote.currency === "USD" && ` · 환율 ${quote.fx.toFixed(1)}원`} · 지연될 수 있어요.</small>
            <div className="order">
              <label>수량<input type="number" inputMode="numeric" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
              <div className="ratio">{[10, 25, 50, 100].map((n) => <button key={n} disabled={!maxQty} onClick={() => setQty(String(Math.max(1, Math.floor((maxQty * n) / 100))))}>{n}%</button>)}</div>
              <dl>
                <dt>예상 금액</dt><dd>{won(unit * (Number(qty) || 0))}</dd>
                <dt>주문 가능</dt><dd>{won(account.cash)}</dd>
                <dt>보유</dt><dd>{held}주</dd>
              </dl>
              <button className="buy" disabled={busy} onClick={() => onTrade("buy", Number(qty))}>매수</button>
              <button className="sell" disabled={busy || !held} onClick={() => onTrade("sell", Number(qty))}>매도</button>
            </div>
          </>
        ) : (
          <div className="empty-hero">
            <Icon name="search" size={32} />
            <p>거래할 종목을 찾아보세요</p>
            <small>회사명, 종목코드, 티커 모두 검색돼요.</small>
            <button className="run" onClick={onSearch}>종목 검색</button>
          </div>
        )}
      </section>

      <section>
        <div className="tabs" role="tablist">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        {tab === "hold" && (account.holdings.length ? (
          <div className="scroll"><table>
            <thead><tr><th>종목</th><th>수량</th><th>현재가</th><th>평가금액</th><th>손익</th></tr></thead>
            <tbody>{account.holdings.map((h) => {
              const value = h.qty * h.price * h.fx;
              return (
                <tr key={h.symbol}>
                  <td><button className="link" onClick={() => onPick(h.symbol)}>{h.name}</button></td>
                  <td>{h.qty}</td><td>{price(h.price, h.currency)}</td><td>{won(value)}</td>
                  <td className={tone(value - h.cost)}>{signed(value - h.cost)} ({pct((value / h.cost - 1) * 100)}%)</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <p className="empty">아직 보유한 종목이 없어요.</p>)}
        {tab === "trades" && (account.trades.length ? (
          <div className="scroll"><table>
            <thead><tr><th>시각</th><th>구분</th><th>종목</th><th>수량</th><th>체결가</th><th>정산금액</th><th>실현손익</th></tr></thead>
            <tbody>{account.trades.map((t, i) => (
              <tr key={i}>
                <td>{new Date(t.at).toLocaleString("ko-KR")}</td>
                <td className={t.side === "buy" ? "up" : "down"}>{t.side === "buy" ? "매수" : "매도"}</td>
                <td>{t.name}</td><td>{t.qty}</td><td>{price(t.price, t.currency)}</td><td>{won(t.amount)}</td>
                <td className={tone(t.profit ?? 0)}>{t.profit == null ? "-" : signed(t.profit)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="empty">거래 내역이 없어요.</p>)}
      </section>
    </>
  );
}
