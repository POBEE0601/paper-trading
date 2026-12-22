"use client";
import { useEffect, useRef } from "react";
import { createChart, CandlestickSeries, AreaSeries, LineSeries } from "lightweight-charts";

export default function Chart({ type, data, decimals = 0, rival }: { type: "candle" | "area"; data: any[]; decimals?: number; rival?: any[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = createChart(ref.current!, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: "#8b97ab" },
      grid: { vertLines: { visible: false }, horzLines: { color: "#8b97ab22" } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
    });
    // 국내 증권사 관례: 상승 빨강, 하락 파랑
    const series =
      type === "candle"
        ? chart.addSeries(CandlestickSeries, { upColor: "#ff5a5f", downColor: "#4f8cff", wickUpColor: "#ff5a5f", wickDownColor: "#4f8cff", borderVisible: false })
        : chart.addSeries(AreaSeries, { lineColor: "#a78bfa", topColor: "#a78bfa44", bottomColor: "#a78bfa00", pointMarkersVisible: true });
    series.applyOptions({ priceFormat: { type: "price", precision: decimals, minMove: 10 ** -decimals } });
    series.setData(data);
    if (rival?.length) chart.addSeries(LineSeries, { color: "#ff5a5f", pointMarkersVisible: true, priceFormat: { type: "price", precision: 0, minMove: 1 } }).setData(rival);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [type, data, decimals, rival]);
  return <div ref={ref} className="chart" />;
}
