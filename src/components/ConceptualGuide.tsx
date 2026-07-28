import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  ArrowRight, 
  HelpCircle, 
  Sparkles, 
  CheckCircle2, 
  RotateCcw,
  BookOpen,
  Play,
  Pause,
  GitBranch,
  Dices,
  Info,
  ChevronRight,
  TrendingUp
} from "lucide-react";

export const ConceptualGuide: React.FC = () => {
  const [interactiveStep, setInteractiveStep] = useState<number>(0);
  const [pathChoices, setPathChoices] = useState<("L" | "R")[]>([]);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [pRight, setPRight] = useState<number>(0.5);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [simulatedPathsCount, setSimulatedPathsCount] = useState<Record<string, number>>({});
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const nLayers = 4;

  // Ball Animation Physics State for the 4-layer Tree Canvas
  const ballPosRef = useRef<{ x: number; y: number; vx: number; vy: number; targetX: number; targetY: number }>({
    x: 250,
    y: 30,
    vx: 0,
    vy: 0,
    targetX: 250,
    targetY: 30
  });

  // Calculate Node Coordinates for 4-layer Tree
  // Layer 0: 1 node
  // Layer 1: 2 nodes
  // Layer 2: 3 nodes
  // Layer 3: 4 nodes
  // Layer 4 (Bins): 5 bins
  const treeWidth = 500;
  const treeHeight = 280;
  const topY = 40;
  const layerGap = 50;

  const getNodeX = useCallback((layer: number, index: number) => {
    const numNodes = layer + 1;
    const spacing = Math.min(80, (treeWidth - 80) / Math.max(1, layer + 1));
    const startX = treeWidth / 2 - ((numNodes - 1) * spacing) / 2;
    return startX + index * spacing;
  }, []);

  const getNodeY = useCallback((layer: number) => {
    return topY + layer * layerGap;
  }, []);

  // Handle single choice
  const handleChoice = (dir: "L" | "R") => {
    if (pathChoices.length < nLayers && !isAnimating) {
      const nextChoices = [...pathChoices, dir];
      setPathChoices(nextChoices);
      setInteractiveStep(nextChoices.length);
      triggerBallBounceAnimation(nextChoices);
    }
  };

  // Reset ball & choices
  const handleReset = () => {
    setPathChoices([]);
    setInteractiveStep(0);
    setIsAnimating(false);
    ballPosRef.current = {
      x: getNodeX(0, 0),
      y: getNodeY(0),
      vx: 0,
      vy: 0,
      targetX: getNodeX(0, 0),
      targetY: getNodeY(0)
    };
  };

  // Random Bernoulli Auto-Run Step
  const handleRandomStep = () => {
    if (isAnimating) return;
    const choices: ("L" | "R")[] = [];
    for (let i = 0; i < nLayers; i++) {
      choices.push(Math.random() < pRight ? "R" : "L");
    }
    setPathChoices(choices);
    setInteractiveStep(nLayers);
    
    // Increment path count record
    const pathKey = choices.join("");
    setSimulatedPathsCount(prev => ({
      ...prev,
      [pathKey]: (prev[pathKey] || 0) + 1
    }));

    triggerBallBounceAnimation(choices);
  };

  // Animate ball along chosen path
  const triggerBallBounceAnimation = (choices: ("L" | "R")[]) => {
    setIsAnimating(true);
    let currentStep = 0;
    const totalSteps = choices.length;

    const animateNextStep = () => {
      if (currentStep >= totalSteps) {
        setIsAnimating(false);
        return;
      }

      // Compute right count at this step
      const rightSoFar = choices.slice(0, currentStep + 1).filter(c => c === "R").length;
      const targetLayer = currentStep + 1;
      const targetX = getNodeX(targetLayer, rightSoFar);
      const targetY = getNodeY(targetLayer);

      const startX = ballPosRef.current.x;
      const startY = ballPosRef.current.y;
      const startTime = performance.now();
      const duration = 400; // ms per layer drop

      const stepAnimation = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);

        // Parabolic arc bounce
        const easeProgress = progress * progress * (3 - 2 * progress); // smoothstep
        const currentX = startX + (targetX - startX) * easeProgress;
        // Add vertical gravity acceleration with a slight parabolic bounce bump
        const arcBump = Math.sin(progress * Math.PI) * -12;
        const currentY = startY + (targetY - startY) * progress + arcBump;

        ballPosRef.current.x = currentX;
        ballPosRef.current.y = currentY;

        if (progress < 1) {
          requestAnimationFrame(stepAnimation);
        } else {
          ballPosRef.current.x = targetX;
          ballPosRef.current.y = targetY;
          currentStep += 1;
          setTimeout(animateNextStep, 80);
        }
      };

      requestAnimationFrame(stepAnimation);
    };

    // Start from top node
    ballPosRef.current.x = getNodeX(0, 0);
    ballPosRef.current.y = getNodeY(0);
    animateNextStep();
  };

  // Canvas Draw Effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const render = () => {
      ctx.clearRect(0, 0, treeWidth, treeHeight);

      // Light background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, treeWidth, treeHeight);

      // Grid subtle lines
      ctx.strokeStyle = "#f1f5f9";
      ctx.lineWidth = 1;
      for (let y = 0; y < treeHeight; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(treeWidth, y);
        ctx.stroke();
      }

      // Draw Tree Edges (Branches)
      for (let layer = 0; layer < nLayers; layer++) {
        const numNodes = layer + 1;
        for (let idx = 0; idx < numNodes; idx++) {
          const x = getNodeX(layer, idx);
          const y = getNodeY(layer);

          // Left child
          const leftX = getNodeX(layer + 1, idx);
          const leftY = getNodeY(layer + 1);

          // Right child
          const rightX = getNodeX(layer + 1, idx + 1);
          const rightY = getNodeY(layer + 1);

          // Check if left branch is in active choice
          const rightSoFar = pathChoices.slice(0, layer).filter(c => c === "R").length;
          const isAtCurrentNode = pathChoices.length >= layer && rightSoFar === idx;
          const isLeftChosen = isAtCurrentNode && pathChoices[layer] === "L";
          const isRightChosen = isAtCurrentNode && pathChoices[layer] === "R";

          // Draw Left Edge
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(leftX, leftY);
          ctx.strokeStyle = isLeftChosen ? "#4f46e5" : "#e2e8f0";
          ctx.lineWidth = isLeftChosen ? 3.5 : 1.5;
          ctx.stroke();

          // Draw Right Edge
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(rightX, rightY);
          ctx.strokeStyle = isRightChosen ? "#0d9488" : "#e2e8f0";
          ctx.lineWidth = isRightChosen ? 3.5 : 1.5;
          ctx.stroke();
        }
      }

      // Draw Tree Peg Nodes
      for (let layer = 0; layer <= nLayers; layer++) {
        const numNodes = layer + 1;
        for (let idx = 0; idx < numNodes; idx++) {
          const x = getNodeX(layer, idx);
          const y = getNodeY(layer);

          // Check if active on current path
          const rightSoFar = pathChoices.slice(0, layer).filter(c => c === "R").length;
          const isActiveNode = pathChoices.length >= layer && rightSoFar === idx;

          ctx.beginPath();
          ctx.arc(x, y, isActiveNode ? 7 : 5, 0, Math.PI * 2);
          ctx.fillStyle = isActiveNode ? "#0d9488" : "#94a3b8";
          ctx.fill();
          ctx.strokeStyle = isActiveNode ? "#0f766e" : "#cbd5e1";
          ctx.lineWidth = 2;
          ctx.stroke();

          // Node label - Layer 4 Bins
          if (layer === nLayers) {
            ctx.fillStyle = isActiveNode ? "#0d9488" : "#64748b";
            ctx.font = isActiveNode ? "bold 11px sans-serif" : "10px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`Bin ${idx}`, x, y + 20);
          }
        }
      }

      // Draw Animated Ball
      const ball = ballPosRef.current;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b"; // Warm Amber Glowing Ball
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Outer Glow Pulse
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [getNodeX, getNodeY, pathChoices]);

  const rightCount = pathChoices.filter((c) => c === "R").length;

  // Pascal combinations for n = 4
  const pascalRow4 = [1, 4, 6, 4, 1];

  return (
    <div className="space-y-6">
      
      {/* Light Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              高尔顿板的数理本质与中心极限定理 (Galton Board Fundamentals)
              <span className="text-xs font-mono bg-teal-100 text-teal-800 border border-teal-200 px-2.5 py-0.5 rounded-full">
                Light Bright Theme
              </span>
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              高尔顿板（Galton Board）由英国统计学家弗朗西斯·高尔顿（Francis Galton）于 1889 年发明，
              通过无数微观二项碰撞累积，生动直观地推演德莫佛-拉普拉斯中心极限定理（CLT）。
            </p>
          </div>
        </div>
      </div>

      {/* 3 Core Conceptual Slices - Bright White Theme */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Slice 1: Bernoulli Trial */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-teal-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
              概念一
            </span>
            <span className="text-xs text-slate-500 font-mono">X_i ~ Bernoulli(p)</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">1. 单次弹性碰撞 = 伯努利试验</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            小球每遇到一个钉子，因微观弹性碰撞，将以概率 <span className="font-semibold text-teal-700">p</span> 弹向右侧（记为 1），
            以概率 <span className="font-semibold text-indigo-700">1-p</span> 弹向左侧（记为 0）。
            每次碰撞互相独立，构成标准的伯努利试验。
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-700 space-y-1">
            <div className="flex justify-between">
              <span>P(右) = p</span>
              <span className="text-teal-700 font-bold">Success (1)</span>
            </div>
            <div className="flex justify-between">
              <span>P(左) = 1 - p</span>
              <span className="text-indigo-700 font-bold">Failure (0)</span>
            </div>
            <div className="text-slate-400 text-[10px] pt-1 border-t border-slate-200">
              E[X_i] = p, Var(X_i) = p(1-p)
            </div>
          </div>
        </div>

        {/* Slice 2: Binomial Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
              概念二
            </span>
            <span className="text-xs text-slate-500 font-mono">K ~ B(n, p)</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">2. n 层累积碰撞 = 二项分布</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            小球穿过 <span className="font-semibold text-indigo-700">n</span> 层钉子后，落在第 <span className="font-semibold text-indigo-700">k</span> 个收集槽的概率，
            恰好等于在 n 次伯努利试验中成功 k 次的组合概率 C(n,k) · p^k (1-p)^(n-k)。
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 space-y-1">
            <div className="text-indigo-900 font-bold">P(K = k) = C(n, k) · p^k · (1-p)^(n-k)</div>
            <div className="flex justify-between text-slate-600 text-[11px]">
              <span>期望 μ = n · p</span>
              <span>方差 σ² = np(1-p)</span>
            </div>
          </div>
        </div>

        {/* Slice 3: Central Limit Theorem */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              概念三
            </span>
            <span className="text-xs text-slate-500 font-mono">n → ∞</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">3. 极限定理 = 德莫佛-拉普拉斯收敛</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            根据中心极限定理（CLT），当钉层数 <span className="font-semibold text-emerald-700">n 很大</span>（如 n ≥ 10）时，
            离散的二项分布极快地逼近连续高斯/正态分布曲线 <span className="font-semibold text-emerald-700">N(μ, σ²)</span>。
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 space-y-1">
            <div className="text-emerald-900 font-bold">f(x) = [1 / (σ√(2π))] · e^(-(x-μ)² / 2σ²)</div>
            <div className="text-emerald-700 text-[11px]">极大样本下生成对称的高斯 Bell Curve</div>
          </div>
        </div>
      </div>

      {/* Interactive Single-Ball Path Simulator & 4-Layer Path Tree Module with Animation */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-6">
        
        {/* Module Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500 animate-bounce" />
              单小球下落路径伯努利选择模拟与高尔顿板 4 层路径树
              <span className="text-[10px] font-mono bg-teal-50 border border-teal-200 text-teal-800 px-2 py-0.5 rounded-full">
                Kinematic Animated Physics Tree
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              分步点击或随机自动触发，在 4 层高尔顿路径树中观察小球沿分叉路径的动量下落与 $C(4,k)$ 组合数归宿。
            </p>
          </div>

          {/* Probability & Quick Auto Action */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-mono">
              <span className="text-slate-600">右偏概率 p:</span>
              <span className="font-bold text-teal-700">{pRight.toFixed(2)}</span>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={pRight}
                onChange={(e) => setPRight(parseFloat(e.target.value))}
                className="w-20 accent-teal-600 h-1.5 bg-slate-200 rounded cursor-pointer"
              />
            </div>

            <button
              onClick={handleRandomStep}
              disabled={isAnimating}
              className={`py-2 px-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs ${
                isAnimating ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <Dices className="w-4 h-4" />
              <span>随机触发下落动画</span>
            </button>

            <button
              onClick={handleReset}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>
          </div>
        </div>

        {/* 2-Column Interactive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Column 1: Step-by-Step Bernoulli Choice Panel */}
          <div className="lg:col-span-5 space-y-4">
            
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-600">当前下落层数: <strong className="text-slate-900">{pathChoices.length} / {nLayers}</strong></span>
                <span className="text-slate-600">归宿槽位: <strong className="text-teal-700 font-bold">Bin {rightCount}</strong></span>
              </div>

              {/* Progress step bar */}
              <div className="flex items-center gap-2">
                {[0, 1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`flex-1 h-2.5 rounded-full transition-all ${
                      step < pathChoices.length
                        ? pathChoices[step] === "R" ? "bg-teal-500" : "bg-indigo-500"
                        : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>

              {pathChoices.length < nLayers ? (
                <div className="pt-2 space-y-2.5">
                  <p className="text-xs text-slate-800 font-bold flex items-center gap-1.5">
                    <ChevronRight className="w-4 h-4 text-teal-600" />
                    第 {pathChoices.length + 1} 层碰撞决策 (伯努利试验 X_{pathChoices.length + 1}):
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleChoice("L")}
                      disabled={isAnimating}
                      className="py-3 px-4 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-2xs"
                    >
                      <span>向左偏折 (Left, 0)</span>
                    </button>
                    <button
                      onClick={() => handleChoice("R")}
                      disabled={isAnimating}
                      className="py-3 px-4 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-2xs"
                    >
                      <span>向右偏折 (Right, 1)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs space-y-1.5 animate-in fade-in">
                  <div className="font-bold flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    小球动画已成功落入 Bin {rightCount}！
                  </div>
                  <p className="text-emerald-800">
                    路径序列: <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">{pathChoices.join(" → ")}</span>
                  </p>
                  <p className="text-[11px] text-emerald-700 pt-1 border-t border-emerald-200">
                    到达槽位 k={rightCount} 的组合总数: <strong>C(4, {rightCount}) = {pascalRow4[rightCount]} 条同等分布路径</strong>
                  </p>
                </div>
              )}
            </div>

            {/* Path Combinatorics Breakdown Table for n = 4 */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
              <div className="text-xs font-bold text-slate-800 flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-teal-600" />
                  高尔顿板 4 层路径树 16 条二项路径分布表
                </span>
                <span className="text-[10px] font-mono text-slate-500">2^4 = 16 Paths</span>
              </div>

              <div className="grid grid-cols-5 gap-2 text-center text-xs font-mono">
                {pascalRow4.map((count, k) => {
                  const isCurrentBin = pathChoices.length === 4 && rightCount === k;
                  return (
                    <div
                      key={k}
                      className={`p-2 rounded-xl border transition ${
                        isCurrentBin
                          ? "bg-teal-50 border-teal-300 ring-2 ring-teal-400 text-teal-900 font-bold"
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}
                    >
                      <div className="text-[10px] text-slate-500">Bin {k}</div>
                      <div className="text-sm font-bold text-slate-800">{count} 条</div>
                      <div className="text-[9px] text-slate-400">C(4,{k})</div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 leading-normal">
                💡 4 层高尔顿板共有 $2^4 = 16$ 条独立的二进制路径。中间槽位 (Bin 2) 拥有最多 6 条可达路径，因而累积概率最高，形成典型的对称中央隆起。
              </p>
            </div>

          </div>

          {/* Column 2: Bright Canvas Animated 4-Layer Path Tree */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs">
            
            <div className="flex items-center justify-between text-xs font-mono text-slate-600 px-1">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                高尔顿板 4 层路径树 Canvas 物理下落动画 Viewport
              </span>
              <span className="text-slate-500">Layer 0 至 Layer 4</span>
            </div>

            {/* Canvas Container */}
            <div className="relative w-full bg-slate-50 border border-slate-200 rounded-xl p-2 flex justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                width={treeWidth}
                height={treeHeight}
                className="w-full max-w-full h-auto block select-none"
              />
            </div>

            {/* Footer Legend */}
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 px-1 pt-1 border-t border-slate-100">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1 bg-teal-600 inline-block rounded-full" /> 激活选择路径
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> 物理模拟小球
              </span>
              <span>槽位 Bin 0 ... Bin 4</span>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
