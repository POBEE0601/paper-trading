import "./globals.css";

export const metadata = { title: "가상투자 연습장" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="ko"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap" /></head><body>{children}</body></html>);
}
