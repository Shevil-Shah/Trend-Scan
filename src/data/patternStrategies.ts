import { ChartPatternType } from "../types";

export type PatternCategory = "Reversal" | "Continuation" | "Bilateral";
export type PatternBias = "Bullish" | "Bearish" | "Neutral";

export interface SchematicGuideLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: "neckline" | "resistance" | "support" | "trendline" | "target" | "stop" | "gap";
  label?: string;
}

export interface SchematicCandle {
  x: number;
  openY: number;
  closeY: number;
  highY: number;
  lowY: number;
  bullish: boolean;
}

export interface SchematicLabel {
  x: number;
  y: number;
  text: string;
  align?: "start" | "middle" | "end";
  tone?: "muted" | "accent" | "bull" | "bear";
}

export interface PatternSchematic {
  /** Polyline coordinates (x,y in 0..320 x 0..150 space) representing ideal price action */
  pricePoints?: string;
  /** Smooth SVG path d attribute (e.g. for Cup & Handle, Rounding, Parabolic) */
  pricePath?: string;
  /** Optional candles for candle/gap/pipe/tower/star/kicker patterns */
  candles?: SchematicCandle[];
  /** Structural trendlines, necklines, support/resistance, target/stop lines */
  guides: SchematicGuideLine[];
  /** Post-breakout projected trajectory path */
  breakoutPoints: string;
  breakoutDirection: "up" | "down" | "either";
  /** Entry point marker */
  entryPoint: { x: number; y: number };
  /** Target price marker */
  targetPoint: { x: number; y: number };
  /** Stop loss marker */
  stopPoint: { x: number; y: number };
  /** Key anatomical labels (Head, LS, RS, Pole, Gap, etc.) */
  labels: SchematicLabel[];
}

export interface PatternStrategySpec {
  patternType: ChartPatternType;
  category: PatternCategory;
  typeOfChartPattern: string;
  bias: PatternBias;
  signal: string;
  entry: string;
  profitTarget: string;
  stoploss: string;
  exit: string;
  identification: string;
  falseBreakoutGuard: string;
  schematic: PatternSchematic;
}

export const PATTERN_CATEGORY_GUIDE: {
  category: PatternCategory;
  interpretation: string;
  trendContext: string;
}[] = [
  {
    category: "Continuation",
    interpretation:
      "The existing trend is likely to resume after a short consolidation; traders often enter in the direction of the prior move.",
    trendContext: "During an ongoing uptrend or downtrend",
  },
  {
    category: "Reversal",
    interpretation:
      "Indicates a potential change in trend direction (bullish ↔ bearish); signals exit or opposite entry opportunities.",
    trendContext: "At or near the end of an uptrend or downtrend",
  },
  {
    category: "Bilateral",
    interpretation:
      "Can break out either way — up or down — depending on which side gains strength; traders wait for breakout confirmation.",
    trendContext: "During periods of consolidation or uncertainty",
  },
];

export const HOW_TO_TRADE_STEPS: { step: string; title: string; detail: string }[] = [
  {
    step: "01",
    title: "Confirm the Pattern & Breakout",
    detail:
      "Wait for a decisive candle close beyond the neckline, support, or resistance trendline paired with higher-than-average volume rather than acting on an intraday wick.",
  },
  {
    step: "02",
    title: "Project the Profit Target",
    detail:
      "Measure the vertical height of the formation (head-to-neckline, cup depth, flagpole, or widest triangle base) and project that exact distance from the breakout point.",
  },
  {
    step: "03",
    title: "Define Stoploss & Trailing Exit",
    detail:
      "Place the protective stoploss slightly beyond the opposite swing extreme (right shoulder, second peak/trough, or opposite boundary) and trail exits when momentum fades.",
  },
];

export const FALSE_BREAKOUT_CHECKLIST: { title: string; rule: string }[] = [
  {
    title: "Wait for Candle Close",
    rule: "Never act on an intraday wick; require a decisive Daily or Weekly close past resistance or support.",
  },
  {
    title: "Verify Volume Expansion",
    rule: "Genuine breakouts expand sharply on volume; weak volume signals a higher probability of a trap.",
  },
  {
    title: "Pullback / Retest Entry",
    rule: "Waiting for price to retest and hold the broken level improves trade reliability significantly.",
  },
  {
    title: "Multi-Timeframe Alignment",
    rule: "Cross-check Daily signals against Weekly market structure so trades align with the dominant trend.",
  },
  {
    title: "Momentum Confirmation",
    rule: "Use SMA 20 / EMA 50 slope or momentum oscillators to confirm real buying or selling pressure.",
  },
  {
    title: "Avoid Event Whipsaws",
    rule: "Stay cautious around earnings releases, RBI policy announcements, or major macro events.",
  },
];

export const PATTERN_STRATEGIES: Record<ChartPatternType, PatternStrategySpec> = {
  "Head and Shoulders": {
    patternType: "Head and Shoulders",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breaking below the neckline.",
    entry: "Enter short after breakdown below the neckline (with volume).",
    profitTarget: "Measure the distance from the head (highest point) to the neckline and project downward.",
    stoploss: "Slightly above the right shoulder to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Forms after an uptrend with three peaks: a higher middle Head flanked by two lower Shoulders resting on a shared neckline.",
    falseBreakoutGuard: "Wait for a full candle close below the neckline on expanding volume.",
    schematic: {
      pricePoints: "18,125 48,72 80,104 126,26 172,104 202,68 232,104",
      guides: [
        { x1: 60, y1: 104, x2: 268, y2: 104, kind: "neckline", label: "Neckline" },
        { x1: 235, y1: 62, x2: 298, y2: 62, kind: "stop", label: "SL" },
        { x1: 235, y1: 138, x2: 298, y2: 138, kind: "target", label: "Target" },
      ],
      breakoutPoints: "232,104 256,124 282,138",
      breakoutDirection: "down",
      entryPoint: { x: 232, y: 104 },
      targetPoint: { x: 282, y: 138 },
      stopPoint: { x: 202, y: 62 },
      labels: [
        { x: 48, y: 62, text: "LS", align: "middle", tone: "muted" },
        { x: 126, y: 16, text: "Head", align: "middle", tone: "bear" },
        { x: 202, y: 58, text: "RS", align: "middle", tone: "muted" },
      ],
    },
  },

  "Inverse Head and Shoulders": {
    patternType: "Inverse Head and Shoulders",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the neckline.",
    entry: "Enter long after breakout above the neckline (with volume).",
    profitTarget: "Measure the distance from the head (lowest point) to the neckline and project upward.",
    stoploss: "Slightly below the right shoulder to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Appears after a downtrend with three troughs: a deeper central Head between two shallower Shoulders beneath a neckline.",
    falseBreakoutGuard: "Confirm upward neckline breakout with strong volume expansion.",
    schematic: {
      pricePoints: "18,28 48,84 80,50 126,126 172,50 202,86 232,50",
      guides: [
        { x1: 60, y1: 50, x2: 268, y2: 50, kind: "neckline", label: "Neckline" },
        { x1: 235, y1: 92, x2: 298, y2: 92, kind: "stop", label: "SL" },
        { x1: 235, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "232,50 258,30 282,16",
      breakoutDirection: "up",
      entryPoint: { x: 232, y: 50 },
      targetPoint: { x: 282, y: 16 },
      stopPoint: { x: 202, y: 92 },
      labels: [
        { x: 48, y: 98, text: "LS", align: "middle", tone: "muted" },
        { x: 126, y: 140, text: "Head", align: "middle", tone: "bull" },
        { x: 202, y: 100, text: "RS", align: "middle", tone: "muted" },
      ],
    },
  },

  "Double Top": {
    patternType: "Double Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breaking below the neckline.",
    entry: "Enter short after breakdown below the neckline (with volume).",
    profitTarget: "Measure distance from tops to neckline and project downward.",
    stoploss: "Slightly above the second top to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal signs.",
    identification:
      "M-shaped top after an uptrend where two roughly equal highs fail to advance and price breaks the intervening trough.",
    falseBreakoutGuard: "Ensure the breakdown closes decisively beneath the neckline support.",
    schematic: {
      pricePoints: "20,124 72,34 128,88 184,36 232,88",
      guides: [
        { x1: 58, y1: 34, x2: 200, y2: 34, kind: "resistance", label: "Resistance" },
        { x1: 100, y1: 88, x2: 265, y2: 88, kind: "neckline", label: "Neckline" },
        { x1: 235, y1: 28, x2: 298, y2: 28, kind: "stop", label: "SL" },
        { x1: 235, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "232,88 260,116 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 232, y: 88 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 184, y: 28 },
      labels: [
        { x: 72, y: 24, text: "Top 1", align: "middle", tone: "bear" },
        { x: 184, y: 24, text: "Top 2", align: "middle", tone: "bear" },
      ],
    },
  },

  "Double Bottom": {
    patternType: "Double Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the neckline.",
    entry: "Enter long after breakout above the neckline (with volume).",
    profitTarget: "Measure distance from bottom to neckline and project upwards.",
    stoploss: "Slightly below the second bottom to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal signs.",
    identification:
      "W-shaped base after a downtrend with two comparable troughs confirming buyer accumulation before clearing the middle peak.",
    falseBreakoutGuard: "Wait for a volume-backed close above the neckline or a successful retest.",
    schematic: {
      pricePoints: "20,28 72,118 128,64 184,116 232,64",
      guides: [
        { x1: 58, y1: 118, x2: 200, y2: 118, kind: "support", label: "Support" },
        { x1: 100, y1: 64, x2: 265, y2: 64, kind: "neckline", label: "Neckline" },
        { x1: 235, y1: 124, x2: 298, y2: 124, kind: "stop", label: "SL" },
        { x1: 235, y1: 18, x2: 298, y2: 18, kind: "target", label: "Target" },
      ],
      breakoutPoints: "232,64 260,36 284,18",
      breakoutDirection: "up",
      entryPoint: { x: 232, y: 64 },
      targetPoint: { x: 284, y: 18 },
      stopPoint: { x: 184, y: 124 },
      labels: [
        { x: 72, y: 134, text: "Bottom 1", align: "middle", tone: "bull" },
        { x: 184, y: 134, text: "Bottom 2", align: "middle", tone: "bull" },
      ],
    },
  },

  "Triple Top": {
    patternType: "Triple Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breaking below the neckline/support.",
    entry: "Enter short after breakdown below the neckline (with volume).",
    profitTarget: "Measure the distance from tops to neckline and project downward.",
    stoploss: "Slightly above the third top to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Three distinct rejections near the same resistance ceiling followed by a breakdown below horizontal support.",
    falseBreakoutGuard: "Do not short inside the range; enter only after support breaks with volume.",
    schematic: {
      pricePoints: "18,122 58,36 96,88 136,38 176,88 214,38 242,88",
      guides: [
        { x1: 48, y1: 36, x2: 228, y2: 36, kind: "resistance", label: "Resistance" },
        { x1: 80, y1: 88, x2: 270, y2: 88, kind: "neckline", label: "Support" },
        { x1: 244, y1: 30, x2: 300, y2: 30, kind: "stop", label: "SL" },
        { x1: 244, y1: 136, x2: 300, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "242,88 268,116 288,136",
      breakoutDirection: "down",
      entryPoint: { x: 242, y: 88 },
      targetPoint: { x: 288, y: 136 },
      stopPoint: { x: 214, y: 30 },
      labels: [
        { x: 58, y: 24, text: "T1", align: "middle", tone: "bear" },
        { x: 136, y: 24, text: "T2", align: "middle", tone: "bear" },
        { x: 214, y: 24, text: "T3", align: "middle", tone: "bear" },
      ],
    },
  },

  "Triple Bottom": {
    patternType: "Triple Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the neckline/resistance.",
    entry: "Enter long after breakout above the neckline (with volume).",
    profitTarget: "Measure the distance from bottoms to neckline and project upward.",
    stoploss: "Slightly below the third bottom to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Three separate tests of a horizontal demand floor that hold firm before price breaks above overhead resistance.",
    falseBreakoutGuard: "Confirm breakout above the resistance neckline with above-average volume.",
    schematic: {
      pricePoints: "18,28 58,114 96,62 136,112 176,62 214,114 242,62",
      guides: [
        { x1: 48, y1: 114, x2: 228, y2: 114, kind: "support", label: "Support" },
        { x1: 80, y1: 62, x2: 270, y2: 62, kind: "neckline", label: "Resistance" },
        { x1: 244, y1: 120, x2: 300, y2: 120, kind: "stop", label: "SL" },
        { x1: 244, y1: 18, x2: 300, y2: 18, kind: "target", label: "Target" },
      ],
      breakoutPoints: "242,62 268,36 288,18",
      breakoutDirection: "up",
      entryPoint: { x: 242, y: 62 },
      targetPoint: { x: 288, y: 18 },
      stopPoint: { x: 214, y: 120 },
      labels: [
        { x: 58, y: 132, text: "B1", align: "middle", tone: "bull" },
        { x: 136, y: 132, text: "B2", align: "middle", tone: "bull" },
        { x: 214, y: 132, text: "B3", align: "middle", tone: "bull" },
      ],
    },
  },

  "Ascending Triangle": {
    patternType: "Ascending Triangle",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Usually Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the horizontal resistance.",
    entry: "Enter long after breakout above resistance (with volume).",
    profitTarget: "Measure the height of the triangle (base to resistance) and project upward.",
    stoploss: "Slightly below the rising trendline or below the recent swing low.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Flat horizontal resistance ceiling paired with steadily rising higher lows as buyers absorb supply near the breakout zone.",
    falseBreakoutGuard: "Look for tightening volume inside the coil followed by a volume surge on breakout.",
    schematic: {
      pricePoints: "20,126 66,54 106,106 146,54 180,86 212,54",
      guides: [
        { x1: 54, y1: 54, x2: 248, y2: 54, kind: "resistance", label: "Resistance" },
        { x1: 60, y1: 118, x2: 224, y2: 54, kind: "trendline" },
        { x1: 216, y1: 92, x2: 298, y2: 92, kind: "stop", label: "SL" },
        { x1: 216, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "212,54 252,32 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 212, y: 54 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 180, y: 92 },
      labels: [
        { x: 120, y: 42, text: "Flat Resistance", align: "middle", tone: "muted" },
        { x: 138, y: 116, text: "Higher Lows", align: "middle", tone: "bull" },
      ],
    },
  },

  "Descending Triangle": {
    patternType: "Descending Triangle",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Usually Bearish)",
    bias: "Bearish",
    signal: "Price is expected to fall after breaking below the horizontal support.",
    entry: "Enter short after breakdown below support (with volume).",
    profitTarget: "Measure the height of the triangle (base to support) and project downward.",
    stoploss: "Slightly above the descending trendline or above the recent swing high.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Flat horizontal support floor pressed from above by falling lower highs, showing persistent seller pressure.",
    falseBreakoutGuard: "Wait for a decisive candle close below horizontal support before shorting.",
    schematic: {
      pricePoints: "20,24 66,96 106,44 146,96 180,64 212,96",
      guides: [
        { x1: 54, y1: 96, x2: 248, y2: 96, kind: "support", label: "Support" },
        { x1: 60, y1: 32, x2: 224, y2: 96, kind: "trendline" },
        { x1: 216, y1: 58, x2: 298, y2: 58, kind: "stop", label: "SL" },
        { x1: 216, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "212,96 252,118 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 212, y: 96 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 180, y: 58 },
      labels: [
        { x: 138, y: 36, text: "Lower Highs", align: "middle", tone: "bear" },
        { x: 120, y: 112, text: "Flat Support", align: "middle", tone: "muted" },
      ],
    },
  },

  "Symmetrical Triangle": {
    patternType: "Symmetrical Triangle",
    category: "Bilateral",
    typeOfChartPattern: "Neutral (Can be Bullish or Bearish)",
    bias: "Neutral",
    signal: "Price is expected to move strongly in the direction of the breakout (up or down).",
    entry: "Enter long if breakout occurs above upper trendline, or short if breakdown occurs below lower trendline (with volume).",
    profitTarget: "Measure the widest part of the triangle and project in the direction of breakout.",
    stoploss: "Place just outside the opposite side of the triangle (below trendline for long, above trendline for short).",
    exit: "When price reaches projected target or shows opposite reversal signs.",
    identification:
      "Converging upper resistance and lower support trendlines creating lower highs and higher lows as volatility compresses.",
    falseBreakoutGuard: "Never anticipate direction inside the apex; wait for a confirmed close outside either boundary.",
    schematic: {
      pricePoints: "22,96 64,36 104,114 146,52 182,94 214,68",
      guides: [
        { x1: 54, y1: 32, x2: 236, y2: 75, kind: "trendline", label: "Upper" },
        { x1: 54, y1: 118, x2: 236, y2: 75, kind: "trendline", label: "Lower" },
        { x1: 218, y1: 98, x2: 298, y2: 98, kind: "stop", label: "SL" },
        { x1: 218, y1: 20, x2: 298, y2: 20, kind: "target", label: "Target" },
      ],
      breakoutPoints: "214,68 250,42 284,20",
      breakoutDirection: "either",
      entryPoint: { x: 214, y: 68 },
      targetPoint: { x: 284, y: 20 },
      stopPoint: { x: 182, y: 98 },
      labels: [
        { x: 118, y: 24, text: "Converging Coil", align: "middle", tone: "accent" },
      ],
    },
  },

  "Rising Wedge": {
    patternType: "Rising Wedge",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Usually Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breakdown below the lower trendline.",
    entry: "Enter short after price breaks below the wedge support (with volume).",
    profitTarget: "Measure the widest part of the wedge and project downward.",
    stoploss: "Slightly above the recent swing high or upper wedge trendline.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Two upward-sloping converging trendlines where the lower support rises steeper than upper resistance, signaling fading buying power.",
    falseBreakoutGuard: "Wait for a firm breakdown below the lower trendline with increasing sell volume.",
    schematic: {
      pricePoints: "24,126 70,84 104,104 148,56 178,74 210,38 228,58",
      guides: [
        { x1: 58, y1: 88, x2: 230, y2: 32, kind: "trendline" },
        { x1: 62, y1: 120, x2: 238, y2: 55, kind: "trendline" },
        { x1: 232, y1: 30, x2: 298, y2: 30, kind: "stop", label: "SL" },
        { x1: 232, y1: 132, x2: 298, y2: 132, kind: "target", label: "Target" },
      ],
      breakoutPoints: "228,58 258,98 286,132",
      breakoutDirection: "down",
      entryPoint: { x: 228, y: 58 },
      targetPoint: { x: 286, y: 132 },
      stopPoint: { x: 210, y: 30 },
      labels: [
        { x: 135, y: 38, text: "Narrowing Rise", align: "middle", tone: "bear" },
      ],
    },
  },

  "Falling Wedge": {
    patternType: "Falling Wedge",
    category: "Reversal",
    typeOfChartPattern: "Reversal / Continuation (Usually Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breakout above the upper trendline.",
    entry: "Enter long after price breaks above the wedge resistance (with volume).",
    profitTarget: "Measure the widest part of the wedge and project upward.",
    stoploss: "Slightly below the recent swing low or lower wedge trendline.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Two downward-sloping converging trendlines where selling pressure diminishes toward the apex before snapping higher.",
    falseBreakoutGuard: "Enter only once price closes above the upper resistance slope with strong volume.",
    schematic: {
      pricePoints: "24,24 70,68 104,46 148,96 178,76 210,114 228,94",
      guides: [
        { x1: 60, y1: 30, x2: 238, y2: 96, kind: "trendline" },
        { x1: 58, y1: 64, x2: 230, y2: 120, kind: "trendline" },
        { x1: 232, y1: 122, x2: 298, y2: 122, kind: "stop", label: "SL" },
        { x1: 232, y1: 20, x2: 298, y2: 20, kind: "target", label: "Target" },
      ],
      breakoutPoints: "228,94 258,54 286,20",
      breakoutDirection: "up",
      entryPoint: { x: 228, y: 94 },
      targetPoint: { x: 286, y: 20 },
      stopPoint: { x: 210, y: 122 },
      labels: [
        { x: 135, y: 124, text: "Seller Exhaustion", align: "middle", tone: "bull" },
      ],
    },
  },

  "Broadening Wedge": {
    patternType: "Broadening Wedge",
    category: "Reversal",
    typeOfChartPattern: "Reversal / Bilateral (Bullish or Bearish)",
    bias: "Neutral",
    signal: "Reversal of the prior trend once price breaks the outer trendline with volume.",
    entry: "Enter after confirmed breakout above (for bullish) or below (for bearish) the diverging trendline.",
    profitTarget: "Measure the widest part of the wedge and project it from the breakout point.",
    stoploss: "Place slightly beyond the opposite trendline or recent swing.",
    exit: "When price meets target or momentum weakens post breakout.",
    identification:
      "Megaphone-like diverging upper and lower trendlines marked by higher highs and lower lows as volatility widens.",
    falseBreakoutGuard: "Wait for a decisive close outside the diverging boundary rather than fading mid-swing.",
    schematic: {
      pricePoints: "24,78 66,64 102,94 146,48 184,114 224,36",
      guides: [
        { x1: 42, y1: 66, x2: 242, y2: 32, kind: "trendline" },
        { x1: 42, y1: 86, x2: 242, y2: 124, kind: "trendline" },
        { x1: 228, y1: 124, x2: 298, y2: 124, kind: "stop", label: "SL" },
        { x1: 228, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "224,36 258,24 286,16",
      breakoutDirection: "either",
      entryPoint: { x: 224, y: 36 },
      targetPoint: { x: 286, y: 16 },
      stopPoint: { x: 184, y: 120 },
      labels: [
        { x: 132, y: 24, text: "Diverging Swings", align: "middle", tone: "accent" },
      ],
    },
  },

  "Bullish Flag": {
    patternType: "Bullish Flag",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bullish)",
    bias: "Bullish",
    signal: "Price is expected to continue rising after breaking out of the flag.",
    entry: "Enter long after breakout above the flag’s upper trendline (with volume).",
    profitTarget: "Measure the length of the prior flagpole and project upward from the breakout.",
    stoploss: "Slightly below the lower flag trendline or recent swing low.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "A sharp, high-volume Flagpole rally followed by a gentle downward-sloping parallel channel consolidation on lighter volume.",
    falseBreakoutGuard: "Ensure the flag retracement remains shallow before buying the upper-channel breakout.",
    schematic: {
      pricePoints: "24,132 82,42 114,62 142,50 172,72 204,58",
      guides: [
        { x1: 76, y1: 40, x2: 218, y2: 58, kind: "trendline" },
        { x1: 76, y1: 68, x2: 218, y2: 86, kind: "trendline" },
        { x1: 208, y1: 88, x2: 298, y2: 88, kind: "stop", label: "SL" },
        { x1: 208, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "204,58 244,34 282,16",
      breakoutDirection: "up",
      entryPoint: { x: 204, y: 58 },
      targetPoint: { x: 282, y: 16 },
      stopPoint: { x: 172, y: 86 },
      labels: [
        { x: 42, y: 84, text: "Pole", align: "middle", tone: "bull" },
        { x: 148, y: 38, text: "Flag", align: "middle", tone: "muted" },
      ],
    },
  },

  "Bearish Flag": {
    patternType: "Bearish Flag",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bearish)",
    bias: "Bearish",
    signal: "Price is expected to continue falling after breaking below the flag.",
    entry: "Enter short after breakdown below the flag’s lower trendline (with volume).",
    profitTarget: "Measure the length of the prior flagpole and project downward from the breakdown.",
    stoploss: "Slightly above the upper flag trendline or recent swing high.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "A steep selloff Flagpole followed by an orderly, upward-drifting parallel counter-trend pause on muted volume.",
    falseBreakoutGuard: "Wait for a high-volume breakdown beneath the lower flag rail.",
    schematic: {
      pricePoints: "24,20 82,108 114,88 142,100 172,78 204,92",
      guides: [
        { x1: 76, y1: 82, x2: 218, y2: 64, kind: "trendline" },
        { x1: 76, y1: 110, x2: 218, y2: 92, kind: "trendline" },
        { x1: 208, y1: 62, x2: 298, y2: 62, kind: "stop", label: "SL" },
        { x1: 208, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "204,92 244,116 282,136",
      breakoutDirection: "down",
      entryPoint: { x: 204, y: 92 },
      targetPoint: { x: 282, y: 136 },
      stopPoint: { x: 172, y: 64 },
      labels: [
        { x: 42, y: 68, text: "Pole", align: "middle", tone: "bear" },
        { x: 148, y: 116, text: "Flag", align: "middle", tone: "muted" },
      ],
    },
  },

  "Bullish Pennant": {
    patternType: "Bullish Pennant",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bullish)",
    bias: "Bullish",
    signal: "Price is expected to continue rising after breaking out of the pennant.",
    entry: "Enter long after breakout above the converging trendlines of the pennant (with volume).",
    profitTarget: "Measure the length of the prior flagpole and project upward from the breakout.",
    stoploss: "Slightly below the pennant’s lower trendline or recent swing low.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "A sharp vertical surge followed by a brief symmetrical mini-triangle coil that tightens before resuming upward.",
    falseBreakoutGuard: "Confirm breakout before the final apex with volume surging back above consolidation averages.",
    schematic: {
      pricePoints: "24,130 82,42 114,68 144,48 172,62 198,54",
      guides: [
        { x1: 82, y1: 42, x2: 212, y2: 56, kind: "trendline" },
        { x1: 82, y1: 72, x2: 212, y2: 56, kind: "trendline" },
        { x1: 204, y1: 80, x2: 298, y2: 80, kind: "stop", label: "SL" },
        { x1: 204, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "198,54 242,32 282,16",
      breakoutDirection: "up",
      entryPoint: { x: 198, y: 54 },
      targetPoint: { x: 282, y: 16 },
      stopPoint: { x: 114, y: 74 },
      labels: [
        { x: 42, y: 84, text: "Pole", align: "middle", tone: "bull" },
        { x: 146, y: 34, text: "Pennant", align: "middle", tone: "muted" },
      ],
    },
  },

  "Bearish Pennant": {
    patternType: "Bearish Pennant",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bearish)",
    bias: "Bearish",
    signal: "Price is expected to continue falling after breaking below the pennant.",
    entry: "Enter short after breakdown below the converging trendlines of the pennant (with volume).",
    profitTarget: "Measure the length of the prior flagpole and project downward from the breakdown.",
    stoploss: "Slightly above the pennant’s upper trendline or recent swing high.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "A sharp breakdown impulse followed by a tight converging triangular pause before continuation lower.",
    falseBreakoutGuard: "Enter short only after a decisive close beneath the lower pennant boundary.",
    schematic: {
      pricePoints: "24,20 82,108 114,82 144,102 172,88 198,96",
      guides: [
        { x1: 82, y1: 78, x2: 212, y2: 94, kind: "trendline" },
        { x1: 82, y1: 108, x2: 212, y2: 94, kind: "trendline" },
        { x1: 204, y1: 70, x2: 298, y2: 70, kind: "stop", label: "SL" },
        { x1: 204, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "198,96 242,118 282,136",
      breakoutDirection: "down",
      entryPoint: { x: 198, y: 96 },
      targetPoint: { x: 282, y: 136 },
      stopPoint: { x: 114, y: 76 },
      labels: [
        { x: 42, y: 66, text: "Pole", align: "middle", tone: "bear" },
        { x: 146, y: 120, text: "Pennant", align: "middle", tone: "muted" },
      ],
    },
  },

  "Bullish Rectangle": {
    patternType: "Bullish Rectangle",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the rectangle’s resistance.",
    entry: "Enter long after breakout above the horizontal resistance (with volume).",
    profitTarget: "Measure the height of the rectangle and project upward from the breakout.",
    stoploss: "Slightly below the rectangle’s support or recent swing low.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Sideways consolidation box bounded by parallel horizontal support and resistance during an active uptrend.",
    falseBreakoutGuard: "Wait for a candle close above the upper horizontal box with a clear volume spike.",
    schematic: {
      pricePoints: "20,126 60,56 96,98 134,56 172,98 208,56",
      guides: [
        { x1: 52, y1: 56, x2: 236, y2: 56, kind: "resistance", label: "Resistance" },
        { x1: 52, y1: 98, x2: 236, y2: 98, kind: "support", label: "Support" },
        { x1: 214, y1: 104, x2: 298, y2: 104, kind: "stop", label: "SL" },
        { x1: 214, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "208,56 246,34 282,16",
      breakoutDirection: "up",
      entryPoint: { x: 208, y: 56 },
      targetPoint: { x: 282, y: 16 },
      stopPoint: { x: 172, y: 104 },
      labels: [
        { x: 134, y: 44, text: "Range Box", align: "middle", tone: "muted" },
      ],
    },
  },

  "Bearish Rectangle": {
    patternType: "Bearish Rectangle",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bearish)",
    bias: "Bearish",
    signal: "Price is expected to fall after breaking below the rectangle’s support.",
    entry: "Enter short after breakdown below the horizontal support (with volume).",
    profitTarget: "Measure the height of the rectangle and project downward from the breakdown.",
    stoploss: "Slightly above the rectangle’s resistance or recent swing high.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Horizontal trading range interrupting a downtrend as distribution pauses before breaking lower.",
    falseBreakoutGuard: "Confirm breakdown below box support on elevated selling volume.",
    schematic: {
      pricePoints: "20,24 60,94 96,52 134,94 172,52 208,94",
      guides: [
        { x1: 52, y1: 52, x2: 236, y2: 52, kind: "resistance", label: "Resistance" },
        { x1: 52, y1: 94, x2: 236, y2: 94, kind: "support", label: "Support" },
        { x1: 214, y1: 46, x2: 298, y2: 46, kind: "stop", label: "SL" },
        { x1: 214, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "208,94 246,116 282,136",
      breakoutDirection: "down",
      entryPoint: { x: 208, y: 94 },
      targetPoint: { x: 282, y: 136 },
      stopPoint: { x: 172, y: 46 },
      labels: [
        { x: 134, y: 112, text: "Distribution Box", align: "middle", tone: "muted" },
      ],
    },
  },

  "Cup and Handle": {
    patternType: "Cup and Handle",
    category: "Continuation",
    typeOfChartPattern: "Continuation (Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the handle’s resistance.",
    entry: "Enter long after breakout above the handle resistance (with volume).",
    profitTarget: "Measure the depth of the cup and project upward from the breakout point.",
    stoploss: "Slightly below the lowest point of the handle or recent swing low.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "A smooth U-shaped accumulation cup followed by a shallow, drifting handle pullback near prior highs.",
    falseBreakoutGuard: "Avoid V-shaped bottoms; prefer rounded cups with a gentle, low-volume handle.",
    schematic: {
      pricePath: "M 20 116 L 52 54 Q 112 138 174 54 L 194 74 L 222 54",
      guides: [
        { x1: 44, y1: 54, x2: 248, y2: 54, kind: "resistance", label: "Rim" },
        { x1: 196, y1: 82, x2: 298, y2: 82, kind: "stop", label: "SL" },
        { x1: 222, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "222,54 256,34 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 222, y: 54 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 194, y: 80 },
      labels: [
        { x: 112, y: 118, text: "Cup", align: "middle", tone: "muted" },
        { x: 204, y: 88, text: "Handle", align: "middle", tone: "bull" },
      ],
    },
  },

  "Rounding Top": {
    patternType: "Rounding Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breaking below the support (neckline).",
    entry: "Enter short after breakdown below the neckline/support (with volume).",
    profitTarget: "Measure the height from the top of the curve to the neckline and project downward.",
    stoploss: "Slightly above the highest point of the rounded top to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Inverted-U arc reflecting gradual transition from buyer control to broad institutional distribution.",
    falseBreakoutGuard: "Wait for a decisive close below the neckline support before entering short.",
    schematic: {
      pricePath: "M 20 116 L 56 88 Q 134 10 212 88",
      guides: [
        { x1: 42, y1: 88, x2: 256, y2: 88, kind: "neckline", label: "Neckline" },
        { x1: 134, y1: 30, x2: 298, y2: 30, kind: "stop", label: "SL" },
        { x1: 214, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "212,88 250,114 282,136",
      breakoutDirection: "down",
      entryPoint: { x: 212, y: 88 },
      targetPoint: { x: 282, y: 136 },
      stopPoint: { x: 134, y: 36 },
      labels: [
        { x: 134, y: 24, text: "Rounded Dome", align: "middle", tone: "bear" },
      ],
    },
  },

  "Rounding Bottom": {
    patternType: "Rounding Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the resistance (neckline).",
    entry: "Enter long after breakout above the neckline/resistance (with volume).",
    profitTarget: "Measure the depth from the bottom of the curve to the neckline and project upward.",
    stoploss: "Slightly below the lowest point of the rounded bottom to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Saucer-shaped base showing slow stabilization and steady accumulation prior to a neckline breakout.",
    falseBreakoutGuard: "Confirm upward breakout past the saucer rim with expanding volume.",
    schematic: {
      pricePath: "M 20 34 L 56 62 Q 134 140 212 62",
      guides: [
        { x1: 42, y1: 62, x2: 256, y2: 62, kind: "neckline", label: "Neckline" },
        { x1: 134, y1: 120, x2: 298, y2: 120, kind: "stop", label: "SL" },
        { x1: 214, y1: 18, x2: 298, y2: 18, kind: "target", label: "Target" },
      ],
      breakoutPoints: "212,62 250,36 282,18",
      breakoutDirection: "up",
      entryPoint: { x: 212, y: 62 },
      targetPoint: { x: 282, y: 18 },
      stopPoint: { x: 134, y: 112 },
      labels: [
        { x: 134, y: 134, text: "Saucer Base", align: "middle", tone: "bull" },
      ],
    },
  },

  "Ascending Channel": {
    patternType: "Ascending Channel",
    category: "Continuation",
    typeOfChartPattern: "Continuation / Trend (Bullish)",
    bias: "Bullish",
    signal: "Price continues moving higher within parallel upward rails; breakout above signals acceleration.",
    entry: "Enter long near the lower support boundary or on confirmed upper-rail breakout (with volume).",
    profitTarget: "Project the vertical channel width upward from the breakout (or swing to upper rail).",
    stoploss: "Slightly outside the lower channel boundary to avoid false breakdowns.",
    exit: "When price reaches upper boundary, projected target, or breaks below lower support.",
    identification:
      "Parallel rising trendlines containing alternating higher highs and higher lows.",
    falseBreakoutGuard: "Wait for a bounce confirmation candle at the lower trendline or strong breakout close.",
    schematic: {
      pricePoints: "26,120 72,82 106,100 154,58 188,76 226,40",
      guides: [
        { x1: 42, y1: 92, x2: 238, y2: 34, kind: "trendline" },
        { x1: 42, y1: 124, x2: 238, y2: 66, kind: "trendline" },
        { x1: 228, y1: 78, x2: 298, y2: 78, kind: "stop", label: "SL" },
        { x1: 228, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "226,40 258,26 286,16",
      breakoutDirection: "up",
      entryPoint: { x: 226, y: 40 },
      targetPoint: { x: 286, y: 16 },
      stopPoint: { x: 188, y: 78 },
      labels: [
        { x: 132, y: 44, text: "Rising Channel", align: "middle", tone: "bull" },
      ],
    },
  },

  "Descending Channel": {
    patternType: "Descending Channel",
    category: "Continuation",
    typeOfChartPattern: "Continuation / Trend (Bearish)",
    bias: "Bearish",
    signal: "Price continues moving lower within parallel downward rails; breakdown below signals acceleration.",
    entry: "Enter short near the upper resistance boundary or on confirmed lower-rail breakdown (with volume).",
    profitTarget: "Project the vertical channel width downward from the breakdown (or swing to lower rail).",
    stoploss: "Slightly above the upper channel boundary to avoid false breakouts.",
    exit: "When price reaches lower boundary, projected target, or breaks above upper resistance.",
    identification:
      "Parallel falling trendlines containing lower highs and lower lows in an orderly downtrend.",
    falseBreakoutGuard: "Confirm bearish rejection at upper resistance or high-volume breakdown below support.",
    schematic: {
      pricePoints: "26,30 72,68 106,50 154,92 188,74 226,110",
      guides: [
        { x1: 42, y1: 26, x2: 238, y2: 84, kind: "trendline" },
        { x1: 42, y1: 58, x2: 238, y2: 116, kind: "trendline" },
        { x1: 228, y1: 72, x2: 298, y2: 72, kind: "stop", label: "SL" },
        { x1: 228, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "226,110 258,124 286,136",
      breakoutDirection: "down",
      entryPoint: { x: 226, y: 110 },
      targetPoint: { x: 286, y: 136 },
      stopPoint: { x: 188, y: 72 },
      labels: [
        { x: 132, y: 118, text: "Falling Channel", align: "middle", tone: "bear" },
      ],
    },
  },

  "Diamond Top": {
    patternType: "Diamond Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after breaking below the lower boundary of the diamond.",
    entry: "Enter short after breakdown below the diamond support (with volume).",
    profitTarget: "Measure the height from the highest point of the diamond to the breakout level and project downward.",
    stoploss: "Slightly above the upper boundary of the diamond to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Broadening volatility swings followed by contracting symmetrical swings, forming a diamond silhouette at market tops.",
    falseBreakoutGuard: "Wait for a confirmed close outside the right-hand lower diamond support.",
    schematic: {
      pricePoints: "24,124 62,74 96,54 134,26 168,98 200,56 224,78",
      guides: [
        { x1: 62, y1: 74, x2: 134, y2: 26, kind: "trendline" },
        { x1: 134, y1: 26, x2: 224, y2: 74, kind: "trendline" },
        { x1: 62, y1: 74, x2: 134, y2: 110, kind: "trendline" },
        { x1: 134, y1: 110, x2: 224, y2: 74, kind: "trendline" },
        { x1: 228, y1: 42, x2: 298, y2: 42, kind: "stop", label: "SL" },
        { x1: 228, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "224,78 256,110 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 224, y: 78 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 200, y: 48 },
      labels: [
        { x: 134, y: 16, text: "Diamond Peak", align: "middle", tone: "bear" },
      ],
    },
  },

  "Diamond Bottom": {
    patternType: "Diamond Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after breaking above the upper boundary of the diamond.",
    entry: "Enter long after breakout above the diamond resistance (with volume).",
    profitTarget: "Measure the height from the lowest point of the diamond to the breakout level and project upward.",
    stoploss: "Slightly below the lower boundary of the diamond to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Expanding swings near a market bottom that compress into a diamond before breaking out upward.",
    falseBreakoutGuard: "Confirm upward breakout past the upper-right diamond boundary with strong volume.",
    schematic: {
      pricePoints: "24,26 62,76 96,96 134,124 168,52 200,94 224,72",
      guides: [
        { x1: 62, y1: 76, x2: 134, y2: 40, kind: "trendline" },
        { x1: 134, y1: 40, x2: 224, y2: 76, kind: "trendline" },
        { x1: 62, y1: 76, x2: 134, y2: 124, kind: "trendline" },
        { x1: 134, y1: 124, x2: 224, y2: 76, kind: "trendline" },
        { x1: 228, y1: 108, x2: 298, y2: 108, kind: "stop", label: "SL" },
        { x1: 228, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "224,72 256,42 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 224, y: 72 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 200, y: 102 },
      labels: [
        { x: 134, y: 138, text: "Diamond Base", align: "middle", tone: "bull" },
      ],
    },
  },

  "Bump and Run": {
    patternType: "Bump and Run",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish or Bearish → Bullish)",
    bias: "Bearish",
    signal: "Price first accelerates sharply (the “bump”) and then reverses the trend, returning to the prior trendline (the “run”).",
    entry: "Enter short after a bearish bump-and-run reversal is confirmed, or long after a bullish bump-and-run, ideally with volume confirmation.",
    profitTarget: "Measure the height of the bump and project it along the prior trendline to estimate the target.",
    stoploss: "Slightly beyond the extreme of the bump to avoid false signals.",
    exit: "When price reaches projected target, shows reversal, or violates the trendline.",
    identification:
      "Begins with a steady lead-in trendline, erupts into an unsustainable speculative spike ('Bump'), and reverses sharply through the lead-in line ('Run').",
    falseBreakoutGuard: "Wait for price to cross back across the original lead-in trendline before entering.",
    schematic: {
      pricePoints: "20,118 78,94 118,78 152,24 186,62 214,68",
      guides: [
        { x1: 20, y1: 118, x2: 266, y2: 52, kind: "trendline", label: "Lead-in Line" },
        { x1: 152, y1: 18, x2: 298, y2: 18, kind: "stop", label: "SL" },
        { x1: 218, y1: 132, x2: 298, y2: 132, kind: "target", label: "Target" },
      ],
      breakoutPoints: "214,68 248,104 282,132",
      breakoutDirection: "down",
      entryPoint: { x: 214, y: 68 },
      targetPoint: { x: 282, y: 132 },
      stopPoint: { x: 152, y: 20 },
      labels: [
        { x: 64, y: 120, text: "Lead-in", align: "middle", tone: "muted" },
        { x: 152, y: 14, text: "Bump", align: "middle", tone: "bear" },
        { x: 256, y: 92, text: "Run", align: "start", tone: "bear" },
      ],
    },
  },

  "Island Reversal": {
    patternType: "Island Reversal",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish ↔ Bearish)",
    bias: "Neutral",
    signal: "Price is expected to reverse direction after a gap isolates a price “island.”",
    entry: "Enter long after bullish island reversal or short after bearish island reversal, once price confirms the move (with volume).",
    profitTarget: "Measure the distance from the gap island to the nearest support/resistance and project in the direction of the reversal.",
    stoploss: "Slightly beyond the opposite side of the island gap to avoid false signals.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "A cluster of bars isolated from the surrounding trend by an exhaustion gap on one side and a breakaway gap on the other.",
    falseBreakoutGuard: "Ensure the second gap stays open on closing basis with noticeable volume shift.",
    schematic: {
      candles: [
        { x: 34, openY: 58, closeY: 74, highY: 52, lowY: 80, bullish: false },
        { x: 58, openY: 74, closeY: 88, highY: 70, lowY: 94, bullish: false },
        { x: 112, openY: 118, closeY: 112, highY: 106, lowY: 126, bullish: true },
        { x: 136, openY: 114, closeY: 120, highY: 108, lowY: 128, bullish: false },
        { x: 160, openY: 118, closeY: 108, highY: 104, lowY: 124, bullish: true },
        { x: 212, openY: 82, closeY: 60, highY: 54, lowY: 86, bullish: true },
      ],
      guides: [
        { x1: 72, y1: 98, x2: 196, y2: 98, kind: "gap", label: "Gap Zone" },
        { x1: 214, y1: 128, x2: 298, y2: 128, kind: "stop", label: "SL" },
        { x1: 214, y1: 20, x2: 298, y2: 20, kind: "target", label: "Target" },
      ],
      breakoutPoints: "212,60 250,36 284,20",
      breakoutDirection: "either",
      entryPoint: { x: 212, y: 60 },
      targetPoint: { x: 284, y: 20 },
      stopPoint: { x: 136, y: 128 },
      labels: [
        { x: 136, y: 140, text: "Isolated Island", align: "middle", tone: "bull" },
      ],
    },
  },

  "Dead Cat Bounce": {
    patternType: "Dead Cat Bounce",
    category: "Continuation",
    typeOfChartPattern: "Temporary Reversal / Continuation (Bearish Trend)",
    bias: "Bearish",
    signal: "After a sharp decline, price temporarily rebounds (bounce) before resuming the downtrend.",
    entry: "Enter short after the bounce fails and price resumes the downtrend, ideally confirmed with volume and price action.",
    profitTarget: "Measure the height of the bounce and project downward along the prevailing downtrend.",
    stoploss: "Slightly above the high of the bounce to avoid false signals.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "A steep selloff followed by a brief, low-conviction relief rally that stalls beneath resistance and rolls back over.",
    falseBreakoutGuard: "Wait for the relief bounce to break down below its counter-trend low before shorting.",
    schematic: {
      pricePoints: "20,24 62,36 106,104 152,68 188,82 214,104",
      guides: [
        { x1: 100, y1: 104, x2: 256, y2: 104, kind: "support", label: "Breakdown" },
        { x1: 152, y1: 60, x2: 298, y2: 60, kind: "stop", label: "SL" },
        { x1: 216, y1: 138, x2: 298, y2: 138, kind: "target", label: "Target" },
      ],
      breakoutPoints: "214,104 250,124 282,138",
      breakoutDirection: "down",
      entryPoint: { x: 214, y: 104 },
      targetPoint: { x: 282, y: 138 },
      stopPoint: { x: 152, y: 62 },
      labels: [
        { x: 152, y: 52, text: "Relief Bounce", align: "middle", tone: "muted" },
      ],
    },
  },

  "V Pattern": {
    patternType: "V Pattern",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Sharp Bearish → Bullish or Bullish → Bearish)",
    bias: "Bullish",
    signal: "Price reverses sharply after a steep decline or rise, forming a “V” shape.",
    entry: "Enter long after a bullish V reversal is confirmed, or short after a bearish V reversal, ideally on breakout from the reversal point with volume confirmation.",
    profitTarget: "Use the height of the V from the reversal point to estimate the target.",
    stoploss: "Slightly beyond the tip of the V to avoid false signals.",
    exit: "When price reaches projected target or shows early reversal signs.",
    identification:
      "Rapid capitulation selloff that snaps upward immediately in an aggressive V-shaped trajectory on surging volume.",
    falseBreakoutGuard: "Wait for a pullback or clearance above the pre-V breakdown shelf rather than chasing mid-spike.",
    schematic: {
      pricePoints: "22,34 62,68 106,122 154,68 198,38",
      guides: [
        { x1: 22, y1: 38, x2: 244, y2: 38, kind: "neckline", label: "Neckline" },
        { x1: 106, y1: 128, x2: 298, y2: 128, kind: "stop", label: "SL" },
        { x1: 204, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "198,38 242,24 282,16",
      breakoutDirection: "up",
      entryPoint: { x: 198, y: 38 },
      targetPoint: { x: 282, y: 16 },
      stopPoint: { x: 106, y: 124 },
      labels: [
        { x: 106, y: 140, text: "V Pivot", align: "middle", tone: "bull" },
      ],
    },
  },

  "Tower Top": {
    patternType: "Tower Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price forms tall bullish candles followed immediately by tall bearish candles, resembling a “tower” at the top, indicating reversal.",
    entry: "Enter short after bearish confirmation when price breaks below the base of the tower (with volume).",
    profitTarget: "Measure the height of the tower formation and project downward.",
    stoploss: "Slightly above the top of the tower to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "A tall bullish thrust candle, small narrow-range top candles, then an equally tall bearish candle erasing the base.",
    falseBreakoutGuard: "Enter only after the bearish pillar candle closes cleanly below the tower base.",
    schematic: {
      candles: [
        { x: 64, openY: 98, closeY: 42, highY: 36, lowY: 104, bullish: true },
        { x: 94, openY: 42, closeY: 36, highY: 30, lowY: 48, bullish: true },
        { x: 124, openY: 36, closeY: 40, highY: 30, lowY: 46, bullish: false },
        { x: 154, openY: 40, closeY: 36, highY: 28, lowY: 44, bullish: true },
        { x: 184, openY: 42, closeY: 102, highY: 36, lowY: 108, bullish: false },
      ],
      guides: [
        { x1: 48, y1: 100, x2: 248, y2: 100, kind: "support", label: "Tower Base" },
        { x1: 154, y1: 24, x2: 298, y2: 24, kind: "stop", label: "SL" },
        { x1: 188, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "184,102 238,122 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 184, y: 100 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 154, y: 24 },
      labels: [
        { x: 124, y: 18, text: "Tower Peak", align: "middle", tone: "bear" },
      ],
    },
  },

  "Tower Bottom": {
    patternType: "Tower Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price forms tall bearish candles followed immediately by tall bullish candles, creating a “tower” at the bottom, indicating reversal.",
    entry: "Enter long after bullish confirmation when price breaks above the base of the tower (with volume).",
    profitTarget: "Measure the height of the tower formation and project upward.",
    stoploss: "Slightly below the bottom of the tower to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "A tall bearish drop candle, quiet base consolidation candles, then a tall bullish engulfing/thrust candle reclaiming the range.",
    falseBreakoutGuard: "Confirm volume expansion on the concluding bullish tower candle.",
    schematic: {
      candles: [
        { x: 64, openY: 50, closeY: 106, highY: 44, lowY: 112, bullish: false },
        { x: 94, openY: 106, closeY: 112, highY: 100, lowY: 118, bullish: false },
        { x: 124, openY: 112, closeY: 108, highY: 102, lowY: 118, bullish: true },
        { x: 154, openY: 108, closeY: 112, highY: 104, lowY: 120, bullish: false },
        { x: 184, openY: 106, closeY: 46, highY: 40, lowY: 112, bullish: true },
      ],
      guides: [
        { x1: 48, y1: 48, x2: 248, y2: 48, kind: "resistance", label: "Tower Rim" },
        { x1: 154, y1: 126, x2: 298, y2: 126, kind: "stop", label: "SL" },
        { x1: 188, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "184,46 238,28 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 184, y: 48 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 154, y: 126 },
      labels: [
        { x: 124, y: 138, text: "Tower Base", align: "middle", tone: "bull" },
      ],
    },
  },

  "Pipe Top": {
    patternType: "Pipe Top",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price is expected to decline after forming a tight consolidation or twin spike at the top (pipe-like structure).",
    entry: "Enter short after breakdown below the consolidation area (with volume).",
    profitTarget: "Measure the height of the consolidation (pipe) and project downward.",
    stoploss: "Slightly above the top of the pipe to avoid false breakouts.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Two side-by-side tall price bars with overlapping highs after an uptrend, snapping lower beneath the pipe floor.",
    falseBreakoutGuard: "Enter short only once a candle closes below the twin-pipe low.",
    schematic: {
      candles: [
        { x: 64, openY: 112, closeY: 90, highY: 86, lowY: 116, bullish: true },
        { x: 98, openY: 92, closeY: 44, highY: 32, lowY: 96, bullish: true },
        { x: 134, openY: 46, closeY: 92, highY: 34, lowY: 96, bullish: false },
        { x: 170, openY: 90, closeY: 112, highY: 86, lowY: 116, bullish: false },
      ],
      guides: [
        { x1: 86, y1: 92, x2: 244, y2: 92, kind: "support", label: "Pipe Base" },
        { x1: 116, y1: 28, x2: 298, y2: 28, kind: "stop", label: "SL" },
        { x1: 172, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "170,112 232,126 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 134, y: 92 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 98, y: 28 },
      labels: [
        { x: 116, y: 20, text: "Twin Pipe", align: "middle", tone: "bear" },
      ],
    },
  },

  "Pipe Bottom": {
    patternType: "Pipe Bottom",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price is expected to rise after forming a tight consolidation or twin spike at the bottom (pipe-like structure).",
    entry: "Enter long after breakout above the consolidation area (with volume).",
    profitTarget: "Measure the height of the consolidation (pipe) and project upward.",
    stoploss: "Slightly below the bottom of the pipe to avoid false breakdowns.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Two adjacent deep downward spikes at the end of a decline that reject lower prices and break above the pipe ceiling.",
    falseBreakoutGuard: "Confirm upward close above the twin-pipe top before entering long.",
    schematic: {
      candles: [
        { x: 64, openY: 38, closeY: 60, highY: 34, lowY: 64, bullish: false },
        { x: 98, openY: 58, closeY: 108, highY: 54, lowY: 118, bullish: false },
        { x: 134, openY: 106, closeY: 58, highY: 54, lowY: 116, bullish: true },
        { x: 170, openY: 60, closeY: 38, highY: 34, lowY: 64, bullish: true },
      ],
      guides: [
        { x1: 86, y1: 58, x2: 244, y2: 58, kind: "resistance", label: "Pipe Top" },
        { x1: 116, y1: 124, x2: 298, y2: 124, kind: "stop", label: "SL" },
        { x1: 172, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "170,38 232,24 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 134, y: 58 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 98, y: 124 },
      labels: [
        { x: 116, y: 138, text: "Twin Pipe", align: "middle", tone: "bull" },
      ],
    },
  },

  "Bull Trap": {
    patternType: "Bull Trap",
    category: "Reversal",
    typeOfChartPattern: "Reversal / False Breakout (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Price initially breaks above resistance, signaling an uptrend, but quickly reverses downward, trapping bulls.",
    entry: "Enter short after the false breakout is confirmed and price moves back below resistance, ideally with volume confirmation.",
    profitTarget: "Use prior support levels or measure the size of the trap to move downward.",
    stoploss: "Slightly above the highest point of the false breakout to avoid being stopped out by volatility.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Price pierces overhead resistance briefly without follow-through and snaps back below the level, forcing trapped longs to liquidate.",
    falseBreakoutGuard: "Wait for price to fail back beneath the resistance shelf before shorting.",
    schematic: {
      pricePoints: "24,104 72,62 118,84 162,40 184,62",
      guides: [
        { x1: 42, y1: 62, x2: 248, y2: 62, kind: "resistance", label: "Resistance" },
        { x1: 162, y1: 32, x2: 298, y2: 32, kind: "stop", label: "SL" },
        { x1: 188, y1: 134, x2: 298, y2: 134, kind: "target", label: "Target" },
      ],
      breakoutPoints: "184,62 232,102 282,134",
      breakoutDirection: "down",
      entryPoint: { x: 184, y: 62 },
      targetPoint: { x: 282, y: 134 },
      stopPoint: { x: 162, y: 34 },
      labels: [
        { x: 162, y: 22, text: "False Breakout", align: "middle", tone: "bear" },
      ],
    },
  },

  "Bear Trap": {
    patternType: "Bear Trap",
    category: "Reversal",
    typeOfChartPattern: "Reversal / False Breakout (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Price initially breaks below support, signaling a downtrend, but quickly reverses upward, trapping bears.",
    entry: "Enter long after the false breakdown is confirmed and price moves back above support, ideally with volume confirmation.",
    profitTarget: "Use prior resistance levels or measure the size of the trap move to project upward.",
    stoploss: "Slightly below the lowest point of the false breakdown to avoid being stopped out by volatility.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Price sweeps below horizontal support, triggers stop-losses, and sharply reclaims the support floor on strong buying.",
    falseBreakoutGuard: "Enter long only once price closes back above the breached support line.",
    schematic: {
      pricePoints: "24,46 72,88 118,66 162,114 184,88",
      guides: [
        { x1: 42, y1: 88, x2: 248, y2: 88, kind: "support", label: "Support" },
        { x1: 162, y1: 122, x2: 298, y2: 122, kind: "stop", label: "SL" },
        { x1: 188, y1: 18, x2: 298, y2: 18, kind: "target", label: "Target" },
      ],
      breakoutPoints: "184,88 232,48 282,18",
      breakoutDirection: "up",
      entryPoint: { x: 184, y: 88 },
      targetPoint: { x: 282, y: 18 },
      stopPoint: { x: 162, y: 120 },
      labels: [
        { x: 162, y: 136, text: "False Breakdown", align: "middle", tone: "bull" },
      ],
    },
  },

  "Kicker Pattern": {
    patternType: "Kicker Pattern",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish ↔ Bearish)",
    bias: "Bullish",
    signal: "A strong, abrupt reversal signaled by a gap between two opposite candlesticks, showing a sudden shift in market sentiment.",
    entry: "Enter long after a bullish kicker or short after a bearish kicker, ideally confirmed with volume.",
    profitTarget: "Use prior support/resistance levels or measure the gap and project in the direction of the kicker.",
    stoploss: "Slightly beyond the opposite extreme of the kicker candlestick to avoid false signals.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Two opposite marubozu-style candles separated by an opening gap that completely reverses prior session sentiment.",
    falseBreakoutGuard: "Verify high volume on the kicker bar and ensure the gap does not immediately fill.",
    schematic: {
      candles: [
        { x: 56, openY: 74, closeY: 94, highY: 70, lowY: 98, bullish: false },
        { x: 96, openY: 90, closeY: 118, highY: 86, lowY: 122, bullish: false },
        { x: 158, openY: 82, closeY: 42, highY: 38, lowY: 86, bullish: true },
        { x: 196, openY: 44, closeY: 26, highY: 22, lowY: 48, bullish: true },
      ],
      guides: [
        { x1: 86, y1: 88, x2: 170, y2: 88, kind: "gap", label: "Kicker Gap" },
        { x1: 158, y1: 124, x2: 298, y2: 124, kind: "stop", label: "SL" },
        { x1: 196, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "196,26 242,20 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 158, y: 42 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 158, y: 86 },
      labels: [
        { x: 158, y: 138, text: "Gap Reversal", align: "middle", tone: "bull" },
      ],
    },
  },

  "Morning Star": {
    patternType: "Morning Star",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bearish → Bullish)",
    bias: "Bullish",
    signal: "Three-candle reversal formation signaling fading selling pressure and bullish takeover.",
    entry: "Enter long after confirmation of the third bullish candle, ideally with volume increase.",
    profitTarget: "Use prior resistance levels or measure the height from the first candle to the star and project upward.",
    stoploss: "Slightly below the low of the star candle to avoid false signals.",
    exit: "When price reaches projected target or shows reversal/weakness signs.",
    identification:
      "Tall bearish first candle, small-bodied indecision 'star' candle at the bottom, and strong bullish third candle closing deep into bar 1.",
    falseBreakoutGuard: "Never buy after candle 2 alone; wait for the third bullish candle to confirm.",
    schematic: {
      candles: [
        { x: 74, openY: 46, closeY: 96, highY: 40, lowY: 102, bullish: false },
        { x: 118, openY: 106, closeY: 112, highY: 100, lowY: 120, bullish: true },
        { x: 162, openY: 98, closeY: 48, highY: 42, lowY: 104, bullish: true },
      ],
      guides: [
        { x1: 118, y1: 124, x2: 298, y2: 124, kind: "stop", label: "SL" },
        { x1: 166, y1: 18, x2: 298, y2: 18, kind: "target", label: "Target" },
      ],
      breakoutPoints: "162,48 224,32 282,18",
      breakoutDirection: "up",
      entryPoint: { x: 162, y: 48 },
      targetPoint: { x: 282, y: 18 },
      stopPoint: { x: 118, y: 124 },
      labels: [
        { x: 118, y: 138, text: "Star", align: "middle", tone: "bull" },
      ],
    },
  },

  "Evening Star": {
    patternType: "Evening Star",
    category: "Reversal",
    typeOfChartPattern: "Reversal (Bullish → Bearish)",
    bias: "Bearish",
    signal: "Three-candle reversal formation signaling buyer exhaustion and bearish takeover.",
    entry: "Enter short after confirmation of the third bearish candle, ideally with volume increase.",
    profitTarget: "Use prior support levels or measure the height from the first candle to the star and project downward.",
    stoploss: "Slightly above the high of the star candle to avoid false signals.",
    exit: "When price reaches projected target or shows reversal/strength signs.",
    identification:
      "Tall bullish first candle, small star candle stalling at the peak, and decisive bearish third candle closing into bar 1.",
    falseBreakoutGuard: "Wait for the third bearish candle close and elevated volume before shorting.",
    schematic: {
      candles: [
        { x: 74, openY: 102, closeY: 52, highY: 46, lowY: 108, bullish: true },
        { x: 118, openY: 42, closeY: 36, highY: 28, lowY: 48, bullish: false },
        { x: 162, openY: 50, closeY: 100, highY: 44, lowY: 106, bullish: false },
      ],
      guides: [
        { x1: 118, y1: 24, x2: 298, y2: 24, kind: "stop", label: "SL" },
        { x1: 166, y1: 132, x2: 298, y2: 132, kind: "target", label: "Target" },
      ],
      breakoutPoints: "162,100 224,118 282,132",
      breakoutDirection: "down",
      entryPoint: { x: 162, y: 100 },
      targetPoint: { x: 282, y: 132 },
      stopPoint: { x: 118, y: 24 },
      labels: [
        { x: 118, y: 16, text: "Star", align: "middle", tone: "bear" },
      ],
    },
  },

  "Gaps Pattern": {
    patternType: "Gaps Pattern",
    category: "Continuation",
    typeOfChartPattern: "Continuation or Reversal",
    bias: "Bullish",
    signal: "Blank space between candles showing strong buying (Gap Up) or selling (Gap Down) imbalance.",
    entry: "Trade in gap direction after volume confirmation, or reversal signs if trading a gap fill.",
    profitTarget: "Next support/resistance level or previous close (for gap fill).",
    stoploss: "Below gap low (Gap Up) or above gap high (Gap Down).",
    exit: "When price fills the gap or reaches structural resistance/support.",
    identification:
      "Unfilled open price void between consecutive candle highs/lows driven by overnight institutional order flow.",
    falseBreakoutGuard: "Avoid chasing low-volume common gaps; prioritize breakaway gaps clearing multi-week ranges.",
    schematic: {
      candles: [
        { x: 56, openY: 114, closeY: 98, highY: 94, lowY: 120, bullish: true },
        { x: 92, openY: 100, closeY: 90, highY: 86, lowY: 104, bullish: true },
        { x: 158, openY: 64, closeY: 46, highY: 42, lowY: 68, bullish: true },
        { x: 194, openY: 48, closeY: 32, highY: 28, lowY: 52, bullish: true },
      ],
      guides: [
        { x1: 80, y1: 77, x2: 172, y2: 77, kind: "gap", label: "Breakaway Gap" },
        { x1: 158, y1: 96, x2: 298, y2: 96, kind: "stop", label: "SL" },
        { x1: 198, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "194,32 240,22 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 158, y: 46 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 158, y: 68 },
      labels: [
        { x: 125, y: 134, text: "Unfilled Price Void", align: "middle", tone: "accent" },
      ],
    },
  },

  "Support Breakout": {
    patternType: "Support Breakout",
    category: "Continuation",
    typeOfChartPattern: "Bearish Breakdown / Reversal",
    bias: "Bearish",
    signal: "Price is expected to fall after breaking decisively below a multi-touch horizontal support floor.",
    entry: "Enter short after candle close below horizontal support (or on failed retest) with volume.",
    profitTarget: "Measure the prior consolidation height above support and project downward.",
    stoploss: "Slightly above the broken support shelf (now resistance) or recent swing high.",
    exit: "When price reaches projected target or reclaims the broken support level.",
    identification:
      "Repeated tests of a horizontal demand floor finally exhaust buyers, triggering a clean breakdown close below support.",
    falseBreakoutGuard: "Wait for a Daily/Weekly close below support or a bearish retest rejection to avoid bear traps.",
    schematic: {
      pricePoints: "22,36 68,88 112,50 154,88 190,62 218,88",
      guides: [
        { x1: 42, y1: 88, x2: 266, y2: 88, kind: "support", label: "Support Shelf" },
        { x1: 222, y1: 68, x2: 298, y2: 68, kind: "stop", label: "SL" },
        { x1: 222, y1: 136, x2: 298, y2: 136, kind: "target", label: "Target" },
      ],
      breakoutPoints: "218,88 252,116 284,136",
      breakoutDirection: "down",
      entryPoint: { x: 218, y: 88 },
      targetPoint: { x: 284, y: 136 },
      stopPoint: { x: 190, y: 62 },
      labels: [
        { x: 112, y: 106, text: "Multi-Touch Floor", align: "middle", tone: "bear" },
      ],
    },
  },

  "Resistance Breakout": {
    patternType: "Resistance Breakout",
    category: "Continuation",
    typeOfChartPattern: "Bullish Breakout / Continuation",
    bias: "Bullish",
    signal: "Price is expected to advance strongly after clearing a multi-touch horizontal resistance ceiling.",
    entry: "Enter long after candle close above resistance (or on pullback retest) with expanding volume.",
    profitTarget: "Measure the prior base height below resistance and project upward.",
    stoploss: "Slightly below the broken resistance shelf (now support) or recent swing low.",
    exit: "When price reaches projected target or closes back inside the prior range.",
    identification:
      "Price repeatedly tests a capped supply ceiling before surging above it on strong institutional volume.",
    falseBreakoutGuard: "Verify closing breakout above resistance plus higher volume to avoid bull traps.",
    schematic: {
      pricePoints: "22,114 68,62 112,100 154,62 190,88 218,62",
      guides: [
        { x1: 42, y1: 62, x2: 266, y2: 62, kind: "resistance", label: "Resistance Ceiling" },
        { x1: 222, y1: 84, x2: 298, y2: 84, kind: "stop", label: "SL" },
        { x1: 222, y1: 16, x2: 298, y2: 16, kind: "target", label: "Target" },
      ],
      breakoutPoints: "218,62 252,36 284,16",
      breakoutDirection: "up",
      entryPoint: { x: 218, y: 62 },
      targetPoint: { x: 284, y: 16 },
      stopPoint: { x: 190, y: 86 },
      labels: [
        { x: 112, y: 48, text: "Supply Ceiling", align: "middle", tone: "bull" },
      ],
    },
  },
};
