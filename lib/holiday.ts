// 시즌 분위기는 한국 시간 날짜(YYYY-MM-DD)로 고른다.
export type Holiday = "christmas" | "yearend" | "newyear";

export const XMAS_REWARDS = [30, 50, 80]; // 12/24, 12/25, 12/26 특별 출석 코인
export const XMAS_CASH = [1_000_000, 5_000_000, 3_000_000]; // 같은 날 가상 현금 100만·500만·300만 원
export const XMAS_GIFT = "acc-santa";

export const holidayOf = (day: string): Holiday | null => {
  const md = day.slice(5);
  if (md >= "12-24" && md <= "12-26") return "christmas";
  if (md >= "12-27" && md <= "12-31") return "yearend";
  if (md >= "01-01" && md <= "01-03") return "newyear";
  return null;
};

export const holidayLabel = (h: Holiday | null) =>
  h === "christmas" ? "크리스마스" : h === "yearend" ? "연말" : h === "newyear" ? "새해" : "";

// 전날(23일)부터 안내하고, 도장은 24~26일에만 찍는다
export const xmasVisible = (day: string) => {
  const md = day.slice(5);
  return md >= "12-23" && md <= "12-26";
};
export const xmasOpen = (day: string) => holidayOf(day) === "christmas";
export const xmasDays = (day: string) => {
  const y = day.slice(0, 4);
  return [`${y}-12-24`, `${y}-12-25`, `${y}-12-26`];
};

export const HOLIDAY_SCRIPT = `try{var d=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});var m=d.slice(5);var h=m>="12-24"&&m<="12-26"?"christmas":m>="12-27"&&m<="12-31"?"yearend":m>="01-01"&&m<="01-03"?"newyear":"";if(h)document.documentElement.dataset.holiday=h;else delete document.documentElement.dataset.holiday}catch(e){}`;
