import type { Viewport } from "next";
import "./globals.css";
import Splash from "./components/Splash";
import { HOLIDAY_SCRIPT } from "../lib/holiday";

export const metadata = { title: "가상투자 연습장" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark light" };

// 첫 화면이 그려지기 전에 테마를 정해서 깜빡임을 막는다 (저장된 선택 → 기기 설정 순)
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: HOLIDAY_SCRIPT }} />
      </head>
      <body><Splash />{children}</body>
    </html>
  );
}
