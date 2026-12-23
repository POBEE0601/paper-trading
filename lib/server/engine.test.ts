import { test } from "node:test";
import assert from "node:assert/strict";
import { attend, attendXmas, buyLook, cancelReserve, claim, analyze, changePassword, findLoginId, getAccount, ranking, refresh, requestPasswordReset, reserveSell, reset, seasonTrades, signUp, trade, wearLook, type Deps, type State } from "./engine.ts";
import { UserError } from "./errors.ts";
import { emptyGame } from "../game.ts";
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
      create: async (id) => { const s = { account: emptyAccount(), ai: emptyAccount(), version: 0, game: emptyGame(), season: null, seasonStart: 0 }; rows.set(id, s); return s; },
      save: async (id, s) => {
        if (conflicts > 0) { conflicts--; const cur = rows.get(id)!; rows.set(id, { ...cur, version: cur.version + 1 }); return false; }
        const cur = rows.get(id)!;
        if (cur.version !== s.version) return false;
        rows.set(id, { ...s, version: s.version + 1 });
        return true;
      },
      ranking: async (season, min, limit) => [...rows.entries()]
        .filter(([, s]) => s.season === season && seasonTrades(s) >= min && s.seasonStart > 0)
        .map(([userId, s]) => ({ userId, nickname: nicknames.get(userId) ?? "?", trades: seasonTrades(s), pct: Math.round((totalValue(s.account) / s.seasonStart - 1) * 10000) / 100 }))
        .sort((a, b) => b.pct - a.pct).slice(0, limit),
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
    season: () => "2026-12",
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
  assert.equal(r.account.holdings[0].name, "005930.KS");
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

test("시즌 첫 저장에서 시작 총자산을 기록하고, 새 시즌이 되면 다시 기록한다", async () => {
  const { deps, rows } = fakeDeps();
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  assert.equal(rows.get("u1")!.season, "2026-12");
  assert.equal(rows.get("u1")!.seasonStart, START_CASH); // 처음 쓰는 계좌는 1,000만 원이 기준
  const before = totalValue(rows.get("u1")!.account);
  deps.season = () => "2027-01";
  await refresh(deps, "u1");
  assert.equal(rows.get("u1")!.season, "2027-01");
  assert.equal(rows.get("u1")!.seasonStart, before); // 지난 시즌 손익은 새 시즌 기준이 된다
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  assert.equal(rows.get("u1")!.seasonStart, before); // 같은 시즌에는 바뀌지 않는다
});

test("시즌 이전부터 쓰던 계좌는 현재 총자산을 시작점으로 삼는다", async () => {
  const { deps, rows } = fakeDeps();
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 5 });
  rows.set("u1", { ...rows.get("u1")!, season: null, seasonStart: 0 });
  const total = totalValue(rows.get("u1")!.account);
  await refresh(deps, "u1");
  assert.equal(rows.get("u1")!.seasonStart, total);
});

test("랭킹: 최소 거래 횟수를 채운 사람만 수익률 순으로, 남의 id는 노출하지 않는다", async () => {
  const prices: Record<string, number> = { "005930.KS": 100_000, "^KS11": 2500 };
  const { deps } = fakeDeps({ prices });
  for (const [id, nick] of [["a", "에이"], ["b", "비"], ["c", "씨"]]) await deps.admin.createProfile(id, nick);
  const at = (price: number) => ({ ...deps, quote: async (s: string) => ({ symbol: s, name: s, currency: "KRW" as const, price, fx: 1, time: 0, candles: [] }) });
  // a, b: 3번 거래, c: 1번만 거래
  for (const u of ["a", "b"]) for (let i = 0; i < 3; i++) await trade(deps, u, { symbol: "005930.KS", side: "buy", qty: 10 });
  await trade(deps, "c", { symbol: "005930.KS", side: "buy", qty: 10 });
  await refresh(at(110_000), "a"); // a는 상승
  await refresh(at(90_000), "b");  // b는 하락

  const r = await ranking(deps, "b");
  assert.deepEqual(r.board.map((x) => [x.rank, x.nickname, x.pct > 0, x.me]), [[1, "에*", true, false], [2, "*", false, true]]);
  assert.equal(r.me.rank, 2);
  assert.deepEqual(Object.keys(r.board[0]).sort(), ["me", "nickname", "pct", "rank", "trades"]);

  const c = await ranking(deps, "c");
  assert.deepEqual([c.me.rank, c.me.trades, c.me.qualified], [null, 1, false]);
});

test("이번 시즌에 거래한 뒤 초기화하면 그 시즌 랭킹에서 제외되고, 다음 시즌에 복귀한다", async () => {
  const { deps, rows } = fakeDeps();
  await deps.admin.createProfile("u1", "에이");
  for (let i = 0; i < 3; i++) await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  assert.equal((await ranking(deps, "u1")).me.rank, 1);
  await reset(deps, "u1");
  let r = await ranking(deps, "u1");
  assert.deepEqual([r.me.rank, r.me.excluded, r.board.length], [null, true, 0]);
  for (let i = 0; i < 3; i++) await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  assert.equal((await ranking(deps, "u1")).board.length, 0); // 다시 거래해도 이번 시즌에는 제외
  deps.season = () => "2027-01";
  await refresh(deps, "u1");
  assert.ok(rows.get("u1")!.seasonStart > 0);
  r = await ranking(deps, "u1");
  assert.equal(r.me.excluded, false);
});

test("이번 시즌에 거래한 적이 없으면 초기화해도 제외되지 않는다", async () => {
  const { deps } = fakeDeps();
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  await reset(deps, "u1");
  assert.equal((await ranking(deps, "u1")).me.excluded, true); // 거래했으므로 제외
  const { deps: fresh } = fakeDeps();
  await reset(fresh, "u2");
  assert.equal((await ranking(fresh, "u2")).me.excluded, false);
});

test("출석은 하루 한 번만 코인이 들어간다", async () => {
  const { deps, rows } = fakeDeps();
  const first = await attend(deps, "u1");
  assert.equal(first.reward, 10);
  assert.equal(first.game.coins, 10);
  assert.equal(first.game.checkedToday, true);
  await assert.rejects(attend(deps, "u1"), (e: any) => e instanceof UserError && e.status === 409 && /이미 출석/.test(e.message));
  assert.equal(rows.get("u1")!.game.coins, 10);
});

test("출석 요청이 겹쳐도 코인은 한 번만", async () => {
  const { deps, rows } = fakeDeps();
  const results = await Promise.allSettled([attend(deps, "u1"), attend(deps, "u1")]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(rows.get("u1")!.game.coins, 10);
});

test("저장 충돌이 나도 출석이 다시 적용된다", async () => {
  const { deps, rows } = fakeDeps({ conflicts: 2 });
  await attend(deps, "u1");
  assert.equal(rows.get("u1")!.game.coins, 10);
});

test("다음 날 출석하면 연속 보상이 이어진다", async () => {
  let day = "2026-12-22";
  const { deps } = fakeDeps({ today: () => day });
  await attend(deps, "u1");
  day = "2026-12-23";
  const second = await attend(deps, "u1");
  assert.equal(second.game.streak, 2);
  assert.equal(second.game.coins, 20);
  day = "2026-12-26";
  assert.equal((await attend(deps, "u1")).game.streak, 1);
});

test("거래 미션은 실제로 거래했을 때만 받는다", async () => {
  const { deps, rows } = fakeDeps({ today: () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }) });
  await assert.rejects(claim(deps, "u1", { id: "trade" }), /아직 미션/);
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 1 });
  const r = await claim(deps, "u1", { id: "trade" });
  assert.equal(r.reward, 20);
  assert.equal(r.game.missions.find((m) => m.id === "trade")!.claimed, true);
  await assert.rejects(claim(deps, "u1", { id: "trade" }), /이미 받은/);
  assert.equal(rows.get("u1")!.game.coins, 20);
  await assert.rejects(claim(deps, "u1", { id: "아무거나" }), /알 수 없는/);
});

test("AI 분석을 맡기면 분석 미션을 받을 수 있다", async () => {
  const { deps } = fakeDeps();
  await assert.rejects(claim(deps, "u1", { id: "analyze" }), /아직 미션/);
  await analyze(deps, "u1", { symbol: "005930.KS" });
  assert.equal((await claim(deps, "u1", { id: "analyze" })).reward, 20);
});

test("계좌를 초기화해도 코인은 남는다", async () => {
  const { deps } = fakeDeps();
  await attend(deps, "u1");
  const after = await reset(deps, "u1");
  assert.equal(after.game.coins, 10);
});

test("크리스마스 특별 출석과 상점 구매는 서버가 코인을 다룬다", async () => {
  const { deps } = fakeDeps({ today: () => "2026-12-25" });
  await attend(deps, "u1");
  const x = await attendXmas(deps, "u1");
  assert.equal(x.reward, 50);
  assert.equal(x.cash, 5_000_000);
  assert.equal(x.account.cash, START_CASH + 5_000_000);
  await assert.rejects(attendXmas(deps, "u1"), /이미 특별/);
  const bought = await buyLook(deps, "u1", { id: "acc-glasses" });
  assert.equal(bought.game.coins, 10 + 50 - 30);
  const worn = await wearLook(deps, "u1", { member: 0, id: "acc-glasses" });
  assert.equal(worn.game.looks.wear[0].acc, "acc-glasses");
});

test("크리스마스 현금 선물은 시즌 수익률을 올리지 않는다", async () => {
  const { deps, rows } = fakeDeps({ today: () => "2026-12-24" });
  await attendXmas(deps, "u1");
  assert.equal(rows.get("u1")!.account.cash, START_CASH + 1_000_000);
  assert.equal(rows.get("u1")!.seasonStart, START_CASH + 1_000_000);
  assert.equal((await ranking(deps, "u1")).me.pct, 0);
});

test("예약 매도는 목표가에 닿으면 새로고침 때 체결된다", async () => {
  const prices = { "005930.KS": 100_000, "^KS11": 2500 } as Record<string, number>;
  const { deps } = fakeDeps({ prices });
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 10 });
  const reserved = await reserveSell(deps, "u1", { symbol: "005930.KS", qty: 4, target: 110_000 });
  assert.equal(reserved.account.orders.length, 1);
  await assert.rejects(() => trade(deps, "u1", { symbol: "005930.KS", side: "sell", qty: 7 }), /예약/);
  prices["005930.KS"] = 111_000;
  deps.quote = async (s) => ({ symbol: s, name: s, currency: "KRW", price: prices[s], fx: 1, time: 0, candles: [] });
  const after = await refresh(deps, "u1");
  assert.equal(after.account.orders.length, 0);
  assert.equal(after.account.holdings[0].qty, 6);
  assert.ok(after.filled.length);
});

test("예약은 취소할 수 있다", async () => {
  const { deps } = fakeDeps();
  await trade(deps, "u1", { symbol: "005930.KS", side: "buy", qty: 5 });
  const reserved = await reserveSell(deps, "u1", { symbol: "005930.KS", qty: 2, target: 200_000 });
  const cancelled = await cancelReserve(deps, "u1", { id: reserved.account.orders[0].id });
  assert.equal(cancelled.account.orders.length, 0);
});
