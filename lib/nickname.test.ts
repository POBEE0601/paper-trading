import { test } from "node:test";
import assert from "node:assert/strict";
import { maskNickname, validEmail, validNickname } from "./nickname.ts";

test("닉네임과 이메일 형식을 가린다", () => {
  assert.equal(validNickname("투자왕"), true);
  assert.equal(validNickname("a"), false);
  assert.equal(validNickname("투자 왕"), false);
  assert.equal(validEmail("a@b.co"), true);
  assert.equal(validEmail("a@b"), false);
});

test("랭킹 닉네임은 첫글자와 마지막글자만 남기고 가린다", () => {
  assert.equal(maskNickname("a"), "*");
  assert.equal(maskNickname("ab"), "a*");
  assert.equal(maskNickname("가나"), "가*");
  assert.equal(maskNickname("홍길동"), "홍*동");
  assert.equal(maskNickname("김수한무"), "김**무");
  assert.equal(maskNickname(""), "");
});
