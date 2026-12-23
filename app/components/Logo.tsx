import { useId } from "react";

// 올라가는 캔들 세 개. 스플래시, 로그인 화면에서 같이 쓴다.
export default function Logo({ size = 72 }: { size?: number }) {
  const id = useId();
  return (
    <svg className="logo" viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="가상투자 연습장">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b7cff" /><stop offset="1" stopColor="#2dd4bf" /></linearGradient>
        <linearGradient id={`${id}-gl`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id}-bg)`} />
      <rect width="64" height="34" rx="18" fill={`url(#${id}-gl)`} />
      <g fill="#fff" stroke="#fff" strokeLinecap="round">
        <path d="M19 33v17M33 24v21M47 14v23" strokeWidth="2.6" />
        <rect x="14.5" y="37" width="9" height="9" rx="2.5" opacity=".85" />
        <rect x="28.5" y="28" width="9" height="12" rx="2.5" opacity=".92" />
        <rect x="42.5" y="18" width="9" height="15" rx="2.5" />
      </g>
    </svg>
  );
}
