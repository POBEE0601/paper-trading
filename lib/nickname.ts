export const normalizeNickname = (nickname: string) => nickname.trim();
export const validNickname = (nickname: string) => /^[가-힣a-zA-Z0-9]{2,12}$/.test(nickname);
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
export const NICKNAME_RULE = "닉네임은 한글, 영문, 숫자로 2~12자여야 합니다.";

// 랭킹 등 다른 사람에게 보이는 닉네임: 1자 *, 2자 첫글자+*, 3자 이상 첫글자+*…+마지막글자
export const maskNickname = (nickname: string) => {
  const chars = Array.from(nickname);
  if (chars.length <= 1) return chars.length ? "*" : "";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
};
