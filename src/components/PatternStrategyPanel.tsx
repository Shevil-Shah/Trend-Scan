import { DetectedPattern } from "../types";
import { PATTERN_STRATEGIES } from "../data/patternStrategies";
import PatternSchematicSVG from "./PatternSchematicSVG";
import { ShieldCheck, BookOpen } from "lucide-react";

interface PatternStrategyPanelProps {
  pattern: DetectedPattern;
  lastPrice: number;
  onOpenPlaybook?: (patternType: DetectedPattern["patternType"]) => void;
}

export default function PatternStrategyPanel({
  pattern,
  lastPrice,
  onOpenPlaybook,
}: PatternStrategyPanelProps) {
  const spec = PATTERN_STRATEGIES[pattern.patternType];

  const riskPerShare = Math.abs(pattern.entryPrice - pattern.stopLoss);
  const rewardPerShare = Math.abs(pattern.targetPrice - pattern.entryPrice);
  const rrRatio = riskPerShare > 0 ? (rewardPerShare / riskPerShare).toFixed(2) : "—";

  const targetPct =
    pattern.entryPrice > 0
      ? (((pattern.targetPrice - pattern.entryPrice) / pattern.entryPrice) * 100).toFixed(1)
      : "0.0";
  const stopPct =
    pattern.entryPrice > 0
      ? (((pattern.stopLoss - pattern.entryPrice) / pattern.entryPrice) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="flex flex-col h-full overflow-y-auto pr-1 space-y-4">
      {/* Header metadata line */}
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#1e293b]/55">
        <div>
          <h4 className="font-sans font-semibold text-slate-100 text-sm leading-tight">
            {spec.patternType}
          </h4>
          <p className="text-2xs text-slate-400 font-sans mt-1 flex items-center gap-1.5 flex-wrap">
            <span
              className={
                spec.bias === "Bullish"
                  ? "text-emerald-400 font-semibold"
                  : spec.bias === "Bearish"
                  ? "text-rose-400 font-semibold"
                  : "text-indigo-400 font-semibold"
              }
            >
              {spec.typeOfChartPattern}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {pattern.timeframe}
              {pattern.intervalLabel ? ` (${pattern.intervalLabel})` : ""} Chart
            </span>
          </p>
        </div>

        {onOpenPlaybook && (
          <button
            type="button"
            onClick={() => onOpenPlaybook(pattern.patternType)}
            className="text-2xs font-sans text-indigo-400 hover:text-indigo-300 flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Full Guide</span>
          </button>
        )}
      </div>

      {/* Ideal Diagram / Photo Schematic */}
      <div>
        <div className="flex items-center justify-between text-2xs text-slate-400 mb-1.5">
          <span className="font-medium text-slate-300">Pattern Structure Diagram</span>
          <span className="font-mono tabular-nums text-slate-400">
            LTP ₹{lastPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </span>
        </div>
        <PatternSchematicSVG spec={spec} livePattern={pattern} />
      </div>

      {/* Live Trade Execution Levels */}
      <div className="grid grid-cols-4 gap-2 py-2.5 border-y border-[#1e293b]/55 font-mono tabular-nums">
        <div>
          <span className="text-[10px] text-slate-500 block font-sans">Entry</span>
          <span className="text-xs font-semibold text-[#60a5fa]">
            ₹{pattern.entryPrice.toLocaleString("en-IN")}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block font-sans">Target</span>
          <span className="text-xs font-semibold text-emerald-400">
            ₹{pattern.targetPrice.toLocaleString("en-IN")}
          </span>
          <span className="text-[10px] text-emerald-500/80 block">
            {Number(targetPct) >= 0 ? "+" : ""}
            {targetPct}%
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block font-sans">Stoploss</span>
          <span className="text-xs font-semibold text-rose-400">
            ₹{pattern.stopLoss.toLocaleString("en-IN")}
          </span>
          <span className="text-[10px] text-rose-500/80 block">{stopPct}%</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 block font-sans">R:R Ratio</span>
          <span className="text-xs font-semibold text-slate-100">1 : {rrRatio}</span>
        </div>
      </div>

      {/* Chart Pattern Summary Table */}
      <div className="space-y-2">
        <h5 className="text-xs font-semibold text-slate-200 font-sans">
          Chart Pattern Summary
        </h5>
        <dl className="divide-y divide-[#1e293b]/45 text-xs font-sans">
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Type</dt>
            <dd className="col-span-8 text-slate-200">{spec.typeOfChartPattern}</dd>
          </div>
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Signal</dt>
            <dd className="col-span-8 text-slate-200 leading-relaxed">{spec.signal}</dd>
          </div>
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Entry</dt>
            <dd className="col-span-8 text-slate-200 leading-relaxed">{spec.entry}</dd>
          </div>
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Profit Target</dt>
            <dd className="col-span-8 text-slate-200 leading-relaxed">{spec.profitTarget}</dd>
          </div>
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Stoploss</dt>
            <dd className="col-span-8 text-slate-200 leading-relaxed">{spec.stoploss}</dd>
          </div>
          <div className="py-2 grid grid-cols-12 gap-2">
            <dt className="col-span-4 text-slate-400 font-medium">Exit</dt>
            <dd className="col-span-8 text-slate-200 leading-relaxed">{spec.exit}</dd>
          </div>
        </dl>
      </div>

      {/* False Breakout Confirmation Tip */}
      <div className="pt-2 border-t border-[#1e293b]/55 flex items-start gap-2 text-2xs text-slate-400 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <span className="text-slate-200 font-medium">Avoid False Breakouts: </span>
          <span>{spec.falseBreakoutGuard}</span>
        </div>
      </div>
    </div>
  );
}
