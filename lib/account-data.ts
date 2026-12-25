import { type Account, type Currency, type Holding, type Reserve, type Trade } from "./portfolio.ts";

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

function parseReserve(raw: unknown): Reserve | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.symbol !== "string" || typeof o.name !== "string" || !isCurrency(o.currency)) return null;
  const qty = Number(o.qty), target = Number(o.target), at = Number(o.at);
  if (![qty, target, at].every(Number.isFinite) || qty <= 0 || target <= 0) return null;
  return { id: o.id, symbol: o.symbol, name: o.name, qty, target, currency: o.currency, at };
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
  const orders = Array.isArray(a.orders) ? a.orders.map(parseReserve).filter((o): o is Reserve => Boolean(o)) : [];
  const acct: Account = { cash, holdings: holdings as Holding[], trades: trades as Trade[], history, orders };
  const bonus = Number(a.bonus);
  if (a.bonus != null && Number.isFinite(bonus) && bonus >= 0) acct.bonus = bonus;
  return acct;
}
