"use client";
import { useEffect, useState } from "react";
import { api, supabase, supabaseConfigured } from "../../lib/client";

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const client = supabase();
    const apply = (session: unknown) => { if (session) setReady(true); };
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) apply(session);
    });
    void (async () => {
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) await client.auth.exchangeCodeForSession(code).catch(() => undefined);
      const current = await client.auth.getSession();
      apply(current.data.session);
      if (!current.data.session) {
        await new Promise((r) => setTimeout(r, 800));
        const again = await client.auth.getSession();
        apply(again.data.session);
        if (!again.data.session) setMessage("재설정 링크가 만료됐거나 올바르지 않아요. 비밀번호 찾기를 다시 진행해 주세요.");
      }
    })();
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit() {
    if (password !== confirm) { setMessage("새 비밀번호가 서로 달라요."); return; }
    setBusy(true);
    setMessage("");
    try {
      await api("/api/password", { password });
      await supabase().auth.signOut();
      setDone(true);
      setMessage("비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "처리하지 못했어요.");
    }
    setBusy(false);
  }

  return (
    <main className="auth-wrap">
      <section className="auth">
        <h1>새 비밀번호</h1>
        <p>비밀번호는 8자 이상 72자 이하로 정해 주세요.</p>
        {!supabaseConfigured && <p role="alert" className="message">서버 설정이 아직 없어요. README의 &ldquo;서버 설정&rdquo;을 먼저 진행해 주세요.</p>}
        {ready && !done && (
          <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            <label>새 비밀번호<input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <label>새 비밀번호 확인<input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
            <button className="run" type="submit" disabled={busy || !supabaseConfigured}>{busy ? "처리 중..." : "비밀번호 바꾸기"}</button>
          </form>
        )}
        <p role="status" className="message">{message}</p>
        <div className="auth-help">
          <a className="link" href="/">로그인으로 돌아가기</a>
        </div>
      </section>
    </main>
  );
}
