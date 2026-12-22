import { Candle, ChartPatternType, DetectedPattern } from "../types";

interface Pivot {
  index: number;
  price: number;
  type: "high" | "low";
  candle: Candle;
}

// Find local highs and lows (pivots) for pattern matching
export function findPivots(candles: Candle[], windowSize = 3): Pivot[] {
  const pivots: Pivot[] = [];
  const n = candles.length;

  for (let i = windowSize; i < n - windowSize; i++) {
    const currentHigh = candles[i].high;
    const currentLow = candles[i].low;

    let isHigh = true;
    let isLow = true;

    for (let j = i - windowSize; j <= i + windowSize; j++) {
      if (j === i) continue;
      if (candles[j].high > currentHigh) isHigh = false;
      if (candles[j].low < currentLow) isLow = false;
    }

    if (isHigh) {
      pivots.push({
        index: i,
        price: currentHigh,
        type: "high",
        candle: candles[i],
      });
    } else if (isLow) {
      pivots.push({
        index: i,
        price: currentLow,
        type: "low",
        candle: candles[i],
      });
    }
  }

  return pivots;
}

function linearRegression(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n < 2) return { m: 0, c: points[0]?.y ?? 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumXX += p.x * p.x;
  }

  const denom = n * sumXX - sumX * sumX;
  const m = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const c = (sumY - m * sumX) / n;

  return { m, c };
}

const PATTERN_STATS: Record<ChartPatternType, { rate: number; move: number }> = {
  "Double Top": { rate: 71, move: -11.8 },
  "Double Bottom": { rate: 73, move: 13.2 },
  "Triple Top": { rate: 76, move: -13.4 },
  "Triple Bottom": { rate: 78, move: 14.9 },
  "Head and Shoulders": { rate: 79, move: -14.5 },
  "Inverse Head and Shoulders": { rate: 82, move: 16.1 },
  "Ascending Triangle": { rate: 74, move: 10.4 },
  "Descending Triangle": { rate: 71, move: -9.8 },
  "Symmetrical Triangle": { rate: 68, move: 11.2 },
  "Rising Wedge": { rate: 76, move: -12.4 },
  "Falling Wedge": { rate: 78, move: 14.1 },
  "Broadening Wedge": { rate: 67, move: 11.5 },
  "Bullish Flag": { rate: 84, move: 15.6 },
  "Bearish Flag": { rate: 80, move: -13.9 },
  "Bullish Pennant": { rate: 81, move: 13.8 },
  "Bearish Pennant": { rate: 79, move: -12.7 },
  "Bullish Rectangle": { rate: 75, move: 11.6 },
  "Bearish Rectangle": { rate: 73, move: -10.8 },
  "Cup and Handle": { rate: 85, move: 18.4 },
  "Rounding Top": { rate: 74, move: -12.1 },
  "Rounding Bottom": { rate: 77, move: 15.2 },
  "Ascending Channel": { rate: 72, move: 9.8 },
  "Descending Channel": { rate: 70, move: -9.4 },
  "Diamond Top": { rate: 75, move: -12.9 },
  "Diamond Bottom": { rate: 76, move: 13.5 },
  "Bump and Run": { rate: 77, move: -14.2 },
  "Island Reversal": { rate: 74, move: 11.9 },
  "Dead Cat Bounce": { rate: 72, move: -11.4 },
  "V Pattern": { rate: 71, move: 12.6 },
  "Tower Top": { rate: 73, move: -10.5 },
  "Tower Bottom": { rate: 75, move: 11.4 },
  "Pipe Top": { rate: 72, move: -9.9 },
  "Pipe Bottom": { rate: 74, move: 10.7 },
  "Bull Trap": { rate: 76, move: -9.6 },
  "Bear Trap": { rate: 78, move: 10.9 },
  "Kicker Pattern": { rate: 79, move: 12.1 },
  "Morning Star": { rate: 78, move: 9.8 },
  "Evening Star": { rate: 77, move: -9.5 },
  "Gaps Pattern": { rate: 70, move: 8.4 },
  "Support Breakout": { rate: 66, move: -8.5 },
  "Resistance Breakout": { rate: 69, move: 9.3 },
};

export function scanStockPatterns(
  symbol: string,
  name: string,
  sector: string,
  marketCap: "Large Cap" | "Mid Cap",
  candles: Candle[],
  timeframe: "Daily" | "Weekly" = "Daily",
  intervalLabel?: string
): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];
  if (candles.length < 30) return patterns;

  const resolvedInterval = intervalLabel || (timeframe === "Weekly" ? "1wk" : "1d");
  const volScale =
    resolvedInterval === "1m"
      ? 0.16
      : resolvedInterval === "5m"
      ? 0.28
      : resolvedInterval === "1h"
      ? 0.55
      : 1;

  const pivots = findPivots(candles, timeframe === "Weekly" ? 2 : resolvedInterval === "1m" || resolvedInterval === "5m" ? 3 : 4);
  const len = candles.length;
  const currentCandle = candles[len - 1];
  const currentPrice = currentCandle.close;

  const highs = pivots.filter((p) => p.type === "high");
  const lows = pivots.filter((p) => p.type === "low");

  const avgPrice = candles.reduce((sum, c) => sum + c.close, 0) / len || currentPrice || 1;
  const avgRange =
    candles.slice(-20).reduce((sum, c) => sum + Math.max(0.01, c.high - c.low), 0) /
    Math.min(20, len);
  const slPad = Math.max(avgRange * 0.45, currentPrice * 0.0006);
  const tightPad = Math.max(avgRange * 0.25, currentPrice * 0.0004);

  const createPattern = (
    type: ChartPatternType,
    confidence: number,
    entry: number,
    target: number,
    stLoss: number,
    pts: DetectedPattern["points"],
    lines: DetectedPattern["lines"],
    status: DetectedPattern["status"] = "Active"
  ): DetectedPattern => {
    const metrics = PATTERN_STATS[type] || { rate: 70, move: 10.0 };
    const safeTarget = Math.max(currentPrice * 0.15, target);
    const safeStop = Math.max(currentPrice * 0.15, stLoss);
    const clampedConf = Math.min(0.96, Math.max(0.62, confidence));

    return {
      id: `${symbol}-${type}-${timeframe}-${resolvedInterval}-${currentCandle.time}`,
      symbol,
      name,
      sector,
      marketCap,
      patternType: type,
      confidence: parseFloat(clampedConf.toFixed(2)),
      timeframe,
      intervalLabel: resolvedInterval,
      entryPrice: parseFloat(entry.toFixed(2)),
      targetPrice: parseFloat(safeTarget.toFixed(2)),
      stopLoss: parseFloat(safeStop.toFixed(2)),
      detectedAt: currentCandle.time,
      status,
      points: pts.map((p) => ({ ...p, price: parseFloat(p.price.toFixed(2)) })),
      lines,
      stats: {
        successRate: metrics.rate,
        avgMove: metrics.move,
      },
    };
  };

  // 1. DOUBLE TOP & TRIPLE TOP
  if (highs.length >= 3 && lows.length >= 2) {
    const h1 = highs[highs.length - 3];
    const h2 = highs[highs.length - 2];
    const h3 = highs[highs.length - 1];
    const t1 = lows.find((l) => l.index > h1.index && l.index < h2.index);
    const t2 = lows.find((l) => l.index > h2.index && l.index < h3.index);

    if (t1 && t2) {
      const avgPeak = (h1.price + h2.price + h3.price) / 3;
      const spread =
        (Math.max(h1.price, h2.price, h3.price) - Math.min(h1.price, h2.price, h3.price)) / avgPeak;
      if (spread < 0.032 && h3.index - h1.index >= 10) {
        const neckline = Math.min(t1.price, t2.price);
        const height = avgPeak - neckline;
        const entry = neckline;
        const target = neckline - height;
        const stopLoss = Math.max(h1.price, h2.price, h3.price) + slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice < target) status = "Completed";
        else if (currentPrice > stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Triple Top",
            0.88 - spread * 3,
            entry,
            target,
            stopLoss,
            [
              { index: h1.index, price: h1.price, label: "Peak 1" },
              { index: h2.index, price: h2.price, label: "Peak 2" },
              { index: h3.index, price: h3.price, label: "Peak 3" },
              { index: t2.index, price: neckline, label: "Neckline" },
            ],
            [
              { x1: h1.index, y1: avgPeak, x2: h3.index, y2: avgPeak, color: "#ef4444", style: "dashed" },
              { x1: t1.index, y1: neckline, x2: len - 1, y2: neckline, color: "#3b82f6", style: "solid" },
            ],
            status
          )
        );
      }
    }
  }

  if (highs.length >= 2 && lows.length >= 1) {
    const h1 = highs[highs.length - 2];
    const h2 = highs[highs.length - 1];
    const intermediateLows = lows.filter((l) => l.index > h1.index && l.index < h2.index);
    if (intermediateLows.length > 0) {
      const trough = intermediateLows[intermediateLows.length - 1];
      const diffPeaks = Math.abs(h1.price - h2.price) / h1.price;
      if (diffPeaks < 0.025 && h2.index - h1.index > 5) {
        const entry = trough.price;
        const target = trough.price - (h1.price - trough.price);
        const stopLoss = Math.max(h1.price, h2.price) + slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice < target) status = "Completed";
        else if (currentPrice > stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Double Top",
            0.85 - diffPeaks * 4,
            entry,
            target,
            stopLoss,
            [
              { index: h1.index, price: h1.price, label: "Peak 1" },
              { index: trough.index, price: trough.price, label: "Neckline" },
              { index: h2.index, price: h2.price, label: "Peak 2" },
            ],
            [
              { x1: h1.index, y1: h1.price, x2: h2.index, y2: h2.price, color: "#ef4444", style: "dashed" },
              { x1: trough.index, y1: trough.price, x2: len - 1, y2: trough.price, color: "#3b82f6", style: "solid" },
            ],
            status
          )
        );
      }
    }
  }

  // 2. DOUBLE BOTTOM & TRIPLE BOTTOM
  if (lows.length >= 3 && highs.length >= 2) {
    const l1 = lows[lows.length - 3];
    const l2 = lows[lows.length - 2];
    const l3 = lows[lows.length - 1];
    const p1 = highs.find((h) => h.index > l1.index && h.index < l2.index);
    const p2 = highs.find((h) => h.index > l2.index && h.index < l3.index);

    if (p1 && p2) {
      const avgTrough = (l1.price + l2.price + l3.price) / 3;
      const spread =
        (Math.max(l1.price, l2.price, l3.price) - Math.min(l1.price, l2.price, l3.price)) / avgTrough;
      if (spread < 0.032 && l3.index - l1.index >= 10) {
        const neckline = Math.max(p1.price, p2.price);
        const height = neckline - avgTrough;
        const entry = neckline;
        const target = neckline + height;
        const stopLoss = Math.min(l1.price, l2.price, l3.price) - slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice > target) status = "Completed";
        else if (currentPrice < stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Triple Bottom",
            0.89 - spread * 3,
            entry,
            target,
            stopLoss,
            [
              { index: l1.index, price: l1.price, label: "Trough 1" },
              { index: l2.index, price: l2.price, label: "Trough 2" },
              { index: l3.index, price: l3.price, label: "Trough 3" },
              { index: p2.index, price: neckline, label: "Neckline" },
            ],
            [
              { x1: l1.index, y1: avgTrough, x2: l3.index, y2: avgTrough, color: "#10b981", style: "dashed" },
              { x1: p1.index, y1: neckline, x2: len - 1, y2: neckline, color: "#3b82f6", style: "solid" },
            ],
            status
          )
        );
      }
    }
  }

  if (lows.length >= 2 && highs.length >= 1) {
    const l1 = lows[lows.length - 2];
    const l2 = lows[lows.length - 1];
    const intermediateHighs = highs.filter((h) => h.index > l1.index && h.index < l2.index);
    if (intermediateHighs.length > 0) {
      const peak = intermediateHighs[intermediateHighs.length - 1];
      const diffTroughs = Math.abs(l1.price - l2.price) / l1.price;
      if (diffTroughs < 0.025 && l2.index - l1.index > 5) {
        const entry = peak.price;
        const target = peak.price + (peak.price - l1.price);
        const stopLoss = Math.min(l1.price, l2.price) - slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice > target) status = "Completed";
        else if (currentPrice < stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Double Bottom",
            0.87 - diffTroughs * 4,
            entry,
            target,
            stopLoss,
            [
              { index: l1.index, price: l1.price, label: "Trough 1" },
              { index: peak.index, price: peak.price, label: "Neckline" },
              { index: l2.index, price: l2.price, label: "Trough 2" },
            ],
            [
              { x1: l1.index, y1: l1.price, x2: l2.index, y2: l2.price, color: "#10b981", style: "dashed" },
              { x1: peak.index, y1: peak.price, x2: len - 1, y2: peak.price, color: "#3b82f6", style: "solid" },
            ],
            status
          )
        );
      }
    }
  }

  // 3. HEAD AND SHOULDERS & INVERSE HEAD AND SHOULDERS
  if (highs.length >= 3 && lows.length >= 2) {
    const h1 = highs[highs.length - 3];
    const h2 = highs[highs.length - 2];
    const h3 = highs[highs.length - 1];
    const l1 = lows.find((l) => l.index > h1.index && l.index < h2.index);
    const l2 = lows.find((l) => l.index > h2.index && l.index < h3.index);

    if (l1 && l2 && h2.price > h1.price + tightPad && h2.price > h3.price + tightPad) {
      const shoulderDiff = Math.abs(h1.price - h3.price) / Math.max(h1.price, h3.price);
      if (shoulderDiff < 0.06) {
        const breakPrice = (l1.price + l2.price) / 2;
        const entry = breakPrice;
        const target = breakPrice - (h2.price - breakPrice);
        const stopLoss = h3.price + slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice < target) status = "Completed";
        else if (currentPrice > stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Head and Shoulders",
            0.9 - shoulderDiff * 3,
            entry,
            target,
            stopLoss,
            [
              { index: h1.index, price: h1.price, label: "Left Shoulder" },
              { index: l1.index, price: l1.price, label: "Neckline 1" },
              { index: h2.index, price: h2.price, label: "Head" },
              { index: l2.index, price: l2.price, label: "Neckline 2" },
              { index: h3.index, price: h3.price, label: "Right Shoulder" },
            ],
            [
              { x1: l1.index, y1: l1.price, x2: l2.index, y2: l2.price, color: "#3b82f6", style: "solid" },
              { x1: h1.index, y1: h1.price, x2: h3.index, y2: h3.price, color: "#ef4444", style: "dashed" },
            ],
            status
          )
        );
      }
    }
  }

  if (lows.length >= 3 && highs.length >= 2) {
    const l1 = lows[lows.length - 3];
    const l2 = lows[lows.length - 2];
    const l3 = lows[lows.length - 1];
    const h1 = highs.find((h) => h.index > l1.index && h.index < l2.index);
    const h2 = highs.find((h) => h.index > l2.index && h.index < l3.index);

    if (h1 && h2 && l2.price < l1.price - tightPad && l2.price < l3.price - tightPad) {
      const shoulderDiff = Math.abs(l1.price - l3.price) / Math.max(l1.price, l3.price);
      if (shoulderDiff < 0.06) {
        const breakPrice = (h1.price + h2.price) / 2;
        const entry = breakPrice;
        const target = breakPrice + (breakPrice - l2.price);
        const stopLoss = l3.price - slPad;
        let status: DetectedPattern["status"] = "Active";
        if (currentPrice > target) status = "Completed";
        else if (currentPrice < stopLoss) status = "Failed";

        patterns.push(
          createPattern(
            "Inverse Head and Shoulders",
            0.92 - shoulderDiff * 3,
            entry,
            target,
            stopLoss,
            [
              { index: l1.index, price: l1.price, label: "Left Shoulder" },
              { index: h1.index, price: h1.price, label: "Neckline 1" },
              { index: l2.index, price: l2.price, label: "Head" },
              { index: h2.index, price: h2.price, label: "Neckline 2" },
              { index: l3.index, price: l3.price, label: "Right Shoulder" },
            ],
            [
              { x1: h1.index, y1: h1.price, x2: h2.index, y2: h2.price, color: "#3b82f6", style: "solid" },
              { x1: l1.index, y1: l1.price, x2: l3.index, y2: l3.price, color: "#10b981", style: "dashed" },
            ],
            status
          )
        );
      }
    }
  }

  // 4. TRIANGLES, WEDGES, CHANNELS, RECTANGLES & BROADENING WEDGE (scale-normalized)
  if (highs.length >= 3 && lows.length >= 3) {
    const recentHighs = highs.slice(-3);
    const recentLows = lows.slice(-3);
    const fitHighs = linearRegression(recentHighs.map((h) => ({ x: h.index, y: h.price })));
    const fitLows = linearRegression(recentLows.map((l) => ({ x: l.index, y: l.price })));

    const normHighSlope = fitHighs.m / avgPrice;
    const normLowSlope = fitLows.m / avgPrice;
    const baseIdx = Math.min(recentHighs[0].index, recentLows[0].index);
    const lastHighIdx = recentHighs[2].index;
    const lastLowIdx = recentLows[2].index;
    const spanHeight = Math.max(avgRange * 2, Math.abs(recentHighs[0].price - recentLows[0].price));
    const flatThreshold = 0.0008 * volScale;
    const slopeThreshold = 0.0009 * volScale;

    // Symmetrical Triangle: Highs descending, Lows ascending
    if (normHighSlope < -slopeThreshold && normLowSlope > slopeThreshold) {
      const entry = fitHighs.m * (len - 1) + fitHighs.c;
      const target = entry + spanHeight * 0.85;
      const stopLoss = fitLows.m * (len - 1) + fitLows.c;

      patterns.push(
        createPattern(
          "Symmetrical Triangle",
          0.8,
          entry,
          target,
          stopLoss,
          [
            { index: recentHighs[0].index, price: recentHighs[0].price, label: "H1" },
            { index: recentHighs[2].index, price: recentHighs[2].price, label: "H3" },
            { index: recentLows[0].index, price: recentLows[0].price, label: "L1" },
            { index: recentLows[2].index, price: recentLows[2].price, label: "L3" },
          ],
          [
            { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: fitHighs.m * (len - 1) + fitHighs.c, color: "#a855f7", style: "solid" },
            { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: fitLows.m * (len - 1) + fitLows.c, color: "#a855f7", style: "solid" },
          ]
        )
      );
    }
    // Ascending Triangle: Flat resistance + rising support
    else if (Math.abs(normHighSlope) <= flatThreshold && normLowSlope > slopeThreshold) {
      const resLevel = (recentHighs[0].price + recentHighs[1].price + recentHighs[2].price) / 3;
      const entry = resLevel;
      const target = entry + spanHeight;
      const stopLoss = recentLows[2].price - slPad;

      patterns.push(
        createPattern(
          "Ascending Triangle",
          0.83,
          entry,
          target,
          stopLoss,
          [
            { index: recentHighs[0].index, price: recentHighs[0].price, label: "Resistance H1" },
            { index: recentHighs[2].index, price: recentHighs[2].price, label: "Resistance H3" },
            { index: recentLows[0].index, price: recentLows[0].price, label: "Support L1" },
            { index: recentLows[2].index, price: recentLows[2].price, label: "Support L3" },
          ],
          [
            { x1: baseIdx, y1: resLevel, x2: len - 1, y2: resLevel, color: "#3b82f6", style: "solid" },
            { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: fitLows.m * (len - 1) + fitLows.c, color: "#10b981", style: "solid" },
          ]
        )
      );
    }
    // Descending Triangle: Descending resistance + flat support
    else if (normHighSlope < -slopeThreshold && Math.abs(normLowSlope) <= flatThreshold) {
      const supLevel = (recentLows[0].price + recentLows[1].price + recentLows[2].price) / 3;
      const entry = supLevel;
      const target = entry - spanHeight;
      const stopLoss = recentHighs[2].price + slPad;

      patterns.push(
        createPattern(
          "Descending Triangle",
          0.81,
          entry,
          target,
          stopLoss,
          [
            { index: recentHighs[0].index, price: recentHighs[0].price, label: "Resistance H1" },
            { index: recentHighs[2].index, price: recentHighs[2].price, label: "Resistance H3" },
            { index: recentLows[0].index, price: recentLows[0].price, label: "Support L1" },
            { index: recentLows[2].index, price: recentLows[2].price, label: "Support L3" },
          ],
          [
            { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: fitHighs.m * (len - 1) + fitHighs.c, color: "#ef4444", style: "solid" },
            { x1: baseIdx, y1: supLevel, x2: len - 1, y2: supLevel, color: "#3b82f6", style: "solid" },
          ]
        )
      );
    }
    // Broadening Wedge / Megaphone: Highs rising, Lows falling (diverging)
    else if (normHighSlope > slopeThreshold && normLowSlope < -slopeThreshold) {
      const resEnd = fitHighs.m * (len - 1) + fitHighs.c;
      const supEnd = fitLows.m * (len - 1) + fitLows.c;
      const isBullBias = currentPrice >= (resEnd + supEnd) / 2;
      const entry = isBullBias ? resEnd : supEnd;
      const target = isBullBias ? resEnd + (resEnd - supEnd) * 0.65 : supEnd - (resEnd - supEnd) * 0.65;
      const stopLoss = isBullBias ? supEnd - slPad : resEnd + slPad;

      patterns.push(
        createPattern(
          "Broadening Wedge",
          0.74,
          entry,
          target,
          stopLoss,
          [
            { index: recentHighs[0].index, price: recentHighs[0].price, label: "Upper Start" },
            { index: lastHighIdx, price: recentHighs[2].price, label: "Upper Expand" },
            { index: recentLows[0].index, price: recentLows[0].price, label: "Lower Start" },
            { index: lastLowIdx, price: recentLows[2].price, label: "Lower Expand" },
          ],
          [
            { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: resEnd, color: "#f59e0b", style: "solid" },
            { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: supEnd, color: "#f59e0b", style: "solid" },
          ]
        )
      );
    }
    // Rising Wedge vs Ascending Channel
    else if (normHighSlope > slopeThreshold * 0.7 && normLowSlope > slopeThreshold * 0.7) {
      const slopeRatio = normLowSlope / (normHighSlope || 0.0001);
      if (slopeRatio > 1.3) {
        // Rising Wedge (converging upward)
        const entry = fitLows.m * (len - 1) + fitLows.c;
        const target = entry - spanHeight;
        const stopLoss = recentHighs[2].price + slPad;

        patterns.push(
          createPattern(
            "Rising Wedge",
            0.78,
            entry,
            target,
            stopLoss,
            [
              { index: lastHighIdx, price: recentHighs[2].price, label: "Wedge Top" },
              { index: lastLowIdx, price: recentLows[2].price, label: "Wedge Base" },
            ],
            [
              { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: fitHighs.m * (len - 1) + fitHighs.c, color: "#f59e0b", style: "solid" },
              { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: fitLows.m * (len - 1) + fitLows.c, color: "#f59e0b", style: "solid" },
            ]
          )
        );
      } else if (slopeRatio >= 0.7 && slopeRatio <= 1.3) {
        // Ascending Channel (parallel upward lines)
        const topNow = fitHighs.m * (len - 1) + fitHighs.c;
        const botNow = fitLows.m * (len - 1) + fitLows.c;
        const entry = botNow + tightPad;
        const target = topNow;
        const stopLoss = botNow - slPad;

        patterns.push(
          createPattern(
            "Ascending Channel",
            0.76,
            entry,
            target,
            stopLoss,
            [
              { index: recentHighs[0].index, price: recentHighs[0].price, label: "Channel Top 1" },
              { index: lastHighIdx, price: recentHighs[2].price, label: "Channel Top 2" },
              { index: recentLows[0].index, price: recentLows[0].price, label: "Channel Base 1" },
              { index: lastLowIdx, price: recentLows[2].price, label: "Channel Base 2" },
            ],
            [
              { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: topNow, color: "#10b981", style: "solid" },
              { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: botNow, color: "#10b981", style: "solid" },
            ]
          )
        );
      }
    }
    // Falling Wedge vs Descending Channel
    else if (normHighSlope < -slopeThreshold * 0.7 && normLowSlope < -slopeThreshold * 0.7) {
      const slopeRatio = Math.abs(normHighSlope) / (Math.abs(normLowSlope) || 0.0001);
      if (slopeRatio > 1.3) {
        // Falling Wedge (converging downward, bullish reversal)
        const entry = fitHighs.m * (len - 1) + fitHighs.c;
        const target = entry + spanHeight;
        const stopLoss = recentLows[2].price - slPad;

        patterns.push(
          createPattern(
            "Falling Wedge",
            0.83,
            entry,
            target,
            stopLoss,
            [
              { index: lastHighIdx, price: recentHighs[2].price, label: "Wedge Top" },
              { index: lastLowIdx, price: recentLows[2].price, label: "Wedge Base" },
            ],
            [
              { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: fitHighs.m * (len - 1) + fitHighs.c, color: "#10b981", style: "solid" },
              { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: fitLows.m * (len - 1) + fitLows.c, color: "#10b981", style: "solid" },
            ]
          )
        );
      } else if (slopeRatio >= 0.7 && slopeRatio <= 1.3) {
        // Descending Channel (parallel downward lines)
        const topNow = fitHighs.m * (len - 1) + fitHighs.c;
        const botNow = fitLows.m * (len - 1) + fitLows.c;
        const entry = topNow - tightPad;
        const target = botNow;
        const stopLoss = topNow + slPad;

        patterns.push(
          createPattern(
            "Descending Channel",
            0.75,
            entry,
            target,
            stopLoss,
            [
              { index: recentHighs[0].index, price: recentHighs[0].price, label: "Channel Top 1" },
              { index: lastHighIdx, price: recentHighs[2].price, label: "Channel Top 2" },
              { index: recentLows[0].index, price: recentLows[0].price, label: "Channel Base 1" },
              { index: lastLowIdx, price: recentLows[2].price, label: "Channel Base 2" },
            ],
            [
              { x1: baseIdx, y1: fitHighs.m * baseIdx + fitHighs.c, x2: len - 1, y2: topNow, color: "#ef4444", style: "solid" },
              { x1: baseIdx, y1: fitLows.m * baseIdx + fitLows.c, x2: len - 1, y2: botNow, color: "#ef4444", style: "solid" },
            ]
          )
        );
      }
    }
    // Bullish / Bearish Rectangle: Both resistance & support essentially horizontal
    else if (Math.abs(normHighSlope) <= flatThreshold && Math.abs(normLowSlope) <= flatThreshold) {
      const boxTop = (recentHighs[0].price + recentHighs[1].price + recentHighs[2].price) / 3;
      const boxBot = (recentLows[0].price + recentLows[1].price + recentLows[2].price) / 3;
      const boxHeight = boxTop - boxBot;
      if (boxHeight / boxTop > 0.015 * volScale && boxHeight / boxTop < 0.14) {
        const preStartIdx = Math.max(0, baseIdx - 12);
        const priorTrendUp = candles[baseIdx].close >= candles[preStartIdx].close;
        const rectType: ChartPatternType = priorTrendUp ? "Bullish Rectangle" : "Bearish Rectangle";
        const entry = priorTrendUp ? boxTop : boxBot;
        const target = priorTrendUp ? boxTop + boxHeight : boxBot - boxHeight;
        const stopLoss = priorTrendUp ? boxBot - slPad : boxTop + slPad;

        patterns.push(
          createPattern(
            rectType,
            0.78,
            entry,
            target,
            stopLoss,
            [
              { index: recentHighs[0].index, price: boxTop, label: "Range High" },
              { index: recentLows[2].index, price: boxBot, label: "Range Low" },
            ],
            [
              { x1: baseIdx, y1: boxTop, x2: len - 1, y2: boxTop, color: "#3b82f6", style: "solid" },
              { x1: baseIdx, y1: boxBot, x2: len - 1, y2: boxBot, color: "#3b82f6", style: "solid" },
            ]
          )
        );
      }
    }
  }

  // 5. BULLISH / BEARISH FLAGS & PENNANTS (Pole + Consolidation)
  if (len >= 25) {
    const poleStartIdx = len - 18;
    const consolStartIdx = len - 8;
    const poleStartPrice = candles[poleStartIdx].close;
    const poleEndPrice = candles[consolStartIdx].close;
    const poleReturn = (poleEndPrice - poleStartPrice) / poleStartPrice;

    if (Math.abs(poleReturn) > 0.09 * volScale) {
      const consol = candles.slice(consolStartIdx);
      const maxHigh = Math.max(...consol.map((c) => c.high));
      const minLow = Math.min(...consol.map((c) => c.low));
      const consolHeight = maxHigh - minLow;
      const poleAbs = Math.abs(poleEndPrice - poleStartPrice);

      if (consolHeight < poleAbs * 0.55) {
        const firstHalfRange = Math.max(...consol.slice(0, 4).map((c) => c.high)) - Math.min(...consol.slice(0, 4).map((c) => c.low));
        const secondHalfRange = Math.max(...consol.slice(4).map((c) => c.high)) - Math.min(...consol.slice(4).map((c) => c.low));
        const isPennant = secondHalfRange < firstHalfRange * 0.72;
        const isBull = poleReturn > 0;

        const patternName: ChartPatternType = isBull
          ? isPennant
            ? "Bullish Pennant"
            : "Bullish Flag"
          : isPennant
          ? "Bearish Pennant"
          : "Bearish Flag";

        const entry = isBull ? maxHigh : minLow;
        const target = isBull ? entry + poleAbs : entry - poleAbs;
        const stopLoss = isBull ? minLow - slPad : maxHigh + slPad;

        patterns.push(
          createPattern(
            patternName,
            0.85,
            entry,
            target,
            stopLoss,
            [
              { index: poleStartIdx, price: poleStartPrice, label: "Pole Start" },
              { index: consolStartIdx, price: poleEndPrice, label: "Pole Peak" },
              { index: len - 1, price: currentPrice, label: "Break Trigger" },
            ],
            [
              { x1: poleStartIdx, y1: poleStartPrice, x2: consolStartIdx, y2: poleEndPrice, color: "#3b82f6", style: "solid" },
              { x1: consolStartIdx, y1: maxHigh, x2: len - 1, y2: isPennant ? (maxHigh + minLow) / 2 + consolHeight * 0.15 : maxHigh, color: "#ef4444", style: "dashed" },
              { x1: consolStartIdx, y1: minLow, x2: len - 1, y2: isPennant ? (maxHigh + minLow) / 2 - consolHeight * 0.15 : minLow, color: "#10b981", style: "dashed" },
            ]
          )
        );
      }
    }
  }

  // 6. CUP AND HANDLE & ROUNDING BOTTOM / ROUNDING TOP
  if (len >= 40) {
    const windowStart = Math.max(0, len - 55);
    const slice = candles.slice(windowStart);
    const sLen = slice.length;
    const leftIdxRel = slice.slice(0, Math.floor(sLen * 0.25)).reduce((best, c, i, arr) => (c.high > arr[best].high ? i : best), 0);
    const midStart = Math.floor(sLen * 0.25);
    const midEnd = Math.floor(sLen * 0.72);
    let bottomRel = midStart;
    for (let i = midStart; i < midEnd; i++) {
      if (slice[i].low < slice[bottomRel].low) bottomRel = i;
    }
    const rightSlice = slice.slice(midEnd, sLen - 4);
    if (rightSlice.length >= 4) {
      let rightRel = midEnd;
      for (let i = midEnd; i < sLen - 4; i++) {
        if (slice[i].high > slice[rightRel].high) rightRel = i;
      }

      const leftRim = slice[leftIdxRel].high;
      const cupBottom = slice[bottomRel].low;
      const rightRim = slice[rightRel].high;
      const rimDiff = Math.abs(leftRim - rightRim) / leftRim;
      const cupDepth = (leftRim - cupBottom) / leftRim;

      if (rimDiff < 0.045 && cupDepth > 0.06 * volScale && cupDepth < 0.35) {
        const handleSlice = slice.slice(rightRel);
        const handleLow = Math.min(...handleSlice.map((c) => c.low));
        const handleDepth = (rightRim - handleLow) / (rightRim - cupBottom || 1);

        if (handleSlice.length >= 3 && handleDepth > 0.05 && handleDepth < 0.45 && currentPrice >= handleLow) {
          const entry = rightRim;
          const target = rightRim + (rightRim - cupBottom);
          const stopLoss = handleLow - slPad;

          patterns.push(
            createPattern(
              "Cup and Handle",
              0.87 - rimDiff * 2,
              entry,
              target,
              stopLoss,
              [
                { index: windowStart + leftIdxRel, price: leftRim, label: "Left Rim" },
                { index: windowStart + bottomRel, price: cupBottom, label: "Cup Base" },
                { index: windowStart + rightRel, price: rightRim, label: "Right Rim" },
                { index: len - 1, price: handleLow, label: "Handle Low" },
              ],
              [
                { x1: windowStart + leftIdxRel, y1: leftRim, x2: windowStart + bottomRel, y2: cupBottom, color: "#10b981", style: "dashed" },
                { x1: windowStart + bottomRel, y1: cupBottom, x2: windowStart + rightRel, y2: rightRim, color: "#10b981", style: "dashed" },
                { x1: windowStart + leftIdxRel, y1: rightRim, x2: len - 1, y2: rightRim, color: "#3b82f6", style: "solid" },
              ]
            )
          );
        } else {
          // Rounding Bottom
          const entry = rightRim;
          const target = rightRim + (rightRim - cupBottom) * 0.9;
          const stopLoss = cupBottom - slPad;
          patterns.push(
            createPattern(
              "Rounding Bottom",
              0.8,
              entry,
              target,
              stopLoss,
              [
                { index: windowStart + leftIdxRel, price: leftRim, label: "Curve Left" },
                { index: windowStart + bottomRel, price: cupBottom, label: "Saucer Low" },
                { index: windowStart + rightRel, price: rightRim, label: "Curve Right" },
              ],
              [
                { x1: windowStart + leftIdxRel, y1: leftRim, x2: windowStart + bottomRel, y2: cupBottom, color: "#10b981", style: "dashed" },
                { x1: windowStart + bottomRel, y1: cupBottom, x2: windowStart + rightRel, y2: rightRim, color: "#10b981", style: "dashed" },
              ]
            )
          );
        }
      }
    }

    // Rounding Top (inverted saucer)
    const leftLowRel = slice.slice(0, Math.floor(sLen * 0.25)).reduce((best, c, i, arr) => (c.low < arr[best].low ? i : best), 0);
    let domeTopRel = midStart;
    for (let i = midStart; i < midEnd; i++) {
      if (slice[i].high > slice[domeTopRel].high) domeTopRel = i;
    }
    const rightLowSlice = slice.slice(midEnd);
    if (rightLowSlice.length >= 4) {
      let rightLowRel = midEnd;
      for (let i = midEnd; i < sLen; i++) {
        if (slice[i].low < slice[rightLowRel].low) rightLowRel = i;
      }
      const leftBase = slice[leftLowRel].low;
      const domePeak = slice[domeTopRel].high;
      const rightBase = slice[rightLowRel].low;
      const baseDiff = Math.abs(leftBase - rightBase) / leftBase;
      const domeHeight = (domePeak - leftBase) / domePeak;

      if (baseDiff < 0.045 && domeHeight > 0.06 * volScale && domeHeight < 0.35 && currentPrice <= rightBase * 1.05) {
        const entry = rightBase;
        const target = rightBase - (domePeak - rightBase) * 0.9;
        const stopLoss = domePeak + slPad;
        patterns.push(
          createPattern(
            "Rounding Top",
            0.78 - baseDiff * 2,
            entry,
            target,
            stopLoss,
            [
              { index: windowStart + leftLowRel, price: leftBase, label: "Left Base" },
              { index: windowStart + domeTopRel, price: domePeak, label: "Dome Peak" },
              { index: windowStart + rightLowRel, price: rightBase, label: "Right Base" },
            ],
            [
              { x1: windowStart + leftLowRel, y1: leftBase, x2: windowStart + domeTopRel, y2: domePeak, color: "#ef4444", style: "dashed" },
              { x1: windowStart + domeTopRel, y1: domePeak, x2: windowStart + rightLowRel, y2: rightBase, color: "#ef4444", style: "dashed" },
            ]
          )
        );
      }
    }
  }

  // 7. DIAMOND TOP & DIAMOND BOTTOM
  if (len >= 32) {
    const startIdx = len - 28;
    const firstHalf = candles.slice(startIdx, startIdx + 14);
    const secondHalf = candles.slice(startIdx + 14);
    const range1Start = Math.max(...firstHalf.slice(0, 5).map((c) => c.high)) - Math.min(...firstHalf.slice(0, 5).map((c) => c.low));
    const rangeMid = Math.max(...candles.slice(startIdx + 9, startIdx + 19).map((c) => c.high)) - Math.min(...candles.slice(startIdx + 9, startIdx + 19).map((c) => c.low));
    const range2End = Math.max(...secondHalf.slice(-5).map((c) => c.high)) - Math.min(...secondHalf.slice(-5).map((c) => c.low));

    if (rangeMid > range1Start * 1.45 && rangeMid > range2End * 1.45) {
      const priorUp = candles[startIdx].close > candles[Math.max(0, startIdx - 12)].close;
      const dHigh = Math.max(...candles.slice(startIdx).map((c) => c.high));
      const dLow = Math.min(...candles.slice(startIdx).map((c) => c.low));
      const midIdx = startIdx + 14;
      const diamondType: ChartPatternType = priorUp ? "Diamond Top" : "Diamond Bottom";
      const entry = priorUp ? dLow : dHigh;
      const target = priorUp ? dLow - (dHigh - dLow) * 0.8 : dHigh + (dHigh - dLow) * 0.8;
      const stopLoss = priorUp ? dHigh + slPad : dLow - slPad;

      patterns.push(
        createPattern(
          diamondType,
          0.77,
          entry,
          target,
          stopLoss,
          [
            { index: startIdx, price: candles[startIdx].close, label: "Apex Left" },
            { index: midIdx, price: dHigh, label: "Diamond High" },
            { index: midIdx, price: dLow, label: "Diamond Low" },
            { index: len - 1, price: currentPrice, label: "Apex Right" },
          ],
          [
            { x1: startIdx, y1: candles[startIdx].close, x2: midIdx, y2: dHigh, color: "#a855f7", style: "solid" },
            { x1: midIdx, y1: dHigh, x2: len - 1, y2: currentPrice, color: "#a855f7", style: "solid" },
            { x1: startIdx, y1: candles[startIdx].close, x2: midIdx, y2: dLow, color: "#a855f7", style: "solid" },
            { x1: midIdx, y1: dLow, x2: len - 1, y2: currentPrice, color: "#a855f7", style: "solid" },
          ]
        )
      );
    }
  }

  // 8. BUMP AND RUN, V PATTERN & DEAD CAT BOUNCE
  if (len >= 30) {
    // V Pattern: Sharp drop >= 9% followed by rapid V-recovery >= 75% of drop
    const vStart = len - 22;
    const vWindow = candles.slice(vStart);
    let minRel = 0;
    for (let i = 1; i < vWindow.length - 3; i++) {
      if (vWindow[i].low < vWindow[minRel].low) minRel = i;
    }
    if (minRel >= 4 && minRel <= vWindow.length - 4) {
      const leftPeak = Math.max(...vWindow.slice(0, minRel).map((c) => c.high));
      const vLow = vWindow[minRel].low;
      const dropPct = (leftPeak - vLow) / leftPeak;
      const recoveryRatio = (currentPrice - vLow) / (leftPeak - vLow || 1);
      if (dropPct > 0.085 * volScale && recoveryRatio > 0.72) {
        const entry = leftPeak;
        const target = leftPeak + (leftPeak - vLow) * 0.65;
        const stopLoss = vLow - slPad;
        patterns.push(
          createPattern(
            "V Pattern",
            0.76,
            entry,
            target,
            stopLoss,
            [
              { index: vStart, price: leftPeak, label: "Drop Origin" },
              { index: vStart + minRel, price: vLow, label: "V-Pivot" },
              { index: len - 1, price: currentPrice, label: "Recovery" },
            ],
            [
              { x1: vStart, y1: leftPeak, x2: vStart + minRel, y2: vLow, color: "#10b981", style: "solid" },
              { x1: vStart + minRel, y1: vLow, x2: len - 1, y2: currentPrice, color: "#10b981", style: "solid" },
            ]
          )
        );
      }
    }

    // Dead Cat Bounce: Steep drop, modest bounce 20-55%, then rolling lower
    const dcStart = len - 24;
    const dcSlice = candles.slice(dcStart);
    const dcPeak = Math.max(...dcSlice.slice(0, 6).map((c) => c.high));
    let dcTroughRel = 6;
    for (let i = 6; i < dcSlice.length - 4; i++) {
      if (dcSlice[i].low < dcSlice[dcTroughRel].low) dcTroughRel = i;
    }
    const dcTrough = dcSlice[dcTroughRel].low;
    const bounceHigh = Math.max(...dcSlice.slice(dcTroughRel + 1).map((c) => c.high));
    const dropFrac = (dcPeak - dcTrough) / dcPeak;
    const bounceFrac = (bounceHigh - dcTrough) / (dcPeak - dcTrough || 1);

    if (dropFrac > 0.11 * volScale && bounceFrac >= 0.2 && bounceFrac <= 0.55 && currentPrice < bounceHigh * (1 - 0.03 * volScale)) {
      const entry = dcTrough;
      const target = dcTrough - (dcPeak - dcTrough) * 0.45;
      const stopLoss = bounceHigh + slPad;
      patterns.push(
        createPattern(
          "Dead Cat Bounce",
          0.74,
          entry,
          target,
          stopLoss,
          [
            { index: dcStart, price: dcPeak, label: "Selloff High" },
            { index: dcStart + dcTroughRel, price: dcTrough, label: "First Low" },
            { index: len - 2, price: bounceHigh, label: "Weak Bounce" },
          ],
          [
            { x1: dcStart, y1: dcPeak, x2: dcStart + dcTroughRel, y2: dcTrough, color: "#ef4444", style: "solid" },
            { x1: dcStart + dcTroughRel, y1: dcTrough, x2: len - 2, y2: bounceHigh, color: "#f59e0b", style: "dashed" },
          ]
        )
      );
    }

    // Bump and Run Reversal: Gentle lead-in trend followed by steep parabolic run & breakdown
    const leadStart = len - 28;
    const leadEnd = len - 14;
    const leadSlope = (candles[leadEnd].close - candles[leadStart].close) / Math.max(1, leadEnd - leadStart);
    const bumpPeakIdx = candles
      .slice(leadEnd, len - 2)
      .reduce((best, c, idx, arr) => (c.high > arr[best].high ? idx : best), 0) + leadEnd;
    const bumpPeak = candles[bumpPeakIdx].high;
    const projectedLeadAtBump = candles[leadStart].close + leadSlope * (bumpPeakIdx - leadStart);
    const leadAngle = leadSlope / avgPrice;

    if (
      leadAngle > 0.0005 * volScale &&
      leadAngle < 0.006 &&
      (bumpPeak - projectedLeadAtBump) / projectedLeadAtBump > 0.075 * volScale &&
      currentPrice < bumpPeak * (1 - 0.04 * volScale)
    ) {
      const leadNow = candles[leadStart].close + leadSlope * (len - 1 - leadStart);
      const entry = leadNow;
      const target = leadNow - (bumpPeak - projectedLeadAtBump);
      const stopLoss = bumpPeak + slPad;
      patterns.push(
        createPattern(
          "Bump and Run",
          0.77,
          entry,
          target,
          stopLoss,
          [
            { index: leadStart, price: candles[leadStart].close, label: "Lead-In" },
            { index: bumpPeakIdx, price: bumpPeak, label: "Bump Peak" },
            { index: len - 1, price: currentPrice, label: "Run Phase" },
          ],
          [
            { x1: leadStart, y1: candles[leadStart].close, x2: len - 1, y2: leadNow, color: "#3b82f6", style: "solid" },
            { x1: leadEnd, y1: candles[leadEnd].close, x2: bumpPeakIdx, y2: bumpPeak, color: "#ef4444", style: "dashed" },
          ]
        )
      );
    }
  }

  // 9. PIPE TOP / PIPE BOTTOM & TOWER TOP / TOWER BOTTOM
  if (len >= 12) {
    const cPrev = candles[len - 2];
    const cLast = candles[len - 1];
    const prevRange = cPrev.high - cPrev.low;
    const lastRange = cLast.high - cLast.low;

    // Pipe Top: Two adjacent tall spikes >= 1.6x avgRange near local highs
    const recent15High = Math.max(...candles.slice(-15).map((c) => c.high));
    const recent15Low = Math.min(...candles.slice(-15).map((c) => c.low));

    if (prevRange > avgRange * 1.55 && lastRange > avgRange * 1.55) {
      if (Math.max(cPrev.high, cLast.high) >= recent15High - tightPad && cPrev.close > cPrev.open && cLast.close < cLast.open) {
        const pipeLow = Math.min(cPrev.low, cLast.low);
        const pipeHigh = Math.max(cPrev.high, cLast.high);
        patterns.push(
          createPattern(
            "Pipe Top",
            0.76,
            pipeLow,
            pipeLow - (pipeHigh - pipeLow) * 1.2,
            pipeHigh + slPad,
            [
              { index: len - 2, price: cPrev.high, label: "Pipe 1" },
              { index: len - 1, price: cLast.high, label: "Pipe 2" },
            ],
            [{ x1: len - 2, y1: pipeLow, x2: len - 1, y2: pipeLow, color: "#ef4444", style: "solid" }]
          )
        );
      } else if (Math.min(cPrev.low, cLast.low) <= recent15Low + tightPad && cPrev.close < cPrev.open && cLast.close > cLast.open) {
        const pipeLow = Math.min(cPrev.low, cLast.low);
        const pipeHigh = Math.max(cPrev.high, cLast.high);
        patterns.push(
          createPattern(
            "Pipe Bottom",
            0.77,
            pipeHigh,
            pipeHigh + (pipeHigh - pipeLow) * 1.2,
            pipeLow - slPad,
            [
              { index: len - 2, price: cPrev.low, label: "Pipe 1" },
              { index: len - 1, price: cLast.low, label: "Pipe 2" },
            ],
            [{ x1: len - 2, y1: pipeHigh, x2: len - 1, y2: pipeHigh, color: "#10b981", style: "solid" }]
          )
        );
      }
    }

    // Tower Top / Tower Bottom: Large candle -> 3-5 small consolidation candles -> large opposite candle
    const towerStart = candles[len - 6];
    const towerMid = candles.slice(len - 5, len - 1);
    const towerEnd = candles[len - 1];
    const startBody = towerStart.close - towerStart.open;
    const endBody = towerEnd.close - towerEnd.open;
    const midMaxBody = Math.max(...towerMid.map((c) => Math.abs(c.close - c.open)));

    if (Math.abs(startBody) > avgRange * 1.1 && Math.abs(endBody) > avgRange * 1.1 && midMaxBody < avgRange * 0.65) {
      if (startBody > 0 && endBody < 0) {
        const highMark = Math.max(...candles.slice(len - 6).map((c) => c.high));
        const lowMark = Math.min(towerStart.open, towerEnd.close);
        patterns.push(
          createPattern(
            "Tower Top",
            0.75,
            lowMark,
            lowMark - (highMark - lowMark),
            highMark + slPad,
            [
              { index: len - 6, price: towerStart.high, label: "Left Tower" },
              { index: len - 1, price: towerEnd.close, label: "Right Tower" },
            ],
            [{ x1: len - 6, y1: highMark, x2: len - 1, y2: highMark, color: "#ef4444", style: "dashed" }]
          )
        );
      } else if (startBody < 0 && endBody > 0) {
        const lowMark = Math.min(...candles.slice(len - 6).map((c) => c.low));
        const highMark = Math.max(towerStart.open, towerEnd.close);
        patterns.push(
          createPattern(
            "Tower Bottom",
            0.76,
            highMark,
            highMark + (highMark - lowMark),
            lowMark - slPad,
            [
              { index: len - 6, price: towerStart.low, label: "Left Tower" },
              { index: len - 1, price: towerEnd.close, label: "Right Tower" },
            ],
            [{ x1: len - 6, y1: lowMark, x2: len - 1, y2: lowMark, color: "#10b981", style: "dashed" }]
          )
        );
      }
    }
  }

  // 10. MORNING STAR, EVENING STAR, KICKER, ISLAND REVERSAL & GAPS PATTERN
  if (len >= 5) {
    const b1 = candles[len - 3];
    const b2 = candles[len - 2];
    const b3 = candles[len - 1];
    const body1 = b1.close - b1.open;
    const body2 = Math.abs(b2.close - b2.open);
    const body3 = b3.close - b3.open;

    // Morning Star (Bullish 3-candle reversal)
    if (body1 < -avgRange * 0.8 && body2 < avgRange * 0.45 && body3 > avgRange * 0.8 && b3.close > (b1.open + b1.close) / 2) {
      const starLow = Math.min(b1.low, b2.low, b3.low);
      patterns.push(
        createPattern(
          "Morning Star",
          0.81,
          b3.close,
          b3.close + (b1.open - starLow) * 1.3,
          starLow - slPad,
          [
            { index: len - 3, price: b1.low, label: "Bar 1" },
            { index: len - 2, price: b2.low, label: "Star" },
            { index: len - 1, price: b3.close, label: "Confirm" },
          ],
          [{ x1: len - 3, y1: starLow, x2: len - 1, y2: starLow, color: "#10b981", style: "dashed" }]
        )
      );
    }

    // Evening Star (Bearish 3-candle reversal)
    if (body1 > avgRange * 0.8 && body2 < avgRange * 0.45 && body3 < -avgRange * 0.8 && b3.close < (b1.open + b1.close) / 2) {
      const starHigh = Math.max(b1.high, b2.high, b3.high);
      patterns.push(
        createPattern(
          "Evening Star",
          0.8,
          b3.close,
          b3.close - (starHigh - b1.open) * 1.3,
          starHigh + slPad,
          [
            { index: len - 3, price: b1.high, label: "Bar 1" },
            { index: len - 2, price: b2.high, label: "Star" },
            { index: len - 1, price: b3.close, label: "Confirm" },
          ],
          [{ x1: len - 3, y1: starHigh, x2: len - 1, y2: starHigh, color: "#ef4444", style: "dashed" }]
        )
      );
    }

    // Kicker Pattern (sharp gap + opposite momentum candle)
    const prev = candles[len - 2];
    const curr = candles[len - 1];
    const prevBear = prev.close < prev.open - avgRange * 0.5;
    const prevBull = prev.close > prev.open + avgRange * 0.5;
    if (prevBear && curr.open > prev.open && curr.close > curr.open + avgRange * 0.7) {
      patterns.push(
        createPattern(
          "Kicker Pattern",
          0.82,
          curr.close,
          curr.close + avgRange * 3.5,
          curr.low - slPad,
          [
            { index: len - 2, price: prev.open, label: "Prior Bear" },
            { index: len - 1, price: curr.close, label: "Bull Kicker" },
          ],
          [{ x1: len - 2, y1: prev.open, x2: len - 1, y2: curr.open, color: "#10b981", style: "solid" }]
        )
      );
    } else if (prevBull && curr.open < prev.open && curr.close < curr.open - avgRange * 0.7) {
      patterns.push(
        createPattern(
          "Kicker Pattern",
          0.81,
          curr.close,
          curr.close - avgRange * 3.5,
          curr.high + slPad,
          [
            { index: len - 2, price: prev.open, label: "Prior Bull" },
            { index: len - 1, price: curr.close, label: "Bear Kicker" },
          ],
          [{ x1: len - 2, y1: prev.open, x2: len - 1, y2: curr.open, color: "#ef4444", style: "solid" }]
        )
      );
    }

    // Island Reversal & Gaps Pattern
    for (let k = len - 1; k >= Math.max(4, len - 5); k--) {
      const gapUpPct = (candles[k].low - candles[k - 1].high) / candles[k - 1].high;
      const gapDownPct = (candles[k - 1].low - candles[k].high) / candles[k - 1].low;
      if (gapUpPct > 0.015 * volScale) {
        const gapSize = Math.max(avgRange * 2, candles[k].low - candles[k - 1].high);
        patterns.push(
          createPattern(
            "Gaps Pattern",
            0.74,
            candles[k].close,
            candles[k].close + gapSize * 1.8,
            candles[k - 1].high - slPad,
            [
              { index: k - 1, price: candles[k - 1].high, label: "Gap Bottom" },
              { index: k, price: candles[k].low, label: "Gap Top" },
            ],
            [{ x1: k - 1, y1: candles[k - 1].high, x2: len - 1, y2: candles[k - 1].high, color: "#10b981", style: "dashed" }]
          )
        );
        break;
      } else if (gapDownPct > 0.015 * volScale) {
        const gapSize = Math.max(avgRange * 2, candles[k - 1].low - candles[k].high);
        patterns.push(
          createPattern(
            "Gaps Pattern",
            0.73,
            candles[k].close,
            candles[k].close - gapSize * 1.8,
            candles[k - 1].low + slPad,
            [
              { index: k - 1, price: candles[k - 1].low, label: "Gap Top" },
              { index: k, price: candles[k].high, label: "Gap Bottom" },
            ],
            [{ x1: k - 1, y1: candles[k - 1].low, x2: len - 1, y2: candles[k - 1].low, color: "#ef4444", style: "dashed" }]
          )
        );
        break;
      }
    }

    // Island Reversal check across last 10 bars
    for (let g1 = len - 8; g1 <= len - 3; g1++) {
      if (g1 < 1) continue;
      const upGap = candles[g1].low > candles[g1 - 1].high * (1 + 0.008 * volScale);
      const downGapOut = candles[len - 1].high < candles[len - 2].low * (1 - 0.008 * volScale);
      const downGap = candles[g1].high < candles[g1 - 1].low * (1 - 0.008 * volScale);
      const upGapOut = candles[len - 1].low > candles[len - 2].high * (1 + 0.008 * volScale);

      if (upGap && downGapOut) {
        const islandTop = Math.max(...candles.slice(g1, len - 1).map((c) => c.high));
        patterns.push(
          createPattern(
            "Island Reversal",
            0.79,
            currentPrice,
            currentPrice - Math.max(avgRange * 3, islandTop - currentPrice),
            islandTop + slPad,
            [
              { index: g1, price: candles[g1].high, label: "Island Start" },
              { index: len - 1, price: currentPrice, label: "Gap Exit" },
            ],
            [{ x1: g1, y1: islandTop, x2: len - 2, y2: islandTop, color: "#ef4444", style: "dashed" }]
          )
        );
        break;
      } else if (downGap && upGapOut) {
        const islandBot = Math.min(...candles.slice(g1, len - 1).map((c) => c.low));
        patterns.push(
          createPattern(
            "Island Reversal",
            0.8,
            currentPrice,
            currentPrice + Math.max(avgRange * 3, currentPrice - islandBot),
            islandBot - slPad,
            [
              { index: g1, price: candles[g1].low, label: "Island Start" },
              { index: len - 1, price: currentPrice, label: "Gap Exit" },
            ],
            [{ x1: g1, y1: islandBot, x2: len - 2, y2: islandBot, color: "#10b981", style: "dashed" }]
          )
        );
        break;
      }
    }
  }

  // 11. BULL TRAP & BEAR TRAP (False breakout / breakdown that snaps back inside range)
  if (len >= 20) {
    const refSlice = candles.slice(len - 20, len - 3);
    const refHigh = Math.max(...refSlice.map((c) => c.high));
    const refLow = Math.min(...refSlice.map((c) => c.low));
    const recent3 = candles.slice(len - 3, len - 1);
    const recentPeak = Math.max(...recent3.map((c) => c.high));
    const recentTrough = Math.min(...recent3.map((c) => c.low));

    if (recentPeak > refHigh * (1 + 0.006 * volScale) && currentPrice < refHigh * (1 - 0.004 * volScale)) {
      patterns.push(
        createPattern(
          "Bull Trap",
          0.79,
          refHigh,
          refHigh - (refHigh - refLow) * 0.65,
          recentPeak + slPad,
          [
            { index: len - 3, price: recentPeak, label: "False Break" },
            { index: len - 1, price: currentPrice, label: "Reversal" },
          ],
          [{ x1: len - 20, y1: refHigh, x2: len - 1, y2: refHigh, color: "#ef4444", style: "solid" }]
        )
      );
    } else if (recentTrough < refLow * (1 - 0.006 * volScale) && currentPrice > refLow * (1 + 0.004 * volScale)) {
      patterns.push(
        createPattern(
          "Bear Trap",
          0.81,
          refLow,
          refLow + (refHigh - refLow) * 0.65,
          recentTrough - slPad,
          [
            { index: len - 3, price: recentTrough, label: "False Drop" },
            { index: len - 1, price: currentPrice, label: "Snapback" },
          ],
          [{ x1: len - 20, y1: refLow, x2: len - 1, y2: refLow, color: "#10b981", style: "solid" }]
        )
      );
    }
  }

  // 12. SUPPORT / RESISTANCE BREAKOUTS
  if (highs.length >= 2) {
    const lastHP1 = highs[highs.length - 2];
    const lastHP2 = highs[highs.length - 1];
    if (Math.abs(lastHP1.price - lastHP2.price) / lastHP1.price < 0.014) {
      const resLevel = (lastHP1.price + lastHP2.price) / 2;
      if (currentPrice > resLevel * (1 + 0.004 * volScale)) {
        const moveRoom = Math.max(avgRange * 3, Math.abs(currentPrice - resLevel) * 2);
        patterns.push(
          createPattern(
            "Resistance Breakout",
            0.78,
            currentPrice,
            currentPrice + moveRoom,
            resLevel - slPad,
            [
              { index: lastHP1.index, price: lastHP1.price, label: "R-Touch 1" },
              { index: lastHP2.index, price: lastHP2.price, label: "R-Touch 2" },
            ],
            [{ x1: lastHP1.index, y1: resLevel, x2: len - 1, y2: resLevel, color: "#10b981", style: "solid" }]
          )
        );
      }
    }
  }

  if (lows.length >= 2) {
    const lastLP1 = lows[lows.length - 2];
    const lastLP2 = lows[lows.length - 1];
    if (Math.abs(lastLP1.price - lastLP2.price) / lastLP1.price < 0.014) {
      const supLevel = (lastLP1.price + lastLP2.price) / 2;
      if (currentPrice < supLevel * (1 - 0.004 * volScale)) {
        const moveRoom = Math.max(avgRange * 3, Math.abs(supLevel - currentPrice) * 2);
        patterns.push(
          createPattern(
            "Support Breakout",
            0.75,
            currentPrice,
            currentPrice - moveRoom,
            supLevel + slPad,
            [
              { index: lastLP1.index, price: lastLP1.price, label: "S-Touch 1" },
              { index: lastLP2.index, price: lastLP2.price, label: "S-Touch 2" },
            ],
            [{ x1: lastLP1.index, y1: supLevel, x2: len - 1, y2: supLevel, color: "#ef4444", style: "solid" }]
          )
        );
      }
    }
  }

  // Fallback: ensure stocks without a stronger setup surface their nearest key breakout channel
  if (patterns.length === 0 && highs.length >= 1 && lows.length >= 1) {
    const h1 = highs[highs.length - 1];
    const l1 = lows[lows.length - 1];
    const resLev = h1.price;
    const supLev = l1.price;
    if (resLev > supLev) {
      const isNearTop = currentPrice - supLev > resLev - currentPrice;
      const target = isNearTop ? resLev + (resLev - supLev) * 1.2 : supLev - (resLev - supLev) * 1.2;
      const stop = isNearTop ? supLev - slPad : resLev + slPad;

      patterns.push(
        createPattern(
          isNearTop ? "Resistance Breakout" : "Support Breakout",
          0.7,
          isNearTop ? resLev : supLev,
          target,
          stop,
          [
            { index: l1.index, price: supLev, label: "Key Support" },
            { index: h1.index, price: resLev, label: "Key Resistance" },
          ],
          [
            { x1: l1.index, y1: supLev, x2: len - 1, y2: supLev, color: "#10b981", style: "dashed" },
            { x1: h1.index, y1: resLev, x2: len - 1, y2: resLev, color: "#ef4444", style: "dashed" },
          ]
        )
      );
    }
  }

  patterns.sort((a, b) => b.confidence - a.confidence);
  return patterns;
}
