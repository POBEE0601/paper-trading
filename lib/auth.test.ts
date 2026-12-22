import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, nicknameTaken, validNickname } from "./auth.ts";

test("같은 비밀번호와 솔트는 같은 해시를 만든다", async () => {
  const a = await hashPassword("secret1", "abcd");
  const b = await hashPassword("secret1", "abcd");
  const c = await hashPassword("secret2", "abcd");
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.equal(a.length, 64);
});

test("닉네임 형식과 중복을 가린다", () => {
  assert.equal(validNickname("투자왕"), true);
  assert.equal(validNickname("a"), false);
  assert.equal(nicknameTaken([{ nickname: "Alpha" }], "alpha"), true);
  assert.equal(nicknameTaken([{ nickname: "Alpha" }], "Beta"), false);
});
