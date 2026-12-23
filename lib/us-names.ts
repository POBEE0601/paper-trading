import { koreanName } from "./stocks.ts";

export const hasHangul = (s: string) => /[가-힣]/.test(s);

// 네이버 자동완성은 BRK-B를 "BRK B"로 찾는다
export const naverTickerQuery = (symbol: string) => symbol.trim().toUpperCase().replace(/-/g, " ");

const sameUsCode = (code: string, symbol: string) => {
  const a = code.trim().toUpperCase().replace(/\s+/g, "-");
  const b = symbol.trim().toUpperCase().replace(/\s+/g, "-");
  return a === b;
};

// 한글 이름이 있고 미국 티커가 정확히 맞을 때만 쓴다. ANT처럼 다른 나라 종목이 같이 나와도 버린다.
export function parseNaverUsName(raw: unknown, symbol: string): string | null {
  const items = raw && typeof raw === "object" && Array.isArray((raw as any).items) ? (raw as any).items : [];
  for (const x of items) {
    if (x?.nationCode !== "USA") continue;
    if (!sameUsCode(String(x?.code ?? ""), symbol)) continue;
    const name = String(x?.name ?? "").trim();
    if (name && hasHangul(name)) return name;
  }
  return null;
}

export function pickUsName(catalog: string | undefined, naver: string | null | undefined, fallback: string): string {
  if (catalog && hasHangul(catalog)) return catalog;
  if (naver && hasHangul(naver)) return naver;
  return catalog || fallback;
}

export const catalogUsName = (symbol: string) => {
  const name = koreanName(symbol);
  return name && hasHangul(name) ? name : undefined;
};
