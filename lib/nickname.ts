export const normalizeNickname = (nickname: string) => nickname.trim();
export const validNickname = (nickname: string) => /^[가-힣a-zA-Z0-9]{2,12}$/.test(nickname);
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
export const NICKNAME_RULE = "닉네임은 한글, 영문, 숫자로 2~12자여야 합니다.";
