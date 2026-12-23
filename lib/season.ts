// 시즌은 한국 시간 기준 한 달입니다. 예: "2026-12"
const KST = 9 * 3600 * 1000;

export const MIN_TRADES = 3; // 이번 시즌에 이만큼 거래해야 순위에 올라간다

export const seasonOf = (ms: number) => new Date(ms + KST).toISOString().slice(0, 7);

export const seasonStartMs = (id: string) => {
  const [y, m] = id.split("-").map(Number);
  return Date.UTC(y, m - 1, 1) - KST;
};

export const seasonLabel = (id: string) => `${Number(id.slice(0, 4))}년 ${Number(id.slice(5))}월 시즌`;
