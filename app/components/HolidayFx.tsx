"use client";
import type { Holiday } from "../../lib/holiday";

const BITS = Array.from({ length: 18 }, (_, i) => i);

export default function HolidayFx({ holiday }: { holiday: Holiday | null }) {
  if (!holiday) return null;
  return (
    <div className={`holiday-fx ${holiday}`} aria-hidden="true">
      {BITS.map((i) => <i key={i} style={{ left: `${(i * 17) % 100}%`, animationDelay: `${(i % 7) * 0.45}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
    </div>
  );
}
