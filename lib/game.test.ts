import test from "node:test";
import assert from "node:assert/strict";
import { checkIn, checkXmas, claimMission, dayBefore, emptyGame, gameView, parseGame, REWARDS, rollDay } from "./game.ts";

test("출석은 하루에 한 번이고 연속이면 보상이 늘어난다", () => {
  let g = emptyGame();
  let r = checkIn(g, "2026-12-01"); g = r.game;
  assert.equal(r.reward, 10); assert.equal(g.streak, 1);
  assert.throws(() => checkIn(g, "2026-12-01"), /이미 출석/);
  r = checkIn(g, "2026-12-02"); g = r.game;
  assert.equal(g.streak, 2); assert.equal(g.coins, 20);
  r = checkIn(g, "2026-12-03"); assert.equal(r.reward, 15);
});

test("하루 건너뛰면 처음부터, 7일째는 큰 보상, 8일째는 다시 1일차", () => {
  let g = emptyGame();
  for (let d = 1; d <= 7; d++) g = checkIn(g, `2026-12-0${d}`).game;
  assert.equal(g.coins, REWARDS.reduce((a, b) => a + b, 0));
  assert.equal(checkIn(g, "2026-12-08").reward, REWARDS[0]);
  assert.equal(checkIn(g, "2026-12-10").reward, REWARDS[0]); // 이틀 쉬면 연속이 끊긴다
  assert.equal(checkIn(g, "2026-12-10").game.streak, 1);
});

test("달이 바뀌어도 어제 계산이 맞다", () => {
  assert.equal(dayBefore("2026-01-01"), "2025-12-31");
  assert.equal(dayBefore("2026-03-01"), "2026-02-28");
});

test("미션은 끝냈을 때만, 하루에 한 번만 받는다", () => {
  const g = emptyGame();
  assert.throws(() => claimMission(g, "2026-12-01", "trade", () => false), /아직/);
  assert.throws(() => claimMission(g, "2026-12-01", "hack", () => true), /알 수 없는/);
  const r = claimMission(g, "2026-12-01", "trade", () => true);
  assert.equal(r.reward, 20); assert.equal(r.game.coins, 20);
  assert.throws(() => claimMission(r.game, "2026-12-01", "trade", () => true), /이미 받은/);
  assert.equal(claimMission(r.game, "2026-12-02", "trade", () => true).game.coins, 40); // 다음 날은 다시
});

test("날이 바뀌면 분석 표시가 지워진다", () => {
  const g = { ...emptyGame(), missionDay: "2026-12-01", analyzed: true };
  assert.equal(rollDay(g, "2026-12-01").analyzed, true);
  assert.equal(rollDay(g, "2026-12-02").analyzed, false);
});

test("망가진 저장값도 안전하게 읽는다", () => {
  assert.equal(parseGame({}).coins, 0);
  assert.equal(parseGame(null).looks.wear.length, 4);
  assert.deepEqual(parseGame({}).xmas, []);
  assert.equal(parseGame({ coins: -5, streak: "x", claimed: [1, "trade"] }).coins, 0);
  assert.deepEqual(parseGame({ claimed: [1, "trade"] }).claimed, ["trade"]);
});

test("화면용 요약: 출석 전/후", () => {
  let g = checkIn(emptyGame(), "2026-12-01").game;
  let v = gameView(g, "2026-12-02", false);
  assert.equal(v.checkedToday, false); assert.equal(v.stamped, 1); assert.equal(v.nextReward, REWARDS[1]);
  g = checkIn(g, "2026-12-02").game;
  v = gameView(g, "2026-12-02", true);
  assert.equal(v.checkedToday, true); assert.equal(v.stamped, 2); assert.equal(v.nextReward, 0);
  assert.equal(v.missions[0].done, true); assert.equal(v.missions[1].done, false);
  assert.equal(gameView(g, "2026-12-05", false).stamped, 0); // 연속이 끊김
});

test("크리스마스 특별 출석은 24~26일에만, 사흘을 채우면 산타 모자를 준다", () => {
  assert.throws(() => checkXmas(emptyGame(), "2026-12-23"), /24일/);
  let g = emptyGame();
  let r = checkXmas(g, "2026-12-24"); g = r.game;
  assert.equal(r.reward, 30); assert.equal(r.cash, 1_000_000); assert.equal(r.gift, false);
  assert.throws(() => checkXmas(g, "2026-12-24"), /이미 특별/);
  g = checkXmas(g, "2026-12-25").game;
  r = checkXmas(g, "2026-12-26");
  assert.equal(r.reward, 80); assert.equal(r.cash, 3_000_000); assert.equal(r.gift, true);
  assert.ok(r.game.looks.owned.includes("acc-santa"));
  assert.equal(r.game.coins, 160);
  const v = gameView(r.game, "2026-12-26", false);
  assert.equal(v.xmas.complete, true); assert.equal(v.holiday, "christmas");
});
