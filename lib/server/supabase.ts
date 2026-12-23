import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { emptyAccount } from "../portfolio.ts";
import { parseAccount } from "../account-data.ts";
import { UserError } from "./errors.ts";
import { fetchQuote } from "./quotes.ts";
import { fetchFinance } from "./finance.ts";
import { emptyGame, parseGame } from "../game.ts";
import { seasonOf } from "../season.ts";
import { seasonTrades, totals, type Admin, type Deps, type State, type Store } from "./engine.ts";

let cached: Deps | null = null;

export function getDeps(): Deps {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !anon) throw new UserError("서버에 Supabase 설정이 없어요. .env.local을 확인해 주세요.", 503);
  const db: SupabaseClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const mailer: SupabaseClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  cached = { store: makeStore(db), admin: makeAdmin(db, mailer), quote: fetchQuote, finance: fetchFinance, authenticate: makeAuth(db), today, season: () => seasonOf(Date.now()) };
  return cached;
}

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

function makeAuth(db: SupabaseClient) {
  return async (header: string | null) => {
    const token = header?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new UserError("로그인이 필요해요.", 401);
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) throw new UserError("로그인이 만료됐어요. 다시 로그인해 주세요.", 401);
    return data.user.id;
  };
}

function makeStore(db: SupabaseClient): Store {
  const read = (row: any): State => {
    const account = parseAccount(row.mine), ai = parseAccount(row.ai);
    if (!account || !ai) throw new Error("저장된 계좌 형식이 올바르지 않습니다.");
    return { account, ai, game: parseGame(row.game), version: row.version, season: row.season ?? null, seasonStart: Number(row.season_start ?? 0) };
  };
  return {
    async load(userId) {
      const { data, error } = await db.from("accounts").select("mine, ai, game, version, season, season_start").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data ? read(data) : null;
    },
    async create(userId) {
      const fresh = { account: emptyAccount(), ai: emptyAccount(), game: emptyGame(), version: 0 };
      // 동시에 두 요청이 만들어도 하나만 들어가고, 나머지는 저장된 행을 읽는다.
      const { error } = await db.from("accounts").upsert({ user_id: userId, mine: fresh.account, ai: fresh.ai, game: fresh.game }, { onConflict: "user_id", ignoreDuplicates: true });
      if (error) throw error;
      const saved = await this.load(userId);
      if (!saved) throw new Error("계좌를 만들지 못했습니다.");
      return saved;
    },
    async save(userId, s) {
      const t = totals(s);
      const { data, error } = await db.from("accounts")
        .update({ mine: s.account, ai: s.ai, game: s.game, version: s.version + 1, total_mine: t.mine, total_ai: t.ai, season: s.season, season_start: Math.round(s.seasonStart), season_trades: seasonTrades(s), updated_at: new Date().toISOString() })
        .eq("user_id", userId).eq("version", s.version).select("version");
      if (error) throw error;
      return (data?.length ?? 0) === 1;
    },
    async ranking(season, minTrades, limit) {
      const { data, error } = await db.from("season_ranking").select("user_id, nickname, pct, season_trades")
        .eq("season", season).gte("season_trades", minTrades).order("pct", { ascending: false }).limit(limit);
      if (error) throw error;
      return (data ?? []).map((r: any) => ({ userId: r.user_id, nickname: r.nickname, pct: Number(r.pct), trades: r.season_trades }));
    },
  };
}

function mailUserError(error: { code?: string; message?: string; status?: number }) {
  const code = error.code ?? "";
  const message = error.message ?? "";
  if (code === "over_email_send_rate_limit" || /rate limit/i.test(message)) {
    return new UserError("메일 발송 한도를 초과했어요. 잠시 후 다시 시도해 주세요.", 429);
  }
  if (code === "email_address_invalid") return new UserError("이 이메일 주소로는 메일을 보낼 수 없어요.");
  if (/smtp|error sending|email.*not.*confirm|mail/i.test(message) || code === "unexpected_failure") {
    return new UserError("지금은 안내 메일을 보낼 수 없어요. Supabase 대시보드에서 이메일 발송(SMTP) 설정을 확인해 주세요.", 503);
  }
  return new UserError("지금은 안내 메일을 보낼 수 없어요. Supabase 대시보드에서 이메일 발송 설정과 Redirect URL을 확인해 주세요.", 503);
}

function makeAdmin(db: SupabaseClient, mailer: SupabaseClient): Admin {
  return {
    async nicknameTaken(nickname) {
      const { data, error } = await db.from("profiles").select("user_id").ilike("nickname", nickname).limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async nicknameOf(userId) {
      const { data, error } = await db.from("profiles").select("nickname").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data?.nickname ?? null;
    },
    async createUser(email, password) {
      // 이메일 인증 메일 없이 바로 쓸 수 있게 확인 처리한다. 공개 전에는 인증을 켜는 것을 권장.
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) {
        if (error?.code === "email_exists" || /already|registered/i.test(error?.message ?? "")) throw new UserError("이미 가입된 이메일이에요. 로그인해 주세요.", 409);
        if (error?.code === "weak_password") throw new UserError("비밀번호가 너무 약해요. 더 길고 복잡하게 만들어 주세요.");
        throw error ?? new Error("가입에 실패했습니다.");
      }
      return data.user.id;
    },
    async createProfile(userId, nickname) {
      const { error } = await db.from("profiles").insert({ user_id: userId, nickname });
      if (error?.code === "23505") return false;
      if (error) throw error;
      return true;
    },
    async deleteUser(userId) {
      const { error } = await db.auth.admin.deleteUser(userId);
      if (error) throw error;
    },
    async emailByNickname(nickname) {
      const { data, error } = await db.from("profiles").select("user_id").ilike("nickname", nickname).limit(1);
      if (error) throw error;
      const userId = data?.[0]?.user_id;
      if (!userId) return null;
      const got = await db.auth.admin.getUserById(userId);
      if (got.error) throw got.error;
      return got.data.user?.email ?? null;
    },
    async sendLoginIdMail(email, origin) {
      // Redirect URL 허용 목록은 끝의 / 까지 정확히 맞아야 한다. / 를 붙이면 Site URL(localhost)로 떨어진다.
      const home = origin.replace(/\/$/, "");
      const otp = await mailer.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: home } });
      if (!otp.error) return;
      if (otp.error.code === "over_email_send_rate_limit" || /rate limit/i.test(otp.error.message ?? "")) throw mailUserError(otp.error);
      const reset = await mailer.auth.resetPasswordForEmail(email, { redirectTo: home + "/reset-password" });
      if (reset.error) throw mailUserError(reset.error);
    },
    async sendPasswordReset(email, origin) {
      const { error } = await mailer.auth.resetPasswordForEmail(email, { redirectTo: origin.replace(/\/$/, "") + "/reset-password" });
      if (error) throw mailUserError(error);
    },
    async updatePassword(userId, password) {
      const { error } = await db.auth.admin.updateUserById(userId, { password });
      if (error?.code === "weak_password") throw new UserError("비밀번호가 너무 약해요. 더 길고 복잡하게 만들어 주세요.");
      if (error) throw error;
    },
  };
}
