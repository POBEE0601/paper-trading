// 주간 미션과 업적 배지. 진행도는 계좌·게임 기록으로 서버가 매번 다시 계산하고, 보상은 한 번만 받는다.
import type { Game } from "./game.ts";
import { stockStats, totalValue, type Account } from "./portfolio.ts";
import { STARTER_OWNED } from "./looks.ts";

export type Ctx = { account: Account; ai: Account; game: Game; day: string };
type Def = { id: string; title: string; desc: string; reward: number; goal: number; icon: string; measure: (c: Ctx) => number };

// 그 주 월요일 (한국 날짜 "YYYY-MM-DD"). 주는 월요일에 시작해요.
export function weekOf(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  const dow = new Date(t).getUTCDay(); // 0=일
  return new Date(t - ((dow + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
}
export const weekStartMs = (day: string) => Date.parse(`${weekOf(day)}T00:00:00+09:00`);

const sells = (a: Account) => a.trades.filter((t) => t.side === "sell");
const wins = (a: Account, since = 0) => sells(a).filter((t) => (t.profit ?? 0) > 0 && t.at >= since);

export const WEEKLY: Def[] = [
  { id: "w-attend", title: "이번 주 5일 출석하기", desc: "출석 체크를 5일 하면 돼요", reward: 60, goal: 5, icon: "calendar", measure: (c) => c.game.weekChecks },
  { id: "w-trade", title: "이번 주 5번 거래하기", desc: "매수·매도를 합쳐서 세요", reward: 50, goal: 5, icon: "stock", measure: (c) => c.account.trades.filter((t) => t.at >= weekStartMs(c.day)).length },
  { id: "w-analyze", title: "AI 팀 분석 3번 맡기기", desc: "사무실에서 분석을 시켜 보세요", reward: 40, goal: 3, icon: "bot", measure: (c) => c.game.weekAnalyses },
  { id: "w-win", title: "수익 내고 팔기 2번", desc: "산 값보다 비싸게 팔면 돼요", reward: 70, goal: 2, icon: "trophy", measure: (c) => wins(c.account, weekStartMs(c.day)).length },
];

const bought = (g: Game) => g.looks.owned.filter((id) => !STARTER_OWNED.includes(id) && id !== "acc-santa").length;

export const BADGES: Def[] = [
  { id: "b-first-trade", title: "첫 거래", desc: "처음으로 주식을 사거나 팔았어요", reward: 20, goal: 1, icon: "stock", measure: (c) => c.account.trades.length },
  { id: "b-trade-10", title: "단골 손님", desc: "거래 10번", reward: 30, goal: 10, icon: "stock", measure: (c) => c.account.trades.length },
  { id: "b-trade-50", title: "시장의 터줏대감", desc: "거래 50번", reward: 80, goal: 50, icon: "stock", measure: (c) => c.account.trades.length },
  { id: "b-first-win", title: "첫 수익", desc: "수익을 내고 처음 팔았어요", reward: 30, goal: 1, icon: "coin", measure: (c) => wins(c.account).length },
  { id: "b-win-10", title: "수익 머신", desc: "수익 내고 팔기 10번", reward: 70, goal: 10, icon: "coin", measure: (c) => wins(c.account).length },
  { id: "b-rate-5", title: "수익률 +5%", desc: "주식 수익률 5% 이상", reward: 50, goal: 5, icon: "trophy", measure: (c) => Math.max(0, stockStats(c.account).rate) },
  { id: "b-rate-10", title: "수익률 +10%", desc: "주식 수익률 10% 이상", reward: 100, goal: 10, icon: "trophy", measure: (c) => Math.max(0, stockStats(c.account).rate) },
  { id: "b-beat-ai", title: "AI를 이겼다", desc: "거래 3번 이상 하고 수익률이 AI 팀보다 높아요", reward: 60, goal: 1, icon: "bot", measure: (c) => (c.account.trades.length >= 3 && stockStats(c.account).rate > (totalValue(c.ai) / 10_000_000 - 1) * 100 ? 1 : 0) },
  { id: "b-diverse", title: "분산 투자", desc: "서로 다른 종목 5개를 동시에 보유", reward: 40, goal: 5, icon: "wallet", measure: (c) => c.account.holdings.length },
  { id: "b-global", title: "해외 진출", desc: "미국 주식을 거래해 봤어요", reward: 30, goal: 1, icon: "sparkle", measure: (c) => c.account.trades.filter((t) => t.currency === "USD").length },
  { id: "b-analyst", title: "분석 마니아", desc: "AI 팀 분석 10번", reward: 40, goal: 10, icon: "bot", measure: (c) => c.game.analyses },
  { id: "b-streak-3", title: "3일 연속 출석", desc: "연속 출석 3일", reward: 20, goal: 3, icon: "calendar", measure: (c) => c.game.bestStreak },
  { id: "b-streak-7", title: "일주일 개근", desc: "연속 출석 7일", reward: 60, goal: 7, icon: "calendar", measure: (c) => c.game.bestStreak },
  { id: "b-checks-30", title: "출석왕", desc: "출석 30일", reward: 100, goal: 30, icon: "calendar", measure: (c) => c.game.checks },
  { id: "b-style-5", title: "패셔니스타", desc: "상점에서 아이템 5개 구매", reward: 40, goal: 5, icon: "shop", measure: (c) => bought(c.game) },
  { id: "b-style-15", title: "옷장이 모자라", desc: "상점에서 아이템 15개 구매", reward: 100, goal: 15, icon: "shop", measure: (c) => bought(c.game) },
  { id: "b-xmas", title: "크리스마스 완주", desc: "특별 출석 사흘을 모두 채웠어요", reward: 50, goal: 3, icon: "gift", measure: (c) => c.game.xmas.length },
];

const clamp = (n: number, goal: number) => Math.min(goal, Math.floor(n * 100) / 100);

export function weeklyView(c: Ctx) {
  return WEEKLY.map((d) => {
    const v = d.measure(c);
    return { id: d.id, title: d.title, desc: d.desc, reward: d.reward, goal: d.goal, icon: d.icon, progress: clamp(v, d.goal), done: v >= d.goal, claimed: c.game.weekClaimed.includes(d.id) };
  });
}

export function badgeView(c: Ctx) {
  return BADGES.map((d) => {
    const v = d.measure(c);
    return { id: d.id, title: d.title, desc: d.desc, reward: d.reward, goal: d.goal, icon: d.icon, progress: clamp(v, d.goal), done: v >= d.goal, claimed: c.game.badges.includes(d.id) };
  });
}
