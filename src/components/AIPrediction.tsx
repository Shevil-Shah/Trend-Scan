import { useState, useEffect, useCallback, useRef } from "react";
import { AIAnalysis, DetectedPattern } from "../types";
import { Sparkles, BrainCircuit, ShieldAlert, RefreshCw } from "lucide-react";

interface AIPredictionProps {
  symbol: string;
  pattern: DetectedPattern;
  lastPrice: number;
  embedded?: boolean;
}

const clientAnalysisCache = new Map<string, AIAnalysis>();
let rateLimitedUntil = 0;

export default function AIPrediction({ symbol, pattern, lastPrice, embedded = false }: AIPredictionProps) {
  const intervalSub = pattern.timeframe === "Weekly" ? "1wk" : pattern.intervalLabel || "5m";
  const cacheKey = `${symbol}|${pattern.patternType}|${pattern.timeframe}|${intervalSub}`;
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(() => clientAnalysisCache.get(cacheKey) ?? null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAIReport = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const cached = clientAnalysisCache.get(cacheKey);
        if (cached) {
          setAnalysis(cached);
          setError(null);
          setLoading(false);
          return;
        }
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/analysis/${encodeURIComponent(symbol)}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            patternType: pattern.patternType,
            confidence: pattern.confidence,
            timeframe: pattern.timeframe,
            dailyInterval: intervalSub,
            lastPrice,
            forceRefresh,
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          if (response.status === 429) {
            const retrySec = Number(data?.retryAfterSeconds) || 60;
            rateLimitedUntil = Date.now() + Math.min(retrySec, 120) * 1000;
          }
          throw new Error(data?.error || "Failed to receive structured review from AI pipeline.");
        }

        rateLimitedUntil = 0;
        clientAnalysisCache.set(cacheKey, data as AIAnalysis);
        setAnalysis(data as AIAnalysis);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setError(err?.message || "An unexpected error occurred during model analysis.");
      } finally {
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [cacheKey, symbol, pattern.patternType, pattern.confidence, pattern.timeframe, lastPrice]
  );

  // Automatically load cached report or debounced assessment when stock/pattern changes
  useEffect(() => {
    const cached = clientAnalysisCache.get(cacheKey);
    if (cached) {
      setAnalysis(cached);
      setError(null);
      setLoading(false);
      return;
    }

    if (Date.now() < rateLimitedUntil) {
      setAnalysis(null);
      setLoading(false);
      setError("Gemini API rate limit active. Click Assess Ticker to retry once quota resets, or check Settings > Secrets.");
      return;
    }

    const timer = setTimeout(() => {
      fetchAIReport(false);
    }, 350);

    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [cacheKey, fetchAIReport]);

  return (
    <div
      id="ai-report-module"
      className={
        embedded
          ? "relative overflow-y-auto flex flex-col h-full pr-1"
          : "bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-6 shadow-xl relative overflow-y-auto flex flex-col h-full"
      }
    >
      {/* Decorative backdrop mesh */}
      {!embedded && <div className="absolute right-0 top-0 w-36 h-36 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>}

      <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]/45 mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <h3 className="font-sans font-semibold text-slate-100 text-base">Gemini Technical Assessment</h3>
        </div>

        <button
          onClick={() => fetchAIReport(Boolean(analysis))}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 text-indigo-400 border border-indigo-500/20 rounded bg-indigo-500/5 hover:bg-indigo-500/10 transition-all cursor-pointer disabled:opacity-45"
        >
          {loading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BrainCircuit className="w-3.5 h-3.5" />
          )}
          Assess Ticker
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 gap-3 text-slate-400 font-sans">
          <BrainCircuit className="w-10 h-10 animate-pulse text-indigo-400" />
          <div className="text-center">
            <p className="text-sm font-medium text-slate-300">Synthesizing chart geometry with Gemini...</p>
            <p className="text-2xs text-[#475569] mt-1 font-mono">Formulating tactical CMT order targets</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400">
          <ShieldAlert className="w-10 h-10 text-amber-500/80 mb-2" />
          <p className="text-sm font-sans font-semibold text-slate-200">Assessment Unavailable</p>
          <p className="text-xs font-sans text-slate-400 mt-2 leading-relaxed max-w-xs">{error}</p>
          <button
            onClick={() => fetchAIReport(true)}
            className="mt-4 px-3.5 py-1.5 bg-indigo-600 text-white font-mono text-xs rounded-lg hover:bg-indigo-500 transition cursor-pointer"
          >
            Retry Assessment
          </button>
        </div>
      ) : !analysis ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-slate-500 text-xs gap-3">
          <p>Click Assess Ticker to generate a technical report for {symbol}.</p>
          <button
            onClick={() => fetchAIReport(false)}
            className="px-3.5 py-1.5 bg-indigo-600 text-white font-mono text-xs rounded-lg hover:bg-indigo-500 transition cursor-pointer"
          >
            Assess Ticker
          </button>
        </div>
      ) : (
        <div className="flex-1 space-y-4">
          {/* Outlook Capsule */}
          <div className="flex items-center justify-between bg-[#0e1628] border border-[#1e293b]/70 p-4 rounded-xl">
            <div>
              <span className="text-2xs text-slate-400 uppercase tracking-wider font-mono font-medium block">
                Algorithmic Bias Outlook
              </span>
              <span className="font-sans text-xs text-[#a0aec0] mt-1 block">
                {pattern.patternType} pattern validation
              </span>
            </div>

            <div
              className={`px-4 py-1.5 rounded-lg text-sm font-bold tracking-wide uppercase shadow font-sans border ${
                analysis.outlook === "Bullish"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : analysis.outlook === "Bearish"
                  ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                  : "bg-slate-500/10 text-slate-300 border-slate-500/30"
              }`}
            >
              {analysis.outlook}
            </div>
          </div>

          {/* Key Findings Summary */}
          <div className="space-y-1">
            <span className="text-2xs font-mono font-medium text-slate-400 block uppercase">
              Macro Geometric Review
            </span>
            <p className="text-xs text-slate-300 leading-relaxed font-sans bg-[#0c1220]/25 p-3.5 border border-[#1e293b]/40 rounded-xl">
              {analysis.summary}
            </p>
          </div>

          {/* Key critical levels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#0b111e]/40 border border-[#1e293b]/45 p-3 rounded-xl">
              <span className="text-2xs font-mono text-[#64748b] uppercase block font-medium">
                Volume Structure Assessment
              </span>
              <p className="text-xs text-slate-300 font-sans mt-1.5 leading-snug">
                {analysis.volumeAnalysis}
              </p>
            </div>

            <div className="bg-[#0b111e]/40 border border-[#1e293b]/45 p-3 rounded-xl">
              <span className="text-2xs font-mono text-[#64748b] uppercase block font-medium">
                Support & Resistance Anchors
              </span>
              <p className="text-xs text-slate-200 font-mono mt-1.5 leading-snug">
                {analysis.keyLevels}
              </p>
            </div>
          </div>

          {/* Concrete trading plan */}
          <div className="bg-indigo-500/[0.02] border border-indigo-500/15 p-4 rounded-xl space-y-1.5">
            <span className="text-2xs font-mono font-semibold text-indigo-400 uppercase tracking-wide block">
              Professional CMT Tactical Order Plan
            </span>
            <p className="text-xs text-slate-200 font-sans italic leading-relaxed">
              &ldquo;{analysis.tradingPlan}&rdquo;
            </p>
          </div>

          {/* AI Info Line */}
          <div className="text-[10px] font-mono text-[#475569] border-t border-slate-900 pt-3 flex items-center justify-between">
            <span>Powered by Gemini 4 Hydrogen</span>
            <span>
              {pattern.timeframe} ({intervalSub}) Chart Analysis
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
