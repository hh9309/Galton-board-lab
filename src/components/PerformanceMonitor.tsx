import React, { useState } from "react";
import { 
  Cpu, 
  Activity, 
  Zap, 
  Gauge, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  SlidersHorizontal,
  Layers,
  CircleDot
} from "lucide-react";

export interface FramePerfSample {
  fps: number;
  physicsTimeMs: number;
  activeBalls: number;
  collisionChecks: number;
}

interface PerformanceMonitorProps {
  perfHistory: FramePerfSample[];
  currentPerf: FramePerfSample;
  layerCount: number;
  pegCount: number;
  totalCollected: number;
}

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  perfHistory,
  currentPerf,
  layerCount,
  pegCount,
  totalCollected
}) => {
  const [showDetailedInfo, setShowDetailedInfo] = useState<boolean>(false);

  // Derive summary metrics
  const latestFps = currentPerf.fps || 60;
  const latestPhysicsTime = currentPerf.physicsTimeMs || 0.5;
  const activeBalls = currentPerf.activeBalls || 0;
  const collisionChecksPerSec = currentPerf.collisionChecks || 0;

  // Compute average metrics over history
  const historyLen = perfHistory.length || 1;
  const avgFps = Math.round(
    perfHistory.reduce((acc, s) => acc + s.fps, 0) / historyLen
  );
  const avgPhysicsMs = (
    perfHistory.reduce((acc, s) => acc + s.physicsTimeMs, 0) / historyLen
  ).toFixed(2);

  // Status Badge Determination
  let statusText = "运行极速 (Smooth 60 FPS)";
  let statusColorClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
  let badgeDotColor = "bg-emerald-500";

  if (latestFps < 35 || latestPhysicsTime > 12) {
    statusText = "高压密集计算 (Heavy Load)";
    statusColorClass = "bg-rose-50 text-rose-800 border-rose-200";
    badgeDotColor = "bg-rose-500";
  } else if (latestFps < 52 || latestPhysicsTime > 6) {
    statusText = "中度计算负载 (Moderate Load)";
    statusColorClass = "bg-amber-50 text-amber-800 border-amber-200";
    badgeDotColor = "bg-amber-500";
  }

  // SVG Chart Dimensions
  const svgWidth = 600;
  const svgHeight = 120;
  const padding = { top: 15, right: 35, bottom: 25, left: 35 };
  const innerWidth = svgWidth - padding.left - padding.right;
  const innerHeight = svgHeight - padding.top - padding.bottom;

  // Max FPS scale (fixed to 70 for clear 60 FPS target line)
  const fpsMax = 70;
  // Max Physics Time scale (ms)
  const maxPhysicsMsObserved = Math.max(16, ...perfHistory.map(s => s.physicsTimeMs));

  // Compute SVG Points for FPS (Green) and Physics Ms (Amber/Rose)
  const samples = perfHistory.length > 0 ? perfHistory : [{ fps: 60, physicsTimeMs: 0.5, activeBalls: 0, collisionChecks: 0 }];
  const sampleCount = samples.length;

  const getX = (index: number) => {
    if (sampleCount <= 1) return padding.left + innerWidth / 2;
    return padding.left + (index / (sampleCount - 1)) * innerWidth;
  };

  const getFpsY = (fpsVal: number) => {
    const ratio = Math.min(1, Math.max(0, fpsVal / fpsMax));
    return padding.top + innerHeight - ratio * innerHeight;
  };

  const getPhysicsY = (msVal: number) => {
    const ratio = Math.min(1, Math.max(0, msVal / maxPhysicsMsObserved));
    return padding.top + innerHeight - ratio * innerHeight;
  };

  // FPS Curve Path
  const fpsPathD = samples.reduce((acc, sample, i) => {
    const x = getX(i);
    const y = getFpsY(sample.fps);
    return i === 0 ? `M ${x},${y}` : `${acc} L ${x},${y}`;
  }, "");

  // FPS Area Path
  const fpsAreaD = samples.length > 0
    ? `${fpsPathD} L ${getX(samples.length - 1)},${padding.top + innerHeight} L ${getX(0)},${padding.top + innerHeight} Z`
    : "";

  // Physics Time Curve Path
  const physicsPathD = samples.reduce((acc, sample, i) => {
    const x = getX(i);
    const y = getPhysicsY(sample.physicsTimeMs);
    return i === 0 ? `M ${x},${y}` : `${acc} L ${x},${y}`;
  }, "");

  // Target 60 FPS Y line coordinate
  const fps60Y = getFpsY(60);
  // 16.6ms Frame Budget Y line coordinate
  const ms16Y = getPhysicsY(16.6);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-5">
      
      {/* Header & Status Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center shrink-0 shadow-2xs">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              物理计算引擎负载与帧率 (FPS) 实时监控
              <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-700 px-2 py-0.5 rounded">
                Real-Time Telemetry
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              测量 Canvas 2D 逐帧物理碰撞检测耗时 (ms) 与大批量小球模拟时的系统渲染 FPS 响应
            </p>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 ${statusColorClass}`}>
            <span className={`w-2 h-2 rounded-full ${badgeDotColor} animate-pulse`} />
            <span>{statusText}</span>
          </span>

          <button
            onClick={() => setShowDetailedInfo(!showDetailedInfo)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            title="性能计算原理与复杂度解析"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metric Stat Slices Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        
        {/* Metric 1: FPS */}
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium">
              <Gauge className="w-3.5 h-3.5 text-emerald-600" /> 渲染帧率 FPS
            </span>
            <span className="text-[10px] font-mono text-slate-400">Target 60</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold font-mono tracking-tight ${
              latestFps >= 50 ? "text-emerald-700" : latestFps >= 30 ? "text-amber-700" : "text-rose-700"
            }`}>
              {latestFps}
            </span>
            <span className="text-xs text-slate-500 font-mono">FPS</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            均值: {avgFps} FPS
          </div>
        </div>

        {/* Metric 2: Physics Step Time */}
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium">
              <Zap className="w-3.5 h-3.5 text-amber-600" /> 物理计算耗时
            </span>
            <span className="text-[10px] font-mono text-slate-400">&lt;16.6 ms</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold font-mono tracking-tight ${
              latestPhysicsTime < 6 ? "text-slate-900" : latestPhysicsTime < 12 ? "text-amber-700" : "text-rose-700"
            }`}>
              {latestPhysicsTime.toFixed(2)}
            </span>
            <span className="text-xs text-slate-500 font-mono">ms / frame</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            均值: {avgPhysicsMs} ms
          </div>
        </div>

        {/* Metric 3: Active Falling Balls */}
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium">
              <CircleDot className="w-3.5 h-3.5 text-teal-600" /> 活跃在途小球
            </span>
            <span className="text-[10px] font-mono text-slate-400">Total {totalCollected}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tracking-tight text-teal-800">
              {activeBalls}
            </span>
            <span className="text-xs text-slate-500 font-mono">粒</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            板内动态碰撞微粒
          </div>
        </div>

        {/* Metric 4: Collision Check Throughput */}
        <div className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-xs text-slate-500">
            <span className="flex items-center gap-1 font-medium">
              <Activity className="w-3.5 h-3.5 text-indigo-600" /> 碰撞检测吞吐量
            </span>
            <span className="text-[10px] font-mono text-slate-400">{pegCount} 钉位</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tracking-tight text-indigo-900">
              {collisionChecksPerSec > 1000 
                ? `${(collisionChecksPerSec / 1000).toFixed(1)}k` 
                : collisionChecksPerSec}
            </span>
            <span className="text-xs text-slate-500 font-mono">次 / 秒</span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            O(N_ball × N_peg) 检查
          </div>
        </div>

      </div>

      {/* Performance Curve SVG Telemetry Visualizer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 overflow-hidden">
        
        <div className="flex items-center justify-between text-xs font-mono text-slate-600 px-1">
          <span className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-teal-600" />
            <span className="text-slate-900 font-bold">实时负载双轴曲线 (Telemetry Sparkline)</span>
          </span>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <span className="w-2.5 h-0.5 bg-emerald-600 inline-block rounded-full" /> FPS (0 - 60+)
            </span>
            <span className="flex items-center gap-1 text-amber-700 font-bold">
              <span className="w-2.5 h-0.5 bg-amber-600 inline-block rounded-full" /> 物理耗时 (ms)
            </span>
          </div>
        </div>

        {/* SVG Curve Canvas */}
        <div className="w-full bg-white rounded-lg border border-slate-200 p-1 shadow-2xs">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto overflow-visible select-none"
          >
            <defs>
              <linearGradient id="fps-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Target 60 FPS Dashed Reference Line */}
            <line
              x1={padding.left}
              y1={fps60Y}
              x2={svgWidth - padding.right}
              y2={fps60Y}
              stroke="#059669"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x={svgWidth - padding.right + 4}
              y={fps60Y + 3}
              className="fill-emerald-700 font-mono text-[9px] font-bold"
            >
              60 FPS
            </text>

            {/* 16.6ms Budget Line */}
            <line
              x1={padding.left}
              y1={ms16Y}
              x2={svgWidth - padding.right}
              y2={ms16Y}
              stroke="#d97706"
              strokeDasharray="2 2"
              strokeWidth="0.8"
            />
            <text
              x={svgWidth - padding.right + 4}
              y={ms16Y + 3}
              className="fill-amber-700 font-mono text-[9px]"
            >
              16.6ms
            </text>

            {/* FPS Area Fill */}
            {fpsAreaD && (
              <path d={fpsAreaD} fill="url(#fps-gradient)" />
            )}

            {/* FPS Line (Emerald) */}
            {fpsPathD && (
              <path
                d={fpsPathD}
                fill="none"
                stroke="#059669"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Physics Time Line (Amber/Rose) */}
            {physicsPathD && (
              <path
                d={physicsPathD}
                fill="none"
                stroke="#d97706"
                strokeWidth="1.8"
                strokeDasharray="3 2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Base Line */}
            <line
              x1={padding.left}
              y1={padding.top + innerHeight}
              x2={svgWidth - padding.right}
              y2={padding.top + innerHeight}
              stroke="#cbd5e1"
              strokeWidth="1"
            />

            {/* X-Axis Time Marker Labels */}
            <text
              x={padding.left}
              y={svgHeight - 4}
              className="fill-slate-500 font-mono text-[9px]"
            >
              Recent Frames History (-{samples.length} f)
            </text>
            <text
              x={padding.left + innerWidth}
              y={svgHeight - 4}
              textAnchor="end"
              className="fill-slate-500 font-mono text-[9px]"
            >
              Now
            </text>
          </svg>
        </div>

      </div>

      {/* Explanatory Collapsible Note */}
      {showDetailedInfo && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs text-slate-700 leading-relaxed font-sans animate-in fade-in">
          <div className="font-bold text-slate-900 flex items-center gap-1.5 font-mono">
            <Info className="w-4 h-4 text-teal-600" />
            <span>物理计算与渲染性能机制解析 (Physics Complexity & Performance)</span>
          </div>
          <p>
            1. <strong>碰撞检测复杂度 O(N_balls × N_pegs)</strong>：在每个物理帧渲染周期内，系统必须针对全场每一个在途下落小球与 n 层高尔顿板上的所有钉子点阵做距离计算。
          </p>
          <p>
            2. <strong>帧预算 (16.6ms Budget)</strong>：在标准的 60Hz 刷新率显示屏下，浏览器单帧渲染预算为 16.67ms。当单帧物理碰撞计算耗时控制在 5ms 以内时，系统保持满帧光滑运行；若同时瞬间触发成千上万小球或将钉子层数调至极大值，计算耗时增加将自动触发防卡顿降频策略。
          </p>
        </div>
      )}

    </div>
  );
};
