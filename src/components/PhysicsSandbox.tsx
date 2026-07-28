import React, { useEffect, useRef, useState, useCallback } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Zap, 
  Settings2, 
  Sliders, 
  Info,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { Ball, GaltonConfig, Peg, SimulationStats } from "../types";
import { 
  binomialPmf, 
  calculateStatistics, 
  generatePegs, 
  normalPdf, 
  simulateSingleBallPath 
} from "../lib/galtonEngine";
import { StatisticalSvgChart } from "./StatisticalSvgChart";
import { PerformanceMonitor, FramePerfSample } from "./PerformanceMonitor";

interface PhysicsSandboxProps {
  config: GaltonConfig;
  setConfig: React.Dispatch<React.SetStateAction<GaltonConfig>>;
  stats: SimulationStats;
  setStats: React.Dispatch<React.SetStateAction<SimulationStats>>;
}

export const PhysicsSandbox: React.FC<PhysicsSandboxProps> = ({
  config,
  setConfig,
  stats,
  setStats
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Canvas dimensions
  const [canvasWidth, setCanvasWidth] = useState<number>(760);
  const [canvasHeight] = useState<number>(540);

  // Simulation State
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [bins, setBins] = useState<number[]>([]);
  const [totalDroppedCount, setTotalDroppedCount] = useState<number>(0);
  const [pegs, setPegs] = useState<Peg[]>([]);

  // Show theoretical curve toggles
  const [showBinomialCurve, setShowBinomialCurve] = useState<boolean>(true);
  const [showNormalCurve, setShowNormalCurve] = useState<boolean>(true);

  // Ball generation accumulator ref
  const lastSpawnTimeRef = useRef<number>(0);

  // Performance Telemetry State & Refs
  const [perfHistory, setPerfHistory] = useState<FramePerfSample[]>([]);
  const [currentPerf, setCurrentPerf] = useState<FramePerfSample>({
    fps: 60,
    physicsTimeMs: 0.2,
    activeBalls: 0,
    collisionChecks: 0
  });
  const lastFrameTimeRef = useRef<number>(0);
  const perfHistoryRef = useRef<FramePerfSample[]>([]);
  const frameCounterRef = useRef<number>(0);

  // Reset simulation
  const handleReset = useCallback(() => {
    setIsRunning(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    const emptyBins = new Array(config.layers + 1).fill(0);
    setBins(emptyBins);
    setBalls([]);
    setTotalDroppedCount(0);
    
    // Generate new pegs
    const newPegs = generatePegs(config, canvasWidth, canvasHeight);
    setPegs(newPegs);

    // Reset stats
    setStats(calculateStatistics(emptyBins, config.layers, config.probability, 0));
  }, [config, canvasWidth, canvasHeight, setStats]);

  // Handle Layer/Probability change -> re-init pegs & reset
  useEffect(() => {
    handleReset();
  }, [config.layers, config.probability, config.mode, config.pegJitter, config.asymmetricFactor, canvasWidth]);

  // Instant Simulation Burst (e.g. drop 1,000 or 10,000 balls stochastically)
  const handleInstantDrop = (count: number) => {
    setIsRunning(false);
    const newBins = [...bins];
    let added = 0;

    for (let i = 0; i < count; i++) {
      if (totalDroppedCount + added >= config.ballGoal) break;
      const binIdx = simulateSingleBallPath(config.layers, config.probability, config.mode, config.asymmetricFactor);
      newBins[binIdx] = (newBins[binIdx] || 0) + 1;
      added++;
    }

    const newTotal = totalDroppedCount + added;
    setBins(newBins);
    setTotalDroppedCount(newTotal);
    setStats(calculateStatistics(newBins, config.layers, config.probability, newTotal));
  };

  // Main Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let localBalls = [...balls];
    let localBins = [...bins];
    let localDropped = totalDroppedCount;

    const topY = 70;
    const bottomY = canvasHeight - 150;
    const binHeight = 130;
    const layers = config.layers;

    const renderLoop = (time: number) => {
      // 0. Frame FPS Calculation & Performance Timer Start
      let fps = 60;
      if (lastFrameTimeRef.current > 0) {
        const delta = time - lastFrameTimeRef.current;
        if (delta > 0) {
          fps = Math.min(120, Math.round(1000 / delta));
        }
      }
      lastFrameTimeRef.current = time;

      const physStart = performance.now();

      // 1. Spawn new balls if running
      if (isRunning && localDropped < config.ballGoal) {
        const spawnInterval = Math.max(10, 150 / config.ballSpeed);
        if (time - lastSpawnTimeRef.current > spawnInterval) {
          lastSpawnTimeRef.current = time;
          
          // Spawn 1 to 5 balls per frame depending on speed
          const batchSize = config.ballSpeed > 5 ? Math.floor(config.ballSpeed / 2) : 1;
          for (let b = 0; b < batchSize && localDropped < config.ballGoal; b++) {
            localBalls.push({
              id: Math.random(),
              x: canvasWidth / 2 + (Math.random() - 0.5) * 6,
              y: 20,
              vx: (Math.random() - 0.5) * 0.8,
              vy: 1.5 + Math.random(),
              radius: Math.max(2.5, Math.min(5, 140 / layers)),
              currentLayer: 0,
              settled: false,
              color: "#0d9488", // Teal 600
            });
            localDropped++;
          }
        }
      }

      // 2. Clear canvas
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);

      // Background Slate
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Draw Funnel Top
      ctx.beginPath();
      ctx.moveTo(canvasWidth / 2 - 40, 10);
      ctx.lineTo(canvasWidth / 2 - 12, 50);
      ctx.lineTo(canvasWidth / 2 - 12, 65);
      ctx.moveTo(canvasWidth / 2 + 40, 10);
      ctx.lineTo(canvasWidth / 2 + 12, 50);
      ctx.lineTo(canvasWidth / 2 + 12, 65);
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Draw Pegs
      ctx.fillStyle = "#334155";
      pegs.forEach((peg) => {
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, Math.max(2, Math.min(4.5, 160 / layers)), 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Update & Draw Balls
      const gravity = 0.25 * config.gravity;
      const restitution = config.restitution;
      const updatedBalls: Ball[] = [];

      for (let i = 0; i < localBalls.length; i++) {
        const ball = localBalls[i];

        if (!ball.settled) {
          // Physics step
          ball.vy += gravity;
          ball.x += ball.vx;
          ball.y += ball.vy;

          // Check peg collisions
          for (let p = 0; p < pegs.length; p++) {
            const peg = pegs[p];
            const dx = ball.x - peg.x;
            const dy = ball.y - peg.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const minDist = ball.radius + Math.max(2, Math.min(4.5, 160 / layers));

            if (dist < minDist) {
              // Collision normal vector
              const nx = dx / dist;
              const ny = dy / dist;

              // Reposition outside peg
              ball.x = peg.x + nx * minDist;
              ball.y = peg.y + ny * minDist;

              // Reflect velocity
              const dot = ball.vx * nx + ball.vy * ny;
              ball.vx = (ball.vx - 2 * dot * nx) * restitution;
              ball.vy = (ball.vy - 2 * dot * ny) * restitution;

              // Add stochastic deflection bias based on peg.pRight
              const bias = (Math.random() < peg.pRight ? 1 : -1) * 0.7;
              ball.vx += bias;
            }
          }

          // Check bottom collector bins
          if (ball.y >= bottomY) {
            ball.settled = true;
            // Determine bin slot based on x position
            const maxSpread = Math.min(canvasWidth * 0.75, layers * 28);
            const horizontalSpacing = maxSpread / Math.max(layers, 1);
            const startX = (canvasWidth / 2) - (layers * horizontalSpacing / 2);
            
            let binIdx = Math.floor((ball.x - startX) / horizontalSpacing);
            binIdx = Math.max(0, Math.min(layers, binIdx));

            ball.finalBin = binIdx;
            localBins[binIdx] = (localBins[binIdx] || 0) + 1;
          } else {
            updatedBalls.push(ball);
          }
        }
      }

      localBalls = updatedBalls;

      // Draw active falling balls
      localBalls.forEach((ball) => {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ball.color;
        ctx.fill();
      });

      // 4. Draw Collector Bins & Glass Slots at the bottom
      const totalCollected = localBins.reduce((a, b) => a + b, 0);
      const maxBinCount = Math.max(1, Math.max(...localBins));

      const maxSpread = Math.min(canvasWidth * 0.75, layers * 28);
      const horizontalSpacing = maxSpread / Math.max(layers, 1);
      const startX = (canvasWidth / 2) - (layers * horizontalSpacing / 2);

      // Glass Bins
      for (let k = 0; k <= layers; k++) {
        const x = startX + k * horizontalSpacing;
        
        // Draw Glass Divider Line
        ctx.beginPath();
        ctx.moveTo(x - horizontalSpacing / 2, bottomY);
        ctx.lineTo(x - horizontalSpacing / 2, bottomY + binHeight);
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Draw Frequency Bar
        const count = localBins[k] || 0;
        const barHeight = (count / (maxBinCount || 1)) * (binHeight - 20);

        if (count > 0) {
          ctx.fillStyle = "rgba(13, 148, 136, 0.75)"; // Teal fill
          ctx.fillRect(
            x - horizontalSpacing / 2 + 1,
            bottomY + binHeight - barHeight,
            horizontalSpacing - 2,
            barHeight
          );
        }

        // Draw slot number on bottom
        ctx.fillStyle = "#64748B";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${k}`, x, bottomY + binHeight + 14);
      }

      // Draw Glass Bottom Base Line
      ctx.beginPath();
      ctx.moveTo(startX - horizontalSpacing / 2, bottomY + binHeight);
      ctx.lineTo(startX + (layers + 0.5) * horizontalSpacing, bottomY + binHeight);
      ctx.strokeStyle = "#64748B";
      ctx.lineWidth = 2;
      ctx.stroke();

      // 5. Draw Theoretical Overlay Curves
      if (totalCollected > 0) {
        // A. Binomial Curve B(n, p)
        if (showBinomialCurve) {
          ctx.beginPath();
          for (let k = 0; k <= layers; k++) {
            const x = startX + k * horizontalSpacing;
            const prob = binomialPmf(layers, k, config.probability);
            const expectedCount = totalCollected * prob;
            const y = bottomY + binHeight - (expectedCount / (maxBinCount || 1)) * (binHeight - 20);

            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = "#0d9488"; // Teal dashed
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // B. Gaussian / Normal Curve N(mu, sigma^2)
        if (showNormalCurve) {
          ctx.beginPath();
          const mu = layers * config.probability;
          const sigma = Math.sqrt(layers * config.probability * (1 - config.probability));

          const steps = 100;
          for (let i = 0; i <= steps; i++) {
            const kVal = (i / steps) * layers;
            const x = startX + kVal * horizontalSpacing;
            const density = normalPdf(kVal, mu, sigma);
            // Normal area normalization to bin count
            const expectedCount = totalCollected * density;
            const y = bottomY + binHeight - (expectedCount / (maxBinCount || 1)) * (binHeight - 20);

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = "#4338ca"; // Indigo 700
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Performance Measurement End
      const physEnd = performance.now();
      const stepDurationMs = Math.max(0.01, physEnd - physStart);
      const activeCount = localBalls.length;
      const checksPerSec = activeCount * pegs.length * fps;

      const perfSample: FramePerfSample = {
        fps,
        physicsTimeMs: parseFloat(stepDurationMs.toFixed(2)),
        activeBalls: activeCount,
        collisionChecks: checksPerSec
      };

      perfHistoryRef.current.push(perfSample);
      if (perfHistoryRef.current.length > 40) {
        perfHistoryRef.current.shift();
      }

      frameCounterRef.current += 1;
      if (frameCounterRef.current % 4 === 0) {
        setCurrentPerf(perfSample);
        setPerfHistory([...perfHistoryRef.current]);
      }

      // Sync state back periodically
      setBalls(localBalls);
      setBins([...localBins]);
      setTotalDroppedCount(localDropped);

      if (isRunning) {
        animationFrameRef.current = requestAnimationFrame(renderLoop);
      }
    };

    animationFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isRunning, config, canvasWidth, canvasHeight, pegs, showBinomialCurve, showNormalCurve]);

  // Update statistics whenever bins update
  useEffect(() => {
    const totalCollected = bins.reduce((a, b) => a + b, 0);
    setStats(calculateStatistics(bins, config.layers, config.probability, totalCollected));
  }, [bins, config.layers, config.probability, setStats]);

  return (
    <div className="space-y-6">
      
      {/* Top Controls & Physics Canvas Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Physics Controls Panel (Slice) */}
        <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-teal-600" />
              物理与统计控制台
            </h3>
            <span className="text-xs text-slate-400 font-mono">2D Kinematics</span>
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              id="physics-play-btn"
              onClick={() => setIsRunning(!isRunning)}
              className={`py-2.5 px-3 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition shadow-2xs ${
                isRunning
                  ? "bg-amber-500 hover:bg-amber-600 text-white"
                  : "bg-teal-600 hover:bg-teal-700 text-white"
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? "暂停" : "开始下落"}</span>
            </button>

            <button
              id="physics-reset-btn"
              onClick={handleReset}
              className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>清空重置</span>
            </button>

            <button
              id="physics-burst-btn"
              onClick={() => handleInstantDrop(1000)}
              className="py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-xl font-medium text-xs flex items-center justify-center gap-1 transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>+1000球</span>
            </button>
          </div>

          {/* Preset Quick Balls Buttons */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">快速批量投放 (大数定律测试):</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[500, 1000, 5000, 10000].map((cnt) => (
                <button
                  key={cnt}
                  onClick={() => handleInstantDrop(cnt)}
                  className="py-1.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-mono transition"
                >
                  +{cnt}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Parameters Sliders */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            
            {/* Layers Slider (n) */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">钉子层数 n (1-50):</span>
                <span className="font-mono font-bold text-teal-700">{config.layers} 层</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                step={1}
                value={config.layers}
                onChange={(e) => setConfig({ ...config, layers: parseInt(e.target.value) })}
                className="w-full accent-teal-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Probability Slider (p) / Board Tilt */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">右偏概率 p (倾斜角/偏向):</span>
                <span className="font-mono font-bold text-teal-700">{config.probability.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.02}
                value={config.probability}
                onChange={(e) => setConfig({ ...config, probability: parseFloat(e.target.value) })}
                className="w-full accent-teal-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>0.10 (显著左偏)</span>
                <span>0.50 (对称)</span>
                <span>0.90 (显著右偏)</span>
              </div>
            </div>

            {/* Total Ball Goal Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">目标小球总数 Goal:</span>
                <span className="font-mono font-bold text-slate-800">{config.ballGoal} 球</span>
              </div>
              <input
                type="range"
                min={100}
                max={10000}
                step={100}
                value={config.ballGoal}
                onChange={(e) => setConfig({ ...config, ballGoal: parseInt(e.target.value) })}
                className="w-full accent-slate-700 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Drop Speed Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">下落速度 / 频率:</span>
                <span className="font-mono text-slate-600">{config.ballSpeed}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={config.ballSpeed}
                onChange={(e) => setConfig({ ...config, ballSpeed: parseInt(e.target.value) })}
                className="w-full accent-slate-700 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Fitting Curves Toggles */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <span className="text-xs font-semibold text-slate-700">理论拟合曲线叠加:</span>
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBinomialCurve}
                  onChange={(e) => setShowBinomialCurve(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-teal-600 inline-block rounded" />
                  二项分布理论 PMF: <code className="font-mono text-[10px]">B(n, p)</code>
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNormalCurve}
                  onChange={(e) => setShowNormalCurve(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-indigo-700 inline-block rounded" />
                  正态分布近似 PDF: <code className="font-mono text-[10px]">N(μ, σ²)</code>
                </span>
              </label>
            </div>
          </div>

        </div>

        {/* Right Column: HTML5 Physics Canvas Simulation */}
        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between mb-2 px-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                高尔顿板实时 2D 物理与概率槽位仿真
              </span>
            </div>
            <div className="text-xs font-mono text-slate-500">
              {totalDroppedCount} / {config.ballGoal} 球
            </div>
          </div>

          <div className="relative w-full flex justify-center bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="w-full max-w-full h-auto block"
            />
          </div>

          {/* Bottom Curve Legend */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-3 px-2 font-mono">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 bg-teal-600/70 rounded-xs inline-block" /> 经验频数直方图
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 border-b-2 border-dashed border-teal-600 inline-block" /> B(n,p)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-indigo-700 inline-block" /> N(μ,σ²)
              </span>
            </div>
            <span>槽位 0 ... {config.layers}</span>
          </div>
        </div>

      </div>

      {/* Dynamic SVG Histogram Chart with Binomial & Normal Fitting Line Overlays */}
      <StatisticalSvgChart
        config={config}
        stats={stats}
        bins={bins}
      />

      {/* Real-time Statistical Metrics Slices Grid (切片) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        
        {/* Slice 1: Mean */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">经验均值 X̄</span>
          <div className="text-lg font-bold font-mono text-slate-900">
            {stats.empiricalMean.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            理论 μ = {stats.theoreticalMean.toFixed(3)}
          </div>
        </div>

        {/* Slice 2: Std Dev */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">经验标准差 s</span>
          <div className="text-lg font-bold font-mono text-slate-900">
            {stats.empiricalStd.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            理论 σ = {stats.theoreticalStd.toFixed(3)}
          </div>
        </div>

        {/* Slice 3: Skewness */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">偏度 Skewness</span>
          <div className={`text-lg font-bold font-mono ${
            Math.abs(stats.skewness) < 0.2 ? "text-emerald-600" : "text-amber-600"
          }`}>
            {stats.skewness.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            0 为完全对称
          </div>
        </div>

        {/* Slice 4: Kurtosis */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">峰度 Kurtosis</span>
          <div className="text-lg font-bold font-mono text-slate-900">
            {stats.kurtosis.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            正态理论超额峰度 = 0
          </div>
        </div>

        {/* Slice 5: Chi-Square */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-xs text-slate-500 font-medium">χ² 拟合优度 p-val</span>
          <div className="text-lg font-bold font-mono text-indigo-700">
            {stats.chiSquarePValue.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            &gt; 0.05 接受分布假设
          </div>
        </div>

        {/* Slice 6: Central Limit Theorem Validity Status */}
        <div className={`border rounded-xl p-4 shadow-2xs space-y-1 ${
          stats.cltValid 
            ? "bg-emerald-50/70 border-emerald-200/80" 
            : "bg-amber-50/70 border-amber-200/80"
        }`}>
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
            {stats.cltValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            )}
            CLT 收敛条件
          </span>
          <div className={`text-sm font-bold ${
            stats.cltValid ? "text-emerald-900" : "text-amber-900"
          }`}>
            {stats.cltValid ? "良好满足" : "极端偏态风险"}
          </div>
          <div className="text-[11px] font-mono text-slate-600">
            np={ (config.layers * config.probability).toFixed(1) }
          </div>
        </div>

      </div>

      {/* Real-time FPS & Physics Engine Telemetry Monitor */}
      <PerformanceMonitor
        perfHistory={perfHistory}
        currentPerf={currentPerf}
        layerCount={config.layers}
        pegCount={pegs.length}
        totalCollected={totalDroppedCount}
      />

    </div>
  );
};
