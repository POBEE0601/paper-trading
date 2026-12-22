import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, changePassword, findLoginId, getAccount, refresh, requestPasswordReset, reset, signUp, trade, type Deps, type State } from "./engine.ts";
import { UserError } from "./errors.ts";
import { emptyAccount, START_CASH, totalValue } from "../portfolio.ts";

function fakeDeps(over: Partial<Deps> & { conflicts?: number; prices?: Record<string, number> } = {}) {
  const rows = new Map<string, State>();
  const nicknames = new Map<string, string>();
  const emails = new Map<string, string>();
  const mails: { kind: string; email: string; origin: string }[] = [];
  const users: string[] = [];
  let conflicts = over.conflicts ?? 0;
  const prices = over.prices ?? { "005930.KS": 100_000, AAPL: 200, "^KS11": 2500 };
  const rising = (p: number) => Array.from({ length: 80 }, (_, i) => ({ time: `2026-01-${String(i + 1).padStart(2, "0")}`, open: p, high: p, low: p, close: p * (0.6 + i * 0.005) }));
  const deps: Deps = {
    store: {
      load: async (id) => rows.get(id) ?? null,
      create: async (id) => { const s = { account: emptyAccount(), ai: emptyAccount(), version: 0 }; rows.set(id, s); return s; },
      save: async (id, s) => {
        if (conflicts > 0) { conflicts--; const cur = rows.get(id)!; rows.set(id, { ...cur, version: cur.version + 1 }); return false; }
        const cur = rows.get(id)!;
        if (cur.version !== s.version) return false;
        rows.set(id, { ...s, version: s.version + 1 });
        return true;
      },
    },
    admin: {
      nicknameTaken: async (n) => [...nicknames.values()].some((x) => x.toLowerCase() === n.toLowerCase()),
      nicknameOf: async (id) => nicknames.get(id) ?? null,
      createUser: async (email) => { if (users.includes(email)) throw new UserError("이미 가입된 이메일이에요.", 409); users.push(email); const id = `id-${users.length}`; emails.set(id, email); return id; },
      createProfile: async (id, n) => { if ([...nicknames.values()].includes(n)) return false; nicknames.set(id, n); return true; },
      deleteUser: async (id) => { users.splice(Number(id.slice(3)) - 1, 1, ""); emails.delete(id); nicknames.delete(id); },
      emailByNickname: async (n) => {
        const id = [...nicknames.entries()].find(([, name]) => name.toLowerCase() === n.toLowerCase())?.[0];
        return id ? emails.get(id) ?? null : null;
      },
      sendLoginIdMail: async (email, origin) => { mails.push({ kind: "id", email, origin }); },
      sendPasswordReset: async (email, origin) => { mails.push({ kind: "reset", email, origin }); },
      updatePassword: async () => {},
    },
    quote: async (symbol) => {
      if (!(symbol in prices)) throw new UserError("종목을 찾지 못했습니다.", 404);
      const price = prices[symbol];
      return { symbol, name: symbol, currency: symbol === "AAPL" ? "USD" : "KRW", price, fx: symbol === "AAPL" ? 1400 : 1, time: 0, candles: rising(price) };
    },
    finance: async () => ({ finance: null, error: "테스트" }),
    authenticate: async () => "u1",
    today: () => "2026-12-22",
    ...over,
  };
  return { deps, rows, mails };
}

test("매수·매도는 서버 시세로 체결되고 저장된다", async () => {
  const { deps, rows } = fakeDeps();
  const bought = await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 10 });
  assert.equal(bought.account.holdings[0].qty, 10);
  assert.equal(rows.get("u1")!.account.cash, START_CASH - 1_000_150);
  assert.equal(rows.get("u1")!.version, 1);
  const sold = await trade(deps, "u1", { symbol: "005930.KS", side: "sell", qty: 10 });
  assert.equal(sold.account.holdings.length, 0);
});

test("잘못된 주문은 거부하고 계좌를 바꾸지 않는다", async () => {
  const { deps, rows } = fakeDeps();
  const bad = [
    { symbol: "005930.KS", side: "buy", qty: 0 }, { symbol: "005930.KS", side: "buy", qty: 1.5 }, { symbol: "005930.KS", side: "buy", qty: -3 },
    { symbol: "005930.KS", side: "buy", qty: 101 }, { symbol: "005930.KS", side: "sell", qty: 1 }, { symbol: "005930.KS", side: "hack", qty: 1 },
    { symbol: "^KS11", side: "buy", qty: 1 }, { symbol: "../x", side: "buy", qty: 1 }, { symbol: "NOPE", side: "buy", qty: 1 }, null,
  ];
  for (const body of bad) await assert.rejects(() => trade(deps, "u1", body), UserError);
  assert.equal(rows.get("u1")?.account.cash ?? START_CASH, START_CASH);
});

test("클라이언트가 보낸 가격은 무시한다", async () => {
  const { deps } = fakeDeps();
  const r = await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1, price: 1, fx: 0.001 });
  assert.equal(r.account.holdings[0].price, 100_000);
});

test("동시 요청으로 저장이 충돌하면 최신 상태에서 다시 적용한다", async () => {
  const { deps, rows } = fakeDeps({ conflicts: 2 });
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  assert.equal(rows.get("u1")!.account.holdings[0].qty, 1);
  const { deps: stuck } = fakeDeps({ conflicts: 99 });
  await assert.rejects(() => trade(stuck, "u1", { symbol: "005930.KS", side: "buy", qty: 1 }), (e: any) => e.status === 409);
});

test("새로고침은 보유 종목 시세를 갱신하고 총자산을 기록한다", async () => {
  const prices = { "005930.KS": 100_000, "^KS11": 2500 } as Record<string, number>;
  const { deps } = fakeDeps({ prices });
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 10 });
  prices["005930.KS"] = 110_000;
  deps.quote = async (s) => ({ symbol: s, name: s, currency: "KRW", price: prices[s], fx: 1, time: 0, candles: [] });
  const r = await refresh(deps, "u1");
  assert.equal(r.account.holdings[0].price, 110_000);
  assert.equal(r.account.history.at(-1)!.total, Math.round(totalValue(r.account)));
  assert.ok(totalValue(r.account) > START_CASH);
});

test("AI 분석은 서버가 계산하고 서버가 AI 계좌를 거래한다", async () => {
  const { deps } = fakeDeps();
  const r = await analyze(deps, "u1", { symbol: "005930.KS", verdict: "매수", side: "buy" });
  assert.equal(r.reports.length, 4);
  assert.equal(r.verdict, "매수");
  assert.ok(r.ai.holdings.length === 1 && r.note.includes("샀어요"));
  assert.equal(r.account.holdings.length, 0);
  assert.ok(r.reports[1].reasons.includes("테스트"));
});

test("초기화는 두 계좌를 처음 상태로 되돌린다", async () => {
  const { deps } = fakeDeps();
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 5 });
  const r = await reset(deps, "u1");
  assert.equal(r.account.cash, START_CASH);
  assert.equal(r.account.trades.length, 0);
});

test("가입: 형식 검사, 닉네임 중복, 이메일 중복", async () => {
  const { deps } = fakeDeps();
  await assert.rejects(() => signUp(deps, { email: "x", password: "password1", nickname: "투자왕" }), UserError);
  await assert.rejects(() => signUp(deps, { email: "a@b.co", password: "short", nickname: "투자왕" }), UserError);
  await assert.rejects(() => signUp(deps, { email: "a@b.co", password: "password1", nickname: "a" }), UserError);
  await signUp(deps, { email: "a@b.co", password: "password1", nickname: "Alpha" });
  assert.equal((await getAccount(deps, "id-1")).nickname, "Alpha");
  await assert.rejects(() => signUp(deps, { email: "c@d.co", password: "password1", nickname: "alpha" }), /사용 중/);
  await assert.rejects(() => signUp(deps, { email: "a@b.co", password: "password1", nickname: "Beta" }), /이미 가입/);
});

test("아이디 찾기는 이메일을 응답에 넣지 않고 메일만 보낸다", async () => {
  const { deps, mails } = fakeDeps();
  await signUp(deps, { email: "hidden@b.co", password: "password1", nickname: "투자왕" });
  await assert.rejects(() => findLoginId(deps, { nickname: "a" }, "http://localhost:3000"), UserError);
  const missing = await findLoginId(deps, { nickname: "없는닉" }, "http://localhost:3000");
  const found = await findLoginId(deps, { nickname: "투자왕" }, "http://localhost:3000");
  assert.equal(missing.message, found.message);
  assert.equal(JSON.stringify(found).includes("hidden@b.co"), false);
  assert.equal(JSON.stringify(found).includes("email"), false);
  assert.deepEqual(mails, [{ kind: "id", email: "hidden@b.co", origin: "http://localhost:3000" }]);
});

test("비밀번호 찾기는 재설정 메일을 요청하고, 새 비밀번호는 8자 이상이어야 한다", async () => {
  const { deps, mails } = fakeDeps();
  await assert.rejects(() => requestPasswordReset(deps, { email: "bad" }, "http://localhost:3000"), UserError);
  const r = await requestPasswordReset(deps, { email: "User@B.co" }, "http://localhost:3000");
  assert.match(r.message, /메일/);
  assert.deepEqual(mails, [{ kind: "reset", email: "user@b.co", origin: "http://localhost:3000" }]);
  await assert.rejects(() => changePassword(deps, "u1", { password: "short" }), /8자/);
  let updated = "";
  deps.admin.updatePassword = async (_id, password) => { updated = password; };
  assert.equal((await changePassword(deps, "u1", { password: "newpass12" })).ok, true);
  assert.equal(updated, "newpass12");
});

test("닉네임을 동시에 가져가면 만든 사용자를 지운다", async () => {
  const { deps } = fakeDeps();
  let deleted = "";
  deps.admin.nicknameTaken = async () => false;
  deps.admin.createProfile = async () => false;
  deps.admin.deleteUser = async (id) => { deleted = id; };
  await assert.rejects(() => signUp(deps, { email: "a@b.co", password: "password1", nickname: "Alpha" }), /사용 중/);
  assert.equal(deleted, "id-1");
});
