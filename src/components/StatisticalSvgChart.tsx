import React, { useState } from "react";
import { 
  BarChart3, 
  TrendingUp, 
  Layers, 
  SlidersHorizontal, 
  Info, 
  Eye, 
  EyeOff, 
  Check, 
  HelpCircle,
  Activity
} from "lucide-react";
import { GaltonConfig, SimulationStats } from "../types";
import { binomialPmf, normalPdf } from "../lib/galtonEngine";

interface StatisticalSvgChartProps {
  config: GaltonConfig;
  stats: SimulationStats;
  bins: number[];
}

export const StatisticalSvgChart: React.FC<StatisticalSvgChartProps> = ({
  config,
  stats,
  bins
}) => {
  const [showBinomialLine, setShowBinomialLine] = useState<boolean>(true);
  const [showNormalLine, setShowNormalLine] = useState<boolean>(true);
  const [showErrorBars, setShowErrorBars] = useState<boolean>(false);
  const [displayMode, setDisplayMode] = useState<"count" | "percentage">("percentage");
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);

  const n = config.layers;
  const p = config.probability;
  const totalCollected = stats.totalCollected || 0;

  // Chart Dimensions & Margins
  const svgWidth = 800;
  const svgHeight = 280;
  const margin = { top: 35, right: 30, bottom: 45, left: 55 };
  const innerWidth = svgWidth - margin.left - margin.right;
  const innerHeight = svgHeight - margin.top - margin.bottom;

  // Compute maximum value for Y-axis scale
  // 1. Max empirical percentage or count
  let maxEmpirical = 0;
  bins.forEach(count => {
    const val = displayMode === "percentage" ? (totalCollected > 0 ? (count / totalCollected) * 100 : 0) : count;
    if (val > maxEmpirical) maxEmpirical = val;
  });

  // 2. Max theoretical binomial PMF
  let maxTheoreticalPmf = 0;
  for (let k = 0; k <= n; k++) {
    const pmf = binomialPmf(n, k, p);
    const val = displayMode === "percentage" ? pmf * 100 : totalCollected * pmf;
    if (val > maxTheoreticalPmf) maxTheoreticalPmf = val;
  }

  const yMaxRaw = Math.max(maxEmpirical, maxTheoreticalPmf, displayMode === "percentage" ? 5 : 10);
  const yMax = yMaxRaw * 1.15; // 15% headroom for curve peak

  // X Coordinate for slot k (k = 0 ... n)
  const getX = (k: number) => {
    const barSpacing = innerWidth / (n + 1);
    return margin.left + (k + 0.5) * barSpacing;
  };

  const barWidth = Math.max(3, (innerWidth / (n + 1)) * 0.72);

  // Y Coordinate for a given value
  const getY = (val: number) => {
    const ratio = Math.min(1, Math.max(0, val / yMax));
    return margin.top + innerHeight - ratio * innerHeight;
  };

  // Generate SVG Path d string for Binomial PMF Curve
  const binomialPoints: { x: number; y: number; pmf: number; k: number }[] = [];
  for (let k = 0; k <= n; k++) {
    const pmf = binomialPmf(n, k, p);
    const val = displayMode === "percentage" ? pmf * 100 : totalCollected * pmf;
    binomialPoints.push({
      x: getX(k),
      y: getY(val),
      pmf,
      k
    });
  }

  // Smooth line path for Binomial PMF
  const binomialPathD = binomialPoints.reduce((acc, point, index) => {
    return index === 0 ? `M ${point.x},${point.y}` : `${acc} L ${point.x},${point.y}`;
  }, "");

  // Gradient area path for Binomial PMF
  const binomialAreaD = binomialPoints.length > 0
    ? `${binomialPathD} L ${binomialPoints[binomialPoints.length - 1].x},${margin.top + innerHeight} L ${binomialPoints[0].x},${margin.top + innerHeight} Z`
    : "";

  // Generate SVG Path d string for Continuous Normal Distribution PDF
  const mu = n * p;
  const sigma = Math.sqrt(n * p * (1 - p));
  const normalPoints: { x: number; y: number }[] = [];
  const sampleSteps = 120;

  if (sigma > 0) {
    for (let i = 0; i <= sampleSteps; i++) {
      const kVal = (i / sampleSteps) * n;
      const pdf = normalPdf(kVal, mu, sigma);
      // Continuous scaling
      const val = displayMode === "percentage" ? pdf * 100 : totalCollected * pdf;
      const barSpacing = innerWidth / (n + 1);
      const x = margin.left + (kVal + 0.5) * barSpacing;
      normalPoints.push({ x, y: getY(val) });
    }
  }

  const normalPathD = normalPoints.reduce((acc, point, index) => {
    return index === 0 ? `M ${point.x},${point.y}` : `${acc} L ${point.x},${point.y}`;
  }, "");

  // Gridlines Y
  const yGridTicks = [0, 0.25, 0.5, 0.75, 1.0].map(ratio => {
    const val = yMax * ratio;
    return {
      val,
      y: getY(val),
      label: displayMode === "percentage" ? `${val.toFixed(1)}%` : Math.round(val).toString()
    };
  });

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
      
      {/* Header & Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              统计直方图与二项分布理论 PMF / 正态 PDF 拟合曲线
              <span className="text-[10px] font-mono bg-teal-100 text-teal-800 px-2 py-0.5 rounded border border-teal-200">
                Dynamic SVG
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              根据当前层数 n={n} 与右偏概率 p={p.toFixed(2)}，实时计算 B(n,p) 离散二项 PMF 与高斯 N(μ,σ²) 连续正态拟合曲线
            </p>
          </div>
        </div>

        {/* Display Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          
          {/* Mode Switcher */}
          <div className="bg-slate-100 p-1 rounded-lg flex items-center text-xs font-mono">
            <button
              onClick={() => setDisplayMode("percentage")}
              className={`px-2.5 py-1 rounded-md transition ${
                displayMode === "percentage"
                  ? "bg-white text-teal-800 font-bold shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              概率 (%)
            </button>
            <button
              onClick={() => setDisplayMode("count")}
              className={`px-2.5 py-1 rounded-md transition ${
                displayMode === "count"
                  ? "bg-white text-teal-800 font-bold shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              球数 (N)
            </button>
          </div>

          {/* Curve Toggles */}
          <button
            onClick={() => setShowBinomialLine(!showBinomialLine)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition ${
              showBinomialLine
                ? "bg-teal-50 border-teal-300 text-teal-800 font-bold"
                : "bg-slate-50 border-slate-200 text-slate-400"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-teal-600 inline-block" />
            <span>二项 PMF</span>
          </button>

          <button
            onClick={() => setShowNormalLine(!showNormalLine)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition ${
              showNormalLine
                ? "bg-indigo-50 border-indigo-300 text-indigo-800 font-bold"
                : "bg-slate-50 border-slate-200 text-slate-400"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" />
            <span>正态 PDF</span>
          </button>

          <button
            onClick={() => setShowErrorBars(!showErrorBars)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition ${
              showErrorBars
                ? "bg-amber-50 border-amber-300 text-amber-800 font-bold"
                : "bg-slate-50 border-slate-200 text-slate-400"
            }`}
          >
            <Activity className="w-3 h-3 text-amber-600" />
            <span>残差误差</span>
          </button>

        </div>
      </div>

      {/* Main Responsive SVG Canvas Container */}
      <div className="relative w-full bg-slate-50/70 border border-slate-200 rounded-xl p-2 overflow-hidden">
        
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            {/* Gradient Fill under Binomial Curve */}
            <linearGradient id="binomial-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
            </linearGradient>

            {/* Gradient Fill for Histogram Bars */}
            <linearGradient id="bar-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0.6" />
            </linearGradient>

            <linearGradient id="bar-hover-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#115e59" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Y-Axis Gridlines & Labels */}
          {yGridTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={margin.left}
                y1={tick.y}
                x2={svgWidth - margin.right}
                y2={tick.y}
                stroke="#e2e8f0"
                strokeDasharray={i === 0 ? "none" : "3 3"}
                strokeWidth={i === 0 ? 1.5 : 1}
              />
              <text
                x={margin.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* Histogram Empirical Bars */}
          {bins.map((count, k) => {
            if (k > n) return null;
            const empiricalVal = displayMode === "percentage"
              ? (totalCollected > 0 ? (count / totalCollected) * 100 : 0)
              : count;
            
            const x = getX(k) - barWidth / 2;
            const y = getY(empiricalVal);
            const height = margin.top + innerHeight - y;
            const isHovered = hoveredSlot === k;

            // Theoretical values for residual calculation
            const pmf = binomialPmf(n, k, p);
            const theoreticalVal = displayMode === "percentage" ? pmf * 100 : totalCollected * pmf;
            const residual = empiricalVal - theoreticalVal;

            return (
              <g
                key={k}
                onMouseEnter={() => setHoveredSlot(k)}
                onMouseLeave={() => setHoveredSlot(null)}
                className="cursor-pointer transition-all duration-150"
              >
                {/* Bar Rect */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(0, height)}
                  rx={Math.min(3, barWidth / 4)}
                  fill={isHovered ? "url(#bar-hover-gradient)" : "url(#bar-gradient)"}
                  stroke={isHovered ? "#0f766e" : "#0d9488"}
                  strokeWidth={isHovered ? 1.5 : 0.5}
                />

                {/* Optional Residual Error Bar */}
                {showErrorBars && totalCollected > 0 && (
                  <line
                    x1={getX(k)}
                    y1={getY(theoreticalVal)}
                    x2={getX(k)}
                    y2={y}
                    stroke={residual >= 0 ? "#f59e0b" : "#ef4444"}
                    strokeWidth={2}
                    strokeDasharray="2 2"
                  />
                )}

                {/* X-Axis Slot Labels */}
                <text
                  x={getX(k)}
                  y={margin.top + innerHeight + 18}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${
                    isHovered ? "fill-teal-800 font-bold" : "fill-slate-500"
                  }`}
                >
                  {k}
                </text>
              </g>
            );
          })}

          {/* Gradient Area under Binomial Fitting Line */}
          {showBinomialLine && binomialAreaD && (
            <path
              d={binomialAreaD}
              fill="url(#binomial-gradient)"
            />
          )}

          {/* Binomial PMF Fitting Line overlay */}
          {showBinomialLine && binomialPathD && (
            <path
              d={binomialPathD}
              fill="none"
              stroke="#0d9488"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Binomial PMF Discrete Slot Circle Points */}
          {showBinomialLine && binomialPoints.map((pt) => (
            <circle
              key={pt.k}
              cx={pt.x}
              cy={pt.y}
              r={hoveredSlot === pt.k ? 5.5 : 3.5}
              fill="#ffffff"
              stroke="#0d9488"
              strokeWidth={hoveredSlot === pt.k ? 2.5 : 2}
              className="transition-all duration-150"
            />
          ))}

          {/* Normal Continuous PDF Fitting Line overlay */}
          {showNormalLine && normalPathD && (
            <path
              d={normalPathD}
              fill="none"
              stroke="#4f46e5"
              strokeWidth="2.2"
              strokeDasharray="5 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* X Axis Line */}
          <line
            x1={margin.left}
            y1={margin.top + innerHeight}
            x2={svgWidth - margin.right}
            y2={margin.top + innerHeight}
            stroke="#64748b"
            strokeWidth="1.5"
          />

          {/* Axis Title */}
          <text
            x={margin.left + innerWidth / 2}
            y={svgHeight - 8}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[11px] font-bold"
          >
            收集槽位索引 Index k (0 至 {n} 层)
          </text>
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredSlot !== null && (
          <div className="absolute top-3 right-4 bg-slate-900/90 text-white rounded-xl p-3 shadow-lg font-mono text-xs border border-slate-700 space-y-1.5 backdrop-blur-xs max-w-xs animate-in fade-in">
            <div className="flex items-center justify-between text-teal-300 font-bold border-b border-slate-700 pb-1">
              <span>收集槽位 k = {hoveredSlot}</span>
              <span className="text-[10px] text-slate-400">Layer {n}</span>
            </div>
            <div className="space-y-0.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">实测小球数:</span>
                <span className="font-bold text-teal-400">{bins[hoveredSlot] || 0} 粒</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">实测频率:</span>
                <span className="font-bold">
                  {totalCollected > 0 ? (((bins[hoveredSlot] || 0) / totalCollected) * 100).toFixed(2) : 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">二项理论 P(K={hoveredSlot}):</span>
                <span className="font-bold text-teal-300">
                  {(binomialPmf(n, hoveredSlot, p) * 100).toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">正态密度 PDF:</span>
                <span className="font-bold text-indigo-300">
                  {(normalPdf(hoveredSlot, mu, sigma) * 100).toFixed(2)}%
                </span>
              </div>
              {totalCollected > 0 && (
                <div className="flex justify-between border-t border-slate-800 pt-1">
                  <span className="text-slate-400">频数残差 (O - E):</span>
                  <span className={`font-bold ${
                    (bins[hoveredSlot] || 0) - totalCollected * binomialPmf(n, hoveredSlot, p) >= 0
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}>
                    {((bins[hoveredSlot] || 0) - totalCollected * binomialPmf(n, hoveredSlot, p)).toFixed(1)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Legend & Theoretical Formulas Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono pt-1">
        
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2">
          <span className="w-3 h-3 bg-teal-600 rounded-xs shrink-0" />
          <div className="space-y-0.5">
            <span className="font-bold text-slate-800">经验直方图 (Observed)</span>
            <div className="text-[10px] text-slate-500">N = {totalCollected} 粒小球落入频数</div>
          </div>
        </div>

        <div className="p-2.5 bg-teal-50/70 border border-teal-200 rounded-lg flex items-center gap-2">
          <span className="w-3 h-0.5 bg-teal-600 rounded-full shrink-0" />
          <div className="space-y-0.5">
            <span className="font-bold text-teal-900">二项 PMF 拟合: B({n}, {p.toFixed(2)})</span>
            <div className="text-[10px] text-teal-700">P(K=k) = C({n},k)·p^k·(1-p)^({n}-k)</div>
          </div>
        </div>

        <div className="p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-lg flex items-center gap-2">
          <span className="w-3 h-0.5 bg-indigo-700 rounded-full shrink-0" />
          <div className="space-y-0.5">
            <span className="font-bold text-indigo-900">正态 PDF 拟合: N(μ, σ²)</span>
            <div className="text-[10px] text-indigo-700">μ={mu.toFixed(2)}, σ={sigma.toFixed(2)}</div>
          </div>
        </div>

      </div>

    </div>
  );
};
