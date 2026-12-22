import { DetectedPattern } from "../types";
import { PatternStrategySpec } from "../data/patternStrategies";

interface PatternSchematicSVGProps {
  spec: PatternStrategySpec;
  livePattern?: DetectedPattern | null;
  compact?: boolean;
}

export default function PatternSchematicSVG({
  spec,
  livePattern,
  compact = false,
}: PatternSchematicSVGProps) {
  const { schematic, bias } = spec;
  const arrowId = `arrow-${spec.patternType.replace(/[^a-zA-Z0-9]/g, "-")}-${compact ? "sm" : "lg"}`;

  const breakoutColor =
    bias === "Bullish"
      ? "#10b981"
      : bias === "Bearish"
      ? "#f43f5e"
      : "#818cf8";

  const mainStroke =
    bias === "Bullish"
      ? "#cbd5e1"
      : bias === "Bearish"
      ? "#cbd5e1"
      : "#cbd5e1";

  const guideColor = (kind: string) => {
    switch (kind) {
      case "neckline":
        return "#f59e0b";
      case "resistance":
        return "#f43f5e";
      case "support":
        return "#10b981";
      case "target":
        return "#10b981";
      case "stop":
        return "#ef4444";
      case "gap":
        return "#38bdf8";
      default:
        return "#6366f1";
    }
  };

  const labelFill = (tone?: "muted" | "accent" | "bull" | "bear") => {
    switch (tone) {
      case "bull":
        return "#34d399";
      case "bear":
        return "#fb7185";
      case "accent":
        return "#818cf8";
      default:
        return "#94a3b8";
    }
  };

  return (
    <div className="relative rounded-xl bg-[#060912] border border-[#1e293b]/70 overflow-hidden">
      <svg
        viewBox="0 0 320 150"
        className={`w-full ${compact ? "h-28" : "h-40"} block select-none`}
        role="img"
        aria-label={`${spec.patternType} textbook trading diagram`}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={breakoutColor} />
          </marker>
        </defs>

        {/* Subtle structural grid */}
        <g stroke="#1e293b" strokeOpacity="0.35" strokeWidth="0.6">
          <line x1="0" y1="37" x2="320" y2="37" />
          <line x1="0" y1="75" x2="320" y2="75" />
          <line x1="0" y1="112" x2="320" y2="112" />
          <line x1="80" y1="0" x2="80" y2="150" />
          <line x1="160" y1="0" x2="160" y2="150" />
          <line x1="240" y1="0" x2="240" y2="150" />
        </g>

        {/* Structural guide lines: necklines, trendlines, target & stop */}
        {schematic.guides.map((g, i) => {
          const isLevel = g.kind === "target" || g.kind === "stop";
          const isGap = g.kind === "gap";
          return (
            <g key={i}>
              <line
                x1={g.x1}
                y1={g.y1}
                x2={g.x2}
                y2={g.y2}
                stroke={guideColor(g.kind)}
                strokeWidth={g.kind === "neckline" ? 1.5 : 1.15}
                strokeDasharray={isLevel || isGap ? "3 3" : g.kind === "trendline" ? "4 3" : undefined}
                strokeOpacity={isLevel ? 0.75 : 0.9}
              />
              {g.label && !compact && (
                <text
                  x={isLevel ? 314 : Math.min(g.x2, 260)}
                  y={g.y2 < 16 ? g.y2 + 10 : g.y2 - 4}
                  textAnchor="end"
                  fill={guideColor(g.kind)}
                  stroke="#060912"
                  strokeWidth="2.5"
                  paintOrder="stroke"
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight="600"
                >
                  {g.kind === "target" && livePattern
                    ? `₹${livePattern.targetPrice.toLocaleString("en-IN")}`
                    : g.kind === "stop" && livePattern
                    ? `₹${livePattern.stopLoss.toLocaleString("en-IN")}`
                    : g.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Price curve (polyline or smooth path) */}
        {schematic.pricePoints && (
          <polyline
            fill="none"
            stroke={mainStroke}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={schematic.pricePoints}
          />
        )}

        {schematic.pricePath && (
          <path
            d={schematic.pricePath}
            fill="none"
            stroke={mainStroke}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Candlestick representation when applicable */}
        {schematic.candles &&
          schematic.candles.map((c, idx) => {
            const top = Math.min(c.openY, c.closeY);
            const height = Math.max(4, Math.abs(c.closeY - c.openY));
            const color = c.bullish ? "#10b981" : "#f43f5e";
            return (
              <g key={idx}>
                <line
                  x1={c.x}
                  y1={c.highY}
                  x2={c.x}
                  y2={c.lowY}
                  stroke={color}
                  strokeWidth="1.4"
                />
                <rect
                  x={c.x - 5.5}
                  y={top}
                  width="11"
                  height={height}
                  rx="1.5"
                  fill={color}
                />
              </g>
            );
          })}

        {/* Projected breakout trajectory */}
        <polyline
          fill="none"
          stroke={breakoutColor}
          strokeWidth="2"
          strokeDasharray="4 3"
          markerEnd={`url(#${arrowId})`}
          points={schematic.breakoutPoints}
        />

        {/* Entry breakout trigger marker */}
        <circle
          cx={schematic.entryPoint.x}
          cy={schematic.entryPoint.y}
          r="4"
          fill="#60a5fa"
          stroke="#060912"
          strokeWidth="1.5"
        />
        {!compact && (
          <text
            x={schematic.entryPoint.x - 4}
            y={schematic.breakoutDirection === "down" ? schematic.entryPoint.y - 8 : schematic.entryPoint.y + 12}
            textAnchor="middle"
            fill="#60a5fa"
            fontSize="8.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="700"
          >
            {livePattern ? `Entry ₹${livePattern.entryPrice.toLocaleString("en-IN")}` : "Entry"}
          </text>
        )}

        {/* Stop point highlight */}
        <circle
          cx={schematic.stopPoint.x}
          cy={schematic.stopPoint.y}
          r="2.6"
          fill="#ef4444"
        />

        {/* Anatomical labels */}
        {!compact &&
          schematic.labels.map((lbl, idx) => (
            <text
              key={idx}
              x={lbl.x}
              y={lbl.y}
              textAnchor={lbl.align || "middle"}
              fill={labelFill(lbl.tone)}
              fontSize="9"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              fontWeight="600"
            >
              {lbl.text}
            </text>
          ))}
      </svg>
    </div>
  );
}
