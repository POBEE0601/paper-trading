// 서버에서 계좌를 바꾸는 모든 로직. 외부 서비스(DB, 시세)는 deps로 받아 테스트할 수 있게 한다.
import { aiTrade, chartAgent, financeAgent, leader, marketAgent, type Report, type Verdict } from "../analysis.ts";
import { emptyAccount, freeQty, order, snapshot, totalValue, type Account, type Reserve } from "../portfolio.ts";
import { checkIn, checkXmas, claimMission, claimReward, dayStartMs, gameView, rollDay, type Game } from "../game.ts";
import { XMAS_CASH, xmasDays } from "../holiday.ts";
import { buyItem, equipItem } from "../looks.ts";
import { MIN_TRADES, seasonLabel, seasonStartMs } from "../season.ts";
import { NICKNAME_RULE, maskNickname, normalizeNickname, validEmail, validNickname } from "../nickname.ts";
import { UserError } from "./errors.ts";
import type { ServerQuote } from "./quotes.ts";
import type { FinanceResult } from "./finance.ts";

export type State = {
  account: Account; ai: Account; version: number;
  game: Game;            // 코인·출석·미션 (초기화해도 유지)
  season: string | null; // 시작 총자산을 기록한 시즌. 아직 없으면 null
  seasonStart: number;   // 그 시즌이 시작될 때의 총자산(원)
};
export type RankRow = { userId: string; nickname: string; pct: number; trades: number };

export type Store = {
  load(userId: string): Promise<State | null>;
  create(userId: string): Promise<State>;
  // version이 그대로일 때만 저장하고 true를 돌려준다. 그 사이 다른 요청이 저장했다면 false.
  save(userId: string, state: State): Promise<boolean>;
  // 이번 시즌에 최소 거래 횟수를 채운 사람을 수익률 순으로
  ranking(season: string, minTrades: number, limit: number): Promise<RankRow[]>;
};

export type Admin = {
  nicknameTaken(nickname: string): Promise<boolean>;
  nicknameOf(userId: string): Promise<string | null>;
  createUser(email: string, password: string): Promise<string>;
  createProfile(userId: string, nickname: string): Promise<boolean>; // 닉네임이 이미 있으면 false
  deleteUser(userId: string): Promise<void>;
  emailByNickname(nickname: string): Promise<string | null>;
  sendLoginIdMail(email: string, origin: string): Promise<void>;
  sendPasswordReset(email: string, origin: string): Promise<void>;
  updatePassword(userId: string, password: string): Promise<void>;
};

export type Deps = {
  store: Store;
  admin: Admin;
  quote(symbol: string): Promise<ServerQuote>;
  finance(symbol: string): Promise<FinanceResult>;
  authenticate(authorization: string | null): Promise<string>;
  today(): string;
  season(): string;
};

const tradedToday = (s: State, day: string) => s.account.trades.some((t) => t.at >= dayStartMs(day));
// 예전 계정은 bonus 기록이 없어서, 받은 크리스마스 출석 현금으로 거꾸로 계산한다
const legacyBonus = (g: State["game"]) => g.xmas.reduce((sum, d) => sum + (XMAS_CASH[xmasDays(d).indexOf(d)] ?? 0), 0);
const view = (s: State, deps: Deps) => ({ account: { ...s.account, bonus: s.account.bonus ?? legacyBonus(s.game) }, ai: s.ai, game: gameView(s.game, deps.today(), tradedToday(s, deps.today()), { account: s.account, ai: s.ai }) });

async function current(deps: Deps, userId: string) {
  return (await deps.store.load(userId)) ?? deps.store.create(userId);
}

// 이번 시즌에 한 거래 횟수
export const seasonTrades = (s: Pick<State, "account" | "season">) =>
  s.season ? s.account.trades.filter((t) => t.at >= seasonStartMs(s.season!)).length : 0;

// 동시에 들어온 요청과 충돌하면 최신 상태를 다시 읽어 변경을 다시 적용한다.
async function commit(deps: Deps, userId: string, change: (s: State) => { account: Account; ai: Account; seasonStart?: number; game?: Game }): Promise<State> {
  for (let i = 0; i < 4; i++) {
    const cur = await current(deps, userId);
    const changed = change(cur);
    // 새 시즌의 첫 저장에서 시작 총자산을 기록한다. 처음 쓰는 계좌는 변경 전 총자산(1,000만 원)이 기준.
    const season = deps.season();
    const rolled = cur.season !== season;
    const seasonStart = changed.seasonStart ?? (!rolled ? cur.seasonStart : cur.season === null ? totalValue(cur.account) : totalValue(changed.account));
    const next: State = { account: changed.account, ai: changed.ai, version: cur.version, game: changed.game ?? cur.game, season, seasonStart };
    if (await deps.store.save(userId, next)) return { ...next, version: cur.version + 1 };
  }
  throw new UserError("요청이 겹쳐서 처리하지 못했어요. 잠시 후 다시 시도해 주세요.", 409);
}

function tradable(symbol: unknown) {
  if (typeof symbol !== "string" || !/^[A-Za-z0-9.\-]{1,15}$/.test(symbol)) throw new UserError("종목 정보가 올바르지 않아요.");
  return symbol;
}

export async function checkNickname(deps: Deps, raw: unknown) {
  const name = normalizeNickname(String(raw ?? ""));
  if (!validNickname(name)) return { ok: false, message: NICKNAME_RULE };
  if (await deps.admin.nicknameTaken(name)) return { ok: false, message: "이미 사용 중인 닉네임입니다." };
  return { ok: true, message: "사용 가능한 닉네임입니다." };
}

export async function signUp(deps: Deps, body: any) {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const nickname = normalizeNickname(String(body?.nickname ?? ""));
  if (!validEmail(email)) throw new UserError("이메일 형식이 올바르지 않아요.");
  if (password.length < 8 || password.length > 72) throw new UserError("비밀번호는 8자 이상 72자 이하로 입력해 주세요.");
  const nick = await checkNickname(deps, nickname);
  if (!nick.ok) throw new UserError(nick.message);
  const id = await deps.admin.createUser(email, password);
  if (!(await deps.admin.createProfile(id, nickname))) {
    // 닉네임을 동시에 가져간 사람이 있었다. 만들어 둔 계정을 지우되, 실패해도 사용자에게는 닉네임 안내를 보여 준다.
    await deps.admin.deleteUser(id).catch((e) => console.error("가입 롤백 실패", id, e));
    throw new UserError("이미 사용 중인 닉네임입니다.", 409);
  }
  return { ok: true };
}

const FIND_ID_SENT = "입력한 닉네임으로 가입된 계정이 있으면, 등록된 이메일로 안내 메일을 보냈어요. 메일함에서 로그인 아이디(이메일)를 확인해 주세요.";
const RESET_SENT = "가입된 이메일이면 비밀번호 재설정 메일을 보냈어요. 메일함을 확인해 주세요.";

function passwordRule(password: string) {
  if (password.length < 8 || password.length > 72) throw new UserError("비밀번호는 8자 이상 72자 이하로 입력해 주세요.");
}

// 로그인 아이디(이메일)는 브라우저에 돌려주지 않고, 가입된 메일함으로만 안내한다.
export async function findLoginId(deps: Deps, body: any, origin: string) {
  const nickname = normalizeNickname(String(body?.nickname ?? ""));
  if (!validNickname(nickname)) throw new UserError(NICKNAME_RULE);
  const email = await deps.admin.emailByNickname(nickname);
  if (email) await deps.admin.sendLoginIdMail(email, origin);
  return { ok: true, message: FIND_ID_SENT };
}

export async function requestPasswordReset(deps: Deps, body: any, origin: string) {
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!validEmail(email)) throw new UserError("이메일 형식이 올바르지 않아요.");
  await deps.admin.sendPasswordReset(email, origin);
  return { ok: true, message: RESET_SENT };
}

export async function changePassword(deps: Deps, userId: string, body: any) {
  const password = String(body?.password ?? "");
  passwordRule(password);
  await deps.admin.updatePassword(userId, password);
  return { ok: true };
}

async function quotesOf(deps: Deps, symbols: string[]) {
  const unique = [...new Set(symbols)];
  const rows = await Promise.all(unique.map((s) => deps.quote(s).then((q) => q, () => null)));
  return rows.filter((q): q is ServerQuote => Boolean(q));
}

// 목표가에 닿은 예약 매도를 서버 시세로 체결한다. 앱을 열거나 새로고침할 때 확인한다.
async function fillReserves(deps: Deps, userId: string) {
  const state = await current(deps, userId);
  const pending = state.account.orders ?? [];
  if (!pending.length) return { state, filled: [] as string[] };
  const quotes = await quotesOf(deps, pending.map((o) => o.symbol));
  const filled: string[] = [];
  const next = await commit(deps, userId, (s) => {
    filled.length = 0;
    const day = deps.today();
    let account = s.account;
    const remain: Reserve[] = [];
    const list = s.account.orders ?? [];
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      const q = quotes.find((x) => x.symbol === o.symbol);
      if (!q || q.price < o.target) { remain.push(o); continue; }
      const unlocked = { ...account, orders: [...remain, ...list.slice(i + 1)] };
      try {
        account = order(unlocked, "sell", q, o.qty);
        filled.push(`${o.name} ${o.qty}주`);
      } catch { remain.push(o); }
    }
    return { account: snapshot({ ...account, orders: remain }, day), ai: s.ai };
  });
  return { state: next, filled };
}

export async function getAccount(deps: Deps, userId: string) {
  const filled = await fillReserves(deps, userId);
  const nickname = await deps.admin.nicknameOf(userId);
  return { nickname: nickname ?? "", filled: filled.filled, ...view(filled.state, deps) };
}

// 보유 종목의 현재가를 갱신하고 오늘의 총자산을 기록
export async function refresh(deps: Deps, userId: string) {
  const filled = await fillReserves(deps, userId);
  const state = filled.state;
  const symbols = [...new Set([
    ...state.account.holdings.map((h) => h.symbol),
    ...state.ai.holdings.map((h) => h.symbol),
    ...(state.account.orders ?? []).map((o) => o.symbol),
  ])];
  const quotes = await quotesOf(deps, symbols);
  const day = deps.today();
  const mark = (a: Account) => snapshot({ ...a, holdings: a.holdings.map((h) => {
    const q = quotes.find((x) => x.symbol === h.symbol);
    return q ? { ...h, name: q.name, price: q.price, fx: q.fx } : h;
  }), orders: (a.orders ?? []).map((o) => {
    const q = quotes.find((x) => x.symbol === o.symbol);
    return q ? { ...o, name: q.name } : o;
  }) }, day);
  return { ...view(await commit(deps, userId, (s) => ({ account: mark(s.account), ai: mark(s.ai) })), deps), filled: filled.filled };
}

export async function trade(deps: Deps, userId: string, body: any) {
  const symbol = tradable(body?.symbol);
  if (symbol.startsWith("^")) throw new UserError("지수는 거래할 수 없어요.");
  if (body?.side !== "buy" && body?.side !== "sell") throw new UserError("주문 종류가 올바르지 않아요.");
  const qty = Number(body?.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1_000_000_000) throw new UserError("수량은 1 이상의 정수로 입력하세요.");
  await fillReserves(deps, userId);
  const quote = await deps.quote(symbol); // 가격은 항상 서버가 가져온 값으로 체결
  const day = deps.today();
  const state = await commit(deps, userId, (s) => {
    try { return { account: snapshot(order(s.account, body.side, quote, qty), day), ai: s.ai }; }
    catch (e) { throw new UserError((e as Error).message); }
  });
  return { ...view(state, deps), quote };
}

export async function analyze(deps: Deps, userId: string, body: any) {
  const symbol = tradable(body?.symbol);
  if (symbol.startsWith("^")) throw new UserError("지수는 분석할 수 없어요.");
  const quote = await deps.quote(symbol);
  const [index, indexName] = symbol.endsWith(".KS") ? ["^KS11", "코스피"] : symbol.endsWith(".KQ") ? ["^KQ11", "코스닥"] : ["^GSPC", "S&P 500"];
  const closes = (q: ServerQuote) => q.candles.map((c) => c.close);
  const chart = chartAgent(closes(quote));
  const fin = await deps.finance(quote.symbol);
  const finance = financeAgent(fin.finance);
  if (fin.source) finance.reasons.push(`출처: ${fin.source}`);
  else if (fin.error) finance.reasons.push(fin.error);
  const market = await deps.quote(index).then((q) => marketAgent(closes(q), indexName), () => marketAgent([], indexName));
  const final = leader(chart, finance, market);

  const day = deps.today();
  let note = "";
  const state = await commit(deps, userId, (s) => {
    const traded = aiTrade(s.ai, quote, final.verdict);
    note = traded.note;
    return { account: snapshot(s.account, day), ai: snapshot(traded.account, day), game: (() => { const g = rollDay(s.game, day); return { ...g, analyzed: true, analyses: g.analyses + 1, weekAnalyses: g.weekAnalyses + 1 }; })() };
  });
  const reports: Report[] = [chart, finance, market, final];
  return { ...view(state, deps), quote, reports, verdict: final.verdict as Verdict, note };
}

export async function reset(deps: Deps, userId: string) {
  // 이번 시즌에 거래한 뒤 초기화하면 손실을 지울 수 있으므로, 그 시즌 랭킹에서는 제외한다(시작 총자산 0).
  return view(await commit(deps, userId, (s) => ({
    account: emptyAccount(), ai: emptyAccount(),
    seasonStart: seasonTrades({ account: s.account, season: deps.season() }) > 0 ? 0 : undefined,
  })), deps);
}

// 오늘 출석 도장 찍기. 같은 날 두 번 눌러도, 동시에 눌러도 코인은 한 번만 들어간다.
export async function attend(deps: Deps, userId: string) {
  const day = deps.today();
  let reward = 0;
  const state = await commit(deps, userId, (s) => {
    try { const r = checkIn(s.game, day); reward = r.reward; return { account: s.account, ai: s.ai, game: r.game }; }
    catch (e) { throw new UserError((e as Error).message, 409); }
  });
  return { ...view(state, deps), reward };
}

export async function attendXmas(deps: Deps, userId: string) {
  const day = deps.today();
  let reward = 0, cash = 0, gift = false;
  const state = await commit(deps, userId, (s) => {
    try {
      const r = checkXmas(s.game, day);
      reward = r.reward; cash = r.cash; gift = r.gift;
      const account = snapshot({ ...s.account, cash: s.account.cash + r.cash, bonus: (s.account.bonus ?? legacyBonus(s.game)) + r.cash }, day);
      // 선물 현금은 투자 수익이 아니므로 시즌 시작 총자산도 같이 올려 랭킹이 부풀지 않게 한다
      const seasonStart = s.season === deps.season() && s.seasonStart === 0 ? 0
        : s.season === deps.season() && s.seasonStart > 0 ? s.seasonStart + r.cash
        : totalValue(s.account) + r.cash;
      return { account, ai: s.ai, game: r.game, seasonStart };
    } catch (e) { throw new UserError((e as Error).message, 409); }
  });
  return { ...view(state, deps), reward, cash, gift };
}

export async function buyLook(deps: Deps, userId: string, body: any) {
  const day = deps.today();
  let name = "";
  const state = await commit(deps, userId, (s) => {
    try {
      const r = buyItem(s.game.looks, s.game.coins, body?.id, day);
      name = r.item.name;
      return { account: s.account, ai: s.ai, game: { ...s.game, coins: r.coins, looks: r.looks } };
    } catch (e) { throw new UserError((e as Error).message); }
  });
  return { ...view(state, deps), name };
}

export async function wearLook(deps: Deps, userId: string, body: any) {
  const state = await commit(deps, userId, (s) => {
    try { return { account: s.account, ai: s.ai, game: { ...s.game, looks: equipItem(s.game.looks, body?.member, body?.id) } }; }
    catch (e) { throw new UserError((e as Error).message); }
  });
  return view(state, deps);
}

export async function reserveSell(deps: Deps, userId: string, body: any) {
  const symbol = tradable(body?.symbol);
  if (symbol.startsWith("^")) throw new UserError("지수는 거래할 수 없어요.");
  const qty = Number(body?.qty);
  const target = Number(body?.target);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1_000_000_000) throw new UserError("수량은 1 이상의 정수로 입력하세요.");
  if (!Number.isFinite(target) || target <= 0) throw new UserError("예약 가격을 올바르게 입력하세요.");
  await fillReserves(deps, userId);
  const quote = await deps.quote(symbol);
  if (quote.price >= target) throw new UserError("이미 현재가가 목표가 이상이에요. 바로 매도하거나 더 높은 가격을 적어 주세요.");
  const state = await commit(deps, userId, (s) => {
    const orders = s.account.orders ?? [];
    if (orders.length >= 20) throw new UserError("예약은 최대 20개까지예요.");
    if (freeQty(s.account, symbol) < qty) throw new UserError("예약할 수 있는 보유 수량이 부족해요.");
    const row: Reserve = { id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, symbol: quote.symbol, name: quote.name, qty, target, currency: quote.currency, at: Date.now() };
    return { account: { ...s.account, orders: [row, ...orders] }, ai: s.ai };
  });
  return { ...view(state, deps), quote };
}

export async function cancelReserve(deps: Deps, userId: string, body: any) {
  const id = String(body?.id ?? "");
  const state = await commit(deps, userId, (s) => {
    const orders = s.account.orders ?? [];
    if (!orders.some((o) => o.id === id)) throw new UserError("그 예약을 찾지 못했어요.");
    return { account: { ...s.account, orders: orders.filter((o) => o.id !== id) }, ai: s.ai };
  });
  return view(state, deps);
}

// 미션을 끝냈는지는 서버가 계좌 기록으로 다시 확인한다
export async function claim(deps: Deps, userId: string, body: any) {
  const day = deps.today();
  let reward = 0;
  const state = await commit(deps, userId, (s) => {
    try {
      const r = claimMission(s.game, day, body?.id, (id) => (id === "trade" ? tradedToday(s, day) : rollDay(s.game, day).analyzed));
      reward = r.reward;
      return { account: s.account, ai: s.ai, game: r.game };
    } catch (e) { throw new UserError((e as Error).message, 409); }
  });
  return { ...view(state, deps), reward };
}

export const totals = (s: { account: Account; ai: Account }) => ({ mine: Math.round(totalValue(s.account)), ai: Math.round(totalValue(s.ai)) });

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function ranking(deps: Deps, userId: string) {
  const season = deps.season();
  const [rows, state] = await Promise.all([deps.store.ranking(season, MIN_TRADES, 100), current(deps, userId)]);
  const mineIdx = rows.findIndex((r) => r.userId === userId);
  const inSeason = state.season === season && state.seasonStart > 0;
  const trades = inSeason ? seasonTrades(state) : 0;
  return {
    season, label: seasonLabel(season), minTrades: MIN_TRADES,
    // 다른 사용자의 id는 내보내지 않고, 닉네임은 가린 뒤 수익률과 함께 보여 준다
    board: rows.slice(0, 50).map((r, i) => ({ rank: i + 1, nickname: maskNickname(r.nickname), pct: r.pct, trades: r.trades, me: i === mineIdx })),
    me: {
      rank: mineIdx >= 0 ? mineIdx + 1 : null,
      pct: inSeason ? round2((totalValue(state.account) / state.seasonStart - 1) * 100) : 0,
      trades, qualified: trades >= MIN_TRADES,
      excluded: state.season === season && state.seasonStart === 0, // 이번 시즌에 거래한 뒤 초기화함
    },
  };
}

export async function reward(deps: Deps, userId: string, body: any) {
  const day = deps.today();
  let coins = 0, title = "";
  const state = await commit(deps, userId, (s) => {
    try {
      const r = claimReward(s.game, body?.kind, body?.id, { account: s.account, ai: s.ai }, day);
      coins = r.reward; title = r.title;
      return { account: s.account, ai: s.ai, game: r.game };
    } catch (e) { throw new UserError((e as Error).message, 409); }
  });
  return { ...view(state, deps), reward: coins, title };
}
