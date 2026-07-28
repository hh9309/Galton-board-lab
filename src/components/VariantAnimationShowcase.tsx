import React, { useEffect, useRef, useState, useCallback } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  GitBranch, 
  Activity, 
  Sparkles, 
  Zap, 
  Info,
  Sliders,
  ArrowRight
} from "lucide-react";
import { GaltonConfig } from "../types";
import { binomialPmf, normalPdf } from "../lib/galtonEngine";

interface VariantAnimationShowcaseProps {
  config: GaltonConfig;
  setConfig: React.Dispatch<React.SetStateAction<GaltonConfig>>;
}

interface MiniBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  settled: boolean;
  trail: { x: number; y: number }[];
  color: string;
}

interface MiniPeg {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  pRight: number;
  impactPulse: number; // For collision animation
}

export const VariantAnimationShowcase: React.FC<VariantAnimationShowcaseProps> = ({
  config,
  setConfig
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  const [activeVariant, setActiveVariant] = useState<"asymmetric" | "jitter" | "elastic">("asymmetric");
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [dropSpeed, setDropSpeed] = useState<number>(3);

  // Simulation parameters for showcase
  const [asymmetricFactor, setAsymmetricFactor] = useState<number>(0.6);
  const [restitution, setRestitution] = useState<number>(0.35);
  const [jitter, setJitter] = useState<number>(0.6);

  // Live collected bins
  const layers = 10;
  const [miniBins, setMiniBins] = useState<number[]>(() => new Array(layers + 1).fill(0));
  const [totalDropped, setTotalDropped] = useState<number>(0);

  const width = 680;
  const height = 400;

  // Refs for animation loop state to avoid closure issues
  const ballsRef = useRef<MiniBall[]>([]);
  const binsRef = useRef<number[]>(new Array(layers + 1).fill(0));
  const pegsRef = useRef<MiniPeg[]>([]);
  const totalDroppedRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);

  // Sync mode changes to parent config
  const handleSelectVariant = (variant: "asymmetric" | "jitter" | "elastic") => {
    setActiveVariant(variant);
    if (variant === "asymmetric") {
      setConfig(prev => ({ ...prev, mode: "asymmetric", asymmetricFactor: 0.6 }));
    } else if (variant === "jitter") {
      setConfig(prev => ({ ...prev, mode: "jitter", restitution: 0.35, pegJitter: 0.6 }));
    } else {
      setConfig(prev => ({ ...prev, mode: "elastic", restitution: 0.8, pegJitter: 0 }));
    }
  };

  // Generate Mini Pegs
  const initPegs = useCallback(() => {
    const newPegs: MiniPeg[] = [];
    const topY = 60;
    const bottomY = height - 120;
    const layerHeight = (bottomY - topY) / layers;
    const horizontalSpacing = 32;

    for (let layer = 0; layer < layers; layer++) {
      const numPegs = layer + 1;
      const y = topY + layer * layerHeight;
      const startX = (width / 2) - ((numPegs - 1) * horizontalSpacing / 2);

      for (let col = 0; col < numPegs; col++) {
        let x = startX + col * horizontalSpacing;
        let baseX = x;
        let baseY = y;

        // Apply Jitter offset if jitter active
        if (activeVariant === "jitter" && jitter > 0) {
          x += (Math.random() - 0.5) * horizontalSpacing * (jitter * 0.45);
        }

        // Calculate Spatial Probability Gradient
        let pRight = 0.5;
        if (activeVariant === "asymmetric") {
          const offsetFromCenter = (col - (numPegs - 1) / 2);
          pRight = Math.max(0.1, Math.min(0.9, 0.5 + (offsetFromCenter * 0.12 + layer * 0.04) * asymmetricFactor));
        }

        newPegs.push({
          x,
          y,
          baseX,
          baseY,
          pRight,
          impactPulse: 0
        });
      }
    }
    pegsRef.current = newPegs;
  }, [activeVariant, asymmetricFactor, jitter]);

  // Reset mini simulation
  const handleReset = useCallback(() => {
    ballsRef.current = [];
    binsRef.current = new Array(layers + 1).fill(0);
    totalDroppedRef.current = 0;
    setMiniBins(new Array(layers + 1).fill(0));
    setTotalDropped(0);
    initPegs();
  }, [initPegs]);

  useEffect(() => {
    handleReset();
  }, [activeVariant, asymmetricFactor, restitution, jitter, handleReset]);

  // Main Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const topY = 60;
    const bottomY = height - 120;
    const binHeight = 90;
    const horizontalSpacing = 32;
    const startX = (width / 2) - (layers * horizontalSpacing / 2);

    const render = (time: number) => {
      // 1. Spawn balls
      if (isRunning) {
        const interval = Math.max(15, 120 / dropSpeed);
        if (time - lastSpawnRef.current > interval) {
          lastSpawnRef.current = time;
          
          ballsRef.current.push({
            x: width / 2 + (Math.random() - 0.5) * 8,
            y: 15,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 1.2 + Math.random() * 0.5,
            radius: 4,
            settled: false,
            trail: [],
            color: activeVariant === "asymmetric" 
              ? "#f59e0b" // Amber
              : activeVariant === "jitter"
              ? "#6366f1" // Indigo
              : "#0d9488"  // Teal
          });
          totalDroppedRef.current += 1;
        }
      }

      // 2. Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Background
      ctx.fillStyle = "#f8fafc"; // Light off-white background
      ctx.fillRect(0, 0, width, height);

      // Draw Funnel Top
      ctx.beginPath();
      ctx.moveTo(width / 2 - 30, 5);
      ctx.lineTo(width / 2 - 10, 35);
      ctx.lineTo(width / 2 - 10, 48);
      ctx.moveTo(width / 2 + 30, 5);
      ctx.lineTo(width / 2 + 10, 35);
      ctx.lineTo(width / 2 + 10, 48);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.stroke();

      // 3. Draw Pegs with Variant Visual Annotations
      const pegs = pegsRef.current;
      pegs.forEach((peg) => {
        // Fade impact pulse animation
        if (peg.impactPulse > 0) peg.impactPulse -= 0.05;

        // Draw impact ring if colliding
        if (peg.impactPulse > 0) {
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, 4 + peg.impactPulse * 12, 0, Math.PI * 2);
          ctx.strokeStyle = activeVariant === "jitter" ? "rgba(99, 102, 241, " + peg.impactPulse + ")" : "rgba(245, 158, 11, " + peg.impactPulse + ")";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Peg Base Circle
        ctx.beginPath();
        ctx.arc(peg.x, peg.y, 3.5, 0, Math.PI * 2);
        
        if (activeVariant === "asymmetric") {
          // Color peg according to pRight gradient (Yellow -> Orange)
          const g = Math.floor(180 - peg.pRight * 120);
          ctx.fillStyle = `rgb(245, ${g}, 11)`;
        } else if (activeVariant === "jitter") {
          ctx.fillStyle = "#6366f1"; // Indigo
        } else {
          ctx.fillStyle = "#0d9488"; // Teal
        }
        ctx.fill();

        // Extra Variant Annotation: Draw Gradient Force Arrow for Asymmetric mode
        if (activeVariant === "asymmetric" && peg.pRight > 0.55) {
          ctx.beginPath();
          ctx.moveTo(peg.x + 4, peg.y);
          ctx.lineTo(peg.x + 10, peg.y);
          ctx.lineTo(peg.x + 8, peg.y - 2);
          ctx.strokeStyle = "rgba(217, 119, 6, 0.8)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });

      // 4. Update & Draw Balls
      const currentRestitution = activeVariant === "jitter" ? restitution : 0.75;
      const gravity = 0.22;
      const updatedBalls: MiniBall[] = [];

      for (let i = 0; i < ballsRef.current.length; i++) {
        const ball = ballsRef.current[i];

        if (!ball.settled) {
          ball.vy += gravity;
          ball.x += ball.vx;
          ball.y += ball.vy;

          // Record trajectory trail
          if (ball.trail.length > 6) ball.trail.shift();
          ball.trail.push({ x: ball.x, y: ball.y });

          // Collision with pegs
          for (let p = 0; p < pegs.length; p++) {
            const peg = pegs[p];
            const dx = ball.x - peg.x;
            const dy = ball.y - peg.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const minDist = ball.radius + 3.5;

            if (dist < minDist) {
              peg.impactPulse = 1.0; // Trigger collision wave

              const nx = dx / dist;
              const ny = dy / dist;

              ball.x = peg.x + nx * minDist;
              ball.y = peg.y + ny * minDist;

              const dot = ball.vx * nx + ball.vy * ny;
              ball.vx = (ball.vx - 2 * dot * nx) * currentRestitution;
              ball.vy = (ball.vy - 2 * dot * ny) * currentRestitution;

              // Apply stochastic direction bias
              const pR = activeVariant === "asymmetric" ? peg.pRight : 0.5;
              const deflection = (Math.random() < pR ? 1 : -1) * (activeVariant === "asymmetric" ? 0.9 : 0.65);
              ball.vx += deflection;
            }
          }

          // Check bottom arrival
          if (ball.y >= bottomY) {
            ball.settled = true;
            let binIdx = Math.floor((ball.x - startX) / horizontalSpacing);
            binIdx = Math.max(0, Math.min(layers, binIdx));

            binsRef.current[binIdx] = (binsRef.current[binIdx] || 0) + 1;
          } else {
            updatedBalls.push(ball);
          }
        }
      }

      ballsRef.current = updatedBalls;

      // Draw Trajectory Trails & Active Balls
      ballsRef.current.forEach((ball) => {
        // Trajectory Trail Line
        if (ball.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
          for (let t = 1; t < ball.trail.length; t++) {
            ctx.lineTo(ball.trail[t].x, ball.trail[t].y);
          }
          ctx.strokeStyle = ball.color + "55";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Ball Circle
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ball.color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 5. Draw Collector Bins & Frequency Bars
      const currentBins = binsRef.current;
      const totalCol = currentBins.reduce((a, b) => a + b, 0);
      const maxCount = Math.max(1, Math.max(...currentBins));

      for (let k = 0; k <= layers; k++) {
        const x = startX + k * horizontalSpacing;
        
        // Slot Divider Lines
        ctx.beginPath();
        ctx.moveTo(x - horizontalSpacing / 2, bottomY);
        ctx.lineTo(x - horizontalSpacing / 2, bottomY + binHeight);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Bar Fill
        const cnt = currentBins[k] || 0;
        const barH = (cnt / (maxCount || 1)) * (binHeight - 15);

        if (cnt > 0) {
          ctx.fillStyle = activeVariant === "asymmetric"
            ? "rgba(245, 158, 11, 0.75)"
            : activeVariant === "jitter"
            ? "rgba(99, 102, 241, 0.75)"
            : "rgba(13, 148, 136, 0.75)";
          
          ctx.fillRect(
            x - horizontalSpacing / 2 + 1,
            bottomY + binHeight - barH,
            horizontalSpacing - 2,
            barH
          );
        }

        // Slot Index Number
        ctx.fillStyle = "#64748b";
        ctx.font = "9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${k}`, x, bottomY + binHeight + 12);
      }

      // Base line
      ctx.beginPath();
      ctx.moveTo(startX - horizontalSpacing / 2, bottomY + binHeight);
      ctx.lineTo(startX + (layers + 0.5) * horizontalSpacing, bottomY + binHeight);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Theoretical Normal Curve Overlay (Dark Slate Dashed)
      if (totalCol > 0) {
        ctx.beginPath();
        const mu = layers * 0.5;
        const sigma = Math.sqrt(layers * 0.25);
        for (let i = 0; i <= 60; i++) {
          const kVal = (i / 60) * layers;
          const x = startX + kVal * horizontalSpacing;
          const pdf = normalPdf(kVal, mu, sigma);
          const expCount = totalCol * pdf;
          const y = bottomY + binHeight - (expCount / (maxCount || 1)) * (binHeight - 15);

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update React State
      setMiniBins([...currentBins]);
      setTotalDropped(totalDroppedRef.current);

      if (isRunning) {
        animationRef.current = requestAnimationFrame(render);
      }
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isRunning, activeVariant, dropSpeed, restitution]);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-6">
      
      {/* Module Title & Tab Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            高尔顿板机制变体动态物理实验室 (Interactive Variant Showcase)
            <span className="text-[10px] font-mono bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
              2D Kinematics & Statistical Distortion
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            切换不同机制变体，观察碰撞动能、空间偏角及几何微扰如何扭曲经典高斯正态分布
          </p>
        </div>

        {/* 3 Variant Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl text-xs font-bold font-mono">
          <button
            onClick={() => handleSelectVariant("asymmetric")}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeVariant === "asymmetric"
                ? "bg-amber-500 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>变体1: 空间概率梯度</span>
          </button>

          <button
            onClick={() => handleSelectVariant("jitter")}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeVariant === "jitter"
                ? "bg-indigo-600 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>变体2: 粘性与钉抖动</span>
          </button>

          <button
            onClick={() => handleSelectVariant("elastic")}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeVariant === "elastic"
                ? "bg-teal-600 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>变体3: 理想标准弹性</span>
          </button>
        </div>
      </div>

      {/* Main Showcase Layout: Controls + Live Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Controls Column */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Quick Simulation Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`py-2 px-3 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition ${
                isRunning ? "bg-amber-500 text-white" : "bg-teal-600 text-white"
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? "暂停动画" : "开始演示"}</span>
            </button>

            <button
              onClick={handleReset}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium text-xs flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>清空重新演示</span>
            </button>
          </div>

          {/* Variant-Specific Dynamic Sliders */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
            
            <div className="font-bold text-slate-800 border-b border-slate-200 pb-1 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-teal-600" />
              <span>变体机制物理参数调控:</span>
            </div>

            {activeVariant === "asymmetric" && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-600">非对称空间梯度 Intensity:</span>
                  <span className="font-bold text-amber-700">{asymmetricFactor.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.2}
                  step={0.05}
                  value={asymmetricFactor}
                  onChange={(e) => setAsymmetricFactor(parseFloat(e.target.value))}
                  className="w-full accent-amber-600 h-1.5 bg-slate-200 rounded cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 leading-normal pt-1">
                  💡 空间右偏概率 $p(x, y)$ 随深度的推移逐渐增加，赋予右侧钉子更强偏向力，使分布显著右偏 (Skewed)。
                </p>
              </div>
            )}

            {activeVariant === "jitter" && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-600">碰撞恢复系数 e (能量耗散):</span>
                    <span className="font-bold text-indigo-700">{restitution.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.8}
                    step={0.05}
                    value={restitution}
                    onChange={(e) => setRestitution(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-600">钉子位置抖动 Jitter δ:</span>
                    <span className="font-bold text-indigo-700">{jitter.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    value={jitter}
                    onChange={(e) => setJitter(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded cursor-pointer"
                  />
                </div>

                <p className="text-[11px] text-slate-500 leading-normal pt-1">
                  💡 恢复系数 $e &lt; 0.5$ 导致动能急剧损耗（每次碰撞伴随能量吸收脉冲），小球反弹幅值萎缩，向中间收拢凝聚。
                </p>
              </div>
            )}

            {activeVariant === "elastic" && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-600">下落速度 Frequency:</span>
                  <span className="font-bold text-teal-700">{dropSpeed}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={dropSpeed}
                  onChange={(e) => setDropSpeed(parseInt(e.target.value))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 rounded cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 leading-normal pt-1">
                  💡 标准完全等距阵列，弹性参数保持 $e=0.75$，二项概率 $p=0.5$，完全契合理想帕斯卡高斯分布。
                </p>
              </div>
            )}

          </div>

          {/* Active Variant Theoretical Diagnosis Card */}
          <div className="p-4 bg-slate-50 text-slate-800 rounded-xl text-xs font-mono space-y-2 border border-slate-200">
            <div className="text-teal-700 font-bold border-b border-slate-200 pb-1 flex items-center justify-between">
              <span>高尔顿板机制诊断与分布响应</span>
              <span className="text-[10px] text-slate-500">Live N={totalDropped}</span>
            </div>

            {activeVariant === "asymmetric" && (
              <div className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                <p>• 物理特征: 钉偏向概率 $p(x,y) \neq 0.5$ 且存在空间梯度。</p>
                <p>• 统计响应: 生成具有显著负偏度 (Right Skewed) 的离散分布。</p>
                <p>• 结论: 破坏经典高斯正态分布的对称假设，无法直接套用 $N(np, np(1-p))$。</p>
              </div>
            )}

            {activeVariant === "jitter" && (
              <div className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                <p>• 物理特征: 恢复系数 $e={restitution.toFixed(2)}$，能量剧烈耗散 + 晶格微扰。</p>
                <p>• 统计响应: 经验方差 $s^2$ 呈现显著收缩，峰度上升呈现尖峰形态 (Leptokurtic)。</p>
                <p>• 结论: 运动学独立同分布 (i.i.d) 假设失真。</p>
              </div>
            )}

            {activeVariant === "elastic" && (
              <div className="space-y-1 text-slate-700 text-[11px] leading-relaxed">
                <p>• 物理特征: 标准点阵 $p=0.5$，理想弹性反弹。</p>
                <p>• 统计响应: 完美的二项 PMF 逼近与连续高斯 Bell Curve 高度重合。</p>
                <p>• 结论: 德莫佛-拉普拉斯中心极限定理 (CLT) 完美成立。</p>
              </div>
            )}
          </div>

        </div>

        {/* Live Canvas Column */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between overflow-hidden relative shadow-2xs">
          
          {/* Canvas Top Bar */}
          <div className="flex items-center justify-between text-xs text-slate-600 font-mono mb-2 px-2">
            <span className="flex items-center gap-1.5 text-slate-900 font-bold">
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping" />
              {activeVariant === "asymmetric"
                ? "不对称空间概率梯度 2D 物理碰撞"
                : activeVariant === "jitter"
                ? "粘性有损碰撞与钉抖动 2D 物理"
                : "标准理想弹性 2D 物理"}
            </span>
            <span>已收集小球: <strong className="text-slate-900">{totalDropped}</strong> 粒</span>
          </div>

          {/* Canvas Viewport */}
          <div className="relative w-full flex justify-center bg-slate-50 rounded-lg border border-slate-200 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              className="w-full max-w-full h-auto block"
            />
          </div>

          {/* Canvas Legend */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono pt-2 px-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className={`w-2.5 h-2.5 rounded-xs inline-block ${
                  activeVariant === "asymmetric" ? "bg-amber-500" : activeVariant === "jitter" ? "bg-indigo-500" : "bg-teal-500"
                }`} /> 经验频数
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 border-b border-dashed border-slate-700 inline-block" /> 理论对称高斯线
              </span>
            </div>
            <span>槽位 0 ... {layers}</span>
          </div>

        </div>

      </div>

    </div>
  );
};
