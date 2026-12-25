// 선 + 옅은 면으로 이루어진 아이콘. fill은 안쪽을 옅게 채우는 모양이고, solid이면 더 진하게 채운다.
const ICONS: Record<string, { d: string; fill?: string }> = {
  home: { fill: "M5.5 9.7L12 4l6.5 5.7V20h-13z", d: "M3.5 11.2L12 3.8l8.5 7.4M5.5 9.7V20h13V9.7M10 20v-5.5h4V20" },
  stock: { fill: "M5.5 8h3v7h-3zM10.5 5h3v7h-3zM15.5 10h3v6h-3z", d: "M7 4.5V8M7 15v3.5M12 2.5V5M12 12v4M17 7v3M17 16v3M5.5 8h3v7h-3zM10.5 5h3v7h-3zM15.5 10h3v6h-3z" },
  office: { fill: "M5 4h9v17H5z", d: "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3" },
  shop: { fill: "M5 8h14l-1 13H6z", d: "M5 8h14l-1 13H6zM9 8V7a3 3 0 0 1 6 0v1" },
  search: { d: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" },
  user: { fill: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" },
  sun: { fill: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", d: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" },
  moon: { fill: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z", d: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" },
  x: { d: "M6 6l12 12M18 6L6 18" },
  refresh: { d: "M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" },
  logout: { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" },
  gift: { fill: "M4 12h16v9H4z", d: "M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z" },
  coin: { fill: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4M12 7v2M12 16v2" },
  check: { d: "M5 12.5l4.5 4.5L19 7.5" },
  lock: { fill: "M6 11h12v10H6z", d: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v10H6z" },
  chevron: { d: "M6 9l6 6 6-6" },
  arrow: { d: "M5 12h14M13 6l6 6-6 6" },
  trophy: { fill: "M8 4h8v5a4 4 0 0 1-8 0z", d: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4" },
  bot: { fill: "M5 9h14v10H5z", d: "M5 9h14v10H5zM12 5v4M12 4.5h.01M9 13.5h.01M15 13.5h.01M3 13v3M21 13v3M9.5 16.5h5" },
  wallet: { fill: "M3 7h16v12H3z", d: "M3 7a2 2 0 0 1 2-2h12v2M3 7v10a2 2 0 0 0 2 2h14V9H5a2 2 0 0 1-2-2zM16 14h.01" },
  sparkle: { fill: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", d: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" },
  calendar: { fill: "M4 6h16v14H4z", d: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 14.5l2 2 4-4" },
};

export type IconName = keyof typeof ICONS;

export default function Icon({ name, size = 22, solid = false }: { name: IconName; size?: number; solid?: boolean }) {
  const ic = ICONS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ic.fill && <path d={ic.fill} fill="currentColor" fillOpacity={solid ? 0.42 : 0.14} stroke="none" />}
      <path d={ic.d} />
    </svg>
  );
}
