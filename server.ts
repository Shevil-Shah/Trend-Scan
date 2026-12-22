import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { scanStockPatterns } from "./src/utils/patternEngine.js";
import { Candle, DailyAnalysisInterval, DetectedPattern, StockMetadata } from "./src/types.js";

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Initialize Google GenAI on the server
let aiClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;
function getAIClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    aiClient = null;
    cachedApiKey = undefined;
    return null;
  }
  if (!aiClient || key !== cachedApiKey) {
    cachedApiKey = key;
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Top Indian stocks database
const INDIAN_STOCKS: StockMetadata[] = [
  { symbol: "RELIANCE.NS", name: "Reliance Industries Ltd", sector: "Energy & Utilities", marketCap: "Large Cap" },
  { symbol: "TCS.NS", name: "Tata Consultancy Services Ltd", sector: "Technology", marketCap: "Large Cap" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank Ltd", sector: "Financial Services", marketCap: "Large Cap" },
  { symbol: "INFY.NS", name: "Infosys Ltd", sector: "Technology", marketCap: "Large Cap" },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank Ltd", sector: "Financial Services", marketCap: "Large Cap" },
  { symbol: "SBIN.NS", name: "State Bank of India", sector: "Financial Services", marketCap: "Large Cap" },
  { symbol: "BHARTIARTL.NS", name: "Bharti Airtel Ltd", sector: "Technology", marketCap: "Large Cap" },
  { symbol: "ITC.NS", name: "ITC Ltd", sector: "Consumer Goods", marketCap: "Large Cap" },
  { symbol: "LT.NS", name: "Larsen & Toubro Ltd", sector: "Materials & Metals", marketCap: "Large Cap" },
  { symbol: "MARUTI.NS", name: "Maruti Suzuki India Ltd", sector: "Automotive", marketCap: "Large Cap" },
  { symbol: "TATASTEEL.NS", name: "Tata Steel Ltd", sector: "Materials & Metals", marketCap: "Large Cap" },
  { symbol: "SUNPHARMA.NS", name: "Sun Pharmaceutical Industries Ltd", sector: "Healthcare", marketCap: "Large Cap" },
  { symbol: "M&M.NS", name: "Mahindra & Mahindra Ltd", sector: "Automotive", marketCap: "Large Cap" },
  { symbol: "AXISBANK.NS", name: "Axis Bank Ltd", sector: "Financial Services", marketCap: "Large Cap" },
  { symbol: "HINDUNILVR.NS", name: "Hindustan Unilever Ltd", sector: "Consumer Goods", marketCap: "Large Cap" },
  { symbol: "WIPRO.NS", name: "Wipro Ltd", sector: "Technology", marketCap: "Large Cap" },
  { symbol: "TITAN.NS", name: "Titan Company Ltd", sector: "Consumer Goods", marketCap: "Large Cap" },
  { symbol: "ASIANPAINT.NS", name: "Asian Paints Ltd", sector: "Consumer Goods", marketCap: "Large Cap" },
  { symbol: "NTPC.NS", name: "NTPC Ltd", sector: "Energy & Utilities", marketCap: "Large Cap" },
  { symbol: "ONGC.NS", name: "Oil & Natural Gas Corporation Ltd", sector: "Energy & Utilities", marketCap: "Large Cap" },
  { symbol: "FEDERALBNK.NS", name: "Federal Bank Ltd", sector: "Financial Services", marketCap: "Mid Cap" },
  { symbol: "VOLTAS.NS", name: "Voltas Ltd", sector: "Consumer Goods", marketCap: "Mid Cap" },
  { symbol: "TATACOMM.NS", name: "Tata Communications Ltd", sector: "Technology", marketCap: "Mid Cap" },
  { symbol: "BEL.NS", name: "Bharat Electronics Ltd", sector: "Materials & Metals", marketCap: "Mid Cap" },
  { symbol: "POLYCAB.NS", name: "Polycab India Ltd", sector: "Materials & Metals", marketCap: "Mid Cap" },
  { symbol: "ESCORTS.NS", name: "Escorts Kubota Ltd", sector: "Automotive", marketCap: "Mid Cap" },
];

function normalizeDailyInterval(raw: unknown): DailyAnalysisInterval {
  if (raw === "1m" || raw === "5m" || raw === "1h" || raw === "1d") return raw;
  return "5m";
}

function formatCandleTimeIST(unixSeconds: number, isIntraday: boolean): string {
  const date = new Date(unixSeconds * 1000);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const ymd = `${get("year")}-${get("month")}-${get("day")}`;
  if (!isIntraday) return ymd;
  const hh = get("hour") === "24" ? "00" : get("hour");
  return `${ymd} ${hh}:${get("minute")}`;
}

// Helper to generate elegant realistic synthetic candlestick data when offline/rate-limited
function generateSeededCandles(
  symbol: string,
  timeframe: "Daily" | "Weekly" = "Daily",
  dailyInterval: DailyAnalysisInterval = "5m"
): Candle[] {
  const candles: Candle[] = [];
  const count = 120; // Enough historical bars
  const now = new Date();
  
  // Set up a seed price based on ticker symbol hash
  let seed = 0;
  for (let i = 0; i < symbol.length; i++) {
    seed += symbol.charCodeAt(i) * (i + 1);
  }
  
  let basePrice = (seed % 1500) + 200; // Rs 200 to 1700 range
  let currentVal = basePrice;
  
  // Choose standard volatility based on the symbol
  const volScale =
    timeframe === "Weekly"
      ? 1.4
      : dailyInterval === "1m"
      ? 0.2
      : dailyInterval === "5m"
      ? 0.35
      : dailyInterval === "1h"
      ? 0.65
      : 1;
  const vol = (0.015 + ((seed % 10) * 0.002)) * volScale;
  
  const stepMs =
    timeframe === "Weekly"
      ? 7 * 24 * 60 * 60 * 1000
      : dailyInterval === "1m"
      ? 60 * 1000
      : dailyInterval === "5m"
      ? 5 * 60 * 1000
      : dailyInterval === "1h"
      ? 60 * 60 * 1000
      : 24 * 60 * 60 * 1000;
  const isIntraday = timeframe === "Daily" && dailyInterval !== "1d";

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * stepMs);
    if (!isIntraday && timeframe === "Daily" && (d.getDay() === 0 || d.getDay() === 6)) {
      continue;
    }
    
    const cycle = Math.sin((count - i) / 8) * basePrice * 0.08 * volScale;
    const trend = ((count - i) / count) * basePrice * 0.15 * volScale;
    const randomPercent = (Math.sin(i * 1234.567) + Math.cos(i * 9876.543)) / 2;
    const randomWalk = randomPercent * vol * currentVal;

    currentVal = basePrice + cycle + trend + randomWalk;
    if (currentVal < 10) currentVal = 10;

    const open = currentVal * (1 + (Math.sin(i * 222.2) * vol * 0.3));
    const close = currentVal * (1 + (Math.cos(i * 333.3) * vol * 0.3));
    const high = Math.max(open, close) * (1 + Math.abs(Math.sin(i * 444.4)) * vol * 0.6);
    const low = Math.min(open, close) * (1 - Math.abs(Math.cos(i * 555.5)) * vol * 0.6);
    
    const baseVolume = 100000 + (seed % 900000);
    const volumeMultiplier = 1 + Math.max(0, Math.sin((count - i) / 5)) * 1.5 + (i % 3 === 0 ? 0.8 : 0);
    const volume = Math.round(baseVolume * volumeMultiplier);

    const unixSec = Math.floor(d.getTime() / 1000);
    candles.push({
      time: formatCandleTimeIST(unixSec, isIntraday),
      timestamp: unixSec,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });
  }

  return candles;
}

const CANDLES_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes for intraday responsiveness
const candlesCache = new Map<string, { timestamp: number; candles: Candle[]; isLive: boolean }>();

// Fetch historical candles from Yahoo Finance with robust multi-host query fallback and caching
async function fetchYahooFinanceCandles(
  symbol: string,
  timeframe: "Daily" | "Weekly" = "Daily",
  dailyInterval: DailyAnalysisInterval = "5m"
): Promise<Candle[]> {
  const effectiveInterval = timeframe === "Weekly" ? "1wk" : dailyInterval;
  const isIntraday = timeframe === "Daily" && dailyInterval !== "1d";
  const cacheKey = `${symbol}|${timeframe}|${effectiveInterval}`;
  const cached = candlesCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CANDLES_CACHE_TTL_MS) {
    return cached.candles;
  }

  const range =
    timeframe === "Weekly"
      ? "1y"
      : dailyInterval === "1m"
      ? "5d"
      : dailyInterval === "5m"
      ? "5d"
      : dailyInterval === "1h"
      ? "1mo"
      : "6mo";
  const interval = effectiveInterval;
  const hosts = [
    "https://query1.finance.yahoo.com",
    "https://query2.finance.yahoo.com"
  ];

  let lastError: any = null;

  for (const host of hosts) {
    const url = `${host}/v8/finance/chart/${symbol}?range=${range}&interval=${interval}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`Yahoo returned status ${res.status}`);
      }

      const data: any = await res.json();
      const result = data?.chart?.result?.[0];
      if (!result) {
        throw new Error(`Data format invalid for ${symbol}`);
      }

      const timestamps: number[] = result.timestamp || [];
      const quotes = result.indicators?.quote?.[0] || {};
      const opens: number[] = quotes.open || [];
      const highs: number[] = quotes.high || [];
      const lows: number[] = quotes.low || [];
      const closes: number[] = quotes.close || [];
      const volumes: number[] = quotes.volume || [];

      const parsedCandles: Candle[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const open = opens[i];
        const high = highs[i];
        const low = lows[i];
        const close = closes[i];

        if (open === null || high === null || low === null || close === null || timestamps[i] === null) {
          continue;
        }

        parsedCandles.push({
          time: formatCandleTimeIST(timestamps[i], isIntraday),
          timestamp: timestamps[i],
          open: parseFloat(open.toFixed(2)),
          high: parseFloat(high.toFixed(2)),
          low: parseFloat(low.toFixed(2)),
          close: parseFloat(close.toFixed(2)),
          volume: volumes[i] ? Math.round(volumes[i]) : 0,
        });
      }

      const candles = isIntraday ? parsedCandles.slice(-200) : parsedCandles;

      if (candles.length > 0) {
        candlesCache.set(cacheKey, { timestamp: Date.now(), candles, isLive: true });
        return candles;
      }
      throw new Error(`No valid candles parsed for ${symbol}`);
    } catch (error: any) {
      clearTimeout(timeoutId);
      lastError = error;
    }
  }

  if (cached) {
    return cached.candles;
  }

  console.warn(`[YahooFinance API Error] Failed to fetch data for ${symbol} (${timeframe}/${effectiveInterval}). Using synthetic backup. Error:`, lastError?.message || lastError);
  return generateSeededCandles(symbol, timeframe, dailyInterval);
}

// 1. API: List all Indian stocks
app.get("/api/stocks", (req, res) => {
  res.json(INDIAN_STOCKS);
});

interface MarketIndexQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  percent: number;
  updatedAt: number;
}

const INDEX_DEFINITIONS = [
  { symbol: "^NSEI", name: "NIFTY 50" },
  { symbol: "^BSESN", name: "SENSEX" },
  { symbol: "^NSEBANK", name: "NIFTY BANK" },
];

let cachedIndices: { timestamp: number; data: MarketIndexQuote[] } | null = null;
const INDICES_CACHE_TTL_MS = 30 * 1000;

async function fetchYahooIndexQuote(symbol: string, name: string): Promise<MarketIndexQuote> {
  const hosts = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];
  let lastError: any = null;

  for (const host of hosts) {
    const url = `${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`Yahoo returned status ${res.status}`);
      }

      const data: any = await res.json();
      const result = data?.chart?.result?.[0];
      const meta = result?.meta;
      if (!meta || typeof meta.regularMarketPrice !== "number") {
        throw new Error(`Invalid index payload for ${symbol}`);
      }

      const price = meta.regularMarketPrice;
      const prevClose =
        typeof meta.regularMarketPreviousClose === "number"
          ? meta.regularMarketPreviousClose
          : typeof meta.chartPreviousClose === "number"
          ? meta.chartPreviousClose
          : price;

      const change = typeof meta.fulldayChange === "number" ? meta.fulldayChange : price - prevClose;
      const percent =
        typeof meta.regularMarketChangePercent === "number"
          ? meta.regularMarketChangePercent
          : prevClose
          ? (change / prevClose) * 100
          : 0;

      return {
        symbol,
        name,
        price: parseFloat(price.toFixed(2)),
        change: parseFloat(change.toFixed(2)),
        percent: parseFloat(percent.toFixed(2)),
        updatedAt: typeof meta.regularMarketTime === "number" ? meta.regularMarketTime * 1000 : Date.now(),
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastError = err;
    }
  }

  throw lastError || new Error(`Failed to fetch index quote for ${symbol}`);
}

// 1b. API: Fetch live Indian market index quotes (NIFTY 50, SENSEX, NIFTY BANK)
app.get("/api/indices", async (req, res) => {
  const forceRefresh = req.query.refresh === "true";
  if (!forceRefresh && cachedIndices && Date.now() - cachedIndices.timestamp < INDICES_CACHE_TTL_MS) {
    return res.json(cachedIndices.data);
  }

  try {
    const quotes = await Promise.all(
      INDEX_DEFINITIONS.map((idx) => fetchYahooIndexQuote(idx.symbol, idx.name))
    );
    cachedIndices = {
      timestamp: Date.now(),
      data: quotes,
    };
    return res.json(quotes);
  } catch (err: any) {
    console.warn("[YahooFinance Indices] Failed to refresh live indices:", err?.message || err);
    if (cachedIndices) {
      return res.json(cachedIndices.data);
    }
    return res.status(502).json({ error: "Unable to fetch live market index data right now." });
  }
});

// Cache scanned patterns on server-side per daily analysis interval
const cachedPatternsByInterval = new Map<DailyAnalysisInterval, { timestamp: number; data: DetectedPattern[] }>();
const PATTERNS_CACHE_TTL_MS = 3 * 60 * 1000;
const activeScanPromises = new Map<DailyAnalysisInterval, Promise<void>>();

// Batched concurrent scanner to fetch real Yahoo Finance patterns quickly (~1-2s)
async function refreshPatternsCache(dailyInterval: DailyAnalysisInterval = "5m"): Promise<void> {
  const existing = activeScanPromises.get(dailyInterval);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    console.log(`[Scanner Worker] Scanning live NSE charts (Daily=${dailyInterval}, Weekly=1wk)...`);
    try {
      const listPatterns: DetectedPattern[] = [];
      const BATCH_SIZE = 6;

      for (let i = 0; i < INDIAN_STOCKS.length; i += BATCH_SIZE) {
        const batch = INDIAN_STOCKS.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.all(
          batch.map(async (stock) => {
            try {
              const [dCandles, wCandles] = await Promise.all([
                fetchYahooFinanceCandles(stock.symbol, "Daily", dailyInterval),
                fetchYahooFinanceCandles(stock.symbol, "Weekly", dailyInterval),
              ]);
              const dPatterns = scanStockPatterns(
                stock.symbol,
                stock.name,
                stock.sector,
                stock.marketCap,
                dCandles,
                "Daily",
                dailyInterval
              );
              const wPatterns = scanStockPatterns(
                stock.symbol,
                stock.name,
                stock.sector,
                stock.marketCap,
                wCandles,
                "Weekly",
                "1wk"
              );
              return [...dPatterns, ...wPatterns];
            } catch (err: any) {
              console.warn(`[Scanner Worker] Ticker ${stock.symbol} failed:`, err?.message || err);
              return [];
            }
          })
        );
        for (const pats of batchResults) {
          listPatterns.push(...pats);
        }
      }

      if (listPatterns.length > 0) {
        listPatterns.sort((a, b) => b.confidence - a.confidence);
        cachedPatternsByInterval.set(dailyInterval, {
          timestamp: Date.now(),
          data: listPatterns,
        });
        console.log(`[Scanner Worker] Scan complete (${dailyInterval})! Loaded ${listPatterns.length} live breakout patterns.`);
      }
    } catch (error: any) {
      console.error(`[Scanner Worker] Uncaught scan loop error:`, error?.message || error);
    } finally {
      activeScanPromises.delete(dailyInterval);
    }
  })();

  activeScanPromises.set(dailyInterval, promise);
  return promise;
}

// 2. API: Scan and return active patterns across all stocks
app.get("/api/patterns", async (req, res) => {
  const forceRefresh = req.query.refresh === "true";
  const dailyInterval = normalizeDailyInterval(req.query.dailyInterval);
  const cachedPatterns = cachedPatternsByInterval.get(dailyInterval);

  if (!cachedPatterns) {
    // Wait for the initial live scan (capped at 8s) so clients receive real prices rather than stale seed numbers
    await Promise.race([
      refreshPatternsCache(dailyInterval),
      new Promise((resolve) => setTimeout(resolve, 8000)),
    ]);
  } else if (forceRefresh || Date.now() - cachedPatterns.timestamp > PATTERNS_CACHE_TTL_MS) {
    refreshPatternsCache(dailyInterval);
  }

  const latest = cachedPatternsByInterval.get(dailyInterval);
  res.json(latest ? latest.data : []);
});

// 3. API: Fetch historical stock candlestick charts and real-time updates
app.get("/api/stock/:symbol", async (req, res) => {
  const symbol = req.params.symbol;
  const timeframe: "Daily" | "Weekly" = req.query.timeframe === "Weekly" ? "Weekly" : "Daily";
  const dailyInterval = normalizeDailyInterval(req.query.dailyInterval);
  const effectiveInterval = timeframe === "Weekly" ? "1wk" : dailyInterval;
  const stock = INDIAN_STOCKS.find((s) => s.symbol === symbol.toUpperCase() || s.symbol === symbol);

  if (!stock) {
    return res.status(404).json({ error: "Indian Stock not listed in catalog" });
  }

  try {
    const candles = await fetchYahooFinanceCandles(stock.symbol, timeframe, dailyInterval);
    const patterns = scanStockPatterns(
      stock.symbol,
      stock.name,
      stock.sector,
      stock.marketCap,
      candles,
      timeframe,
      effectiveInterval
    );

    res.json({
      stock,
      candles,
      patterns,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// In-memory TTL cache and in-flight deduplication for AI technical analysis reports
interface CachedAnalysisEntry {
  data: {
    outlook: "Bullish" | "Bearish" | "Neutral";
    summary: string;
    keyLevels: string;
    volumeAnalysis: string;
    tradingPlan: string;
  };
  expiresAt: number;
}
const ANALYSIS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const analysisCache = new Map<string, CachedAnalysisEntry>();
const inFlightAnalysis = new Map<string, Promise<CachedAnalysisEntry["data"]>>();

function extractUpstreamErrorInfo(err: any): { status: number; code: string; message: string; retryAfterSeconds?: number } {
  const rawMessage = typeof err?.message === "string" ? err.message : String(err || "");
  const numericStatus = Number(err?.status || err?.code);

  if (numericStatus === 429 || rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("Rate limit exceeded")) {
    const secMatch = rawMessage.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i) || rawMessage.match(/retry in\s+([\d.]+)s/i);
    const retryAfterSeconds = secMatch ? Math.ceil(Number(secMatch[1])) : undefined;
    const durationMatch = rawMessage.match(/retry in\s+([0-9hms.]+)/i);
    const isDaily = rawMessage.includes("PerDay") || rawMessage.toLowerCase().includes("per day");
    return {
      status: 429,
      code: "RESOURCE_EXHAUSTED",
      retryAfterSeconds,
      message: isDaily
        ? `Daily Gemini API quota reached on Free Tier${durationMatch ? ` (resets in ${durationMatch[1]})` : ""}. You can select a billing-enabled API key in Settings > Secrets to increase your quota.`
        : `Gemini API rate limit reached${durationMatch ? ` (retry in ${durationMatch[1]})` : ""}. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.`,
    };
  }

  if (numericStatus === 403 || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      code: "PERMISSION_DENIED",
      message: "Gemini API access denied. Please verify your API key in Settings > Secrets.",
    };
  }

  if (numericStatus === 400 || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status: 400,
      code: "API_KEY_INVALID",
      message: "Invalid Gemini API configuration or key. Please check your key in Settings > Secrets.",
    };
  }

  return {
    status: numericStatus >= 400 && numericStatus < 600 ? numericStatus : 502,
    code: "UPSTREAM_ERROR",
    message: "Unable to generate Gemini technical analysis right now. Please try again.",
  };
}

async function generateTechnicalAnalysisWithRetry(
  ai: GoogleGenAI,
  stock: StockMetadata,
  patternType: string,
  confidence: number,
  timeframe: string,
  lastPrice: number
): Promise<CachedAnalysisEntry["data"]> {
  const prompt = `Analyze the following Indian equity technical chart pattern:
Stock: ${stock.name} (${stock.symbol})
Sector: ${stock.sector}
Detected Pattern: ${patternType} (Confidence: ${(confidence * 100).toFixed(0)}%)
Timeframe: ${timeframe}
Current Price (approx): Rs. ${lastPrice}

Provide a concise technical assessment containing exactly these JSON fields:
1. outlook: Exactly one of "Bullish", "Bearish", or "Neutral"
2. summary: A concise 2-3 sentence analysis of the pattern's setup in Indian markets.
3. keyLevels: Key resistance, breakout pivot, and support price levels (with Rs. prefix).
4. volumeAnalysis: Key trading volume behavior needed to confirm this pattern.
5. tradingPlan: Concrete trading plan with entry confirmation, target zone, and stop-loss risk level.`;

  const maxAttempts = 2;
  let lastErr: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: "gemini-4-hydrogen",
          system_instruction:
            "You are a Chartered Market Technician (CMT) specializing in Indian stock markets (NSE/BSE). Return only valid JSON matching the requested schema.",
          input: prompt,
          generation_config: {
            thinking_level: "low",
          },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                outlook: {
                  type: "string",
                  description: 'Exactly one of "Bullish", "Bearish", or "Neutral"',
                },
                summary: { type: "string" },
                keyLevels: { type: "string" },
                volumeAnalysis: { type: "string" },
                tradingPlan: { type: "string" },
              },
              required: ["outlook", "summary", "keyLevels", "volumeAnalysis", "tradingPlan"],
            },
          },
        },
        {
          maxRetries: 0,
          timeout: 20000,
        }
      );

      const rawText = (interaction.output_text || "{}")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(rawText);
      const rawOutlook = String(parsed.outlook || "Neutral");
      const outlook: "Bullish" | "Bearish" | "Neutral" =
        rawOutlook.toLowerCase().includes("bull")
          ? "Bullish"
          : rawOutlook.toLowerCase().includes("bear")
          ? "Bearish"
          : "Neutral";

      return {
        outlook,
        summary: String(parsed.summary || ""),
        keyLevels: String(parsed.keyLevels || ""),
        volumeAnalysis: String(parsed.volumeAnalysis || ""),
        tradingPlan: String(parsed.tradingPlan || ""),
      };
    } catch (err: any) {
      lastErr = err;
      const info = extractUpstreamErrorInfo(err);
      const isTransient = info.status >= 500 || (info.status === 429 && (info.retryAfterSeconds ?? 999) <= 3);
      if (attempt < maxAttempts && isTransient) {
        const delayMs = 1000 * attempt + Math.floor(Math.random() * 400);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }

  throw lastErr;
}

// 4. API: Generates AI-assisted technical report using process.env.GEMINI_API_KEY
app.post("/api/analysis/:symbol", async (req, res) => {
  const symbol = req.params.symbol;
  const { patternType, confidence, timeframe, dailyInterval, lastPrice, forceRefresh } = req.body || {};

  const stock = INDIAN_STOCKS.find((s) => s.symbol === symbol.toUpperCase() || s.symbol === symbol);
  if (!stock) {
    return res.status(404).json({ error: "Indian stock not found in database" });
  }

  if (!patternType || typeof patternType !== "string") {
    return res.status(400).json({ error: "Valid patternType is required." });
  }

  const normalizedTimeframe = timeframe === "Weekly" ? "Weekly" : "Daily";
  const normalizedSubInterval = normalizedTimeframe === "Weekly" ? "1wk" : normalizeDailyInterval(dailyInterval);
  const timeframeDescription = normalizedTimeframe === "Weekly" ? "Weekly (1wk)" : `Daily (${normalizedSubInterval})`;
  const normalizedConfidence = Number.isFinite(Number(confidence)) ? Number(confidence) : 0.75;
  const normalizedLastPrice = Number.isFinite(Number(lastPrice)) ? Number(lastPrice) : 0;

  const ai = getAIClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured. Please add your key in Settings > Secrets.",
      code: "API_KEY_MISSING",
    });
  }

  const cacheKey = `${stock.symbol}|${patternType}|${timeframeDescription}`;
  const cached = analysisCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  try {
    let pending = inFlightAnalysis.get(cacheKey);
    if (!pending) {
      pending = generateTechnicalAnalysisWithRetry(
        ai,
        stock,
        patternType,
        normalizedConfidence,
        timeframeDescription,
        normalizedLastPrice
      ).finally(() => {
        inFlightAnalysis.delete(cacheKey);
      });
      inFlightAnalysis.set(cacheKey, pending);
    }

    const result = await pending;

    // Keep cache bounded
    if (analysisCache.size >= 200) {
      const oldestKey = analysisCache.keys().next().value;
      if (oldestKey) analysisCache.delete(oldestKey);
    }
    analysisCache.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS,
    });

    return res.json(result);
  } catch (err: any) {
    const info = extractUpstreamErrorInfo(err);
    console.warn(`[Gemini API] ${info.code} (${info.status}) for ${stock.symbol}`);
    if (info.retryAfterSeconds) {
      res.setHeader("Retry-After", String(info.retryAfterSeconds));
    }
    return res.status(info.status).json({
      error: info.message,
      code: info.code,
      retryAfterSeconds: info.retryAfterSeconds,
    });
  }
});

// Configure Vite integration
async function main() {
  // Warm up live Yahoo Finance pattern scan immediately in background (5m default intraday analysis)
  refreshPatternsCache("5m");

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production build files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Indian Stocks Scanner Server running at http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Startup error:", err);
});
