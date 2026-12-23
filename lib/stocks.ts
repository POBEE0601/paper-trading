// 국내 종목 목록: https://github.com/FinanceData/fdr_krx_data_cache (2026-12-21 기준, 시가총액 순)
import kr from "./kr-stocks.json" with { type: "json" };

export type Stock = { symbol: string; name: string; market: string };

// 자주 찾는 미국 종목의 한글 이름. 검색용 별칭은 US_ALIAS에 둔다.
const US: [string, string][] = [
  ["NVDA","엔비디아"],["AAPL","애플"],["MSFT","마이크로소프트"],["GOOGL","알파벳(구글)"],["GOOG","알파벳C(구글)"],["AMZN","아마존"],["META","메타(페이스북)"],["TSLA","테슬라"],
  ["AVGO","브로드컴"],["TSM","TSMC"],["AMD","AMD"],["INTC","인텔"],["MU","마이크론"],["QCOM","퀄컴"],["ASML","ASML"],["ARM","ARM"],["SMCI","슈퍼마이크로"],
  ["PLTR","팔란티어"],["ORCL","오라클"],["CRM","세일즈포스"],["ADBE","어도비"],["NFLX","넷플릭스"],["DIS","디즈니"],["UBER","우버"],["ABNB","에어비앤비"],
  ["COIN","코인베이스"],["MSTR","스트래티지"],["HOOD","로빈후드"],["IONQ","아이온큐"],["RKLB","로켓랩"],["SOFI","소파이"],["SPCX","스페이스X"],
  ["SNDK","샌디스크"],["ANT","앤트로픽"],["MP","MP 머터리얼즈"],["USAR","USA 레어 어스"],["IREN","아이렌"],["ONDS","온다스"],
  ["KO","코카콜라"],["PEP","펩시"],["MCD","맥도날드"],["SBUX","스타벅스"],["NKE","나이키"],["COST","코스트코"],["WMT","월마트"],
  ["JPM","JP모건"],["V","비자"],["MA","마스터카드"],["BRK-B","버크셔해서웨이"],["LLY","일라이릴리"],["NVO","노보노디스크"],["JNJ","존슨앤드존슨"],["PFE","화이자"],
  ["XOM","엑슨모빌"],["BA","보잉"],["LMT","록히드마틴"],["F","포드"],
  ["SPY","SPY S&P500 ETF"],["QQQ","QQQ 나스닥100 ETF"],["SCHD","SCHD 배당 ETF"],["SOXL","SOXL 반도체 3배 ETF"],["TQQQ","TQQQ 나스닥 3배 ETF"],
];

const US_ALIAS: Record<string, string[]> = {
  GOOGL: ["구글", "알파벳"], GOOG: ["구글", "알파벳"], META: ["페이스북", "메타"],
  SPCX: ["스페이스X", "스페이스엑스"], "BRK-B": ["버크셔", "버크셔해서웨이"],
  MSTR: ["마이크로스트래티지", "스트래티지"], SNDK: ["샌디스크"], ANT: ["앤트로픽"],
  TSM: ["티에스엠씨", "TSMC"], JPM: ["JP모건", "제이피모건", "제이피모간"],
};

export const STOCKS: Stock[] = [
  ...(kr as string[][]).map(([code, name, m]) => ({ symbol: `${code}.${m}`, name, market: m === "KS" ? "코스피" : "코스닥" })),
  ...US.map(([symbol, name]) => ({ symbol, name, market: "미국" })),
];

const norm = (s: string) => s.toLowerCase().replace(/\s/g, "");

export function rankStock(s: Stock, query: string) {
  const q = norm(query);
  const n = norm(s.name), c = s.symbol.toLowerCase().split(".")[0].replace("-", "");
  const aliases = (US_ALIAS[s.symbol] ?? []).map(norm);
  if (n === q || c === q || aliases.some((a) => a === q)) return 0;
  if (n.startsWith(q) || c.startsWith(q) || aliases.some((a) => a.startsWith(q))) return 1;
  if (n.includes(q) || aliases.some((a) => a.includes(q))) return 2;
  return 9;
}

export function searchStocks(query: string, limit = 8): Stock[] {
  const q = norm(query);
  if (!q) return [];
  // 같은 순위 안에서는 원래 순서(시가총액)를 유지
  return STOCKS.map((s) => [rankStock(s, q), s] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, s]) => s);
}

// 로컬 목록과 외부 검색을 합친다. 한글 질의는 해외 종목이 국내 결과에 밀리지 않게 자리를 남겨 둔다.
export function mergeSearch(query: string, local: Stock[], remote: Stock[], limit = 8): Stock[] {
  const seen = new Set<string>();
  const uniq = (list: Stock[]) => list.filter((s) => (seen.has(s.symbol) ? false : (seen.add(s.symbol), true)));
  const korean = /[가-힣]/.test(query);
  const localUniq = uniq(local);
  const remoteUniq = uniq(remote);
  if (!korean) return [...localUniq, ...remoteUniq].slice(0, limit);
  const overseas = remoteUniq.filter((s) => s.market === "미국");
  const rest = [...localUniq, ...remoteUniq.filter((s) => s.market !== "미국")];
  if (!overseas.length) return rest.slice(0, limit);
  const keepLocal = Math.max(0, limit - Math.min(3, overseas.length));
  return [...rest.slice(0, keepLocal), ...overseas].slice(0, limit);
}

export const koreanName = (symbol: string) => STOCKS.find((s) => s.symbol === symbol)?.name;
