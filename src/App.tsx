import { useState, useEffect, useMemo, useRef } from "react";
import { Candle, ChartPatternType, DailyAnalysisInterval, DetectedPattern, Alert, UserPreferences, StockMetadata } from "./types";
import InteractiveChart from "./components/InteractiveChart";
import StatsDashboard from "./components/StatsDashboard";
import AIPrediction from "./components/AIPrediction";
import PatternStrategyPanel from "./components/PatternStrategyPanel";
import ChartPatternPlaybook from "./components/ChartPatternPlaybook";
import {
  TrendingUp,
  Search,
  Filter,
  Volume2,
  VolumeX,
  Bell,
  Star,
  Activity,
  Layers,
  PieChart,
  RefreshCw,
  Clock,
  ExternalLink,
  Sliders,
  ChevronRight,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  X,
  Plus
} from "lucide-react";

export default function App() {
  // Primary raw data state loaded from server scanner
  const [allPatterns, setAllPatterns] = useState<DetectedPattern[]>([]);
  const [stockCatalog, setStockCatalog] = useState<StockMetadata[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<DetectedPattern | null>(null);
  const [activeSymbol, setActiveSymbol] = useState<string>("RELIANCE.NS");
  const [chartTimeframe, setChartTimeframe] = useState<"Daily" | "Weekly">("Daily");
  const [dailyInterval, setDailyInterval] = useState<DailyAnalysisInterval>("5m");
  const [chartCandles, setChartCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [chartLoading, setChartLoading] = useState<boolean>(false);
  const [intervalScanning, setIntervalScanning] = useState<boolean>(false);
  const [scanningStatus, setScanningStatus] = useState<string>("Initializing secure proxy...");
  const [scannerError, setScannerError] = useState<string | null>(null);

  // Refs to avoid stale closures during 60s auto-refresh and async requests
  const selectedPatternRef = useRef<DetectedPattern | null>(null);
  const allPatternsRef = useRef<DetectedPattern[]>([]);
  const candleRequestSeqRef = useRef<number>(0);
  const dailyIntervalRef = useRef<DailyAnalysisInterval>("5m");

  const updateSelectedPattern = (pat: DetectedPattern | null) => {
    selectedPatternRef.current = pat;
    setSelectedPattern(pat);
  };

  // Search & Filtering state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSector, setSelectedSector] = useState<string>("All Sectors");
  const [selectedCap, setSelectedCap] = useState<string>("All Caps");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [selectedInterval, setSelectedInterval] = useState<"All" | "Daily" | "Weekly">("All");
  const [selectedPatternType, setSelectedPatternType] = useState<string>("All Patterns");
  const [watchlistOnly, setWatchlistOnly] = useState<boolean>(false);

  // User preferences & Watchlists persisted in local storage
  const [preferences, setPreferences] = useState<UserPreferences>({
    theme: "dark",
    watchlist: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "MARUTI.NS"],
    alertSettings: {
      browserNotifications: false,
      soundEnabled: true,
      autoRefresh: true,
    },
  });

  // Client Alerts log
  const [alertsHistory, setAlertsHistory] = useState<Alert[]>([]);
  const [showAlertPanel, setShowAlertPanel] = useState<boolean>(false);
  const [showPreferencesPanel, setShowPreferencesPanel] = useState<boolean>(false);
  const [rightPanelTab, setRightPanelTab] = useState<"strategy" | "ai">("strategy");
  const [playbookFocusType, setPlaybookFocusType] = useState<ChartPatternType | null>(null);

  // Live Indian indices ticker tape (Nifty 50, Sensex, Nifty Bank) fetched from backend proxy
  const [indices, setIndices] = useState<
    { symbol: string; name: string; price: number; change: number; percent: number; updatedAt?: number }[]
  >([]);
  const [indicesLoading, setIndicesLoading] = useState<boolean>(true);

  // Read local storage on initial mount
  useEffect(() => {
    const cachedPrefs = localStorage.getItem("indian_scanner_preferences");
    if (cachedPrefs) {
      try {
        setPreferences(JSON.parse(cachedPrefs));
      } catch (e) {
        console.error("Failed to parse cached preferences");
      }
    }

    const cachedAlerts = localStorage.getItem("indian_scanner_alerts");
    if (cachedAlerts) {
      try {
        const parsed = JSON.parse(cachedAlerts);
        if (Array.isArray(parsed)) {
          const seenAlertIds = new Set<string>();
          const dedupedAlerts = parsed.filter((a: Alert) => {
            if (!a?.id || seenAlertIds.has(a.id)) return false;
            seenAlertIds.add(a.id);
            return true;
          });
          setAlertsHistory(dedupedAlerts);
        }
      } catch (e) {
        console.error("Failed to parse alerts log");
      }
    }

    // Request browser notification permissions on startup if supported
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Sync preferences object to local Storage
  const updatePreferences = (updater: (prev: UserPreferences) => UserPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      localStorage.setItem("indian_scanner_preferences", JSON.stringify(next));
      return next;
    });
  };

  // Toggle stock in custom watchlist
  const toggleWatchlist = (symbol: string) => {
    updatePreferences((prev) => {
      const exists = prev.watchlist.includes(symbol);
      const updatedList = exists
        ? prev.watchlist.filter((s) => s !== symbol)
        : [...prev.watchlist, symbol];
      return { ...prev, watchlist: updatedList };
    });
  };

  // Sound generator using native audio synthesis
  const triggerAudioBeep = () => {
    if (!preferences.alertSettings.soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Beep 1
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.frequency.setValueAtTime(620, audioCtx.currentTime); // High pitch
      gain1.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.15);

      // Beep 2 slightly staggered
      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.2);
      }, 90);
    } catch (err) {
      console.warn("Audio Context blocked by browser safety standard or unsupported.");
    }
  };

  // Resilient JSON fetch helper with short exponential backoff for transient proxy/restart hiccups
  const fetchJsonWithRetry = async <T,>(url: string, retries = 3, baseDelayMs = 700): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          if (res.status >= 500 && attempt < retries) {
            await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
            continue;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as T;
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
          continue;
        }
      }
    }
    throw lastError;
  };

  // Fetch live market indices from backend proxy
  const fetchLiveIndices = async (forceRefresh = false) => {
    try {
      const data = await fetchJsonWithRetry<
        { symbol: string; name: string; price: number; change: number; percent: number; updatedAt?: number }[]
      >(forceRefresh ? "/api/indices?refresh=true" : "/api/indices", 2, 700);
      if (Array.isArray(data) && data.length > 0) {
        setIndices(data);
      }
    } catch (err) {
      console.warn("Unable to load live indices:", err);
    } finally {
      setIndicesLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveIndices();
  }, []);

  // Primary scanner invocation on mount and refreshes
  const runMarketScanner = async (showLoadingOverlay = true, intervalOverride?: DailyAnalysisInterval) => {
    const activeInterval = intervalOverride || dailyIntervalRef.current;
    if (showLoadingOverlay) setLoading(true);
    else setIntervalScanning(true);
    setScannerError(null);
    setScanningStatus("Fetching list of Indian equity constituent parameters...");
    try {
      // 1. Fetch Indian stock list catalog
      const catalog = await fetchJsonWithRetry<StockMetadata[]>("/api/stocks", 3, 700);
      setStockCatalog(catalog);

      setScanningStatus(`Scanning NSE ${activeInterval} & Weekly chart structures for breakout patterns...`);
      // 2. Fetch all active patterns and deduplicate by id
      const rawPatterns = await fetchJsonWithRetry<DetectedPattern[]>(
        `/api/patterns?dailyInterval=${encodeURIComponent(activeInterval)}`,
        3,
        800
      );
      // Ignore stale interval scan response if user switched daily interval again
      if (activeInterval !== dailyIntervalRef.current) return;

      const seenPatternIds = new Set<string>();
      const patterns = rawPatterns.filter((p) => {
        if (!p?.id || seenPatternIds.has(p.id)) return false;
        seenPatternIds.add(p.id);
        return true;
      });
      const prevPatterns = allPatternsRef.current;
      allPatternsRef.current = patterns;
      setAllPatterns(patterns);

      // Evaluate if any new alerts are triggered compared to previous load
      if (patterns.length > 0 && prevPatterns.length > 0) {
        const previousKeys = new Set(prevPatterns.map((p) => p.id));
        const newlyFormed = patterns.filter((p) => !previousKeys.has(p.id));

        if (newlyFormed.length > 0) {
          // Play trading alert beep sound
          triggerAudioBeep();

          // Push to alerts list while deduplicating against existing alert IDs
          const generatedAlerts: Alert[] = newlyFormed.map((p) => ({
            id: `${p.id}-alert`,
            symbol: p.symbol,
            patternType: p.patternType,
            timeframe: p.timeframe,
            detectedAt: p.detectedAt,
            price: p.entryPrice,
            read: false,
          }));

          setAlertsHistory((prev) => {
            const existingIds = new Set(prev.map((a) => a.id));
            const uniqueNewAlerts = generatedAlerts.filter((a) => {
              if (existingIds.has(a.id)) return false;
              existingIds.add(a.id);
              return true;
            });
            const nextAlerts = [...uniqueNewAlerts, ...prev].slice(0, 50); // limit logs
            localStorage.setItem("indian_scanner_alerts", JSON.stringify(nextAlerts));
            return nextAlerts;
          });

          // Raise OS native desktop notifications
          newlyFormed.forEach((p) => {
            if (typeof Notification !== "undefined" && Notification.permission === "granted" && preferences.alertSettings.browserNotifications) {
              new Notification(`Pattern Detected: ${p.symbol}`, {
                body: `${p.patternType} forming on ${p.timeframe} (${p.intervalLabel || activeInterval}) at entry ₹${p.entryPrice}!`,
                icon: "/favicon.ico",
              });
            }
          });
        }
      }

      // Default load only: Auto-highlight the highest confidence pattern when nothing is selected yet
      if (patterns.length > 0 && !selectedPatternRef.current) {
        const topPattern = patterns[0];
        updateSelectedPattern(topPattern);
        fetchStockCandles(topPattern.symbol, topPattern.timeframe, topPattern, activeInterval);
      }
    } catch (e) {
      console.warn("Scanner request temporarily unavailable:", e);
      if (allPatternsRef.current.length === 0) {
        setScannerError("Unable to reach the market scanner backend right now. Please retry.");
      }
    } finally {
      setLoading(false);
      setIntervalScanning(false);
    }
  };

  const runMarketScannerRef = useRef(runMarketScanner);
  runMarketScannerRef.current = runMarketScanner;

  // Initial scan on mount only
  useEffect(() => {
    runMarketScannerRef.current(true);
  }, []);

  // Auto-refresh scanner statistics and live indices on interval
  useEffect(() => {
    if (!preferences.alertSettings.autoRefresh) return;
    const cron = setInterval(() => {
      runMarketScannerRef.current(false);
      fetchLiveIndices(true);
    }, 60000); // refresh patterns & indices every 60s
    return () => clearInterval(cron);
  }, [preferences.alertSettings.autoRefresh]);

  // Fetch charts candles whenever stock is loaded
  const fetchStockCandles = async (
    symbol: string,
    timeframe: "Daily" | "Weekly" = "Daily",
    patternContext: DetectedPattern | null = null,
    dailyOverride?: DailyAnalysisInterval
  ) => {
    const reqId = ++candleRequestSeqRef.current;
    const activeDaily = dailyOverride || dailyIntervalRef.current;
    setActiveSymbol(symbol);
    setChartTimeframe(timeframe);
    if (patternContext) {
      updateSelectedPattern(patternContext);
    }
    setChartLoading(true);
    try {
      const data = await fetchJsonWithRetry<{ stock: StockMetadata; candles: Candle[]; patterns: DetectedPattern[] }>(
        `/api/stock/${encodeURIComponent(symbol)}?timeframe=${timeframe}&dailyInterval=${encodeURIComponent(activeDaily)}`,
        2,
        700
      );

      // Ignore stale responses if the user already selected another stock
      if (reqId !== candleRequestSeqRef.current) return;

      const freshCandles: Candle[] = data.candles || [];
      const freshPatterns: DetectedPattern[] = data.patterns || [];
      setChartCandles(freshCandles);

      if (patternContext) {
        const syncedPattern =
          freshPatterns.find(
            (p) => p.patternType === patternContext.patternType && p.timeframe === patternContext.timeframe
          ) || null;

        if (syncedPattern) {
          updateSelectedPattern(syncedPattern);
        } else if (freshCandles.length > 0) {
          const minLow = Math.min(...freshCandles.map((c) => c.low));
          const maxHigh = Math.max(...freshCandles.map((c) => c.high));
          const isWithinScale =
            patternContext.entryPrice >= minLow * 0.5 && patternContext.entryPrice <= maxHigh * 1.5;
          updateSelectedPattern(isWithinScale ? patternContext : freshPatterns[0] || null);
        } else {
          updateSelectedPattern(patternContext);
        }
      } else {
        const matchPattern = freshPatterns.find((p) => p.timeframe === timeframe) || null;
        updateSelectedPattern(matchPattern);
      }
    } catch (err) {
      console.warn("Unable to retrieve historical chart candles:", err);
    } finally {
      if (reqId === candleRequestSeqRef.current) {
        setChartLoading(false);
      }
    }
  };

  // Handle click on stock row
  const handleStockClick = (pattern: DetectedPattern) => {
    fetchStockCandles(pattern.symbol, pattern.timeframe, pattern);
  };

  // Handle switching chart between Daily and Weekly intervals
  const handleChartTimeframeChange = (nextTimeframe: "Daily" | "Weekly") => {
    if (nextTimeframe === chartTimeframe) return;
    const matchingFromList =
      allPatternsRef.current.find((p) => p.symbol === activeSymbol && p.timeframe === nextTimeframe) || null;
    fetchStockCandles(activeSymbol, nextTimeframe, matchingFromList);
  };

  // Handle switching Daily intraday analysis granularity (1m / 5m / 1h / 1d)
  const handleDailyIntervalChange = (nextInterval: DailyAnalysisInterval) => {
    if (nextInterval === dailyIntervalRef.current) return;
    dailyIntervalRef.current = nextInterval;
    setDailyInterval(nextInterval);
    runMarketScanner(false, nextInterval);
    fetchStockCandles(activeSymbol, "Daily", null, nextInterval);
  };

  // Sector list helper
  const sectors = useMemo(() => {
    const list = new Set(stockCatalog.map((s) => s.sector));
    return ["All Sectors", ...Array.from(list)];
  }, [stockCatalog]);

  // Pattern types list helper
  const patternTypes = useMemo(() => {
    return [
      "All Patterns",
      "Cup and Handle",
      "Head and Shoulders",
      "Inverse Head and Shoulders",
      "Double Top",
      "Double Bottom",
      "Triple Top",
      "Triple Bottom",
      "Ascending Triangle",
      "Descending Triangle",
      "Symmetrical Triangle",
      "Rising Wedge",
      "Falling Wedge",
      "Broadening Wedge",
      "Bullish Flag",
      "Bearish Flag",
      "Bullish Pennant",
      "Bearish Pennant",
      "Bullish Rectangle",
      "Bearish Rectangle",
      "Rounding Bottom",
      "Rounding Top",
      "Ascending Channel",
      "Descending Channel",
      "Diamond Top",
      "Diamond Bottom",
      "Bump and Run",
      "Island Reversal",
      "Dead Cat Bounce",
      "V Pattern",
      "Tower Top",
      "Tower Bottom",
      "Pipe Top",
      "Pipe Bottom",
      "Bull Trap",
      "Bear Trap",
      "Kicker Pattern",
      "Morning Star",
      "Evening Star",
      "Gaps Pattern",
      "Support Breakout",
      "Resistance Breakout",
    ];
  }, []);

  // Filtered patterns list for the dashboard table
  const filteredPatterns = useMemo(() => {
    return allPatterns.filter((pat) => {
      // 1. Name or symbol match
      const symbolMatch = pat.symbol.toLowerCase().includes(searchQuery.toLowerCase());
      const nameMatch = pat.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!symbolMatch && !nameMatch) return false;

      // 2. Sector match
      if (selectedSector !== "All Sectors" && pat.sector !== selectedSector) return false;

      // 3. Market Cap match
      if (selectedCap !== "All Caps" && pat.marketCap !== selectedCap) return false;

      // 4. Pattern state match
      if (selectedStatus !== "All" && pat.status !== selectedStatus) return false;

      // 5. Pattern type match
      if (selectedPatternType !== "All Patterns" && pat.patternType !== selectedPatternType) return false;

      // 6. Interval (Daily / Weekly) match
      if (selectedInterval !== "All" && pat.timeframe !== selectedInterval) return false;

      // 7. Watchlist constraint
      if (watchlistOnly && !preferences.watchlist.includes(pat.symbol)) return false;

      return true;
    });
  }, [allPatterns, searchQuery, selectedSector, selectedCap, selectedStatus, selectedInterval, selectedPatternType, watchlistOnly, preferences.watchlist]);

  // Format alert date representation
  const formatTimeAgo = (dateStr: string) => {
    return dateStr; // standard format
  };

  // Helper to mark alert read
  const markAlertRead = (id: string) => {
    setAlertsHistory((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, read: true } : a));
      localStorage.setItem("indian_scanner_alerts", JSON.stringify(next));
      return next;
    });
  };

  const hasUnreadAlerts = useMemo(() => {
    return alertsHistory.some((a) => !a.read);
  }, [alertsHistory]);

  const activePatternCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const pat of allPatterns) {
      counts[pat.patternType] = (counts[pat.patternType] || 0) + 1;
    }
    return counts;
  }, [allPatterns]);

  const handleOpenPlaybook = (patternType: ChartPatternType) => {
    setPlaybookFocusType(patternType);
    document.getElementById("pattern-playbook")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleFilterScannerByPattern = (patternType: ChartPatternType) => {
    setSelectedPatternType(patternType);
    setSelectedSector("All Sectors");
    setSelectedCap("All Caps");
    setSelectedInterval("All");
    setSearchQuery("");
    const firstMatch = allPatterns.find((p) => p.patternType === patternType);
    if (firstMatch) {
      fetchStockCandles(firstMatch.symbol, firstMatch.timeframe, firstMatch);
    }
    document.getElementById("active-scanner")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#060910] text-[#cbd5e1] font-sans antialiased pb-12">
      {/* Ticker tape for major Indian Indices */}
      <div className="bg-[#0b0e14] border-b border-[#1e293b]/45 py-2 overflow-x-auto text-xs whitespace-nowrap scrollbar-none font-mono">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            {indicesLoading && indices.length === 0 ? (
              <span className="text-slate-500 text-xs">Loading live NSE / BSE indices...</span>
            ) : indices.length === 0 ? (
              <span className="text-slate-500 text-xs">Live index feed temporarily unavailable</span>
            ) : (
              indices.map((ind) => (
                <div key={ind.symbol} className="flex items-center gap-2 border-r border-[#1e293b]/50 pr-6">
                  <span className="text-slate-400 font-sans font-medium">{ind.name}</span>
                  <span className="text-white font-bold">
                    {ind.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className={`text-[10px] font-semibold ${ind.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {ind.change >= 0 ? "+" : ""}
                    {ind.change.toFixed(2)} ({ind.percent >= 0 ? "+" : ""}
                    {ind.percent.toFixed(2)}%)
                  </span>
                </div>
              ))
            )}
          </div>
          
          <div className="hidden md:flex items-center gap-2 text-2xs text-slate-500">
            <Clock className="w-3 h-3 text-indigo-400" />
            <span>IST market updates active on Daily / Weekly closing matrix logs</span>
          </div>
        </div>
      </div>

      {/* Main navigation Header */}
      <header className="border-b border-[#1e293b]/55 bg-[#080d16] sticky top-0 z-40 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg ring-1 ring-indigo-400/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-slate-100 text-lg leading-none tracking-tight">
                Indian Stock Pattern Scanner
              </h1>
              <p className="text-3xs text-[#64748b] font-mono tracking-wider uppercase mt-1">
                Automated Classical Chart Technical Matrix • NSE / BSE Equities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Quick Watchlist toggle filter */}
            <button
              onClick={() => setWatchlistOnly((p) => !p)}
              className={`p-2 rounded-lg border text-xs font-sans font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                watchlistOnly
                  ? "bg-amber-500/10 border-amber-500/45 text-amber-400 shadow-md shadow-amber-500/5 font-semibold"
                  : "bg-slate-900 border-[#1e293b] text-slate-400 hover:text-slate-200 hover:border-slate-800"
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${watchlistOnly ? "fill-amber-400 text-amber-400" : ""}`} />
              <span className="hidden sm:inline">My Watchlist</span>
            </button>

            {/* Quick alerts Bell with badge notification */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowAlertPanel((p) => !p);
                  setShowPreferencesPanel(false);
                }}
                className={`p-2.5 rounded-lg border bg-slate-900 border-[#1e293b] cursor-pointer transition-all ${
                  showAlertPanel ? "text-indigo-400 border-indigo-500/40 bg-indigo-500/[0.03]" : "text-slate-400 hover:text-slate-200"
                }`}
                title="System signals feed"
              >
                <Bell className="w-[17px] h-[17px]" />
                {hasUnreadAlerts && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-indigo-500 rounded-full animate-ping ring-2 ring-[#060910]" />
                )}
              </button>

              {/* System alerts drop panel */}
              {showAlertPanel && (
                <div className="absolute right-0 mt-2.5 w-80 bg-[#0a0f19] border border-[#1e293b]/90 rounded-2xl p-4 shadow-2xl z-50 text-slate-300">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-900 mb-3.5">
                    <span className="font-sans font-semibold text-slate-200 text-xs flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-indigo-400" />
                      Live Trigger Broadcasts
                    </span>
                    <button onClick={() => setShowAlertPanel(false)} className="text-slate-500 hover:text-slate-300">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {alertsHistory.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs">
                      No live trigger conditions logged in current scan loop.
                    </div>
                  ) : (
                    <div className="space-y-3.5 max-h-64 overflow-y-auto">
                      {alertsHistory.map((alert) => (
                        <div
                          key={alert.id}
                          onClick={() => {
                            markAlertRead(alert.id);
                            const matchedPat = allPatterns.find((pa) => pa.id.includes(alert.symbol));
                            if (matchedPat) {
                              fetchStockCandles(matchedPat.symbol, matchedPat.timeframe, matchedPat);
                            }
                          }}
                          className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                            alert.read
                              ? "bg-transparent border-[#1e293b]/30 opacity-60"
                              : "bg-indigo-500/5 border-indigo-500/25 hover:bg-indigo-500/10"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-xs font-bold text-slate-100">{alert.symbol}</span>
                            <span className="text-[9px] font-mono text-[#475569]">{formatTimeAgo(alert.detectedAt)}</span>
                          </div>
                          <p className="text-2xs text-slate-300 font-sans leading-relaxed">
                            {alert.patternType} confirmed on {alert.timeframe} interval at Entry: ₹{alert.price}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* General Preferences sliders */}
            <button
              onClick={() => {
                setShowPreferencesPanel((p) => !p);
                setShowAlertPanel(false);
              }}
              className={`p-2.5 rounded-lg border bg-slate-900 border-[#1e293b] cursor-pointer transition-all ${
                showPreferencesPanel ? "text-indigo-400 border-indigo-500/40" : "text-slate-400 hover:text-slate-200"
              }`}
              title="Scanner configuration settings"
            >
              <Sliders className="w-[17px] h-[17px]" />
            </button>

            {/* Manual scan refresh button */}
            <button
              onClick={() => {
                runMarketScanner(true);
                fetchLiveIndices(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 cursor-pointer text-white font-sans font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/15 transition-all flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Synchronize Scanner</span>
            </button>
          </div>
        </div>

        {/* Global Configuration settings sheet */}
        {showPreferencesPanel && (
          <div className="bg-[#080d16] border-b border-[#1e293b]/70 py-4 shadow-xl text-slate-300">
            <div className="max-w-4xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-sans font-semibold text-xs text-indigo-400 mb-3 block uppercase tracking-wide">
                  Sound Alert Settings
                </h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.alertSettings.soundEnabled}
                      onChange={(e) =>
                        updatePreferences((prev) => ({
                          ...prev,
                          alertSettings: { ...prev.alertSettings, soundEnabled: e.target.checked },
                        }))
                      }
                      className="accent-indigo-500"
                    />
                    <span>Audio Signal Chime ({preferences.alertSettings.soundEnabled ? "On" : "Off"})</span>
                  </label>
                  <button
                    onClick={triggerAudioBeep}
                    className="px-2.5 py-1 bg-slate-900 border border-[#1e293b] text-[#cbd5e1] hover:text-white rounded text-2xs font-mono"
                  >
                    Test Beep Chime
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-sans font-semibold text-xs text-indigo-400 mb-3 block uppercase tracking-wide">
                  Telemetry Preferences
                </h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.alertSettings.autoRefresh}
                      onChange={(e) =>
                        updatePreferences((prev) => ({
                          ...prev,
                          alertSettings: { ...prev.alertSettings, autoRefresh: e.target.checked },
                        }))
                      }
                      className="accent-indigo-500"
                    />
                    <span>60s Live Auto-refresh Cache</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.alertSettings.browserNotifications}
                      onChange={(e) => {
                        if (e.target.checked && typeof Notification !== "undefined" && Notification.permission !== "granted") {
                          Notification.requestPermission();
                        }
                        updatePreferences((prev) => ({
                          ...prev,
                          alertSettings: { ...prev.alertSettings, browserNotifications: e.target.checked },
                        }));
                      }}
                      className="accent-indigo-500"
                    />
                    <span>Native OS Push Notifications</span>
                  </label>
                </div>
              </div>

              <div>
                <h4 className="font-sans font-semibold text-xs text-indigo-400 mb-3 block uppercase tracking-wide">
                  Personal Watch Tickers ({preferences.watchlist.length})
                </h4>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-2">
                  {stockCatalog.map((st) => {
                    const isWatch = preferences.watchlist.includes(st.symbol);
                    return (
                      <button
                        key={st.symbol}
                        onClick={() => toggleWatchlist(st.symbol)}
                        className={`px-2 py-0.5 rounded text-3xs font-mono border transition-all cursor-pointer ${
                          isWatch
                            ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                            : "bg-transparent border-slate-900 text-slate-500 hover:text-slate-300 hover:border-slate-800"
                        }`}
                      >
                        {st.symbol.split(".")[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Container workspace view */}
      <main className="max-w-7xl mx-auto px-4 mt-6">
        {loading ? (
          /* Full Screen Ambient Loading State on initial load */
          <div className="py-24 flex flex-col items-center justify-center gap-5 text-center">
            <div className="relative">
              <div className="w-16 h-16 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
              <Activity className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            <div>
              <p className="text-slate-200 font-sans font-semibold text-base">{scanningStatus}</p>
              <p className="text-xs text-[#475569] font-mono mt-1 w-80 line-clamp-2 leading-relaxed">
                Aggregating Nifty indicators database from backend nodes...
              </p>
            </div>
          </div>
        ) : scannerError && allPatterns.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-center bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-8">
            <AlertTriangle className="w-10 h-10 text-amber-400" />
            <div>
              <p className="text-slate-200 font-sans font-semibold text-base">Scanner Connection Interrupted</p>
              <p className="text-xs text-slate-400 font-sans mt-1">{scannerError}</p>
            </div>
            <button
              onClick={() => {
                runMarketScanner(true);
                fetchLiveIndices(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Scanner
            </button>
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">
            {/* Bento Layout Grid for top visual charting section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Box 1: Interactive Candlestick price chart - takes 8 columns */}
              <div className="lg:col-span-8 flex flex-col h-[560px]">
                {chartLoading ? (
                  <div className="h-full bg-[#090d16] border border-[#1e293b]/70 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-400 font-sans">
                    <RefreshCw className="w-8 h-8 animate-spin text-indigo-500" />
                    <span>Accessing real-time candle indexes...</span>
                  </div>
                ) : (
                  <InteractiveChart
                    candles={chartCandles}
                    pattern={selectedPattern}
                    symbol={activeSymbol}
                    timeframe={chartTimeframe}
                    dailyInterval={dailyInterval}
                    onTimeframeChange={handleChartTimeframeChange}
                    onDailyIntervalChange={handleDailyIntervalChange}
                  />
                )}
              </div>

              {/* Box 2: Strategy & Summary / Gemini AI Pane - takes 4 columns */}
              <div className="lg:col-span-4 h-[560px]">
                {selectedPattern && chartCandles.length > 0 ? (
                  <div className="bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-5 shadow-xl h-full flex flex-col">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#1e293b]/55 shrink-0">
                      <div className="flex items-center bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-xl p-1 font-sans text-xs w-full">
                        <button
                          type="button"
                          onClick={() => setRightPanelTab("strategy")}
                          className={`flex-1 py-1.5 px-3 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            rightPanelTab === "strategy"
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          Trade Strategy
                        </button>
                        <button
                          type="button"
                          onClick={() => setRightPanelTab("ai")}
                          className={`flex-1 py-1.5 px-3 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            rightPanelTab === "ai"
                              ? "bg-indigo-600 text-white font-semibold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          Gemini AI
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 min-h-0">
                      {rightPanelTab === "strategy" ? (
                        <PatternStrategyPanel
                          pattern={selectedPattern}
                          lastPrice={chartCandles[chartCandles.length - 1]?.close || selectedPattern.entryPrice}
                          onOpenPlaybook={handleOpenPlaybook}
                        />
                      ) : (
                        <AIPrediction
                          symbol={selectedPattern.symbol}
                          pattern={selectedPattern}
                          lastPrice={chartCandles[chartCandles.length - 1]?.close || selectedPattern.entryPrice}
                          embedded
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-6 shadow-xl h-full flex flex-col items-center justify-center text-slate-500 font-sans text-center">
                    <Layers className="w-10 h-10 text-slate-700 mb-2" />
                    <p className="font-semibold text-slate-400">
                      {chartCandles.length > 0
                        ? `No Pattern Detected on ${chartTimeframe === "Daily" ? `Daily (${dailyInterval})` : "Weekly"}`
                        : "Select a Scanner Row"}
                    </p>
                    <p className="text-2xs text-[#475569] mt-1 w-60">
                      {chartCandles.length > 0
                        ? `${activeSymbol} currently shows no active classical pattern on the ${
                            chartTimeframe === "Daily" ? `Daily (${dailyInterval})` : "Weekly"
                          } interval. Switch intervals or pick another row below.`
                        : "Highlight any row from active list down below to inspect technical reports."}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Pattern scanning workspace panel & filter strip */}
            <div id="active-scanner" className="bg-[#090d16] border border-[#1e293b]/70 rounded-2xl shadow-xl p-6 overflow-hidden">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-b border-[#1e293b]/55 pb-5 mb-6">
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-400" />
                    Active Breakout Matrices ({filteredPatterns.length})
                    {intervalScanning && (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400 ml-1" />
                    )}
                  </h3>
                  <p className="text-xs text-[#475569] font-sans mt-0.5">
                    Real-time detected classic patterns on Daily ({dailyInterval}) and Weekly (1wk) candles.
                  </p>
                </div>

                {/* Sub-Filters strip */}
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  {/* Search query box */}
                  <div className="relative flex-1 md:flex-initial min-w-[200px]">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#475569]" />
                    <input
                      type="text"
                      placeholder="Search Ticker (e.g. INFY)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#0c1220]/75 border border-[#1e293b]/80 pl-9 pr-4 py-2 rounded-xl text-xs font-sans text-slate-200 placeholder-[#475569] focus:outline-none focus:border-indigo-500/70"
                    />
                  </div>

                  {/* Sector Filter select dropdown */}
                  <div className="relative">
                    <select
                      value={selectedSector}
                      onChange={(e) => setSelectedSector(e.target.value)}
                      className="bg-[#0c1220]/75 border border-[#1e293b]/80 text-xs px-3.5 py-2 rounded-xl focus:outline-none focus:border-indigo-500/70 cursor-pointer font-sans"
                    >
                      <option value="All Sectors">All Sectors</option>
                      {sectors.filter((s) => s !== "All Sectors").map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {/* Pattern type Filter select dropdown */}
                  <div className="relative">
                    <select
                      value={selectedPatternType}
                      onChange={(e) => setSelectedPatternType(e.target.value)}
                      className="bg-[#0c1220]/75 border border-[#1e293b]/80 text-xs px-3.5 py-2 rounded-xl focus:outline-none focus:border-indigo-500/70 cursor-pointer font-sans"
                    >
                      {patternTypes.map((pt) => (
                        <option key={pt} value={pt}>{pt}</option>
                      ))}
                    </select>
                  </div>

                  {/* Market Cap select dropdown */}
                  <div className="relative">
                    <select
                      value={selectedCap}
                      onChange={(e) => setSelectedCap(e.target.value)}
                      className="bg-[#0c1220]/75 border border-[#1e293b]/80 text-xs px-3.5 py-2 rounded-xl focus:outline-none focus:border-indigo-500/70 cursor-pointer font-sans"
                    >
                      <option value="All Caps">All Caps</option>
                      <option value="Large Cap">Large Cap</option>
                      <option value="Mid Cap">Mid Cap</option>
                    </select>
                  </div>

                  {/* Interval (All / Daily / Weekly) selector */}
                  <div className="flex items-center bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-xl p-1 font-sans text-xs">
                    {(["All", "Daily", "Weekly"] as const).map((interval) => (
                      <button
                        key={interval}
                        type="button"
                        onClick={() => setSelectedInterval(interval)}
                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                          selectedInterval === interval
                            ? "bg-indigo-600 text-white font-semibold shadow-sm"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {interval === "All" ? "All Intervals" : interval}
                      </button>
                    ))}
                  </div>

                  {/* Daily Analysis Timeframe (1m / 5m / 1h / 1D) selector */}
                  <div className="flex items-center gap-1 bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-xl p-1 font-mono text-xs">
                    <span className="text-[10px] font-sans text-slate-400 px-2">Daily TF:</span>
                    {(
                      [
                        { value: "1m", label: "1 Min" },
                        { value: "5m", label: "5 Min" },
                        { value: "1h", label: "1 Hr" },
                        { value: "1d", label: "1 Day" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleDailyIntervalChange(opt.value)}
                        className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          dailyInterval === opt.value
                            ? "bg-emerald-600 text-white font-semibold shadow-sm"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scanned patterns main Table view */}
              <div className="overflow-x-auto rounded-xl">
                {filteredPatterns.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-3">
                    <Filter className="w-8 h-8 text-[#1e293b]" />
                    <p>No active breakout conditions meet selected query filters.</p>
                    {watchlistOnly && (
                      <button
                        onClick={() => setWatchlistOnly(false)}
                        className="text-indigo-400 font-semibold cursor-pointer py-1 px-3 border border-indigo-500/20 bg-indigo-500/5 rounded hover:bg-indigo-500/10 text-2xs"
                      >
                        Reset Watchlist Filter
                      </button>
                    )}
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-[#1e293b] text-[#64748b] text-2xs uppercase tracking-wider font-semibold bg-[#0c1220]/45">
                        <th className="py-3 px-4 rounded-l-lg">Ticker</th>
                        <th className="py-3 px-4">Pattern Detected</th>
                        <th className="py-3 px-4">Sector</th>
                        <th className="py-3 px-4 text-center">Interval</th>
                        <th className="py-3 px-4 text-center">Confidence</th>
                        <th className="py-3 px-4 text-center">Trigger Price</th>
                        <th className="py-3 px-4 text-center">Target</th>
                        <th className="py-3 px-4">Historical Reliability</th>
                        <th className="py-3 px-4 text-right rounded-r-lg">Watch</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-[#1e293b]/40">
                      {filteredPatterns.map((pat) => {
                        const isSelected = selectedPattern && selectedPattern.id === pat.id;
                        const isWatchlist = preferences.watchlist.includes(pat.symbol);
                        
                        // Select border highlighting
                        return (
                          <tr
                            key={pat.id}
                            className={`group border-l-2 transition-all cursor-pointer ${
                              isSelected
                                ? "border-indigo-500 bg-[#0c1220]/70"
                                : "border-transparent hover:border-slate-800 hover:bg-[#0c1220]/25"
                            }`}
                          >
                            {/* Stock Ticker symbol */}
                            <td
                              onClick={() => handleStockClick(pat)}
                              className="py-4 px-4 font-mono font-bold text-slate-100 group-hover:text-indigo-400 transition-colors"
                            >
                              <div className="flex flex-col">
                                <span className="flex items-center gap-1.5">
                                  {pat.symbol.split(".")[0]}
                                  {isSelected && <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />}
                                </span>
                                <span className="text-3xs text-slate-500 font-sans font-normal truncate max-w-[120px]">
                                  {pat.name}
                                </span>
                              </div>
                            </td>

                            {/* Pattern types */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4">
                              <span className="font-semibold text-slate-200">{pat.patternType}</span>
                            </td>

                            {/* Sector */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4 text-[#7f8e9f]">
                              <div className="flex flex-col">
                                <span>{pat.sector}</span>
                                <span className="text-3xs text-[#475569] font-mono">{pat.marketCap}</span>
                              </div>
                            </td>

                            {/* Interval daily/weekly */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4 text-center whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-3xs font-mono border ${
                                pat.timeframe === "Daily"
                                  ? "bg-slate-900 border-[#1e293b] text-indigo-400"
                                  : "bg-indigo-950/10 border-indigo-900/30 text-indigo-300 font-semibold"
                              }`}>
                                {pat.timeframe}
                                {pat.intervalLabel ? ` · ${pat.intervalLabel}` : ""}
                              </span>
                            </td>

                            {/* confidence rates */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <span className="font-mono font-bold text-slate-200">
                                  {(pat.confidence * 100).toFixed(0)}%
                                </span>
                                <div className="w-10 bg-slate-800 h-1 rounded-full overflow-hidden hidden sm:block">
                                  <div
                                    className="bg-indigo-500 h-1"
                                    style={{ width: `${pat.confidence * 100}%` }}
                                  />
                                </div>
                              </div>
                            </td>

                            {/* entry coordinates */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4 text-center font-mono font-medium text-[#60a5fa]">
                              ₹{pat.entryPrice.toLocaleString()}
                            </td>

                            {/* target price and bounds */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4 text-center font-mono font-medium text-emerald-400">
                              ₹{pat.targetPrice.toLocaleString()}
                            </td>

                            {/* Accuracy bar stats */}
                            <td onClick={() => handleStockClick(pat)} className="py-4 px-4">
                              <div className="flex items-center gap-4 text-2xs font-mono">
                                <div className="text-slate-400">
                                  Success: <span className="text-emerald-400 font-bold">{pat.stats.successRate}%</span>
                                </div>
                                <div className="text-slate-400">
                                  Move: <span className={pat.stats.avgMove >= 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                                    {pat.stats.avgMove >= 0 ? "+" : ""}
                                    {pat.stats.avgMove}%
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Toggle personal watchlist tag */}
                            <td className="py-4 px-4 text-right">
                              <button
                                onClick={() => toggleWatchlist(pat.symbol)}
                                className={`p-1.5 rounded hover:bg-slate-900 cursor-pointer border transition-colors ${
                                  isWatchlist
                                    ? "text-amber-400 border-amber-500/20 bg-amber-500/5"
                                    : "text-slate-600 border-transparent hover:text-slate-400"
                                }`}
                                title={isWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
                              >
                                <Star className={`w-4 h-4 ${isWatchlist ? "fill-amber-400" : ""}`} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Quick reference backtesting dashboard widget */}
            <div className="pt-4">
              <StatsDashboard />
            </div>

            {/* Interactive Chart Pattern Strategy Playbook */}
            <ChartPatternPlaybook
              selectedPatternType={playbookFocusType || selectedPattern?.patternType || null}
              activePatternCounts={activePatternCounts}
              onFilterScannerByPattern={handleFilterScannerByPattern}
            />
          </div>
        )}
      </main>
    </div>
  );
}
