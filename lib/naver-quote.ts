// 네이버 증권 모바일 API(비공식)의 국내 종목 현재가 응답을 읽는다. 모양이 달라지면 null을 돌려주고 야후 시세를 쓴다.
export function parseNaverBasic(raw: unknown): { price: number; time: number } | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const price = Number(String(o.closePrice ?? "").replace(/,/g, ""));
  const time = Date.parse(String(o.localTradedAt ?? ""));
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(time)) return null;
  return { price, time };
}

// 시세가 몇 분 전 것인지 (0 미만은 0으로)
export const quoteAgeSec = (time: number, now = Date.now()) => Math.max(0, Math.round((now - time) / 1000));

export function ageLabel(sec: number): string {
  if (sec < 60) return "방금 전";
  if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
  return `${Math.floor(sec / 86400)}일 전`;
}
