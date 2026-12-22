import { test } from "node:test";
import assert from "node:assert/strict";
import { validEmail, validNickname } from "./nickname.ts";

test("닉네임과 이메일 형식을 가린다", () => {
  assert.equal(validNickname("투자왕"), true);
  assert.equal(validNickname("a"), false);
  assert.equal(validNickname("투자 왕"), false);
  assert.equal(validEmail("a@b.co"), true);
  assert.equal(validEmail("a@b"), false);
});
