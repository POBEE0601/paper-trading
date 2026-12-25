export const START_CASH = 10_000_000;
// 단순화한 가정값. 이용하는 증권사 기준으로 바꿔 쓰세요.
export const FEE = { KRW: 0.00015, USD: 0.0025 };
export const SELL_TAX = { KRW: 0.002, USD: 0 };

export type Currency = "KRW" | "USD";
export type Holding = { symbol: string; name: string; currency: Currency; qty: number; cost: number; price: number; fx: number };
export type Trade = { at: number; side: "buy" | "sell"; symbol: string; name: string; qty: number; price: number; currency: Currency; amount: number; profit?: number };
export type Reserve = { id: string; symbol: string; name: string; qty: number; target: number; currency: Currency; at: number };
export type Account = { cash: number; holdings: Holding[]; trades: Trade[]; history: { date: string; total: number }[]; orders: Reserve[]; bonus?: number };
export type Quote = { symbol: string; name: string; currency: Currency; price: number; fx: number };

export const emptyAccount = (): Account => ({ cash: START_CASH, holdings: [], trades: [], history: [], orders: [] });

export const reservedQty = (a: Account, symbol: string) =>
  (a.orders ?? []).filter((o) => o.symbol === symbol).reduce((s, o) => s + o.qty, 0);

export const freeQty = (a: Account, symbol: string) =>
  (a.holdings.find((h) => h.symbol === symbol)?.qty ?? 0) - reservedQty(a, symbol);

export const totalValue = (a: Account) =>
  a.cash + a.holdings.reduce((s, h) => s + h.qty * h.price * h.fx, 0);

export function order(a: Account, side: "buy" | "sell", q: Quote, qty: number, at = Date.now()): Account {
  if (!Number.isInteger(qty) || qty <= 0) throw new Error("수량은 1 이상의 정수로 입력하세요.");
  const gross = q.price * q.fx * qty;
  const fee = gross * FEE[q.currency];
  const held = a.holdings.find((h) => h.symbol === q.symbol);
  const others = a.holdings.filter((h) => h.symbol !== q.symbol);
  const base = { at, side, symbol: q.symbol, name: q.name, qty, price: q.price, currency: q.currency };
  const mark = { symbol: q.symbol, name: q.name, currency: q.currency, price: q.price, fx: q.fx };

  if (side === "buy") {
    const amount = Math.round(gross + fee);
    if (amount > a.cash) throw new Error("가상 현금이 부족합니다.");
    const next = { ...mark, qty: (held?.qty ?? 0) + qty, cost: (held?.cost ?? 0) + amount };
    return { ...a, cash: a.cash - amount, holdings: [...others, next], trades: [{ ...base, amount }, ...a.trades] };
  }
  if (!held || held.qty < qty) throw new Error("보유 수량이 부족합니다.");
  if (freeQty(a, q.symbol) < qty) throw new Error("예약 매도로 묶어 둔 수량이 있어요. 예약을 취소하거나 남은 수량만 파세요.");
  const amount = Math.round(gross - fee - gross * SELL_TAX[q.currency]);
  const sold = (held.cost * qty) / held.qty;
  const rest = held.qty - qty;
  return {
    ...a,
    cash: a.cash + amount,
    holdings: rest ? [...others, { ...mark, qty: rest, cost: held.cost - sold }] : others,
    trades: [{ ...base, amount, profit: Math.round(amount - sold) }, ...a.trades],
  };
}

export function snapshot(a: Account, date: string): Account {
  const rest = a.history.filter((h) => h.date !== date);
  return { ...a, history: [...rest, { date, total: Math.round(totalValue(a)) }] };
}

// 이벤트로 받은 가상 현금(수익이 아님)을 뺀 "주식 수익" 계산
export function stockStats(a: Account, bonus = a.bonus ?? 0) {
  const base = START_CASH + bonus;
  const gain = totalValue(a) - base;
  return { base, gain, rate: base > 0 ? (gain / base) * 100 : 0 };
}

// 평단가(종목 통화 기준): 거래 내역을 시간순으로 훑어 가중평균을 구한다. 부분 매도는 평단가를 바꾸지 않는다.
export function avgPrice(a: Account, symbol: string): number {
  const h = a.holdings.find((x) => x.symbol === symbol);
  if (!h) return 0;
  let qty = 0, sum = 0;
  for (const t of [...a.trades].filter((t) => t.symbol === symbol).sort((x, y) => x.at - y.at)) {
    if (t.side === "buy") { qty += t.qty; sum += t.qty * t.price; }
    else if (qty > 0) { const sold = Math.min(qty, t.qty); sum -= (sum / qty) * sold; qty -= sold; }
  }
  if (qty > 0 && Math.abs(qty - h.qty) < 1e-9) return sum / qty;
  return h.fx > 0 ? h.cost / h.qty / h.fx : 0; // 거래 기록이 맞지 않으면 원가로 역산
}
