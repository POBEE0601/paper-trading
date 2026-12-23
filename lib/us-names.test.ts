import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogUsName, naverTickerQuery, parseNaverUsName, pickUsName } from "./us-names.ts";

test("네이버 티커 질의는 하이픈을 공백으로 바꾼다", () => {
  assert.equal(naverTickerQuery("BRK-B"), "BRK B");
  assert.equal(naverTickerQuery("nvda"), "NVDA");
});

test("미국 티커가 정확히 맞고 한글일 때만 네이버 이름을 쓴다", () => {
  const raw = {
    items: [
      { code: "ANT", name: "앤트로픽", nationCode: "USA" },
      { code: "ANT", name: "안테스코", nationCode: "VNM" },
      { code: "AR", name: "Antero Resources Corporation", nationCode: "USA" },
    ],
  };
  assert.equal(parseNaverUsName(raw, "ANT"), "앤트로픽");
  assert.equal(parseNaverUsName(raw, "AR"), null);
  assert.equal(parseNaverUsName({ items: [] }, "IRDM"), null);
  assert.equal(parseNaverUsName({
    items: [{ code: "BRK B", name: "버크셔 해서웨이 Class B", nationCode: "USA" }],
  }, "BRK-B"), "버크셔 해서웨이 Class B");
});

test("한글 카탈로그 이름을 네이버·영어보다 먼저 고른다", () => {
  assert.equal(pickUsName("엔비디아", "NVIDIA", "NVIDIA Corporation"), "엔비디아");
  assert.equal(pickUsName("AMD", "AMD(어드밴스드 마이크로 디바이시스)", "Advanced Micro Devices"), "AMD(어드밴스드 마이크로 디바이시스)");
  assert.equal(pickUsName(undefined, null, "Iridium Communications Inc"), "Iridium Communications Inc");
  assert.equal(catalogUsName("NVDA"), "엔비디아");
  assert.equal(catalogUsName("SNDK"), "샌디스크");
  assert.equal(catalogUsName("MSTR"), "스트래티지");
  assert.equal(catalogUsName("AMD"), undefined);
});
