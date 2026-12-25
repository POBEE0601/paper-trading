"use client";
import { useEffect, useState } from "react";
import Chart from "../Chart";
import Icon from "../Icon";
import { ageLabel, quoteAgeSec } from "../../../lib/naver-quote";
import { Account, avgPrice, freeQty } from "../../../lib/portfolio";
import { won, price, signed, pct, tone } from "../../../lib/format";
import { MARKET_KINDS, type MarketKind, type MarketRegion, type MarketRow } from "../../../lib/market";

type Props = {
  quote: any; account: Account; busy: boolean;
  onPick: (symbol: string) => void; onTrade: (side: "buy" | "sell", qty: number) => void;
  onRefresh: () => void; onSearch: () => void;
  onReserve: (qty: number, target: number) => void; onCancel: (id: string) => void;
};

const compact = (n: number, currency: string) => {
  if (currency === "USD") return n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : `$${Math.round(n).toLocaleString("en-US")}`;
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}조`;
  if (n >= 1e8) return `${(n / 1e8).toFixed(0)}억`;
  return n.toLocaleString("ko-KR");
};

export default function StockView({ quote, account, busy, onPick, onTrade, onRefresh, onSearch, onReserve, onCancel }: Props) {
  const [qty, setQty] = useState("1");
  const [tab, setTab] = useState("hold");
  const [kind, setKind] = useState<MarketKind>("value");
  const [region, setRegion] = useState<MarketRegion>("kr");
  const [rows, setRows] = useState<MarketRow[] | null>(null);
  const [marketError, setMarketError] = useState("");
  const [target, setTarget] = useState("");
  const [openMarket, setOpenMarket] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try { if (localStorage.getItem("market-open") === "1") setOpenMarket(true); } catch {}
  }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  const toggleMarket = () => setOpenMarket((v) => { try { localStorage.setItem("market-open", v ? "0" : "1"); } catch {} return !v; });

  useEffect(() => {
    if (!openMarket) return;
    const ctrl = new AbortController();
    setRows(null); setMarketError("");
    fetch(`/api/market?kind=${kind}&region=${region}`, { signal: ctrl.signal })
      .then(async (r) => { const b = await r.json(); if (!r.ok) throw new Error(b.error); setRows(b.rows); })
      .catch((e) => { if (e.name !== "AbortError") setMarketError(e.message || "목록을 불러오지 못했어요."); });
    return () => ctrl.abort();
  }, [kind, region, openMarket]);

  const held = account.holdings.find((h) => h.symbol === quote?.symbol)?.qty ?? 0;
  const free = quote ? freeQty(account, quote.symbol) : 0;
  const closes = quote?.candles ?? [];
  const change = closes.length > 1 ? quote.price - closes.at(-2).close : 0;
  const unit = quote ? quote.price * quote.fx : 0;
  const maxQty = unit ? Math.floor(account.cash / (unit * 1.003)) : 0;
  const TABS = [["hold", `보유 ${account.holdings.length}`], ["orders", `예약 ${(account.orders ?? []).length}`], ["trades", "거래 내역"]];

  return (
    <>
      <section className="market-card">
        <div className="head">
          <button type="button" className="fold-head" aria-expanded={openMarket} aria-controls="market-body" onClick={toggleMarket}>
            <h2>시장 둘러보기</h2>
            <span className="fold-chip">{openMarket ? "접기" : "펼치기"}<Icon name="chevron" size={16} /></span>
          </button>
          <button className="run" onClick={onSearch}>종목 검색</button>
        </div>
        {openMarket && (
          <div id="market-body" className="market-body">
            <div className="chips">
              <button className={region === "kr" ? "run" : ""} onClick={() => setRegion("kr")}>국내</button>
              <button className={region === "us" ? "run" : ""} onClick={() => setRegion("us")}>미국</button>
            </div>
            <div className="tabs" role="tablist">
              {MARKET_KINDS.map((k) => <button key={k.id} role="tab" aria-selected={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
            </div>
            {marketError ? <p className="empty">{marketError}</p> : !rows ? <p className="empty">목록을 불러오는 중...</p> : (
              <div className="scroll"><table className="market">
                <thead><tr><th>종목</th><th>현재가</th><th>등락</th><th>{kind === "value" ? "거래대금" : "거래량"}</th></tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.symbol}>
                    <td><button className="link" disabled={busy} onClick={() => onPick(r.symbol)}>{r.name}</button><small className="market-tag"> {r.market}</small></td>
                    <td>{price(r.price, r.currency)}</td>
                    <td className={tone(r.pct)}>{r.pct > 0 ? "+" : ""}{pct(r.pct)}%</td>
                    <td>{kind === "value" ? compact(r.value, r.currency) : compact(r.volume, "KRW")}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
            <small>목록에서 종목을 누르면 바로 시세를 보고 거래할 수 있어요. 시세는 지연될 수 있어요.</small>
          </div>
        )}
      </section>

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
            <small>{new Date(quote.time).toLocaleString("ko-KR")} 기준 · <b className={quoteAgeSec(quote.time, now) > 600 ? "stale" : ""}>{ageLabel(quoteAgeSec(quote.time, now))}</b> 시세{quote.source === "naver" ? " (네이버)" : ""}{quote.currency === "USD" && ` · 환율 ${quote.fx.toFixed(1)}원`} · 지연될 수 있어요.</small>
            <div className="order">
              <label>수량<input type="number" inputMode="numeric" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
              <div className="ratio">{[10, 25, 50, 100].map((n) => <button key={n} disabled={!maxQty} onClick={() => setQty(String(Math.max(1, Math.floor((maxQty * n) / 100))))}>{n}%</button>)}</div>
              <dl>
                <dt>예상 금액</dt><dd>{won(unit * (Number(qty) || 0))}</dd>
                <dt>주문 가능</dt><dd>{won(account.cash)}</dd>
                <dt>보유</dt><dd>{held}주{held !== free ? ` · 매도 가능 ${free}주` : ""}</dd>
              </dl>
              <button className="buy" disabled={busy} onClick={() => onTrade("buy", Number(qty))}>매수</button>
              <button className="sell" disabled={busy || !free} onClick={() => onTrade("sell", Number(qty))}>매도</button>
            </div>
            {held > 0 && (
              <div className="reserve">
                <h3>예약 매도</h3>
                <label>목표가<input type="number" inputMode="decimal" min="0" step={quote.currency === "USD" ? "0.01" : "1"} value={target} placeholder={String(quote.price)} onChange={(e) => setTarget(e.target.value)} /></label>
                <button className="sell" disabled={busy || !free} onClick={() => onReserve(Number(qty), Number(target))}>이 가격 이상이면 팔기</button>
                <small>현재가가 목표가 이상이 되면, 앱을 열거나 새로고침할 때 서버 시세로 팔아요. 예약 수량은 그동안 바로 팔 수 없어요.</small>
              </div>
            )}
          </>
        ) : (
          <div className="empty-hero">
            <Icon name="search" size={32} />
            <p>위 목록에서 고르거나 종목을 검색하세요</p>
            <small>거래대금, 거래량, 급상승, 급하락 종목을 둘러본 뒤 바로 거래할 수 있어요.</small>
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
            <thead><tr><th>종목</th><th>수량</th><th>평단가</th><th>평가금액</th><th>손익</th></tr></thead>
            <tbody>{account.holdings.map((h) => {
              const value = h.qty * h.price * h.fx;
              return (
                <tr key={h.symbol}>
                  <td><button className="link" onClick={() => onPick(h.symbol)}>{h.name}</button></td>
                  <td>{h.qty}</td><td>{price(avgPrice(account, h.symbol), h.currency)}</td><td>{won(value)}</td>
                  <td className={tone(value - h.cost)}>{signed(value - h.cost)} ({pct((value / h.cost - 1) * 100)}%)</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <p className="empty">아직 보유한 종목이 없어요.</p>)}
        {tab === "orders" && ((account.orders ?? []).length ? (
          <div className="scroll"><table>
            <thead><tr><th>종목</th><th>수량</th><th>목표가</th><th></th></tr></thead>
            <tbody>{(account.orders ?? []).map((o) => (
              <tr key={o.id}>
                <td><button className="link" onClick={() => onPick(o.symbol)}>{o.name}</button></td>
                <td>{o.qty}</td><td>{price(o.target, o.currency)}</td>
                <td><button disabled={busy} onClick={() => onCancel(o.id)}>취소</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <p className="empty">걸어 둔 예약 매도가 없어요.</p>)}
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
