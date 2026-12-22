import { useEffect, useMemo, useState } from "react";
import { ChartPatternType } from "../types";
import {
  PATTERN_STRATEGIES,
  PATTERN_CATEGORY_GUIDE,
  HOW_TO_TRADE_STEPS,
  FALSE_BREAKOUT_CHECKLIST,
  PatternCategory,
} from "../data/patternStrategies";
import PatternSchematicSVG from "./PatternSchematicSVG";
import { BookOpen, Search, Filter, ShieldCheck, ArrowUpRight } from "lucide-react";

interface ChartPatternPlaybookProps {
  selectedPatternType?: ChartPatternType | null;
  activePatternCounts: Record<string, number>;
  onFilterScannerByPattern: (patternType: ChartPatternType) => void;
}

const ALL_SPECS = Object.values(PATTERN_STRATEGIES);

export default function ChartPatternPlaybook({
  selectedPatternType,
  activePatternCounts,
  onFilterScannerByPattern,
}: ChartPatternPlaybookProps) {
  const [categoryFilter, setCategoryFilter] = useState<"All" | PatternCategory>("All");
  const [biasFilter, setBiasFilter] = useState<"All" | "Bullish" | "Bearish" | "Neutral">("All");
  const [query, setQuery] = useState<string>("");
  const [inspectedType, setInspectedType] = useState<ChartPatternType>(
    selectedPatternType || "Head and Shoulders"
  );
  const [guideTab, setGuideTab] = useState<"patterns" | "framework">("patterns");

  useEffect(() => {
    if (selectedPatternType) {
      setInspectedType(selectedPatternType);
    }
  }, [selectedPatternType]);

  const filteredSpecs = useMemo(() => {
    return ALL_SPECS.filter((spec) => {
      if (categoryFilter !== "All" && spec.category !== categoryFilter) return false;
      if (biasFilter !== "All" && spec.bias !== biasFilter) return false;
      if (
        query.trim() &&
        !spec.patternType.toLowerCase().includes(query.toLowerCase()) &&
        !spec.signal.toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, biasFilter, query]);

  const activeSpec = PATTERN_STRATEGIES[inspectedType] || ALL_SPECS[0];
  const liveMatches = activePatternCounts[activeSpec.patternType] || 0;

  return (
    <section
      id="pattern-playbook"
      className="bg-[#090d16] border border-[#1e293b]/70 rounded-2xl p-6 shadow-xl space-y-6"
    >
      {/* Header + Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#1e293b]/55">
        <div>
          <h3 className="font-sans font-bold text-slate-100 text-lg flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Chart Pattern Trading Playbook & Summary
          </h3>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Visual formations and entry, profit target, stoploss, and exit rules across all 41 classical patterns.
          </p>
        </div>

        <div className="flex items-center bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-xl p-1 font-sans text-xs shrink-0">
          <button
            type="button"
            onClick={() => setGuideTab("patterns")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              guideTab === "patterns"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Pattern Summaries ({ALL_SPECS.length})
          </button>
          <button
            type="button"
            onClick={() => setGuideTab("framework")}
            className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              guideTab === "framework"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            How to Trade & False Breakouts
          </button>
        </div>
      </div>

      {guideTab === "patterns" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Search, Category Filters & Pattern List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#475569]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search pattern (e.g. Cup and Handle, Flag)..."
                  className="w-full bg-[#0c1220]/75 border border-[#1e293b]/80 pl-9 pr-4 py-2 rounded-xl text-xs font-sans text-slate-200 placeholder-[#475569] focus:outline-none focus:border-indigo-500/70"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-lg p-0.5 text-2xs font-sans">
                  {(["All", "Reversal", "Continuation", "Bilateral"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        categoryFilter === cat
                          ? "bg-indigo-600 text-white font-semibold"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-[#0c1220]/75 border border-[#1e293b]/80 rounded-lg p-0.5 text-2xs font-sans">
                  {(["All", "Bullish", "Bearish"] as const).map((bias) => (
                    <button
                      key={bias}
                      type="button"
                      onClick={() => setBiasFilter(bias)}
                      className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        biasFilter === bias
                          ? "bg-slate-800 text-slate-100 font-semibold"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {bias}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pattern Selector List */}
            <div className="max-h-[460px] overflow-y-auto divide-y divide-[#1e293b]/45 border border-[#1e293b]/60 rounded-xl bg-[#070b13]">
              {filteredSpecs.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No chart patterns match your filter.
                </div>
              ) : (
                filteredSpecs.map((spec) => {
                  const isSelected = spec.patternType === activeSpec.patternType;
                  const count = activePatternCounts[spec.patternType] || 0;
                  return (
                    <button
                      key={spec.patternType}
                      type="button"
                      onClick={() => setInspectedType(spec.patternType)}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? "bg-indigo-600/10 text-slate-100"
                          : "hover:bg-[#0c1220]/60 text-slate-300"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{spec.patternType}</div>
                        <div className="text-2xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span
                            className={
                              spec.bias === "Bullish"
                                ? "text-emerald-400"
                                : spec.bias === "Bearish"
                                ? "text-rose-400"
                                : "text-indigo-400"
                            }
                          >
                            {spec.bias}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{spec.category}</span>
                        </div>
                      </div>
                      <span className="text-2xs font-mono tabular-nums text-slate-400 shrink-0">
                        {count > 0 ? `${count} live` : "—"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Selected Pattern Diagram + Full Summary Table */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1e293b]/55">
              <div>
                <h4 className="text-base font-bold text-slate-100 font-sans">
                  {activeSpec.patternType} Chart Pattern Summary
                </h4>
                <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                  <span
                    className={
                      activeSpec.bias === "Bullish"
                        ? "text-emerald-400 font-medium"
                        : activeSpec.bias === "Bearish"
                        ? "text-rose-400 font-medium"
                        : "text-indigo-400 font-medium"
                    }
                  >
                    {activeSpec.typeOfChartPattern}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {liveMatches} active NSE signal{liveMatches === 1 ? "" : "s"}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => onFilterScannerByPattern(activeSpec.patternType)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter Scanner</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Textbook Diagram + Identification Note */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-7">
                <PatternSchematicSVG spec={activeSpec} />
              </div>
              <div className="md:col-span-5 space-y-3 text-xs font-sans">
                <div>
                  <span className="text-2xs font-semibold text-slate-400 block mb-1">
                    Visual Identification
                  </span>
                  <p className="text-slate-300 leading-relaxed">{activeSpec.identification}</p>
                </div>
                <div className="pt-2 border-t border-[#1e293b]/50">
                  <span className="text-2xs font-semibold text-indigo-400 flex items-center gap-1 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    False Breakout Guard
                  </span>
                  <p className="text-slate-300 leading-relaxed">{activeSpec.falseBreakoutGuard}</p>
                </div>
              </div>
            </div>

            {/* Strategy Summary Table */}
            <div className="overflow-hidden border border-[#1e293b]/60 rounded-xl">
              <table className="w-full text-left border-collapse text-xs font-sans">
                <tbody className="divide-y divide-[#1e293b]/55">
                  <tr className="bg-[#0c1220]/45">
                    <th className="py-2.5 px-4 font-semibold text-slate-300 w-36 align-top">
                      Type of Chart Pattern
                    </th>
                    <td className="py-2.5 px-4 text-slate-100 font-medium">
                      {activeSpec.typeOfChartPattern}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-2.5 px-4 font-semibold text-slate-300 align-top">Signal</th>
                    <td className="py-2.5 px-4 text-slate-300 leading-relaxed">
                      {activeSpec.signal}
                    </td>
                  </tr>
                  <tr className="bg-[#0c1220]/30">
                    <th className="py-2.5 px-4 font-semibold text-[#60a5fa] align-top">Entry</th>
                    <td className="py-2.5 px-4 text-slate-200 leading-relaxed">
                      {activeSpec.entry}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-2.5 px-4 font-semibold text-emerald-400 align-top">
                      Profit Target
                    </th>
                    <td className="py-2.5 px-4 text-slate-200 leading-relaxed">
                      {activeSpec.profitTarget}
                    </td>
                  </tr>
                  <tr className="bg-[#0c1220]/30">
                    <th className="py-2.5 px-4 font-semibold text-rose-400 align-top">Stoploss</th>
                    <td className="py-2.5 px-4 text-slate-200 leading-relaxed">
                      {activeSpec.stoploss}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-2.5 px-4 font-semibold text-slate-300 align-top">Exit</th>
                    <td className="py-2.5 px-4 text-slate-300 leading-relaxed">
                      {activeSpec.exit}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 3-Step Execution Framework */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3">
              Three Steps to Trade Chart Patterns
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HOW_TO_TRADE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="p-4 rounded-xl bg-[#070b13] border border-[#1e293b]/60 space-y-1.5"
                >
                  <span className="text-xs font-mono font-bold text-indigo-400">
                    {item.step}. {item.title}
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Category Overview Table */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3">
              Pattern Categories & Trend Context
            </h4>
            <div className="overflow-x-auto border border-[#1e293b]/60 rounded-xl">
              <table className="w-full text-left border-collapse text-xs font-sans">
                <thead>
                  <tr className="bg-[#0c1220]/60 border-b border-[#1e293b]/60 text-slate-400">
                    <th className="py-2.5 px-4 font-semibold">Pattern Type</th>
                    <th className="py-2.5 px-4 font-semibold">Interpretation</th>
                    <th className="py-2.5 px-4 font-semibold">Trend Context</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/50">
                  {PATTERN_CATEGORY_GUIDE.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-semibold text-slate-100 whitespace-nowrap">
                        {row.category} Patterns
                      </td>
                      <td className="py-3 px-4 text-slate-300 leading-relaxed">
                        {row.interpretation}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{row.trendContext}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 6 Ways to Avoid False Breakouts */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3">
              Six Ways to Avoid False Breakouts
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FALSE_BREAKOUT_CHECKLIST.map((tip, idx) => (
                <div
                  key={tip.title}
                  className="p-4 rounded-xl bg-[#070b13] border border-[#1e293b]/60 space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-200">
                    0{idx + 1}. {tip.title}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{tip.rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
