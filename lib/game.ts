// 코인, 출석, 일일 미션, 크리스마스 특별 출석, 직원 꾸미기. 날짜는 한국 시간 기준 "YYYY-MM-DD"이고, 모든 판정은 서버에서 한다.
import { holidayOf, holidayLabel, XMAS_CASH, XMAS_GIFT, XMAS_REWARDS, xmasDays, xmasOpen, xmasVisible } from "./holiday.ts";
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
};

export const emptyGame = (): Game => ({
  coins: 0, streak: 0, lastCheck: "", checks: 0, missionDay: "", claimed: [], analyzed: false,
  xmas: [], looks: emptyLooks(),
});

const count = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);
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
  };
}

export const dayBefore = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
export const dayStartMs = (day: string) => Date.parse(`${day}T00:00:00+09:00`);

// 날이 바뀌면 일일 미션 기록을 비운다
export const rollDay = (g: Game, day: string): Game => (g.missionDay === day ? g : { ...g, missionDay: day, claimed: [], analyzed: false });

// 이어서 출석 중인 연속 일수 (어제까지 이어졌을 때만 인정)
const running = (g: Game, day: string) => (g.lastCheck === day || g.lastCheck === dayBefore(day) ? g.streak : 0);

export function checkIn(g: Game, day: string): { game: Game; reward: number } {
  if (g.lastCheck === day) throw new Error("오늘은 이미 출석했어요.");
  const streak = running(g, day) + 1;
  const reward = REWARDS[(streak - 1) % REWARDS.length];
  return { game: { ...rollDay(g, day), coins: g.coins + reward, streak, lastCheck: day, checks: g.checks + 1 }, reward };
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

export function gameView(g: Game, day: string, tradedToday: boolean) {
  const cur = rollDay(g, day);
  const checkedToday = g.lastCheck === day;
  const stamped = checkedToday ? ((g.streak - 1) % REWARDS.length) + 1 : running(g, day) % REWARDS.length;
  const done = (id: string) => (id === "trade" ? tradedToday : cur.analyzed);
  const days = xmasDays(day);
  const holiday = holidayOf(day);
  return {
    coins: g.coins, streak: running(g, day), checkedToday, stamped, rewards: REWARDS,
    nextReward: checkedToday ? 0 : REWARDS[stamped],
    missions: MISSIONS.map((m) => ({ id: m.id, title: m.title, reward: m.reward, done: done(m.id), claimed: cur.claimed.includes(m.id) })),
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
