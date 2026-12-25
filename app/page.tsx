"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Team } from "./components/AiTeam";
import Search from "./components/Search";
import AuthPanel from "./components/AuthPanel";
import Dock, { Tab, ITEMS } from "./components/Dock";
import Icon from "./components/Icon";
import Daily from "./components/Daily";
import MyPage from "./components/MyPage";
import { useTheme } from "./components/theme";
import HomeView from "./components/views/HomeView";
import StockView from "./components/views/StockView";
import OfficeView from "./components/views/OfficeView";
import ShopView from "./components/views/ShopView";
import HolidayFx from "./components/HolidayFx";
import { Account } from "../lib/portfolio";
import type { GameView } from "../lib/game";
import { holidayOf } from "../lib/holiday";
import { price } from "../lib/format";
import { api, supabase, supabaseConfigured } from "../lib/client";

const pause = () => new Promise((r) => setTimeout(r, 3200));

async function getQuote(symbol: string) {
  const res = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`, { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}

type Books = { account: Account; ai: Account; game: GameView };

export default function Home() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [account, setAccount] = useState<Account | null>(null);
  const [ai, setAi] = useState<Account | null>(null);
  const [game, setGame] = useState<GameView | null>(null);
  const [daily, setDaily] = useState(false);
  const autoShown = useRef(false);
  const [team, setTeam] = useState<Team | null>(null);
  const [quote, setQuote] = useState<any>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [searching, setSearching] = useState(false);
  const [mypage, setMypage] = useState(false);
  const [board, setBoard] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { theme, toggle } = useTheme();

  const apply = (r: Books) => { setAccount(r.account); setAi(r.ai); setGame(r.game); };
  const noteFilled = (filled?: string[]) => { if (filled?.length) setMessage(`예약 매도 체결: ${filled.join(", ")}`); };

  useEffect(() => {
    const hash = window.location.hash;
    const type = new URLSearchParams(window.location.search).get("type");
    if (hash.includes("type=recovery") || type === "recovery") {
      window.location.replace(`/reset-password${window.location.search}${hash}`);
      return;
    }
    if (!supabaseConfigured) { setSignedIn(false); return; }
    const { data } = supabase().auth.onAuthStateChange((_event, session) => { setSignedIn(Boolean(session)); setEmail(session?.user.email ?? ""); });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (signedIn === false) { setAccount(null); setAi(null); setGame(null); setDaily(false); autoShown.current = false; setQuote(null); setTeam(null); setNickname(""); setMessage(""); setTab("home"); setMypage(false); setSearching(false); }
    if (signedIn) loadAccount();
  }, [signedIn]);

  // 오늘 아직 출석하지 않았다면 접속 후 한 번만 출석 패널을 띄운다 (시작 화면이 끝난 뒤)
  useEffect(() => {
    if (!game || autoShown.current) return;
    autoShown.current = true;
    if (game.checkedToday && !(game.xmas.open && !game.xmas.checkedToday)) return;
    // 계좌 갱신으로 game이 다시 바뀌어도 타이머가 취소되지 않도록 정리 함수를 두지 않는다
    setTimeout(() => { if (autoShown.current) setDaily(true); }, 2000);
  }, [game]);

  // 메뉴를 옮기면 맨 위에서 시작한다
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  useEffect(() => {
    const holiday = game?.holiday ?? holidayOf(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }));
    if (holiday) document.documentElement.dataset.holiday = holiday;
    else delete document.documentElement.dataset.holiday;
  }, [game?.holiday]);

  // 홈에서 랭킹을 보는 동안, 거래가 생기면 다시 불러온다
  const tradeCount = account?.trades.length ?? 0;
  useEffect(() => {
    if (tab !== "home" || !signedIn) return;
    api("/api/ranking").then(setBoard).catch((e) => setMessage(e.message));
  }, [tab, signedIn, tradeCount]);

  // 안내 문구는 잠시 뒤 사라진다
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(t);
  }, [message]);

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await job(); } catch (e) { setMessage((e as Error).message); }
    setBusy(false);
  }

  // 로그인 직후: 저장된 계좌를 불러오고 보유 종목 시세를 갱신
  const loadAccount = () =>
    run(async () => {
      const saved = await api<Books & { nickname: string; filled?: string[] }>("/api/account");
      setNickname(saved.nickname);
      apply(saved);
      noteFilled(saved.filled);
      const refreshed = await api<Books & { filled?: string[] }>("/api/refresh", {}).catch(() => saved);
      apply(refreshed);
      noteFilled(refreshed.filled);
    });

  const refresh = () =>
    run(async () => {
      const r = await api<Books & { filled?: string[] }>("/api/refresh", {});
      apply(r);
      noteFilled(r.filled);
      if (quote) setQuote(await getQuote(quote.symbol));
    });

  // 보고 있는 종목의 시세를 10초마다, 그리고 앱으로 돌아왔을 때 바로 다시 가져온다
  const watching = quote?.symbol as string | undefined;
  useEffect(() => {
    if (!watching || (tab !== "stock" && tab !== "office")) return;
    let alive = true;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const q = await getQuote(watching);
        if (alive) setQuote((cur: any) => (cur?.symbol === q.symbol ? q : cur));
      } catch {}
    };
    const t = setInterval(pull, 10_000);
    document.addEventListener("visibilitychange", pull);
    return () => { alive = false; clearInterval(t); document.removeEventListener("visibilitychange", pull); };
  }, [watching, tab]);

  // 분석과 AI 계좌 거래는 서버가 처리하고, 화면은 그 결과를 차례로 보여 준다
  const analyze = () =>
    run(async () => {
      try {
        setTeam({ step: 0, reports: [] });
        const r = await api<Books & { quote: any; reports: any[]; verdict: any; note: string }>("/api/analyze", { symbol: quote.symbol });
        const [chart, finance, market] = r.reports;
        await pause();
        setTeam({ step: 1, reports: [chart] });
        await pause();
        setTeam({ step: 2, reports: [chart, finance] });
        await pause();
        setTeam({ step: 3, reports: [chart, finance, market] });
        await pause();
        apply(r);
        setQuote(r.quote);
        setTeam({ step: 4, reports: r.reports, verdict: r.verdict, note: r.note });
      } catch (e) {
        setTeam(null);
        throw e;
      }
    });

  // 검색에서 고르면 주식 화면으로 가고, 사무실에서 고르면 그대로 남아 바로 분석할 수 있다
  const pickSymbol = (symbol: string) =>
    run(async () => {
      setQuote(await getQuote(symbol));
      setTeam(null);
      if (tab !== "office") setTab("stock");
    });

  // 체결 가격은 서버가 가져온 시세로 정해진다
  const trade = (side: "buy" | "sell", qty: number) =>
    run(async () => {
      const r = await api<Books & { quote: any }>("/api/trade", { symbol: quote.symbol, side, qty });
      apply(r);
      setQuote(r.quote);
      setMessage(`${r.quote.name} ${qty}주 ${side === "buy" ? "매수" : "매도"} 체결 (${price(r.quote.price, r.quote.currency)})`);
    });

  const attend = () =>
    run(async () => {
      const r = await api<Books & { reward: number }>("/api/attend", {});
      apply(r);
      setMessage(`출석 완료! 코인 +${r.reward}`);
    });

  const attendXmas = () =>
    run(async () => {
      const r = await api<Books & { reward: number; cash: number; gift: boolean }>("/api/xmas", {});
      apply(r);
      const cash = `${(r.cash / 10_000).toLocaleString("ko-KR")}만 원`;
      setMessage(r.gift ? `특별 출석 완료! 코인 +${r.reward}, ${cash}, 산타 모자를 받았어요` : `특별 출석 완료! 코인 +${r.reward}, ${cash}`);
    });

  const buy = (id: string) =>
    run(async () => {
      const r = await api<Books & { name: string }>("/api/shop", { id });
      apply(r);
      setMessage(`${r.name}을(를) 샀어요`);
    });

  const wear = (member: number, id: string) =>
    run(async () => { apply(await api<Books>("/api/shop", { wear: true, member, id })); });

  const reserve = (qty: number, target: number) =>
    run(async () => {
      const r = await api<Books & { quote: any }>("/api/reserve", { symbol: quote.symbol, qty, target });
      apply(r);
      setQuote(r.quote);
      setMessage(`${r.quote.name} ${qty}주 예약 매도 (${price(target, r.quote.currency)} 이상)`);
    });

  const cancelReserve = (id: string) =>
    run(async () => { apply(await api<Books>("/api/reserve", { cancel: true, id })); setMessage("예약을 취소했어요"); });

  const claim = (id: string) =>
    run(async () => {
      const r = await api<Books & { reward: number }>("/api/mission", { id });
      apply(r);
      setMessage(`미션 보상 코인 +${r.reward}`);
    });

  const reward = (kind: "weekly" | "badge", id: string) =>
    run(async () => {
      const r = await api<Books & { reward: number; title: string }>("/api/reward", { kind, id });
      apply(r);
      setMessage(`${kind === "badge" ? "배지" : "주간 미션"} "${r.title}" 보상 코인 +${r.reward}`);
    });

  const resetAll = () =>
    run(async () => {
      if (!confirm("내 계좌와 AI 계좌를 모두 처음 상태로 되돌릴까요?\n이번 시즌에 거래한 기록이 있으면 이번 시즌 랭킹에서는 제외돼요.")) return;
      apply(await api<Books>("/api/reset", {}));
      setTeam(null);
      setMypage(false);
    });

  const curve = useMemo(() => (account?.history ?? []).map((h) => ({ time: h.date, value: h.total })), [account?.history]);
  const aiCurve = useMemo(() => (ai?.history ?? []).map((h) => ({ time: h.date, value: h.total })), [ai?.history]);
  if (signedIn === null) return null;
  if (!signedIn) return <><HolidayFx holiday={holidayOf(new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }))} /><AuthPanel /></>;
  if (!account || !ai || !game) {
    return (
      <main className="auth-wrap">
        <section className="auth">
          <p role="status">{busy ? "계좌를 불러오는 중..." : message || "계좌를 불러오지 못했어요."}</p>
          {!busy && <div className="chips"><button onClick={loadAccount}>다시 시도</button><button className="ghost" onClick={() => supabase().auth.signOut()}>로그아웃</button></div>}
        </section>
      </main>
    );
  }

  const title = ITEMS.find((i) => i.id === tab)!.label;

  return (
    <>
      <header className="top">
        {searching ? (
          <>
            <Search disabled={busy} onPick={pickSymbol} onClose={() => setSearching(false)} />
            <button className="icon-btn" aria-label="검색 닫기" onClick={() => setSearching(false)}><Icon name="x" /></button>
          </>
        ) : (
          <>
            <h1>{title}</h1>
            <button className="icon-btn" aria-label="종목 검색" onClick={() => setSearching(true)}><Icon name="search" /></button>
            <button className="icon-btn" aria-label={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"} onClick={toggle}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
            <button className="icon-btn" aria-label="마이페이지" onClick={() => setMypage(true)}><Icon name="user" /></button>
          </>
        )}
      </header>

      <main>
        {tab === "home" && <HomeView nickname={nickname} account={account} ai={ai} board={board} coins={game.coins} curve={curve} aiCurve={aiCurve} holiday={game.holiday} holidayLabel={game.holidayLabel} xmasVisible={game.xmas.visible} onGo={setTab} onDaily={() => setDaily(true)} />}
        {tab === "stock" && <StockView quote={quote} account={account} busy={busy} onPick={pickSymbol} onTrade={trade} onRefresh={refresh} onSearch={() => setSearching(true)} onReserve={reserve} onCancel={cancelReserve} />}
        {tab === "office" && <OfficeView team={team} quote={quote} ai={ai} busy={busy} looks={game.looks.wear} holiday={game.holiday} onAnalyze={analyze} onSearch={() => setSearching(true)} onPick={pickSymbol} />}
        {tab === "shop" && <ShopView game={game} busy={busy} onDaily={() => setDaily(true)} onBuy={buy} onWear={wear} />}
      </main>

      {(busy || message) && <p role="status" className="toast">{busy ? "처리 중..." : message}</p>}
      <Dock tab={tab} onChange={setTab} away={searching} />
      <HolidayFx holiday={game.holiday} />
      <Daily game={game} open={daily} busy={busy} onOpen={() => setDaily(true)} onClose={() => setDaily(false)} onAttend={attend} onClaim={claim} onXmas={attendXmas} onReward={reward} />
      <MyPage open={mypage} onClose={() => setMypage(false)} nickname={nickname} email={email} account={account} ai={ai} coins={game.coins} busy={busy} onReset={resetAll} onLogout={() => supabase().auth.signOut()} />
    </>
  );
}
