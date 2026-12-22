// 국내 종목 목록: https://github.com/FinanceData/fdr_krx_data_cache (2026-12-21 기준, 시가총액 순)
import kr from "./kr-stocks.json" with { type: "json" };

export type Stock = { symbol: string; name: string; market: string };

// 자주 찾는 미국 종목의 한글 이름
const US: [string, string][] = [
  ["NVDA","엔비디아"],["AAPL","애플"],["MSFT","마이크로소프트"],["GOOGL","알파벳(구글)"],["AMZN","아마존"],["META","메타(페이스북)"],["TSLA","테슬라"],
  ["AVGO","브로드컴"],["TSM","TSMC"],["AMD","AMD"],["INTC","인텔"],["MU","마이크론"],["QCOM","퀄컴"],["ASML","ASML"],["ARM","ARM"],["SMCI","슈퍼마이크로"],
  ["PLTR","팔란티어"],["ORCL","오라클"],["CRM","세일즈포스"],["ADBE","어도비"],["NFLX","넷플릭스"],["DIS","디즈니"],["UBER","우버"],["ABNB","에어비앤비"],
  ["COIN","코인베이스"],["MSTR","마이크로스트래티지"],["HOOD","로빈후드"],["IONQ","아이온큐"],["RKLB","로켓랩"],["SOFI","소파이"],
  ["KO","코카콜라"],["PEP","펩시"],["MCD","맥도날드"],["SBUX","스타벅스"],["NKE","나이키"],["COST","코스트코"],["WMT","월마트"],
  ["JPM","JP모건"],["V","비자"],["MA","마스터카드"],["BRK-B","버크셔해서웨이"],["LLY","일라이릴리"],["NVO","노보노디스크"],["JNJ","존슨앤드존슨"],["PFE","화이자"],
  ["XOM","엑슨모빌"],["BA","보잉"],["LMT","록히드마틴"],["F","포드"],
  ["SPY","SPY S&P500 ETF"],["QQQ","QQQ 나스닥100 ETF"],["SCHD","SCHD 배당 ETF"],["SOXL","SOXL 반도체 3배 ETF"],["TQQQ","TQQQ 나스닥 3배 ETF"],
];

export const STOCKS: Stock[] = [
  ...(kr as string[][]).map(([code, name, m]) => ({ symbol: `${code}.${m}`, name, market: m === "KS" ? "코스피" : "코스닥" })),
  ...US.map(([symbol, name]) => ({ symbol, name, market: "미국" })),
];

const norm = (s: string) => s.toLowerCase().replace(/\s/g, "");

export function searchStocks(query: string, limit = 8): Stock[] {
  const q = norm(query);
  if (!q) return [];
  const rank = (s: Stock) => {
    const n = norm(s.name), c = s.symbol.toLowerCase().split(".")[0];
    return n === q || c === q ? 0 : n.startsWith(q) || c.startsWith(q) ? 1 : n.includes(q) ? 2 : 9;
  };
  // 같은 순위 안에서는 원래 순서(시가총액)를 유지
  return STOCKS.map((s) => [rank(s), s] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, s]) => s);
}

export const koreanName = (symbol: string) => STOCKS.find((s) => s.symbol === symbol)?.name;
