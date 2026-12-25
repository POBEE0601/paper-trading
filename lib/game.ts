// 코인, 출석, 일일 미션, 크리스마스 특별 출석, 직원 꾸미기. 날짜는 한국 시간 기준 "YYYY-MM-DD"이고, 모든 판정은 서버에서 한다.
import { holidayOf, holidayLabel, XMAS_CASH, XMAS_GIFT, XMAS_REWARDS, xmasDays, xmasOpen, xmasVisible } from "./holiday.ts";
import { badgeView, BADGES, weekOf, WEEKLY, weeklyView, type Ctx } from "./achievements.ts";
import { catalogView, emptyLooks, parseLooks, type Looks } from "./looks.ts";

export const REWARDS = [10, 10, 15, 15, 20, 20, 50]; // 연속 출석 1~7일째 코인. 7일이 지나면 처음부터
export const MISSIONS = [
  { id: "trade", title: "오늘 1번 거래하기", reward: 20 },
  { id: "analyze", title: "AI 팀에게 분석 맡기기", reward: 20 },
] as const;

export type Game = {
  coins: number; streak: number; lastCheck: string; checks: number;
  missionDay: string; claimed: string[]; analyzed: boolean;
  xmas: string[]; looks: Looks;
  week: string; weekChecks: number; weekAnalyses: number; weekClaimed: string[]; // 주간 미션 (월요일마다 새로 시작)
  badges: string[]; analyses: number; bestStreak: number; // 받은 업적 배지와 누적 기록
};

export const emptyGame = (): Game => ({
  coins: 0, streak: 0, lastCheck: "", checks: 0, missionDay: "", claimed: [], analyzed: false,
  xmas: [], looks: emptyLooks(),
  week: "", weekChecks: 0, weekAnalyses: 0, weekClaimed: [], badges: [], analyses: 0, bestStreak: 0,
});

const count = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const text = (v: unknown) => (typeof v === "string" ? v : "");

// DB에서 읽은 값을 믿지 않고 모양을 다듬는다 (아직 컬럼이 비어 있어도 안전)
export function parseGame(raw: unknown): Game {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    coins: count(r.coins), streak: count(r.streak), lastCheck: text(r.lastCheck), checks: count(r.checks),
    missionDay: text(r.missionDay),
    claimed: Array.isArray(r.claimed) ? r.claimed.filter((x): x is string => typeof x === "string") : [],
    analyzed: r.analyzed === true,
    xmas: Array.isArray(r.xmas) ? r.xmas.filter((x): x is string => typeof x === "string") : [],
    looks: parseLooks(r.looks),
    week: text(r.week), weekChecks: count(r.weekChecks), weekAnalyses: count(r.weekAnalyses),
    weekClaimed: strings(r.weekClaimed), badges: strings(r.badges).filter((id) => BADGES.some((b) => b.id === id)),
    analyses: count(r.analyses), bestStreak: count(r.bestStreak),
  };
}

export const dayBefore = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
export const dayStartMs = (day: string) => Date.parse(`${day}T00:00:00+09:00`);

// 날이 바뀌면 일일 미션 기록을 비운다
export const rollDay = (g: Game, day: string): Game => {
  let n = g;
  if (n.missionDay !== day) n = { ...n, missionDay: day, claimed: [], analyzed: false };
  const w = weekOf(day);
  if (n.week !== w) n = { ...n, week: w, weekChecks: 0, weekAnalyses: 0, weekClaimed: [] };
  return n;
};

// 이어서 출석 중인 연속 일수 (어제까지 이어졌을 때만 인정)
const running = (g: Game, day: string) => (g.lastCheck === day || g.lastCheck === dayBefore(day) ? g.streak : 0);

export function checkIn(g: Game, day: string): { game: Game; reward: number } {
  if (g.lastCheck === day) throw new Error("오늘은 이미 출석했어요.");
  const streak = running(g, day) + 1;
  const reward = REWARDS[(streak - 1) % REWARDS.length];
  const cur = rollDay(g, day);
  return { game: { ...cur, coins: g.coins + reward, streak, lastCheck: day, checks: g.checks + 1, weekChecks: cur.weekChecks + 1, bestStreak: Math.max(g.bestStreak, streak) }, reward };
}

export function checkXmas(g: Game, day: string): { game: Game; reward: number; cash: number; gift: boolean } {
  if (!xmasOpen(day)) throw new Error("크리스마스 특별 출석은 12월 24일부터 26일까지예요.");
  if (g.xmas.includes(day)) throw new Error("오늘은 이미 특별 출석을 했어요.");
  const days = xmasDays(day);
  const idx = days.indexOf(day);
  const reward = XMAS_REWARDS[idx] ?? 0;
  const cash = XMAS_CASH[idx] ?? 0;
  const xmas = [...g.xmas.filter((d) => days.includes(d)), day];
  const complete = days.every((d) => xmas.includes(d));
  const looks = complete ? { ...g.looks, owned: g.looks.owned.includes(XMAS_GIFT) ? g.looks.owned : [...g.looks.owned, XMAS_GIFT] } : g.looks;
  return { game: { ...rollDay(g, day), coins: g.coins + reward, xmas, looks }, reward, cash, gift: complete };
}

export function claimMission(g: Game, day: string, id: unknown, done: (id: string) => boolean): { game: Game; reward: number } {
  const mission = MISSIONS.find((m) => m.id === id);
  if (!mission) throw new Error("알 수 없는 미션이에요.");
  const cur = rollDay(g, day);
  if (cur.claimed.includes(mission.id)) throw new Error("이미 받은 보상이에요.");
  if (!done(mission.id)) throw new Error("아직 미션을 끝내지 못했어요.");
  return { game: { ...cur, coins: cur.coins + mission.reward, claimed: [...cur.claimed, mission.id] }, reward: mission.reward };
}

// 주간 미션·업적 보상 받기. 조건은 서버가 다시 계산해서 확인한다.
export function claimReward(g: Game, kind: unknown, id: unknown, stats: Pick<Ctx, "account" | "ai">, day: string): { game: Game; reward: number; title: string } {
  const cur = rollDay(g, day);
  const ctx: Ctx = { ...stats, game: cur, day };
  if (kind === "weekly") {
    const d = weeklyView(ctx).find((x) => x.id === id);
    if (!d) throw new Error("알 수 없는 미션이에요.");
    if (d.claimed) throw new Error("이미 받은 보상이에요.");
    if (!d.done) throw new Error("아직 미션을 끝내지 못했어요.");
    return { game: { ...cur, coins: cur.coins + d.reward, weekClaimed: [...cur.weekClaimed, d.id] }, reward: d.reward, title: d.title };
  }
  if (kind === "badge") {
    const d = badgeView(ctx).find((x) => x.id === id);
    if (!d) throw new Error("알 수 없는 배지예요.");
    if (d.claimed) throw new Error("이미 받은 배지예요.");
    if (!d.done) throw new Error("아직 조건을 채우지 못했어요.");
    return { game: { ...cur, coins: cur.coins + d.reward, badges: [...cur.badges, d.id] }, reward: d.reward, title: d.title };
  }
  throw new Error("알 수 없는 보상이에요.");
}

export function gameView(g: Game, day: string, tradedToday: boolean, stats?: Pick<Ctx, "account" | "ai">) {
  const cur = rollDay(g, day);
  const ctx = stats ? { ...stats, game: cur, day } : null;
  const checkedToday = g.lastCheck === day;
  const stamped = checkedToday ? ((g.streak - 1) % REWARDS.length) + 1 : running(g, day) % REWARDS.length;
  const done = (id: string) => (id === "trade" ? tradedToday : cur.analyzed);
  const days = xmasDays(day);
  const holiday = holidayOf(day);
  return {
    coins: g.coins, streak: running(g, day), checkedToday, stamped, rewards: REWARDS,
    nextReward: checkedToday ? 0 : REWARDS[stamped],
    missions: MISSIONS.map((m) => ({ id: m.id, title: m.title, reward: m.reward, done: done(m.id), claimed: cur.claimed.includes(m.id) })),
    weekly: ctx ? weeklyView(ctx) : [], badges: ctx ? badgeView(ctx) : [], weekEnds: weekOf(day),
    holiday, holidayLabel: holidayLabel(holiday),
    looks: g.looks, catalog: catalogView(g.looks, day),
    xmas: {
      visible: xmasVisible(day), open: xmasOpen(day), days,
      checked: days.map((d) => g.xmas.includes(d)),
      checkedToday: g.xmas.includes(day),
      rewards: XMAS_REWARDS, cashRewards: XMAS_CASH,
      nextReward: xmasOpen(day) && !g.xmas.includes(day) ? XMAS_REWARDS[days.indexOf(day)] : 0,
      nextCash: xmasOpen(day) && !g.xmas.includes(day) ? XMAS_CASH[days.indexOf(day)] : 0,
      complete: days.every((d) => g.xmas.includes(d)),
    },
  };
}
export type GameView = ReturnType<typeof gameView>;
