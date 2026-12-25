import { test } from "node:test";
import assert from "node:assert/strict";
import { buyItem, emptyLooks, equipItem, grantItem, parseLooks, shopOpen, ITEMS } from "./looks.ts";

test("기본 옷은 처음부터 가지고 있고, 산 뒤에만 입힌다", () => {
  let looks = emptyLooks();
  assert.ok(looks.owned.includes("hair-short"));
  assert.throws(() => equipItem(looks, 0, "acc-glasses"), /사야/);
  const bought = buyItem(looks, 40, "acc-glasses", "2026-12-22");
  assert.equal(bought.coins, 10);
  looks = equipItem(bought.looks, 1, "acc-glasses");
  assert.equal(looks.wear[1].acc, "acc-glasses");
  assert.equal(looks.wear[0].acc, "acc-none");
});

test("시즌 상품은 해당 날짜에만 산다", () => {
  const santa = ITEMS.find((i) => i.id === "acc-santa")!;
  assert.equal(shopOpen(santa, "2026-12-23"), false);
  assert.equal(shopOpen(santa, "2026-12-25"), true);
  assert.throws(() => buyItem(emptyLooks(), 100, "acc-santa", "2026-12-22"), /시즌/);
  const gold = ITEMS.find((i) => i.id === "shirt-gold")!;
  assert.equal(shopOpen(gold, "2026-12-28"), true);
  assert.equal(shopOpen(gold, "2027-01-02"), true);
});

test("크리스마스 선물은 한 번만 들어온다", () => {
  let looks = grantItem(emptyLooks(), "acc-santa");
  assert.ok(looks.owned.includes("acc-santa"));
  looks = grantItem(looks, "acc-santa");
  assert.equal(looks.owned.filter((id) => id === "acc-santa").length, 1);
});

test("망가진 저장값도 기본 외형으로 읽는다", () => {
  const looks = parseLooks({ owned: ["acc-glasses", "hack"], wear: [{ hair: "nope" }] });
  assert.ok(looks.owned.includes("acc-glasses"));
  assert.equal(looks.owned.includes("hack"), false);
  assert.equal(looks.wear.length, 4);
  assert.equal(looks.wear[0].hair, "hair-short");
});

test("상품 목록: id가 겹치지 않고 모든 칸에 무료 기본품이 있다", () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const slot of ["hair", "shirt", "pants", "acc"] as const) assert.ok(ITEMS.some((i) => i.slot === slot && i.price === 0));
  assert.ok(ITEMS.length >= 70);
  for (const i of ITEMS) assert.match(i.color, /^#[0-9a-f]{6}$/i);
});
