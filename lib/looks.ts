// 직원 꾸미기 아이템. 코인으로 사고, 가진 것만 입힌다. 기본 옷은 처음부터 가지고 있다.
import { holidayOf, type Holiday } from "./holiday.ts";

export type Slot = "hair" | "shirt" | "pants" | "acc";
export type Wear = { hair: string; shirt: string; pants: string; acc: string };
export type HairStyle = "short" | "bob" | "curly" | "bun";
export type AccKind = "none" | "glasses" | "santa" | "antler" | "party";

export type Item = {
  id: string; slot: Slot; name: string; price: number;
  season?: Holiday | "winter";
  style?: HairStyle; color: string; acc?: AccKind;
};

export const ITEMS: Item[] = [
  { id: "hair-short", slot: "hair", name: "짧은 머리", price: 0, style: "short", color: "#4a2f1f" },
  { id: "hair-bob", slot: "hair", name: "단발", price: 0, style: "bob", color: "#1c1c22" },
  { id: "hair-curly", slot: "hair", name: "곱슬", price: 0, style: "curly", color: "#7a4a22" },
  { id: "hair-bun", slot: "hair", name: "똥머리", price: 0, style: "bun", color: "#2b2b33" },
  { id: "hair-short-gold", slot: "hair", name: "금발 숏컷", price: 40, style: "short", color: "#d4a017" },
  { id: "hair-bob-pink", slot: "hair", name: "핑크 단발", price: 40, style: "bob", color: "#db2777" },
  { id: "hair-curly-silver", slot: "hair", name: "은빛 곱슬", price: 50, style: "curly", color: "#94a3b8" },
  { id: "hair-bun-red", slot: "hair", name: "붉은 똥머리", price: 45, style: "bun", color: "#9f1239" },

  { id: "shirt-indigo", slot: "shirt", name: "남색 셔츠", price: 0, color: "#6366f1" },
  { id: "shirt-teal", slot: "shirt", name: "청록 셔츠", price: 0, color: "#0d9488" },
  { id: "shirt-amber", slot: "shirt", name: "호박 셔츠", price: 0, color: "#d97706" },
  { id: "shirt-rose", slot: "shirt", name: "장미 셔츠", price: 0, color: "#be123c" },
  { id: "shirt-navy", slot: "shirt", name: "네이비 셔츠", price: 25, color: "#1e3a8a" },
  { id: "shirt-white", slot: "shirt", name: "흰 셔츠", price: 25, color: "#e2e8f0" },
  { id: "shirt-forest", slot: "shirt", name: "숲색 셔츠", price: 30, color: "#166534" },
  { id: "shirt-xmas", slot: "shirt", name: "크리스마스 니트", price: 60, season: "christmas", color: "#b91c1c" },
  { id: "shirt-gold", slot: "shirt", name: "새해 금빛 셔츠", price: 60, season: "winter", color: "#ca8a04" },

  { id: "pants-slate", slot: "pants", name: "기본 바지", price: 0, color: "#334155" },
  { id: "pants-black", slot: "pants", name: "검정 바지", price: 20, color: "#111827" },
  { id: "pants-khaki", slot: "pants", name: "카키 바지", price: 20, color: "#3f6212" },
  { id: "pants-xmas", slot: "pants", name: "초록 바지", price: 35, season: "christmas", color: "#14532d" },

  { id: "acc-none", slot: "acc", name: "없음", price: 0, color: "#000000", acc: "none" },
  { id: "acc-glasses", slot: "acc", name: "안경", price: 30, color: "#1f2937", acc: "glasses" },
  { id: "acc-santa", slot: "acc", name: "산타 모자", price: 50, season: "christmas", color: "#dc2626", acc: "santa" },
  { id: "acc-antler", slot: "acc", name: "루돌프 뿔", price: 45, season: "christmas", color: "#92400e", acc: "antler" },
  { id: "acc-party", slot: "acc", name: "파티 고깔", price: 40, season: "winter", color: "#7c3aed", acc: "party" },
];

export const DEFAULT_WEAR: Wear[] = [
  { hair: "hair-short", shirt: "shirt-indigo", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-bob", shirt: "shirt-teal", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-curly", shirt: "shirt-amber", pants: "pants-slate", acc: "acc-none" },
  { hair: "hair-bun", shirt: "shirt-rose", pants: "pants-slate", acc: "acc-none" },
];

export const STARTER_OWNED = ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export type Looks = { owned: string[]; wear: Wear[] };

export const emptyLooks = (): Looks => ({ owned: [...STARTER_OWNED], wear: DEFAULT_WEAR.map((w) => ({ ...w })) });

const itemOf = (id: string) => ITEMS.find((i) => i.id === id);

export function parseLooks(raw: unknown): Looks {
  const base = emptyLooks();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const owned = Array.isArray(r.owned) ? r.owned.filter((x): x is string => typeof x === "string" && Boolean(itemOf(x))) : [];
  const wear = Array.isArray(r.wear) ? r.wear.slice(0, 4).map((row, i) => parseWear(row, DEFAULT_WEAR[i])) : [];
  while (wear.length < 4) wear.push({ ...DEFAULT_WEAR[wear.length] });
  return { owned: [...new Set([...STARTER_OWNED, ...owned])], wear };
}

function parseWear(raw: unknown, fallback: Wear): Wear {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const w = raw as Record<string, unknown>;
  const pick = (slot: Slot, v: unknown) => (typeof v === "string" && itemOf(v)?.slot === slot ? v : fallback[slot]);
  return { hair: pick("hair", w.hair), shirt: pick("shirt", w.shirt), pants: pick("pants", w.pants), acc: pick("acc", w.acc) };
}

export const shopOpen = (item: Item, day: string) => {
  if (!item.season) return true;
  const h = holidayOf(day);
  if (item.season === "christmas") return h === "christmas";
  if (item.season === "winter") return h === "yearend" || h === "newyear" || h === "christmas";
  return h === item.season;
};

export function buyItem(looks: Looks, coins: number, id: unknown, day: string): { looks: Looks; coins: number; item: Item } {
  const item = typeof id === "string" ? itemOf(id) : undefined;
  if (!item) throw new Error("없는 상품이에요.");
  if (item.price <= 0) throw new Error("기본 아이템은 살 필요가 없어요.");
  if (!shopOpen(item, day)) throw new Error("지금은 살 수 없는 시즌 상품이에요.");
  if (looks.owned.includes(item.id)) throw new Error("이미 가지고 있어요.");
  if (coins < item.price) throw new Error("코인이 부족해요.");
  return { looks: { ...looks, owned: [...looks.owned, item.id] }, coins: coins - item.price, item };
}

export function equipItem(looks: Looks, member: unknown, id: unknown): Looks {
  const i = Number(member);
  if (!Number.isInteger(i) || i < 0 || i > 3) throw new Error("직원을 다시 골라 주세요.");
  const item = typeof id === "string" ? itemOf(id) : undefined;
  if (!item) throw new Error("없는 상품이에요.");
  if (!looks.owned.includes(item.id)) throw new Error("먼저 상점에서 사야 해요.");
  const wear = looks.wear.map((w, n) => (n === i ? { ...w, [item.slot]: item.id } : w));
  return { ...looks, wear };
}

export function grantItem(looks: Looks, id: string): Looks {
  if (looks.owned.includes(id) || !itemOf(id)) return looks;
  return { ...looks, owned: [...looks.owned, id] };
}

export function lookOf(wear: Wear) {
  const hair = itemOf(wear.hair) ?? ITEMS[0];
  const shirt = itemOf(wear.shirt) ?? itemOf("shirt-indigo")!;
  const pants = itemOf(wear.pants) ?? itemOf("pants-slate")!;
  const acc = itemOf(wear.acc) ?? itemOf("acc-none")!;
  return {
    shirt: shirt.color, hair: hair.color, pants: pants.color,
    style: (hair.style ?? "short") as HairStyle,
    acc: (acc.acc ?? "none") as AccKind, accColor: acc.color,
    skin: "#f2c5a0",
  };
}

export const catalogView = (looks: Looks, day: string) =>
  ITEMS.filter((i) => i.price > 0 || looks.owned.includes(i.id)).map((i) => ({
    id: i.id, slot: i.slot, name: i.name, price: i.price, color: i.color,
    owned: looks.owned.includes(i.id), open: shopOpen(i, day), season: i.season ?? null,
  }));
