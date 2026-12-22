export interface Candle {
  time: string; // "YYYY-MM-DD"
  timestamp: number; // Unix timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type ChartPatternType =
  | "Double Top"
  | "Double Bottom"
  | "Triple Top"
  | "Triple Bottom"
  | "Head and Shoulders"
  | "Inverse Head and Shoulders"
  | "Ascending Triangle"
  | "Descending Triangle"
  | "Symmetrical Triangle"
  | "Rising Wedge"
  | "Falling Wedge"
  | "Broadening Wedge"
  | "Bullish Flag"
  | "Bearish Flag"
  | "Bullish Pennant"
  | "Bearish Pennant"
  | "Bullish Rectangle"
  | "Bearish Rectangle"
  | "Cup and Handle"
  | "Rounding Top"
  | "Rounding Bottom"
  | "Ascending Channel"
  | "Descending Channel"
  | "Diamond Top"
  | "Diamond Bottom"
  | "Bump and Run"
  | "Island Reversal"
  | "Dead Cat Bounce"
  | "V Pattern"
  | "Tower Top"
  | "Tower Bottom"
  | "Pipe Top"
  | "Pipe Bottom"
  | "Bull Trap"
  | "Bear Trap"
  | "Kicker Pattern"
  | "Morning Star"
  | "Evening Star"
  | "Gaps Pattern"
  | "Support Breakout"
  | "Resistance Breakout";

export type DailyAnalysisInterval = "1m" | "5m" | "1h" | "1d";

export interface DetectedPattern {
  id: string;
  symbol: string;
  name: string; // Stock human-readable name e.g. "Reliance Industries"
  sector: string;
  marketCap: "Large Cap" | "Mid Cap";
  patternType: ChartPatternType;
  confidence: number; // 0 to 1 value (percentage represented as e.g. 0.85)
  timeframe: "Daily" | "Weekly";
  intervalLabel?: string; // e.g. "1m", "5m", "1h", "1d", "1wk"
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  detectedAt: string; // Latest candle date where pattern was validated
  status: "Active" | "Completed" | "Failed";
  points: { index: number; price: number; label: string }[];
  lines: { x1: number; y1: number; x2: number; y2: number; color?: string; style?: "solid" | "dashed" }[];
  stats: {
    successRate: number; // e.g. 74 (%)
    avgMove: number; // e.g. 12.5 (%)
  };
}

export interface StockMetadata {
  symbol: string;
  name: string;
  sector: string;
  marketCap: "Large Cap" | "Mid Cap";
}

export interface Alert {
  id: string;
  symbol: string;
  patternType: string;
  timeframe: string;
  detectedAt: string;
  price: number;
  read: boolean;
}

export interface UserPreferences {
  theme: "dark" | "light"; // Default dark/light choice
  watchlist: string[]; // Ticker list
  alertSettings: {
    browserNotifications: boolean;
    soundEnabled: boolean;
    autoRefresh: boolean;
  };
}

export interface AIAnalysis {
  outlook: "Bullish" | "Bearish" | "Neutral";
  summary: string;
  keyLevels: string;
  volumeAnalysis: string;
  tradingPlan: string;
}
