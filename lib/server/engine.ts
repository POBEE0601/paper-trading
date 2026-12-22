// 서버에서 계좌를 바꾸는 모든 로직. 외부 서비스(DB, 시세)는 deps로 받아 테스트할 수 있게 한다.
import { aiTrade, chartAgent, financeAgent, leader, marketAgent, type Report, type Verdict } from "../analysis.ts";
import { emptyAccount, order, snapshot, totalValue, type Account } from "../portfolio.ts";
import { NICKNAME_RULE, normalizeNickname, validEmail, validNickname } from "../nickname.ts";
import { UserError } from "./errors.ts";
import type { ServerQuote } from "./quotes.ts";
import type { FinanceResult } from "./finance.ts";

export type State = { account: Account; ai: Account; version: number };

export type Store = {
  load(userId: string): Promise<State | null>;
  create(userId: string): Promise<State>;
  // version이 그대로일 때만 저장하고 true를 돌려준다. 그 사이 다른 요청이 저장했다면 false.
  save(userId: string, state: State): Promise<boolean>;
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
};

const view = (s: State) => ({ account: s.account, ai: s.ai });

async function current(deps: Deps, userId: string) {
  return (await deps.store.load(userId)) ?? deps.store.create(userId);
}

// 동시에 들어온 요청과 충돌하면 최신 상태를 다시 읽어 변경을 다시 적용한다.
async function commit(deps: Deps, userId: string, change: (s: State) => { account: Account; ai: Account }): Promise<State> {
  for (let i = 0; i < 4; i++) {
    const cur = await current(deps, userId);
    const next = { ...change(cur), version: cur.version };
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
  passwordRule(password);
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

export async function getAccount(deps: Deps, userId: string) {
  const [state, nickname] = await Promise.all([current(deps, userId), deps.admin.nicknameOf(userId)]);
  return { nickname: nickname ?? "", ...view(state) };
}

// 보유 종목의 현재가를 갱신하고 오늘의 총자산을 기록
export async function refresh(deps: Deps, userId: string) {
  const state = await current(deps, userId);
  const symbols = [...new Set([...state.account.holdings, ...state.ai.holdings].map((h) => h.symbol))];
  const quotes = await Promise.all(symbols.map((s) => deps.quote(s)));
  const day = deps.today();
  const mark = (a: Account) => snapshot({ ...a, holdings: a.holdings.map((h) => {
    const q = quotes.find((x) => x.symbol === h.symbol);
    return q ? { ...h, price: q.price, fx: q.fx } : h;
  }) }, day);
  return view(await commit(deps, userId, (s) => ({ account: mark(s.account), ai: mark(s.ai) })));
}

export async function trade(deps: Deps, userId: string, body: any) {
  const symbol = tradable(body?.symbol);
  if (symbol.startsWith("^")) throw new UserError("지수는 거래할 수 없어요.");
  if (body?.side !== "buy" && body?.side !== "sell") throw new UserError("주문 종류가 올바르지 않아요.");
  const qty = Number(body?.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1_000_000_000) throw new UserError("수량은 1 이상의 정수로 입력하세요.");
  const quote = await deps.quote(symbol); // 가격은 항상 서버가 가져온 값으로 체결
  const day = deps.today();
  const state = await commit(deps, userId, (s) => {
    try { return { ...s, account: snapshot(order(s.account, body.side, quote, qty), day) }; }
    catch (e) { throw new UserError((e as Error).message); }
  });
  return { ...view(state), quote };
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
    return { account: snapshot(s.account, day), ai: snapshot(traded.account, day) };
  });
  const reports: Report[] = [chart, finance, market, final];
  return { ...view(state), quote, reports, verdict: final.verdict as Verdict, note };
}

export async function reset(deps: Deps, userId: string) {
  return view(await commit(deps, userId, () => ({ account: emptyAccount(), ai: emptyAccount() })));
}

export const totals = (s: { account: Account; ai: Account }) => ({ mine: Math.round(totalValue(s.account)), ai: Math.round(totalValue(s.ai)) });
