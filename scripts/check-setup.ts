// 실제 Supabase 프로젝트가 올바르게 설정됐는지 점검합니다: npm run check:setup
// 점검용 임시 계정을 만들었다가 마지막에 지우므로 실제 데이터는 건드리지 않습니다.
import { createClient } from "@supabase/supabase-js";
import { getDeps } from "../lib/server/supabase.ts";
import { attend, checkNickname, getAccount, ranking, signUp, trade } from "../lib/server/engine.ts";
import { START_CASH } from "../lib/portfolio.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const missing = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`✗ .env.local 에 ${missing.join(", ")} 값이 없어요. .env.example 을 참고하세요.`);
  process.exit(1);
}

const ok = (m: string) => console.log(`✓ ${m}`);
function expect(cond: unknown, m: string): asserts cond {
  if (!cond) throw new Error(m);
}

const deps = getDeps();
deps.quote = async (symbol) => ({ symbol, name: "점검용 종목", currency: "KRW", price: 100_000, fx: 1, time: Date.now(), candles: [] });

const id = Math.random().toString(36).slice(2, 8);
const email = `setup-check-${id}@example.com`, password = `check-${id}-Pw!9`, nickname = `점검${id}`;
let userId = "";

try {
  await signUp(deps, { email, password, nickname });
  ok("가입 처리 (이메일 인증 없이 계정 생성)");

  const anon = createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await anon.auth.signInWithPassword({ email, password });
  expect(login.data.session, `로그인 실패: ${login.error?.message}. Authentication 설정에서 Email 로그인이 켜져 있는지 확인하세요.`);
  userId = login.data.user!.id;
  ok("이메일·비밀번호 로그인");

  expect((await deps.authenticate(`Bearer ${login.data.session.access_token}`)) === userId, "서버가 로그인 토큰을 확인하지 못했어요.");
  await deps.authenticate("Bearer not-a-real-token").then(() => expect(false, "가짜 토큰이 통과했어요."), (e) => expect(e.status === 401, "가짜 토큰 처리 오류"));
  ok("서버가 토큰으로 사용자를 확인하고, 가짜 토큰은 거부");

  expect(!(await checkNickname(deps, nickname.toUpperCase())).ok, "닉네임 중복(대소문자 무시)이 걸러지지 않았어요.");
  ok("닉네임 중복 검사");

  expect((await deps.admin.emailByNickname(nickname)) === email, "닉네임으로 로그인 이메일을 찾지 못했어요.");
  ok("닉네임으로 로그인 이메일 조회 (브라우저에는 반환하지 않음)");

  const first = await getAccount(deps, userId);
  expect(first.nickname === nickname && first.account.cash === START_CASH, "새 계좌가 올바르게 만들어지지 않았어요.");
  ok("첫 접속 시 계좌 자동 생성");

  await Promise.all([trade(deps, userId, { symbol: "005930.KS", side: "buy", qty: 2 }), trade(deps, userId, { symbol: "005930.KS", side: "buy", qty: 3 })]);
  const after = await getAccount(deps, userId);
  expect(after.account.holdings[0]?.qty === 5 && after.account.trades.length === 2, "동시에 낸 주문 중 하나가 사라졌어요.");
  ok("동시 주문 2건이 모두 반영 (5주)");

  await anon.from("accounts").update({ mine: { cash: 999_999_999_999, holdings: [], trades: [], history: [] } }).eq("user_id", userId);
  expect((await getAccount(deps, userId)).account.cash === after.account.cash, "브라우저 키로 계좌를 고칠 수 있어요! 0001_init.sql 을 다시 실행하세요.");
  ok("로그인한 브라우저에서 계좌를 직접 고칠 수 없음");

  const board = await ranking(deps, userId);
  expect(board.me.trades === 2 && !board.me.qualified && board.me.pct <= 0.01, "랭킹 조회가 올바르지 않아요. 0002_season_ranking.sql 을 실행했는지 확인하세요.");
  const open = await createClient(url!, anonKey!, { auth: { persistSession: false } }).from("season_ranking").select("user_id");
  expect(!open.data?.length, "랭킹 뷰를 브라우저 키로 읽을 수 있어요! 0002_season_ranking.sql 을 다시 실행하세요.");
  ok("시즌 랭킹 조회 (브라우저 키로는 직접 읽을 수 없음)");

  const got = await attend(deps, userId);
  const again = await attend(deps, userId).then(() => false, () => true);
  expect(got.game.coins > 0 && again && (await getAccount(deps, userId)).game.coins === got.game.coins, "출석 코인이 올바르게 저장되지 않았어요. 0003_game.sql 을 실행했는지 확인하세요.");
  ok("출석 체크 (같은 날 두 번째는 거절)");

  const mine = await anon.from("accounts").select("version").eq("user_id", userId);
  expect(mine.data?.length === 1, "로그인한 사용자가 자기 계좌를 읽지 못해요.");
  const outsider = createClient(url!, anonKey!, { auth: { persistSession: false } });
  const peek = await outsider.from("accounts").select("user_id");
  expect(!peek.data?.length, "로그인하지 않은 사람이 계좌를 읽을 수 있어요! 0001_init.sql 을 다시 실행하세요.");
  ok("로그인하지 않으면 계좌를 읽을 수 없음");
} catch (e) {
  console.error(`✗ ${(e as Error).message}`);
  if (/game|attend/i.test((e as Error).message)) console.error("  (supabase/migrations/0003_game.sql 을 SQL Editor에서 실행했는지 확인하세요.)");
  if (/season/i.test((e as Error).message)) console.error("  (supabase/migrations/0002_season_ranking.sql 을 SQL Editor에서 실행했는지 확인하세요.)");
  if (/invalid|example\.com/i.test((e as Error).message)) console.error("  (점검용 이메일 주소가 거부됐을 수 있어요. 가입 기능은 실제 이메일로 시도해 보세요.)");
  process.exitCode = 1;
} finally {
  if (userId) {
    await deps.admin.deleteUser(userId);
    const left = await deps.store.load(userId);
    if (left) { console.error("✗ 점검용 계정 삭제 실패. Supabase 대시보드에서 직접 지워 주세요: " + email); process.exitCode = 1; } else ok("점검용 계정 정리");
  }
}
if (!process.exitCode) console.log("\n모든 점검을 통과했어요. npm run dev 로 실행하세요.");
