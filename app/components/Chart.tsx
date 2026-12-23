"use client";
import { useEffect, useRef } from "react";
import { useTheme } from "./theme";
import { createChart, CandlestickSeries, AreaSeries, LineSeries } from "lightweight-charts";

export default function Chart({ type, data, decimals = 0, rival }: { type: "candle" | "area"; data: any[]; decimals?: number; rival?: any[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    const [up, down, sub, accent] = [v("--up"), v("--down"), v("--sub"), v("--accent")];
    const chart = createChart(ref.current!, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: sub },
      grid: { vertLines: { visible: false }, horzLines: { color: sub + "33" } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
    });
    // 국내 증권사 관례: 상승 빨강, 하락 파랑
    const series =
      type === "candle"
        ? chart.addSeries(CandlestickSeries, { upColor: up, downColor: down, wickUpColor: up, wickDownColor: down, borderVisible: false })
        : chart.addSeries(AreaSeries, { lineColor: accent, topColor: accent + "44", bottomColor: accent + "00", pointMarkersVisible: true });
    series.applyOptions({ priceFormat: { type: "price", precision: decimals, minMove: 10 ** -decimals } });
    series.setData(data);
    if (rival?.length) chart.addSeries(LineSeries, { color: up, pointMarkersVisible: true, priceFormat: { type: "price", precision: 0, minMove: 1 } }).setData(rival);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [type, data, decimals, rival, theme]);
  return <div ref={ref} className="chart" />;
}
