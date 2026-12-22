"use client";
import { useEffect, useMemo, useState } from "react";
import Chart from "./components/Chart";
import AiTeam, { Team } from "./components/AiTeam";
import Search from "./components/Search";
import AuthPanel from "./components/AuthPanel";
import dynamic from "next/dynamic";
import { aiTrade, chartAgent, financeAgent, leader, marketAgent } from "../lib/analysis";
import { Account, emptyAccount, order, snapshot, totalValue, START_CASH } from "../lib/portfolio";
import { currentUser, signOutAccount, type AccountUser } from "../lib/auth";
import { loadUserAccounts, saveUserAccounts } from "../lib/account-data";

const Office = dynamic(() => import("./components/Office"), { ssr: false, loading: () => <div className="office" /> });

const pause = () => new Promise((r) => setTimeout(r, 3200));
const PRESETS = [["005930.KS", "삼성전자"], ["000660.KS", "SK하이닉스"], ["035420.KS", "NAVER"], ["NVDA", "엔비디아"], ["AAPL", "애플"], ["TSLA", "테슬라"]];
const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
const price = (n: number, c: string) => (c === "KRW" ? won(n) : `$${n.toFixed(2)}`);
const tone = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");
const signed = (n: number) => `${n > 0 ? "+" : ""}${won(n)}`;
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

async function getQuote(symbol: string) {
  const res = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}

export default function Home() {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [ai, setAi] = useState<Account | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [quote, setQuote] = useState<any>(null);
  const [tab, setTab] = useState("hold");
  const [qty, setQty] = useState("1");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setUser(currentUser());
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (!user) {
      setAccount(null);
      setAi(null);
      setQuote(null);
      setTeam(null);
      setLoaded(false);
      return;
    }
    const saved = loadUserAccounts(user.id);
    setAccount(saved.account);
    setAi(saved.ai);
    setLoaded(true);
    refresh(saved.account, saved.ai);
  }, [user?.id]);

  useEffect(() => {
    if (!user || !loaded || !account || !ai) return;
    saveUserAccounts(user.id, account, ai);
  }, [account, ai, user, loaded]);

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await job(); } catch (e) { setMessage((e as Error).message); }
    setBusy(false);
  }

  // 두 계좌의 보유 종목 시세를 갱신하고 오늘의 총자산을 기록
  const refresh = (mine: Account, theirs: Account) =>
    run(async () => {
      const symbols = [...new Set([...mine.holdings, ...theirs.holdings].map((h) => h.symbol))];
      if (!symbols.length) return;
      const quotes = await Promise.all(symbols.map(getQuote));
      const mark = (a: Account | null) =>
        a && snapshot({ ...a, holdings: a.holdings.map((h) => {
          const q = quotes.find((x) => x.symbol === h.symbol);
          return q ? { ...h, price: q.price, fx: q.fx } : h;
        }) }, today());
      setAccount(mark);
      setAi(mark);
    });

  const analyze = () =>
    run(async () => {
      try {
        const symbol: string = quote.symbol;
        const [index, indexName] = symbol.endsWith(".KS") ? ["^KS11", "코스피"] : symbol.endsWith(".KQ") ? ["^KQ11", "코스닥"] : ["^GSPC", "S&P 500"];
        const closes = (q: any) => q.candles.map((c: any) => c.close);
        setTeam({ step: 0, reports: [] });
        const latest = await getQuote(symbol);
        const chart = chartAgent(closes(latest));
        await pause();
        setTeam({ step: 1, reports: [chart] });
        const res = await fetch(`/api/finance?symbol=${encodeURIComponent(symbol)}`).then((r) => r.json());
        const finance = financeAgent(res.finance);
        if (res.source) finance.reasons.push(`출처: ${res.source}`);
        else if (res.error) finance.reasons.push(res.error);
        await pause();
        setTeam({ step: 2, reports: [chart, finance] });
        const market = await getQuote(index).then((q) => marketAgent(closes(q), indexName), () => marketAgent([], indexName));
        await pause();
        setTeam({ step: 3, reports: [chart, finance, market] });
        const final = leader(chart, finance, market);
        await pause();
        const traded = aiTrade(ai!, latest, final.verdict);
        setAi(snapshot(traded.account, today()));
        setAccount((a) => a && snapshot(a, today()));
        setQuote(latest);
        setTeam({ step: 4, reports: [chart, finance, market, final], verdict: final.verdict, note: traded.note });
      } catch (e) {
        setTeam(null);
        throw e;
      }
    });

  const load = (symbol: string) => run(async () => { setQuote(await getQuote(symbol)); setTeam(null); });

  // 체결 직전에 시세를 다시 가져와서 그 가격으로 체결
  const trade = (side: "buy" | "sell") =>
    run(async () => {
      const q = await getQuote(quote.symbol);
      const next = snapshot(order(account!, side, q, Number(qty)), today());
      setAccount(next);
      setQuote(q);
      setMessage(`${q.name} ${qty}주 ${side === "buy" ? "매수" : "매도"} 체결 (${price(q.price, q.currency)})`);
    });

  const curve = useMemo(() => (account?.history ?? []).map((h) => ({ time: h.date, value: h.total })), [account?.history]);
  const aiCurve = useMemo(() => (ai?.history ?? []).map((h) => ({ time: h.date, value: h.total })), [ai?.history]);
  if (!authReady) return null;
  if (!user) return <AuthPanel onAuth={setUser} />;
  if (!account || !ai) return null;
  const rate = (a: Account) => (totalValue(a) / START_CASH - 1) * 100;

  const total = totalValue(account);
  const gain = total - START_CASH;
  const held = account.holdings.find((h) => h.symbol === quote?.symbol)?.qty ?? 0;
  const closes = quote?.candles ?? [];
  const change = closes.length > 1 ? quote.price - closes.at(-2).close : 0;
  const unit = quote ? quote.price * quote.fx : 0;
  const maxQty = unit ? Math.floor(account.cash / (unit * 1.003)) : 0;
  const TABS = [["hold", `보유 ${account.holdings.length}`], ["trades", "거래 내역"], ["curve", "자산 변화"]];

  return (
    <>
      <header className="top">
        <h1>모의투자</h1>
        <Search disabled={busy} onPick={load} />
        <div className="asset">
          <span>총자산</span><b>{won(total)}</b>
          <em className={tone(gain)}>{signed(gain)} ({rate(account).toFixed(2)}%)</em>
        </div>
        <div className="who">
          <span>{user.nickname}</span>
          <button className="ghost" disabled={busy} onClick={() => { signOutAccount(); setUser(null); }}>로그아웃</button>
        </div>
      </header>

      <main>
        <nav className="chips">
          {PRESETS.map(([code, name]) => <button key={code} disabled={busy} className={quote?.symbol === code ? "on" : ""} onClick={() => load(code)}>{name}</button>)}
          <button className="ghost" disabled={busy} onClick={() => refresh(account, ai)}>시세 새로고침</button>
          <button className="ghost" disabled={busy} onClick={() => { if (confirm("내 계좌와 AI 계좌를 모두 처음 상태로 되돌릴까요?")) { setAccount(emptyAccount()); setAi(emptyAccount()); setTeam(null); setMessage(""); } }}>계좌 초기화</button>
        </nav>
        <p role="status" className="message">{busy ? "처리 중..." : message}</p>

        <div className="columns">
          <div className="stack">
            <section>
              <div className="head">
                <h2>AI 분석실</h2>
                <button className="run" disabled={busy || !quote} onClick={analyze}>{quote ? `${quote.name} 분석 맡기기` : "먼저 종목을 검색하세요"}</button>
              </div>
              <Office team={team} candles={quote?.candles} title={quote ? `${quote.name}  ${price(quote.price, quote.currency)}` : undefined} />
              <small>마우스로 끌면 사무실을 돌려볼 수 있어요.</small>
              <p role="status" className="note">{team?.note}</p>
              <AiTeam team={team} />
              <small>정해진 규칙으로 계산하는 연습용 의견이며 수익을 보장하지 않아요. 뉴스·공시는 아직 보지 않아요.</small>
            </section>
          </div>

          <div className="stack">
            <section>
              {quote ? (
                <>
                  <div className="head"><h2>{quote.name}</h2><small>{quote.symbol.split(".")[0]}</small></div>
                  <p className={`price ${tone(change)}`}>{price(quote.price, quote.currency)}</p>
                  <p className={tone(change)}>{change > 0 ? "▲" : change < 0 ? "▼" : ""} {price(Math.abs(change), quote.currency)} ({closes.length > 1 ? ((change / closes.at(-2).close) * 100).toFixed(2) : "0.00"}%)</p>
                  <Chart type="candle" data={quote.candles} decimals={quote.currency === "USD" ? 2 : 0} />
                  <small>{new Date(quote.time).toLocaleString("ko-KR")} 기준{quote.currency === "USD" && ` · 환율 ${quote.fx.toFixed(1)}원`} · 지연될 수 있어요.</small>
                  <div className="order">
                    <label>수량<input type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
                    <div className="ratio">{[10, 25, 50, 100].map((n) => <button key={n} disabled={!maxQty} onClick={() => setQty(String(Math.max(1, Math.floor((maxQty * n) / 100))))}>{n}%</button>)}</div>
                    <dl>
                      <dt>예상 금액</dt><dd>{won(unit * (Number(qty) || 0))}</dd>
                      <dt>주문 가능</dt><dd>{won(account.cash)}</dd>
                      <dt>보유</dt><dd>{held}주</dd>
                    </dl>
                    <button className="buy" disabled={busy} onClick={() => trade("buy")}>매수</button>
                    <button className="sell" disabled={busy || !held} onClick={() => trade("sell")}>매도</button>
                  </div>
                </>
              ) : <p className="empty">위 검색창에 회사명을 입력하거나 자주 찾는 종목을 눌러 주세요.</p>}
            </section>

            <section>
              <h2>나 vs AI 팀</h2>
              <div className="versus">
                <div><span>나</span><b className={tone(rate(account))}>{rate(account).toFixed(2)}%</b><small>{won(totalValue(account))}</small></div>
                <div><span>AI 팀</span><b className={tone(rate(ai))}>{rate(ai).toFixed(2)}%</b><small>{won(totalValue(ai))}</small></div>
              </div>
              {ai.holdings.length ? (
                <div className="chips">
                  <small>AI 보유 (눌러서 다시 분석)</small>
                  {ai.holdings.map((h) => <button key={h.symbol} disabled={busy} onClick={() => load(h.symbol)}>{h.name} {h.qty}주</button>)}
                </div>
              ) : <small>AI 팀은 아직 보유한 종목이 없어요.</small>}
            </section>
          </div>
        </div>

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
                    <td><button className="link" onClick={() => load(h.symbol)}>{h.name}</button></td>
                    <td>{h.qty}</td><td>{price(h.price, h.currency)}</td><td>{won(value)}</td>
                    <td className={tone(value - h.cost)}>{signed(value - h.cost)} ({((value / h.cost - 1) * 100).toFixed(2)}%)</td>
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
          {tab === "curve" && (curve.length || aiCurve.length ? (
            <><Chart type="area" data={curve} rival={aiCurve} /><small>보라색은 나, 빨간색은 AI 팀. 앱을 열거나 새로고침한 날만 기록돼요.</small></>
          ) : <p className="empty">첫 주문부터 날짜별 총자산이 기록돼요.</p>)}
        </section>
      </main>
    </>
  );
}
