// 직원 꾸미기 아이템. 코인으로 사고, 가진 것만 입힌다. 기본 옷은 처음부터 가지고 있다.
import { holidayOf, type Holiday } from "./holiday.ts";

export type Slot = "hair" | "shirt" | "pants" | "acc";
export type Wear = { hair: string; shirt: string; pants: string; acc: string };
export type HairStyle = "short" | "bob" | "curly" | "bun" | "spiky" | "long" | "ponytail" | "twin";
export type ShirtCut = "tee" | "hoodie" | "suit" | "vest" | "stripe" | "turtle";
export type PantsCut = "long" | "shorts" | "skirt";
export type AccKind =
  | "none" | "glasses" | "santa" | "antler" | "party"
  | "sunglasses" | "headset" | "cap" | "crown" | "catears" | "halo" | "ribbon" | "scarf" | "bowtie" | "flower" | "beret";

export type Item = {
  id: string; slot: Slot; name: string; price: number;
  season?: Holiday | "winter";
  style?: HairStyle; cut?: ShirtCut | PantsCut; trim?: string; color: string; acc?: AccKind;
};

const hair = (id: string, name: string, price: number, style: HairStyle, color: string): Item => ({ id, slot: "hair", name, price, style, color });
const shirt = (id: string, name: string, price: number, color: string, cut?: ShirtCut, trim?: string, season?: Item["season"]): Item => ({ id, slot: "shirt", name, price, color, cut, trim, season });
const pants = (id: string, name: string, price: number, color: string, cut?: PantsCut, season?: Item["season"]): Item => ({ id, slot: "pants", name, price, color, cut, season });
const acc = (id: string, name: string, price: number, kind: AccKind, color: string, season?: Item["season"]): Item => ({ id, slot: "acc", name, price, color, acc: kind, season });

export const ITEMS: Item[] = [
  hair("hair-short", "짧은 머리", 0, "short", "#4a2f1f"),
  hair("hair-bob", "단발", 0, "bob", "#1c1c22"),
  hair("hair-curly", "곱슬", 0, "curly", "#7a4a22"),
  hair("hair-bun", "똥머리", 0, "bun", "#2b2b33"),
  hair("hair-short-gold", "금발 숏컷", 40, "short", "#d4a017"),
  hair("hair-bob-pink", "핑크 단발", 40, "bob", "#db2777"),
  hair("hair-curly-silver", "은빛 곱슬", 50, "curly", "#94a3b8"),
  hair("hair-bun-red", "붉은 똥머리", 45, "bun", "#9f1239"),
  hair("hair-spiky", "스파이크", 60, "spiky", "#111827"),
  hair("hair-spiky-blue", "파란 스파이크", 70, "spiky", "#2563eb"),
  hair("hair-long", "긴 생머리", 55, "long", "#2a1a14"),
  hair("hair-long-lav", "라벤더 장발", 70, "long", "#a78bfa"),
  hair("hair-ponytail", "포니테일", 50, "ponytail", "#5b3a21"),
  hair("hair-ponytail-mint", "민트 포니테일", 65, "ponytail", "#2dd4bf"),
  hair("hair-twin", "양갈래", 55, "twin", "#3b2a20"),
  hair("hair-twin-pink", "딸기 양갈래", 65, "twin", "#f472b6"),
  hair("hair-bob-sky", "하늘 단발", 55, "bob", "#38bdf8"),
  hair("hair-short-white", "백발 숏컷", 60, "short", "#e5e7eb"),
  hair("hair-curly-fire", "불꽃 곱슬", 60, "curly", "#ea580c"),

  shirt("shirt-indigo", "남색 셔츠", 0, "#6366f1"),
  shirt("shirt-teal", "청록 셔츠", 0, "#0d9488"),
  shirt("shirt-amber", "호박 셔츠", 0, "#d97706"),
  shirt("shirt-rose", "장미 셔츠", 0, "#be123c"),
  shirt("shirt-navy", "네이비 셔츠", 25, "#1e3a8a"),
  shirt("shirt-white", "흰 셔츠", 25, "#e2e8f0"),
  shirt("shirt-forest", "숲색 셔츠", 30, "#166534"),
  shirt("shirt-mint", "민트 티셔츠", 25, "#5eead4"),
  shirt("shirt-lemon", "레몬 티셔츠", 25, "#fde047"),
  shirt("shirt-sky", "하늘 티셔츠", 25, "#7dd3fc"),
  shirt("shirt-hoodie-gray", "회색 후드티", 35, "#64748b", "hoodie", "#cbd5e1"),
  shirt("shirt-hoodie-pink", "핑크 후드티", 40, "#f9a8d4", "hoodie", "#fdf2f8"),
  shirt("shirt-hoodie-black", "블랙 후드티", 45, "#1f2937", "hoodie", "#9ca3af"),
  shirt("shirt-stripe-navy", "네이비 줄무늬", 40, "#1e3a8a", "stripe", "#f8fafc"),
  shirt("shirt-stripe-red", "빨강 줄무늬", 40, "#dc2626", "stripe", "#f8fafc"),
  shirt("shirt-turtle-cream", "크림 목폴라", 45, "#e7d8c0", "turtle"),
  shirt("shirt-turtle-black", "블랙 목폴라", 50, "#111827", "turtle"),
  shirt("shirt-vest-brown", "갈색 조끼", 55, "#78350f", "vest", "#f8fafc"),
  shirt("shirt-vest-green", "연두 조끼", 55, "#4d7c0f", "vest", "#f8fafc"),
  shirt("shirt-suit-gray", "회색 정장", 80, "#6b7280", "suit", "#2563eb"),
  shirt("shirt-suit-navy", "네이비 정장", 85, "#1e3a8a", "suit", "#fbbf24"),
  shirt("shirt-suit-black", "블랙 정장", 90, "#111827", "suit", "#dc2626"),
  shirt("shirt-xmas", "크리스마스 니트", 60, "#b91c1c", undefined, undefined, "christmas"),
  shirt("shirt-xmas-green", "초록 줄무늬 니트", 60, "#166534", "stripe", "#f8fafc", "christmas"),
  shirt("shirt-gold", "새해 금빛 셔츠", 60, "#ca8a04", undefined, undefined, "winter"),
  shirt("shirt-suit-gold", "새해 골드 정장", 100, "#a16207", "suit", "#fde047", "winter"),

  pants("pants-slate", "기본 바지", 0, "#334155"),
  pants("pants-black", "검정 바지", 20, "#111827"),
  pants("pants-khaki", "카키 바지", 20, "#3f6212"),
  pants("pants-denim", "청바지", 25, "#3b5b8c"),
  pants("pants-white", "흰 바지", 25, "#e2e8f0"),
  pants("pants-navy", "정장 바지", 30, "#1e293b"),
  pants("pants-red", "빨간 바지", 30, "#b91c1c"),
  pants("pants-shorts-khaki", "카키 반바지", 25, "#a16207", "shorts"),
  pants("pants-shorts-denim", "청반바지", 25, "#3b82f6", "shorts"),
  pants("pants-skirt-pink", "핑크 스커트", 35, "#f472b6", "skirt"),
  pants("pants-skirt-plaid", "체크 스커트", 40, "#991b1b", "skirt"),
  pants("pants-skirt-navy", "네이비 스커트", 35, "#1e3a8a", "skirt"),
  pants("pants-xmas", "초록 바지", 35, "#14532d", undefined, "christmas"),

  acc("acc-none", "없음", 0, "none", "#000000"),
  acc("acc-glasses", "안경", 30, "glasses", "#1f2937"),
  acc("acc-sunglasses", "선글라스", 40, "sunglasses", "#0f172a"),
  acc("acc-headset", "게이밍 헤드셋", 55, "headset", "#2563eb"),
  acc("acc-headset-pink", "핑크 헤드셋", 60, "headset", "#ec4899"),
  acc("acc-cap-red", "빨간 야구모자", 45, "cap", "#dc2626"),
  acc("acc-cap-navy", "네이비 캡", 45, "cap", "#1e3a8a"),
  acc("acc-beret", "베레모", 50, "beret", "#7f1d1d"),
  acc("acc-catears", "검정 고양이 귀", 60, "catears", "#1f2937"),
  acc("acc-catears-white", "흰 고양이 귀", 60, "catears", "#f1f5f9"),
  acc("acc-ribbon", "리본 핀", 35, "ribbon", "#ec4899"),
  acc("acc-flower", "꽃 핀", 35, "flower", "#f472b6"),
  acc("acc-crown", "황금 왕관", 120, "crown", "#fbbf24"),
  acc("acc-halo", "천사 링", 90, "halo", "#fde047"),
  acc("acc-scarf-red", "빨간 목도리", 40, "scarf", "#dc2626"),
  acc("acc-scarf-blue", "파란 목도리", 40, "scarf", "#2563eb"),
  acc("acc-bowtie", "나비넥타이", 40, "bowtie", "#7c2d12"),
  acc("acc-santa", "산타 모자", 50, "santa", "#dc2626", "christmas"),
  acc("acc-antler", "루돌프 뿔", 45, "antler", "#92400e", "christmas"),
  acc("acc-party", "파티 고깔", 40, "party", "#7c3aed", "winter"),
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
  const hr = itemOf(wear.hair) ?? ITEMS[0];
  const sh = itemOf(wear.shirt) ?? itemOf("shirt-indigo")!;
  const pa = itemOf(wear.pants) ?? itemOf("pants-slate")!;
  const ac = itemOf(wear.acc) ?? itemOf("acc-none")!;
  return {
    shirt: sh.color, hair: hr.color, pants: pa.color,
    cut: (sh.cut ?? "tee") as ShirtCut, trim: sh.trim ?? "#f8fafc", pantsCut: (pa.cut ?? "long") as PantsCut,
    style: (hr.style ?? "short") as HairStyle,
    acc: (ac.acc ?? "none") as AccKind, accColor: ac.color,
    skin: "#f2c5a0",
  };
}

export const catalogView = (looks: Looks, day: string) =>
  ITEMS.filter((i) => i.price > 0 || looks.owned.includes(i.id)).map((i) => ({
    id: i.id, slot: i.slot, name: i.name, price: i.price, color: i.color,
    owned: looks.owned.includes(i.id), open: shopOpen(i, day), season: i.season ?? null,
  }));
