import { emptyAccount, type Account, type Currency, type Holding, type Trade } from "./portfolio.ts";

const GUEST_KEY = "paper-account-v1";
const GUEST_AI_KEY = "paper-ai-v1";

const isCurrency = (v: unknown): v is Currency => v === "KRW" || v === "USD";

function parseHolding(raw: unknown): Holding | null {
  if (!raw || typeof raw !== "object") return null;
  const h = raw as Record<string, unknown>;
  if (typeof h.symbol !== "string" || typeof h.name !== "string" || !isCurrency(h.currency)) return null;
  const qty = Number(h.qty), cost = Number(h.cost), price = Number(h.price), fx = Number(h.fx);
  if (![qty, cost, price, fx].every(Number.isFinite) || qty <= 0) return null;
  return { symbol: h.symbol, name: h.name, currency: h.currency, qty, cost, price, fx };
}

function parseTrade(raw: unknown): Trade | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  if (t.side !== "buy" && t.side !== "sell") return null;
  if (typeof t.symbol !== "string" || typeof t.name !== "string" || !isCurrency(t.currency)) return null;
  const at = Number(t.at), qty = Number(t.qty), price = Number(t.price), amount = Number(t.amount);
  if (![at, qty, price, amount].every(Number.isFinite)) return null;
  const trade: Trade = { at, side: t.side, symbol: t.symbol, name: t.name, qty, price, currency: t.currency, amount };
  if (t.profit != null && Number.isFinite(Number(t.profit))) trade.profit = Number(t.profit);
  return trade;
}

export function parseAccount(raw: unknown): Account | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const cash = Number(a.cash);
  if (!Number.isFinite(cash) || !Array.isArray(a.holdings) || !Array.isArray(a.trades) || !Array.isArray(a.history)) return null;
  const holdings = a.holdings.map(parseHolding);
  const trades = a.trades.map(parseTrade);
  if (holdings.some((h) => !h) || trades.some((t) => !t)) return null;
  const history = a.history.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const h = row as Record<string, unknown>;
    const total = Number(h.total);
    return typeof h.date === "string" && Number.isFinite(total) ? [{ date: h.date, total }] : [];
  });
  return { cash, holdings: holdings as Holding[], trades: trades as Trade[], history };
}

function readLocal(key: string): Account | null {
  try { return parseAccount(JSON.parse(localStorage.getItem(key) ?? "null")); } catch { return null; }
}

function userKey(userId: string, kind: "mine" | "ai") {
  return `paper-${kind}-v1:${userId}`;
}

export function loadUserAccounts(userId: string) {
  const guest = { account: readLocal(GUEST_KEY), ai: readLocal(GUEST_AI_KEY) };
  const mine = readLocal(userKey(userId, "mine"));
  const ai = readLocal(userKey(userId, "ai"));
  if (!mine && (guest.account || guest.ai)) {
    const account = guest.account ?? emptyAccount();
    const theirs = guest.ai ?? emptyAccount();
    saveUserAccounts(userId, account, theirs);
    localStorage.removeItem(GUEST_KEY);
    localStorage.removeItem(GUEST_AI_KEY);
    return { account, ai: theirs };
  }
  return { account: mine ?? emptyAccount(), ai: ai ?? emptyAccount() };
}

export function saveUserAccounts(userId: string, account: Account, ai: Account) {
  localStorage.setItem(userKey(userId, "mine"), JSON.stringify(account));
  localStorage.setItem(userKey(userId, "ai"), JSON.stringify(ai));
}
