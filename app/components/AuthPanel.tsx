"use client";
import { useState } from "react";
import { api, supabase, supabaseConfigured } from "../../lib/client";
import Logo from "./Logo";
import { NICKNAME_RULE, normalizeNickname, validNickname } from "../../lib/nickname";

type Mode = "login" | "signup" | "find-id" | "find-password";

export default function AuthPanel() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [checkedNick, setCheckedNick] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : "처리하지 못했어요."); }
    setBusy(false);
  }

  const signIn = async () => {
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw new Error("이메일 또는 비밀번호가 맞지 않아요.");
  };

  const confirmNickname = () => run(async () => {
    const name = normalizeNickname(nickname);
    if (!validNickname(name)) { setCheckedNick(""); setMessage(NICKNAME_RULE); return; }
    const r = await api<{ ok: boolean; message: string }>(`/api/nickname?name=${encodeURIComponent(name)}`);
    setCheckedNick(r.ok ? name : "");
    setMessage(r.message);
  });

  const switchMode = (next: Mode) => { setMode(next); setMessage(""); };

  const submit = () => {
    if (mode === "login") return void run(signIn);
    if (mode === "signup") {
      if (checkedNick !== normalizeNickname(nickname)) { setMessage("닉네임 중복확인을 먼저 해 주세요."); return; }
      return void run(async () => {
        await api("/api/signup", { email, password, nickname: normalizeNickname(nickname) });
        await signIn();
      });
    }
    if (mode === "find-id") {
      return void run(async () => {
        const r = await api<{ message: string }>("/api/find-id", { nickname: normalizeNickname(nickname) });
        setMessage(r.message);
      });
    }
    return void run(async () => {
      const r = await api<{ message: string }>("/api/recover-password", { email });
      setMessage(r.message);
    });
  };

  const title = mode === "find-id" ? "아이디 찾기" : mode === "find-password" ? "비밀번호 찾기" : "가상투자 연습장";
  const help = mode === "find-id"
    ? "가입할 때 쓴 닉네임을 입력하면, 등록된 이메일로 로그인 아이디를 안내해요. 이메일 주소는 화면에 표시하지 않아요."
    : mode === "find-password"
      ? "가입한 이메일을 입력하면 비밀번호 재설정 메일을 보내 드려요. 메일의 링크로 새 비밀번호를 정할 수 있어요."
      : "진짜 시세로 연습하고, AI 분석팀과 수익률을 겨뤄 보세요.";

  return (
    <main className="auth-wrap">
      <section className="auth">
        <header className="auth-brand">
          <Logo size={72} />
          <h1>{title}</h1>
          <p>{help}</p>
        </header>
        {!supabaseConfigured && <p role="alert" className="message">서버 설정이 아직 없어요. README의 &ldquo;서버 설정&rdquo;을 먼저 진행해 주세요.</p>}
        {(mode === "login" || mode === "signup") && (
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "on" : ""} onClick={() => switchMode("login")}>로그인</button>
            <button type="button" className={mode === "signup" ? "on" : ""} onClick={() => switchMode("signup")}>가입</button>
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {mode !== "find-id" && (
            <label>이메일<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          )}
          {(mode === "login" || mode === "signup") && (
            <label>비밀번호<input type="password" required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          )}
          {(mode === "signup" || mode === "find-id") && (
            <div className="nick-field">
              <label htmlFor="nickname">닉네임</label>
              <span className="nick-row">
                <input id="nickname" required value={nickname} onChange={(e) => { setNickname(e.target.value); setCheckedNick(""); }} />
                {mode === "signup" && <button type="button" disabled={busy || !supabaseConfigured} onClick={confirmNickname}>중복확인</button>}
              </span>
            </div>
          )}
          <button className="run" type="submit" disabled={busy || !supabaseConfigured}>
            {busy ? "처리 중..." : mode === "login" ? "로그인" : mode === "signup" ? "가입" : mode === "find-id" ? "아이디 안내 메일 받기" : "재설정 메일 받기"}
          </button>
        </form>
        <p role="status" className="message">{message}</p>
        {mode === "signup" && <small>비밀번호는 8자 이상이에요. 이메일은 로그인에만 쓰고 다른 사람에게 보이지 않아요. 게임에서는 닉네임만 보여요.</small>}
        {mode === "login" && (
          <div className="auth-help">
            <button type="button" className="link" onClick={() => switchMode("find-id")}>아이디 찾기</button>
            <button type="button" className="link" onClick={() => switchMode("find-password")}>비밀번호 찾기</button>
          </div>
        )}
        {(mode === "find-id" || mode === "find-password") && (
          <div className="auth-help">
            <button type="button" className="link" onClick={() => switchMode("login")}>로그인으로 돌아가기</button>
          </div>
        )}
      </section>
    </main>
  );
}
