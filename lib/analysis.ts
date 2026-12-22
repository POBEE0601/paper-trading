import { FEE, order, totalValue, type Account, type Quote } from "./portfolio.ts";

export type Report = { score: number | null; reasons: string[] };
export type Finance = { asOf: string; revenueGrowth?: number; margin?: number; roe?: number; debtRatio?: number };
export type Verdict = "매수" | "보유" | "매도";

const clamp = (n: number) => Math.max(-100, Math.min(100, Math.round(n)));
const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const ema = (a: number[], n: number) => a.reduce<number[]>((out, x, i) => [...out, i ? out[i - 1] + (2 / (n + 1)) * (x - out[i - 1]) : x], []);

export function rsi(closes: number[], n = 14) {
  const diffs = closes.slice(-n - 1).map((x, i, a) => (i ? x - a[i - 1] : 0)).slice(1);
  const up = avg(diffs.map((d) => Math.max(d, 0)));
  const down = avg(diffs.map((d) => Math.max(-d, 0)));
  return up + down === 0 ? 50 : (100 * up) / (up + down);
}

export function chartAgent(closes: number[]): Report {
  if (closes.length < 60) return { score: null, reasons: ["가격 기록이 60일 미만이라 판단하지 않았어요."] };
  const last = closes.at(-1)!;
  const ma20 = avg(closes.slice(-20));
  const ma60 = avg(closes.slice(-60));
  const fast = ema(closes, 12), slow = ema(closes, 26);
  const macd = fast.map((x, i) => x - slow[i]);
  const hist = macd.at(-1)! - ema(macd, 9).at(-1)!;
  const r = rsi(closes);
  const score = (last > ma20 ? 30 : -30) + (ma20 > ma60 ? 30 : -30) + (hist > 0 ? 25 : -25) + (r > 70 ? -20 : r < 30 ? 20 : 0);
  return {
    score: clamp(score),
    reasons: [
      `현재가가 20일 평균보다 ${last > ma20 ? "위" : "아래"}`,
      `20일 평균이 60일 평균보다 ${ma20 > ma60 ? "위" : "아래"}`,
      `MACD 흐름은 ${hist > 0 ? "상승" : "하락"} 쪽`,
      `RSI ${r.toFixed(0)}${r > 70 ? " (과열)" : r < 30 ? " (과매도)" : ""}`,
    ],
  };
}

export function marketAgent(closes: number[], name: string): Report {
  if (closes.length < 60) return { score: null, reasons: ["지수 데이터가 부족해요."] };
  const last = closes.at(-1)!;
  const ma60 = avg(closes.slice(-60));
  const month = (last / closes.at(-21)! - 1) * 100;
  return {
    score: clamp((last > ma60 ? 50 : -50) + month * 8),
    reasons: [`${name}가 60일 평균보다 ${last > ma60 ? "위" : "아래"}`, `최근 20거래일 ${month.toFixed(1)}%`],
  };
}

export function financeAgent(f: Finance | null): Report {
  const parts: [number, string][] = [];
  if (f?.revenueGrowth != null) parts.push([f.revenueGrowth * 500, `매출 증가율 ${(f.revenueGrowth * 100).toFixed(1)}%`]);
  if (f?.margin != null) parts.push([(f.margin - 0.05) * 1000, `순이익률 ${(f.margin * 100).toFixed(1)}%`]);
  if (f?.roe != null) parts.push([(f.roe - 0.08) * 1000, `ROE ${(f.roe * 100).toFixed(1)}%`]);
  if (f?.debtRatio != null) parts.push([(1 - f.debtRatio) * 100, `부채비율 ${(f.debtRatio * 100).toFixed(0)}%`]);
  if (!parts.length) return { score: null, reasons: ["재무 데이터를 구하지 못해 의견에서 빠졌어요."] };
  return { score: clamp(avg(parts.map(([s]) => clamp(s)))), reasons: [...parts.map(([, t]) => t), `${f!.asOf} 결산 기준`] };
}

export function leader(chart: Report, finance: Report, market: Report): Report & { verdict: Verdict } {
  const inputs = ([["차트", chart, 0.45], ["재무", finance, 0.35], ["시황", market, 0.2]] as const).filter(([, r]) => r.score != null);
  if (chart.score == null) return { score: null, verdict: "보유", reasons: ["차트 판단이 없어 거래하지 않아요."] };
  const weight = inputs.reduce((s, [, , w]) => s + w, 0);
  const score = clamp(inputs.reduce((s, [, r, w]) => s + r.score! * w, 0) / weight);
  const verdict: Verdict = score >= 25 ? "매수" : score <= -25 ? "매도" : "보유";
  return { score, verdict, reasons: [`반영: ${inputs.map(([n]) => n).join(", ")}`, "25점 이상 매수, -25점 이하 매도"] };
}

// AI 계좌 규칙: 매수는 총자산의 10%까지 한 번, 매도는 전량
export function aiTrade(a: Account, q: Quote, verdict: Verdict): { account: Account; note: string } {
  const held = a.holdings.find((h) => h.symbol === q.symbol)?.qty ?? 0;
  if (verdict === "매도") {
    if (!held) return { account: a, note: "보유하지 않아 팔 것이 없어요." };
    return { account: order(a, "sell", q, held), note: `AI 계좌가 ${held}주를 모두 팔았어요.` };
  }
  if (verdict === "보유") return { account: a, note: "AI 계좌는 거래하지 않았어요." };
  if (held) return { account: a, note: "이미 보유 중이라 더 사지 않았어요." };
  const budget = Math.min(totalValue(a) * 0.1, a.cash / (1 + FEE[q.currency]));
  const qty = Math.floor(budget / (q.price * q.fx));
  if (qty < 1) return { account: a, note: "1주 가격이 AI 투자 한도를 넘어 사지 못했어요." };
  return { account: order(a, "buy", q, qty), note: `AI 계좌가 ${qty}주를 샀어요.` };
}
