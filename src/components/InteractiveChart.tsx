import { useState, useMemo, useEffect, useRef } from "react";
import { Candle, DailyAnalysisInterval, DetectedPattern } from "../types";
import { Maximize2, ZoomIn, ZoomOut, Eye, RefreshCw, BarChart2 } from "lucide-react";

interface InteractiveChartProps {
  candles: Candle[];
  pattern?: DetectedPattern | null;
  symbol: string;
  timeframe: "Daily" | "Weekly";
  dailyInterval?: DailyAnalysisInterval;
  onTimeframeChange?: (timeframe: "Daily" | "Weekly") => void;
  onDailyIntervalChange?: (interval: DailyAnalysisInterval) => void;
}

export default function InteractiveChart({
  candles,
  pattern,
  symbol,
  timeframe,
  dailyInterval = "5m",
  onTimeframeChange,
  onDailyIntervalChange,
}: InteractiveChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 340 });
  const [zoomRange, setZoomRange] = useState<number>(() =>
    timeframe === "Daily" && (dailyInterval === "1m" || dailyInterval === "5m") ? 45 : 65
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showIndicators, setShowIndicators] = useState({ sma20: true, ema50: false });

  // Automatically tune default visible candle count for crisp intraday vs daily/weekly bars
  useEffect(() => {
    setZoomRange(
      timeframe === "Daily" && (dailyInterval === "1m" || dailyInterval === "5m") ? 45 : 65
    );
  }, [timeframe, dailyInterval]);

  // Update SVG viewport size based on actual containing block
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 360),
          height: Math.max(height || 280, 200),
        });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Set default index boundaries
  const slicedCandles = useMemo(() => {
    if (candles.length === 0) return [];
    return candles.slice(-Math.min(zoomRange, candles.length));
  }, [candles, zoomRange]);

  // Translate index of absolute list to index of sliced list for correct pattern drawings
  const firstVisibleAbsoluteIndex = candles.length - slicedCandles.length;

  // SMA & EMA calculation
  const indicatorsData = useMemo(() => {
    const sma20: (number | null)[] = [];
    const ema50: (number | null)[] = [];

    for (let i = 0; i < candles.length; i++) {
      // SMA 20
      if (i >= 19) {
        let sum = 0;
        for (let j = i - 19; j <= i; j++) sum += candles[j].close;
        sma20.push(sum / 20);
      } else {
        sma20.push(null);
      }

      // EMA 50
      if (i >= 49) {
        if (i === 49) {
          let sum = 0;
          for (let j = 0; j <= 49; j++) sum += candles[j].close;
          ema50.push(sum / 50);
        } else {
          const k = 2 / (50 + 1);
          const prevEma = ema50[i - 1] as number;
          ema50.push(candles[i].close * k + prevEma * (1 - k));
        }
      } else {
        ema50.push(null);
      }
    }

    return { sma20, ema50 };
  }, [candles]);

  // Verify pattern coordinates belong to the visible candle price scale
  const activePattern = useMemo(() => {
    if (!pattern || slicedCandles.length === 0) return null;
    let cMax = -Infinity;
    let cMin = Infinity;
    for (const c of slicedCandles) {
      if (c.high > cMax) cMax = c.high;
      if (c.low < cMin) cMin = c.low;
    }
    const prices = [pattern.entryPrice, pattern.targetPrice, pattern.stopLoss].filter((v) => v > 0);
    if (prices.length === 0) return null;
    const isCompatible = prices.every((p) => p >= cMin * 0.45 && p <= cMax * 2.2);
    return isCompatible ? pattern : null;
  }, [pattern, slicedCandles]);

  // Scale limits
  const scale = useMemo(() => {
    if (slicedCandles.length === 0) return { minPrice: 0, maxPrice: 100, priceRange: 100 };

    let maxHigh = -Infinity;
    let minLow = Infinity;

    slicedCandles.forEach((c) => {
      if (c.high > maxHigh) maxHigh = c.high;
      if (c.low < minLow) minLow = c.low;
    });

    const candleSpan = Math.max(maxHigh - minLow, maxHigh * 0.0005, 0.25);

    // Include compatible pattern target/stop levels, clamped so candlesticks always stay legible
    if (activePattern) {
      const maxExpand = Math.max(candleSpan * 0.55, 0.5);
      const upperCap = maxHigh + maxExpand;
      const lowerCap = Math.max(0, minLow - maxExpand);

      if (activePattern.targetPrice > maxHigh) {
        maxHigh = Math.min(activePattern.targetPrice, upperCap);
      }
      if (activePattern.stopLoss > maxHigh) {
        maxHigh = Math.min(activePattern.stopLoss, upperCap);
      }
      if (activePattern.targetPrice < minLow && activePattern.targetPrice > 0) {
        minLow = Math.max(activePattern.targetPrice, lowerCap);
      }
      if (activePattern.stopLoss < minLow && activePattern.stopLoss > 0) {
        minLow = Math.max(activePattern.stopLoss, lowerCap);
      }
    }

    // Add visual breathing margins at top/bottom (8%)
    const priceRange = maxHigh - minLow || 1.0;
    const padding = priceRange * 0.08;
    return {
      minPrice: Math.max(0, minLow - padding),
      maxPrice: maxHigh + padding,
      priceRange: priceRange + padding * 2,
    };
  }, [slicedCandles, activePattern]);

  // Coordinate mapper coordinates to SVG space
  const chartHeight = Math.max(150, dimensions.height - 64); // Reserve bottom area for labels and volume
  const chartWidth = Math.max(260, dimensions.width - 74); // Reserve right margin for price axes

  const getX = (index: number) => {
    const totalBars = slicedCandles.length;
    if (totalBars <= 1) return 0;
    return (index / (totalBars - 1)) * (chartWidth - 20) + 10;
  };

  const getY = (price: number) => {
    const ratio = (price - scale.minPrice) / scale.priceRange;
    return chartHeight - ratio * (chartHeight - 20) - 10;
  };

  const volumeHeightScale = useMemo(() => {
    if (slicedCandles.length === 0) return 1;
    const maxVol = Math.max(...slicedCandles.map((c) => c.volume), 1);
    return maxVol;
  }, [slicedCandles]);

  // Handle zooming
  const handleZoom = (direction: "in" | "out") => {
    setZoomRange((prev) => {
      if (direction === "in") return Math.max(15, prev - 10);
      return Math.min(candles.length, prev + 10);
    });
  };

  const activeCandle = hoveredIndex !== null ? slicedCandles[hoveredIndex] : slicedCandles[slicedCandles.length - 1];
  const activeSma = hoveredIndex !== null && indicatorsData.sma20[firstVisibleAbsoluteIndex + hoveredIndex] !== null
    ? indicatorsData.sma20[firstVisibleAbsoluteIndex + hoveredIndex]
    : indicatorsData.sma20[candles.length - 1];
  const activeEma = hoveredIndex !== null && indicatorsData.ema50[firstVisibleAbsoluteIndex + hoveredIndex] !== null
    ? indicatorsData.ema50[firstVisibleAbsoluteIndex + hoveredIndex]
    : indicatorsData.ema50[candles.length - 1];

  return (
    <div id="chart-viewport" className="bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-4 sm:p-5 flex flex-col h-full select-none shadow-2xl relative overflow-hidden">
      {/* Chart Summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b]/50 pb-3 mb-2 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs px-2.5 py-1 rounded">
            Live
          </div>
          <div>
            <h3 className="font-sans font-medium text-slate-100 text-lg flex items-center gap-2">
              {symbol}
              <span className="text-slate-400 font-normal text-sm font-mono">NSE Code</span>
            </h3>
          </div>
        </div>

        {/* OHCLV Data bar with JetBrains Mono font */}
        {activeCandle && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
            <span className="text-slate-500">
              Date: <span className="text-slate-300">{activeCandle.time}</span>
            </span>
            <span className="text-slate-500">
              O: <span className={activeCandle.close >= activeCandle.open ? "text-emerald-400" : "text-rose-400"}>₹{activeCandle.open.toFixed(2)}</span>
            </span>
            <span className="text-slate-500">
              H: <span className="text-slate-200">₹{activeCandle.high.toFixed(2)}</span>
            </span>
            <span className="text-slate-500">
              L: <span className="text-slate-200">₹{activeCandle.low.toFixed(2)}</span>
            </span>
            <span className="text-slate-500">
              C: <span className={activeCandle.close >= activeCandle.open ? "text-emerald-400" : "text-rose-400"}>₹{activeCandle.close.toFixed(2)}</span>
            </span>
            <span className="text-slate-500 hidden sm:inline">
              V: <span className="text-blue-400">{(activeCandle.volume / 100000).toFixed(1)}L</span>
            </span>
          </div>
        )}

        {/* Chart View Settings */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#0e1726] border border-[#1e293b] p-1 rounded-lg">
          {onTimeframeChange && (
            <>
              <div className="flex items-center bg-[#090d16] border border-[#1e293b]/80 rounded-md p-0.5">
                {(["Daily", "Weekly"] as const).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => onTimeframeChange(tf)}
                    className={`px-2 py-1 text-2xs font-mono rounded transition-colors cursor-pointer ${
                      timeframe === tf
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-semibold"
                        : "text-slate-500 hover:text-slate-300 border border-transparent"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
              {timeframe === "Daily" && onDailyIntervalChange && (
                <div className="flex items-center bg-[#090d16] border border-[#1e293b]/80 rounded-md p-0.5">
                  {(
                    [
                      { value: "1m", label: "1m" },
                      { value: "5m", label: "5m" },
                      { value: "1h", label: "1h" },
                      { value: "1d", label: "1D" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onDailyIntervalChange(opt.value)}
                      className={`px-2 py-1 text-2xs font-mono rounded transition-colors cursor-pointer ${
                        dailyInterval === opt.value
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold"
                          : "text-slate-500 hover:text-slate-300 border border-transparent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="w-[1px] h-4 bg-slate-800 mx-0.5"></div>
            </>
          )}
          <button
            onClick={() => handleZoom("in")}
            title="Zoom In"
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-[#1d2d44] transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom("out")}
            title="Zoom Out"
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-[#1d2d44] transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-4 bg-slate-800 mx-0.5"></div>
          <button
            onClick={() => setShowIndicators((p) => ({ ...p, sma20: !p.sma20 }))}
            className={`px-2 py-1 text-2xs font-mono rounded transition-colors cursor-pointer ${showIndicators.sma20 ? "bg-orange-500/10 text-orange-400 border border-orange-500/30" : "text-slate-500 hover:text-slate-300"}`}
          >
            SMA 20
          </button>
          <button
            onClick={() => setShowIndicators((p) => ({ ...p, ema50: !p.ema50 }))}
            className={`px-2 py-1 text-2xs font-mono rounded transition-colors cursor-pointer ${showIndicators.ema50 ? "bg-purple-500/10 text-purple-400 border border-purple-500/30" : "text-slate-500 hover:text-slate-300"}`}
          >
            EMA 50
          </button>
        </div>
      </div>

      {/* Main SVG Plot Canvas */}
      <div ref={containerRef} className="flex-1 relative min-h-0">
        {slicedCandles.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-500 font-sans">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-500" />
            <span>Parsing Real-Time Market Feed...</span>
          </div>
        ) : (
          <svg
            width={dimensions.width}
            height={dimensions.height}
            className="absolute inset-0 cursor-crosshair overflow-visible"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Horizontal Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const price = scale.minPrice + ratio * scale.priceRange;
              const y = getY(price);
              return (
                <g key={`grid-${idx}`}>
                  <line
                    x1="10"
                    y1={y}
                    x2={chartWidth}
                    y2={y}
                    stroke="#1e293b"
                    strokeWidth="1"
                    strokeDasharray="3,3"
                  />
                  {/* Axis Label */}
                  <text
                    x={chartWidth + 10}
                    y={y + 4}
                    fill="#64748b"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    ₹{scale.priceRange < 25 ? price.toFixed(2) : price.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Moving Average Line overlays */}
            {showIndicators.sma20 && (
              <polyline
                fill="none"
                stroke="#f97316"
                strokeWidth="1.5"
                opacity="0.8"
                points={slicedCandles
                  .map((_, i) => {
                    const price = indicatorsData.sma20[firstVisibleAbsoluteIndex + i];
                    return price !== null ? `${getX(i)},${getY(price)}` : "";
                  })
                  .filter(Boolean)
                  .join(" ")}
              />
            )}

            {showIndicators.ema50 && (
              <polyline
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.5"
                opacity="0.8"
                points={slicedCandles
                  .map((_, i) => {
                    const price = indicatorsData.ema50[firstVisibleAbsoluteIndex + i];
                    return price !== null ? `${getX(i)},${getY(price)}` : "";
                  })
                  .filter(Boolean)
                  .join(" ")}
              />
            )}

            {/* Bottom Volume Panel bars (renders behind wicks and bodies) */}
            {slicedCandles.map((c, i) => {
              const barWidth = Math.max(1, (chartWidth / slicedCandles.length) * 0.7);
              const volRatio = c.volume / volumeHeightScale;
              const vHeight = volRatio * 50; // Max volume panel height is 50px
              const yBase = chartHeight;
              const isUp = c.close >= c.open;

              return (
                <rect
                  key={`vol-${i}`}
                  x={getX(i) - barWidth / 2}
                  y={yBase - vHeight}
                  width={barWidth}
                  height={vHeight}
                  fill={isUp ? "#10b981" : "#ef4444"}
                  opacity="0.18"
                />
              );
            })}

            {/* Candlesticks (Wick and Body representation) */}
            {slicedCandles.map((c, i) => {
              const xValue = getX(i);
              const yOpen = getY(c.open);
              const yClose = getY(c.close);
              const yHigh = getY(c.high);
              const yLow = getY(c.low);
              const isUp = c.close >= c.open;

              const barWidth = Math.max(2, (chartWidth / slicedCandles.length) * 0.7);

              return (
                <g key={`candle-${i}`}>
                  {/* Hover detector pillar */}
                  <rect
                    x={xValue - chartWidth / slicedCandles.length / 2}
                    y="0"
                    width={chartWidth / slicedCandles.length}
                    height={chartHeight}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIndex(i)}
                  />

                  {/* Vertical Wick */}
                  <line
                    x1={xValue}
                    y1={yHigh}
                    x2={xValue}
                    y2={yLow}
                    stroke={isUp ? "#34d399" : "#f87171"}
                    strokeWidth="1.2"
                  />

                  {/* Real Body Block */}
                  <rect
                    x={xValue - barWidth / 2}
                    y={Math.min(yOpen, yClose)}
                    width={barWidth}
                    height={Math.max(1.5, Math.abs(yClose - yOpen))}
                    fill={isUp ? "#10b981" : "#ef4444"}
                    stroke={isUp ? "#34d399" : "#f87171"}
                    strokeWidth="1"
                    rx="1"
                  />
                </g>
              );
            })}

            {/* Pattern highlighting lines overlay */}
            {activePattern && (
              <g id="svg-pattern-overlay">
                {/* 1. Highlight Key Touch Points with non-overlapping markers */}
                {(() => {
                  const placedBoxes: { x: number; y: number; w: number; h: number }[] = [];
                  return activePattern.points.map((pt, index) => {
                    const slicedIdx = pt.index - firstVisibleAbsoluteIndex;
                    if (slicedIdx < 0 || slicedIdx >= slicedCandles.length) return null;

                    const pX = getX(slicedIdx);
                    const pY = getY(pt.price);
                    const labelWidth = Math.max(58, pt.label.length * 5.8 + 14);
                    const labelHeight = 16;
                    const clampedLabelX = Math.min(
                      Math.max(pX, labelWidth / 2 + 6),
                      chartWidth - labelWidth / 2 - 6
                    );

                    // Try placing above first, then below, then staggered vertically to avoid overlap
                    const candidateOffsets = [-22, 14, -40, 32];
                    let labelTop = pY - 22;
                    for (const offset of candidateOffsets) {
                      const candidateTop = Math.min(Math.max(pY + offset, 4), chartHeight - labelHeight - 4);
                      const overlaps = placedBoxes.some(
                        (b) =>
                          Math.abs(b.x - clampedLabelX) < (b.w + labelWidth) / 2 + 4 &&
                          Math.abs(b.y - candidateTop) < labelHeight + 3
                      );
                      if (!overlaps) {
                        labelTop = candidateTop;
                        break;
                      }
                    }
                    placedBoxes.push({ x: clampedLabelX, y: labelTop, w: labelWidth, h: labelHeight });

                    return (
                      <g key={`pt-${index}`}>
                        <circle
                          cx={pX}
                          cy={pY}
                          r="7"
                          fill="transparent"
                          stroke="#f59e0b"
                          strokeWidth="1.5"
                          opacity="0.8"
                        />
                        <circle cx={pX} cy={pY} r="3" fill="#f59e0b" />
                        <rect
                          x={clampedLabelX - labelWidth / 2}
                          y={labelTop}
                          width={labelWidth}
                          height={labelHeight}
                          rx="4"
                          fill="#0f172a"
                          stroke="#f59e0b"
                          strokeWidth="1"
                          opacity="0.94"
                        />
                        <text
                          x={clampedLabelX}
                          y={labelTop + 11}
                          textAnchor="middle"
                          fill="#fef08a"
                          fontSize="8.5"
                          fontWeight="600"
                          fontFamily="sans-serif"
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  });
                })()}

                {/* 2. Connective structural lines */}
                {activePattern.lines.map((line, index) => {
                  const sIdx1 = line.x1 - firstVisibleAbsoluteIndex;
                  const sIdx2 = line.x2 - firstVisibleAbsoluteIndex;

                  if (sIdx1 < 0 || sIdx2 >= slicedCandles.length) return null;

                  const pX1 = getX(sIdx1);
                  const pY1 = getY(line.y1);
                  const pX2 = getX(sIdx2);
                  const pY2 = getY(line.y2);

                  return (
                    <line
                      key={`line-${index}`}
                      x1={pX1}
                      y1={pY1}
                      x2={pX2}
                      y2={pY2}
                      stroke={line.color || "#f59e0b"}
                      strokeWidth="2"
                      strokeDasharray={line.style === "dashed" ? "4,4" : "none"}
                    />
                  );
                })}

                {/* 3. Horizontal level references: Entry, Target, Stop Loss with collision-free labels */}
                {(() => {
                  const levels = [
                    {
                      key: "target",
                      y: getY(activePattern.targetPrice),
                      color: "#10b981",
                      textColor: "#34d399",
                      dash: "3,3",
                      width: 1.5,
                      label: `TARGET: ₹${activePattern.targetPrice.toFixed(2)}`,
                    },
                    {
                      key: "entry",
                      y: getY(activePattern.entryPrice),
                      color: "#3b82f6",
                      textColor: "#60a5fa",
                      dash: "4,3",
                      width: 1.2,
                      label: `ENTRY: ₹${activePattern.entryPrice.toFixed(2)}`,
                    },
                    {
                      key: "stop",
                      y: getY(activePattern.stopLoss),
                      color: "#ef4444",
                      textColor: "#f87171",
                      dash: "3,3",
                      width: 1.5,
                      label: `STOP: ₹${activePattern.stopLoss.toFixed(2)}`,
                    },
                  ];

                  // De-conflict badge Y positions sorted top-to-bottom
                  const sorted = [...levels]
                    .map((lvl) => ({
                      ...lvl,
                      labelY: Math.min(Math.max(lvl.y - 4, 14), chartHeight - 6),
                    }))
                    .sort((a, b) => a.labelY - b.labelY);

                  for (let i = 1; i < sorted.length; i++) {
                    if (sorted[i].labelY - sorted[i - 1].labelY < 16) {
                      sorted[i].labelY = sorted[i - 1].labelY + 16;
                    }
                  }
                  // Push back up if bottom badge overflowed chartHeight
                  for (let i = sorted.length - 1; i >= 0; i--) {
                    const maxAllowed = chartHeight - 4 - (sorted.length - 1 - i) * 16;
                    if (sorted[i].labelY > maxAllowed) {
                      sorted[i].labelY = maxAllowed;
                    }
                  }

                  return (
                    <g opacity="0.92">
                      {sorted.map((lvl) => {
                        const pillW = lvl.label.length * 5.6 + 12;
                        return (
                          <g key={lvl.key}>
                            <line
                              x1="10"
                              y1={lvl.y}
                              x2={chartWidth}
                              y2={lvl.y}
                              stroke={lvl.color}
                              strokeWidth={lvl.width}
                              strokeDasharray={lvl.dash}
                            />
                            <rect
                              x={chartWidth - pillW - 4}
                              y={lvl.labelY - 10}
                              width={pillW}
                              height={14}
                              rx="3"
                              fill="#090d16"
                              fillOpacity="0.88"
                            />
                            <text
                              x={chartWidth - 10}
                              y={lvl.labelY}
                              textAnchor="end"
                              fill={lvl.textColor}
                              fontSize="9"
                              fontWeight="600"
                              fontFamily="monospace"
                            >
                              {lvl.label}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </g>
            )}

            {/* Left hovering cursor line */}
            {hoveredIndex !== null && (
              <g>
                <line
                  x1={getX(hoveredIndex)}
                  y1="0"
                  x2={getX(hoveredIndex)}
                  y2={chartHeight}
                  stroke="#475569"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />
              </g>
            )}

            {/* Bottom time axes ticks */}
            {slicedCandles.map((c, i) => {
              const step = Math.max(1, Math.round(slicedCandles.length / 5));
              if (i % step !== 0) return null;
              return (
                <g key={`axis-${i}`}>
                  <line
                    x1={getX(i)}
                    y1={chartHeight}
                    x2={getX(i)}
                    y2={chartHeight + 5}
                    stroke="#475569"
                    strokeWidth="1"
                  />
                  <text
                    x={getX(i)}
                    y={chartHeight + 17}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="9"
                  >
                    {c.time.includes(" ")
                      ? timeframe === "Daily" && dailyInterval === "1h"
                        ? `${c.time.slice(5, 13)}h`
                        : c.time.slice(11, 16)
                      : c.time.slice(5)}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Embedded Chart Indicators indicators panel drawer */}
      <div className="flex items-center gap-6 mt-2 pt-2.5 border-t border-[#1e293b]/50 text-2xs text-[#475569] font-mono justify-between shrink-0">
        <div className="flex items-center gap-4">
          {showIndicators.sma20 && activeSma && (
            <span className="text-orange-400">
              SMA(20): <span className="text-slate-300">₹{activeSma.toFixed(1)}</span>
            </span>
          )}
          {showIndicators.ema50 && activeEma && (
            <span className="text-purple-400">
              EMA(50): <span className="text-slate-300">₹{activeEma.toFixed(1)}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span>
            Timeframe:{" "}
            <span className="text-indigo-400">
              {timeframe === "Daily" ? `Daily (${dailyInterval})` : "Weekly (1wk)"}
            </span>
          </span>
          <span>•</span>
          <span>Zoom: <span className="text-slate-300">{zoomRange} bars</span></span>
        </div>
      </div>
    </div>
  );
}
