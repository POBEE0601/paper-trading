export type AccountUser = { id: string; username: string; nickname: string };

type UserRecord = { id: string; username: string; nickname: string; salt: string; hash: string };
type Session = { userId: string; token: string };

const USERS_KEY = "paper-users-v1";
const SESSION_KEY = "paper-session-v1";

const readUsers = (): UserRecord[] => {
  try {
    return (JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]") as Partial<UserRecord>[]).map((u) => ({
      id: String(u.id ?? ""),
      username: String(u.username ?? ""),
      nickname: String(u.nickname || u.username || ""),
      salt: String(u.salt ?? ""),
      hash: String(u.hash ?? ""),
    }));
  } catch {
    return [];
  }
};

const writeUsers = (users: UserRecord[]) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function hashPassword(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 100_000, hash: "SHA-256" }, key, 256);
  return hex(bits);
}

function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

function validUsername(username: string) {
  return /^[a-z0-9_]{3,20}$/.test(username);
}

export function normalizeNickname(nickname: string) {
  return nickname.trim();
}

export function validNickname(nickname: string) {
  return /^[가-힣a-zA-Z0-9]{2,12}$/.test(nickname);
}

export function nicknameTaken(users: { nickname: string }[], nickname: string) {
  const name = normalizeNickname(nickname).toLowerCase();
  return users.some((u) => u.nickname.toLowerCase() === name);
}

export function checkNickname(nickname: string) {
  const name = normalizeNickname(nickname);
  if (!validNickname(name)) return { ok: false, message: "닉네임은 한글, 영문, 숫자로 2~12자여야 합니다." };
  if (nicknameTaken(readUsers(), name)) return { ok: false, message: "이미 사용 중인 닉네임입니다." };
  return { ok: true, message: "사용 가능한 닉네임입니다." };
}

function toAccountUser(user: UserRecord): AccountUser {
  return { id: user.id, username: user.username, nickname: user.nickname };
}

export function currentUser(): AccountUser | null {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
    if (!session?.userId || !session.token) return null;
    const user = readUsers().find((u) => u.id === session.userId);
    return user ? toAccountUser(user) : null;
  } catch {
    return null;
  }
}

function startSession(user: UserRecord) {
  const token = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, token }));
  return toAccountUser(user);
}

export async function signUp(username: string, password: string, nickname: string) {
  const name = normalizeUsername(username);
  const nick = normalizeNickname(nickname);
  if (!validUsername(name)) throw new Error("아이디는 영문, 숫자, _ 로 3~20자여야 합니다.");
  if (password.length < 6) throw new Error("비밀번호는 6자 이상으로 입력해 주세요.");
  const nickCheck = checkNickname(nick);
  if (!nickCheck.ok) throw new Error(nickCheck.message);
  const users = readUsers();
  if (users.some((u) => u.username === name)) throw new Error("이미 있는 아이디입니다. 로그인해 주세요.");
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const user = { id: crypto.randomUUID(), username: name, nickname: nick, salt, hash: await hashPassword(password, salt) };
  writeUsers([...users, user]);
  return startSession(user);
}

export async function signIn(username: string, password: string) {
  const name = normalizeUsername(username);
  const user = readUsers().find((u) => u.username === name);
  if (!user || user.hash !== await hashPassword(password, user.salt)) throw new Error("아이디 또는 비밀번호가 맞지 않습니다.");
  return startSession(user);
}

export function signOutAccount() {
  localStorage.removeItem(SESSION_KEY);
}
