export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
export const price = (n: number, currency: string) => (currency === "KRW" ? won(n) : `$${n.toFixed(2)}`);
export const tone = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");
export const pct = (n: number) => { const t = n.toFixed(2); return t === "-0.00" ? "0.00" : t; };
export const signed = (n: number) => `${n > 0 ? "+" : ""}${won(n)}`;
