"use client";
import { useState } from "react";
import { checkNickname, signIn, signUp, type AccountUser } from "../../lib/auth";

export default function AuthPanel({ onAuth }: { onAuth: (user: AccountUser) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [checkedNick, setCheckedNick] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<AccountUser>) {
    setBusy(true);
    setMessage("");
    try {
      onAuth(await task());
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "로그인에 실패했습니다.");
    }
    setBusy(false);
  }

  function confirmNickname() {
    const result = checkNickname(nickname);
    setCheckedNick(result.ok ? nickname.trim() : "");
    setMessage(result.message);
  }

  return (
    <main className="auth-wrap">
      <section className="auth">
        <h1>모의투자</h1>
        <p>계정마다 가상 현금과 보유 종목이 따로 저장됩니다. 게임에서는 닉네임만 보여 줍니다.</p>
        <div className="auth-tabs">
          <button type="button" className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setMessage(""); }}>로그인</button>
          <button type="button" className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>가입</button>
        </div>
        {mode === "login" ? (
          <form onSubmit={(e) => { e.preventDefault(); void run(() => signIn(username, password)); }}>
            <label>아이디<input required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
            <label>비밀번호<input type="password" required minLength={6} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button className="run" type="submit" disabled={busy}>{busy ? "처리 중..." : "로그인"}</button>
          </form>
        ) : (
          <form onSubmit={(e) => {
            e.preventDefault();
            if (checkedNick !== nickname.trim()) { setMessage("닉네임 중복확인을 먼저 해 주세요."); return; }
            void run(() => signUp(username, password, nickname));
          }}>
            <label>아이디<input required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
            <label>비밀번호<input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <div className="nick-field">
              <label htmlFor="nickname">닉네임</label>
              <span className="nick-row">
                <input id="nickname" required value={nickname} onChange={(e) => { setNickname(e.target.value); setCheckedNick(""); }} />
                <button type="button" disabled={busy} onClick={confirmNickname}>중복확인</button>
              </span>
            </div>
            <button className="run" type="submit" disabled={busy}>{busy ? "처리 중..." : "가입"}</button>
          </form>
        )}
        <p role="status" className="message">{message}</p>
        <small>계정은 이 브라우저에 저장됩니다. 다른 기기와는 공유되지 않아요.</small>
      </section>
    </main>
  );
}
