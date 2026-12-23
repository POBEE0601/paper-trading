import { test } from "node:test";
import assert from "node:assert/strict";
import { publicOrigin } from "./origin.ts";

function headers(init: Record<string, string>) {
  return { get: (name: string) => init[name.toLowerCase()] ?? init[name] ?? null };
}

test("공개 origin은 x-forwarded-host와 proto를 우선한다", () => {
  const origin = publicOrigin(headers({
    "x-forwarded-host": "paper-trading-two-umber.vercel.app",
    "x-forwarded-proto": "https",
    host: "localhost:3000",
  }), "http://localhost:3000");
  assert.equal(origin, "https://paper-trading-two-umber.vercel.app");
});

test("로컬 개발은 Host 헤더의 실제 포트를 쓴다", () => {
  const origin = publicOrigin(headers({ host: "localhost:3002" }), "http://localhost:3000");
  assert.equal(origin, "http://localhost:3002");
});

test("잘못된 Host는 무시하고 fallback origin을 쓴다", () => {
  const origin = publicOrigin(headers({
    "x-forwarded-host": "evil.example/phish",
    host: "also bad",
  }), "https://paper-trading-two-umber.vercel.app/");
  assert.equal(origin, "https://paper-trading-two-umber.vercel.app");
});
