import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Search, 
  Trophy, 
  Sparkles, 
  Dices, 
  HelpCircle, 
  CheckCircle2, 
  RotateCcw, 
  History, 
  TrendingUp, 
  Dna, 
  Atom, 
  Award, 
  ArrowRight, 
  ShieldCheck, 
  BarChart3,
  FlaskConical,
  Eye,
  EyeOff,
  Zap
} from "lucide-react";
import { GaltonConfig, TabType } from "../types";

interface GamifiedPedagogyProps {
  config: GaltonConfig;
  setConfig: React.Dispatch<React.SetStateAction<GaltonConfig>>;
  setActiveTab: (tab: TabType) => void;
}

// Detective Secret Target
interface DetectiveCase {
  id: number;
  title: string;
  type: "probability" | "restitution" | "layers";
  secretP: number;
  secretRestitution: number;
  secretLayers: number;
  description: string;
  difficulty: "初级" | "中级" | "高级";
}

// Preset Historical Experiments
interface HistoricalPreset {
  id: string;
  title: string;
  year: string;
  author: string;
  icon: React.ReactNode;
  category: string;
  badge: string;
  layers: number;
  probability: number;
  ballGoal: number;
  restitution: number;
  mode: "elastic" | "inelastic" | "asymmetric" | "jitter";
  description: string;
  historicalContext: string;
  mathematicalSignificance: string;
  mappedLabel?: string;
}

export const GamifiedPedagogy: React.FC<GamifiedPedagogyProps> = ({
  config,
  setConfig,
  setActiveTab
}) => {
  // Main Sub-Tab State
  const [subTab, setSubTab] = useState<"detective" | "presets">("detective");

  // --- DETECTIVE MODE STATE ---
  const [caseIndex, setCaseIndex] = useState<number>(1);
  const [targetType, setTargetType] = useState<"probability" | "restitution">("probability");
  
  // Secret Parameters generated per case
  const [secretP, setSecretP] = useState<number>(0.64);
  const [secretRestitution, setSecretRestitution] = useState<number>(0.70);
  const [detectiveLayers, setDetectiveLayers] = useState<number>(12);

  // Simulation Data
  const [droppedBalls, setDroppedBalls] = useState<number>(0);
  const [binsData, setBinsData] = useState<number[]>(new Array(13).fill(0));
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [showSecret, setShowSecret] = useState<boolean>(false);

  // User Guesses
  const [guessedP, setGuessedP] = useState<number>(0.50);
  const [guessedRestitution, setGuessedRestitution] = useState<number>(0.75);
  const [guessSubmitted, setGuessSubmitted] = useState<boolean>(false);
  const [score, setScore] = useState<number | null>(null);

  // Score History
  const [totalScore, setTotalScore] = useState<number>(0);
  const [solvedCases, setSolvedCases] = useState<number>(0);

  // Generate New Case
  const generateNewCase = useCallback(() => {
    // Random P between 0.22 and 0.78
    const randomP = parseFloat((Math.random() * 0.56 + 0.22).toFixed(2));
    const randomE = parseFloat((Math.random() * 0.50 + 0.35).toFixed(2));
    const randomLayers = Math.floor(Math.random() * 5) + 10; // 10 to 14

    setSecretP(randomP);
    setSecretRestitution(randomE);
    setDetectiveLayers(randomLayers);
    setBinsData(new Array(randomLayers + 1).fill(0));
    setDroppedBalls(0);
    setShowSecret(false);
    setGuessSubmitted(false);
    setScore(null);
    setGuessedP(0.50);
    setGuessedRestitution(0.70);
    setCaseIndex((prev) => prev + 1);
  }, []);

  // Drop Balls Monte Carlo simulation in detective mode
  const runDetectiveDrop = (batchSize: number) => {
    setIsSimulating(true);
    
    setTimeout(() => {
      const newBins = [...binsData];
      for (let i = 0; i < batchSize; i++) {
        let currentPos = 0;
        for (let l = 0; l < detectiveLayers; l++) {
          if (targetType === "probability") {
            if (Math.random() < secretP) {
              currentPos += 1;
            }
          } else {
            // Restitution factor simulation: jitter deflection shifts mean & variance
            const pEff = 0.5 + (0.75 - secretRestitution) * 0.3;
            if (Math.random() < Math.max(0.1, Math.min(0.9, pEff))) {
              currentPos += 1;
            }
          }
        }
        newBins[currentPos] += 1;
      }

      setBinsData(newBins);
      setDroppedBalls((prev) => prev + batchSize);
      setIsSimulating(false);
    }, 150);
  };

  // Calculate Sample Statistics
  const totalN = droppedBalls;
  let sampleSum = 0;
  binsData.forEach((count, binIdx) => {
    sampleSum += count * binIdx;
  });
  const empiricalMean = totalN > 0 ? sampleSum / totalN : 0;
  const mleEstimatedP = detectiveLayers > 0 ? empiricalMean / detectiveLayers : 0.5;

  // 95% Confidence Interval for p
  const ciMargin = totalN > 0 
    ? 1.96 * Math.sqrt((mleEstimatedP * (1 - mleEstimatedP)) / (detectiveLayers * totalN)) 
    : 0;
  const ciLow = Math.max(0, mleEstimatedP - ciMargin);
  const ciHigh = Math.min(1, mleEstimatedP + ciMargin);

  // Submit Guess Evaluation
  const handleSubmitGuess = () => {
    if (totalN < 100) return;

    let targetVal = targetType === "probability" ? secretP : secretRestitution;
    let guessVal = targetType === "probability" ? guessedP : guessedRestitution;

    const errorMargin = Math.abs(guessVal - targetVal);
    let earnedScore = 100;

    if (errorMargin <= 0.02) {
      earnedScore = 100;
    } else if (errorMargin <= 0.05) {
      earnedScore = 90;
    } else if (errorMargin <= 0.10) {
      earnedScore = 75;
    } else if (errorMargin <= 0.18) {
      earnedScore = 50;
    } else {
      earnedScore = 20;
    }

    setScore(earnedScore);
    setTotalScore((prev) => prev + earnedScore);
    setSolvedCases((prev) => prev + 1);
    setGuessSubmitted(true);
    setShowSecret(true);
  };

  // --- HISTORICAL PRESETS DATA ---
  const historicalPresets: HistoricalPreset[] = [
    {
      id: "galton_1889",
      title: "1889 年弗朗西斯·高尔顿原版高尔顿板",
      year: "1889",
      author: "Francis Galton (Royal Institution)",
      icon: <History className="w-5 h-5 text-amber-600" />,
      category: "统计学奠基",
      badge: "Royal Institution Original",
      layers: 10,
      probability: 0.50,
      ballGoal: 200,
      restitution: 0.80,
      mode: "elastic",
      description: "小样本 (N=200) 下的原始二项碰撞实验。展示有限小球样本在钉阵落入槽位时的分布波动与对理想正态曲线的逼近。",
      historicalContext: "1889 年，高尔顿在英国皇家学会展示了他制作的玻璃面高尔顿钉板（Quincunx）。他通过落下的弹丸证明了‘大自然在看似随机的混乱碰撞中，严格遵循着完美的几何正态法则’。",
      mathematicalSignificance: "证明了二项分布 B(10, 0.5) 在中等样本量下即已显现出钟形对称轮廓，是中心极限定理 (CLT) 最早的物理机械验证。"
    },
    {
      id: "quetelet_height",
      title: "奎特莱 (Quetelet) 人体身高与基因多因子分配模型",
      year: "1870",
      author: "Adolphe Quetelet (Human Traits)",
      icon: <Dna className="w-5 h-5 text-indigo-600" />,
      category: "生物测量学",
      badge: "Polygenic Trait Model",
      layers: 16,
      probability: 0.50,
      ballGoal: 2000,
      restitution: 0.70,
      mode: "elastic",
      description: "将多基因位点（Polygenic Alleles）微小效应的加性累加（Additive Genetic Effects）抽象为高尔顿板碰撞，模拟人类成年男性的身高分布。",
      historicalContext: "比利时天文学家与统计学家阿道夫·奎特莱首次提出‘平均人’（l'homme moyen）概念，发现人类身高、胸围等生理特征均服从对称高斯正态分布。",
      mathematicalSignificance: "每个基因位点 X_i 代表增加 2.5cm 身高的等位基因（以概率 p=0.5 遗传）。n=16 层累加生成基准 170cm、标准差 σ ≈ 7.5cm 的光滑连续身高分布。",
      mappedLabel: "身高区间: 140cm ~ 200cm (均值 170cm)"
    },
    {
      id: "einstein_brownian",
      title: "爱因斯坦布朗运动与分流空间扩散模型",
      year: "1905",
      author: "Albert Einstein (Diffusion Law)",
      icon: <Atom className="w-5 h-5 text-teal-600" />,
      category: "统计物理学",
      badge: "Brownian Walk Diffusion",
      layers: 24,
      probability: 0.50,
      ballGoal: 5000,
      restitution: 0.60,
      mode: "jitter",
      description: "模拟流体分子热运动随机碰撞导致的微粒扩散（Random Walk）。小球在 24 层钉阵中的横向位移与时间平方根 √t 成正比。",
      historicalContext: "1905 年爱因斯坦发表奇迹年论文，提出布朗运动的统计力学理论，用均方位移 ⟨x²⟩ = 2Dt 证明了分子的真实存在。",
      mathematicalSignificance: "随机游走步骤 N 增大时，空间概率密度函数 P(x,t) 严格满足热传导/扩散偏微分方程 ∂P/∂t = D (∂²P/∂x²)，其解即为高斯分布。"
    }
  ];

  // Apply Preset to Physics Sandbox
  const handleApplyPreset = (preset: HistoricalPreset) => {
    setConfig({
      layers: preset.layers,
      probability: preset.probability,
      ballGoal: preset.ballGoal,
      gravity: 1.0,
      restitution: preset.restitution,
      mode: preset.mode,
      pegJitter: preset.mode === "jitter" ? 0.3 : 0.0,
      asymmetricFactor: 0.3,
      ballSpeed: 4
    });
    setActiveTab("sandbox");
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner - High Contrast Light Theme */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                探究式教学与互动关卡切片 (Gamified Pedagogy & History)
                <span className="text-xs font-mono bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full font-bold">
                  Level 2.5
                </span>
              </h2>
              <p className="text-slate-600 text-sm">
                通过“盲盒猜参”反向最大似然估计 (MLE) 推断物理参数，并体验 1889 年至今经典统计学实验。
              </p>
            </div>
          </div>

          {/* Sub-tab Navigation Buttons */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shrink-0">
            <button
              onClick={() => setSubTab("detective")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                subTab === "detective"
                  ? "bg-white text-teal-800 shadow-2xs border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Search className="w-4 h-4 text-teal-600" />
              <span>“统计侦探”盲盒猜参</span>
            </button>
            <button
              onClick={() => setSubTab("presets")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                subTab === "presets"
                  ? "bg-white text-indigo-800 shadow-2xs border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <History className="w-4 h-4 text-indigo-600" />
              <span>经典历史实验一键预设</span>
            </button>
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: STATISTICAL DETECTIVE BLIND BOX MODE */}
      {subTab === "detective" && (
        <div className="space-y-6">
          
          {/* Top Stats & Scoreboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">累计破案积分</div>
                <div className="text-xl font-bold text-slate-900 font-mono">{totalScore} PTS</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">推断成功关卡</div>
                <div className="text-xl font-bold text-slate-900 font-mono">{solvedCases} 关</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-2xs">
              <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">当前投放样本 N</div>
                <div className="text-xl font-bold text-teal-700 font-mono">{droppedBalls} 粒</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-2xs">
              <div>
                <div className="text-xs text-slate-500">估计目标参数</div>
                <div className="text-sm font-bold text-slate-900">
                  {targetType === "probability" ? "隐藏右偏概率 p" : "隐藏恢复系数 e"}
                </div>
              </div>
              <button
                onClick={generateNewCase}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>换一案</span>
              </button>
            </div>
          </div>

          {/* Detective Lab Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left: Blind Box Board & Controls */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-5">
              
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
                  <h3 className="text-base font-bold text-slate-900">
                    案件 #{caseIndex}: 盲盒高尔顿板 ({detectiveLayers} 层)
                  </h3>
                </div>
                
                {/* Target Type Switcher */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-mono">
                  <button
                    onClick={() => { setTargetType("probability"); generateNewCase(); }}
                    className={`px-2.5 py-1 rounded transition ${
                      targetType === "probability" ? "bg-white font-bold text-teal-800 shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    猜概率 p
                  </button>
                  <button
                    onClick={() => { setTargetType("restitution"); generateNewCase(); }}
                    className={`px-2.5 py-1 rounded transition ${
                      targetType === "restitution" ? "bg-white font-bold text-indigo-800 shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    猜弹性 e
                  </button>
                </div>
              </div>

              {/* Mystery Canvas / Histogram Viewport */}
              <div className="relative bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4 overflow-hidden">
                
                {/* Blind Mask Banner */}
                <div className="flex items-center justify-between bg-white/80 backdrop-blur-xs border border-slate-200 p-3 rounded-xl text-xs font-mono">
                  <span className="flex items-center gap-2 text-slate-700 font-bold">
                    {showSecret ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-amber-600" />}
                    {showSecret ? "真相解开！隐藏真实参数:" : "内部参数已锁定，请通过收集样本直方图推断"}
                  </span>
                  {showSecret && (
                    <span className="text-emerald-700 font-bold text-sm bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                      {targetType === "probability" ? `p = ${secretP.toFixed(2)}` : `e = ${secretRestitution.toFixed(2)}`}
                    </span>
                  )}
                </div>

                {/* Empirical Histogram Visualization */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-500 font-mono px-1">
                    <span>收集槽位分布 (Bins 0 ... {detectiveLayers})</span>
                    <span>样本总量 N = {droppedBalls}</span>
                  </div>

                  <div className="h-44 bg-white border border-slate-200 rounded-xl p-3 flex items-end justify-between gap-1 shadow-2xs">
                    {binsData.map((count, idx) => {
                      const maxCount = Math.max(1, ...binsData);
                      const heightPercent = (count / maxCount) * 100;
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full max-w-[24px] rounded-t transition-all duration-300 ${
                              showSecret
                                ? "bg-emerald-500 group-hover:bg-emerald-600"
                                : "bg-teal-600 group-hover:bg-teal-700"
                            }`}
                          />
                          <span className="text-[10px] font-mono text-slate-500">{idx}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Drop Action Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => runDetectiveDrop(100)}
                      disabled={isSimulating}
                      className="py-2 px-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>投放 100 粒</span>
                    </button>

                    <button
                      onClick={() => runDetectiveDrop(500)}
                      disabled={isSimulating}
                      className="py-2 px-3.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>投放 500 粒</span>
                    </button>

                    <button
                      onClick={() => runDetectiveDrop(1000)}
                      disabled={isSimulating}
                      className="py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>投放 1000 粒</span>
                    </button>
                  </div>

                  <span className="text-xs text-slate-500 font-mono">
                    建议累积 N ≥ 500 以降低抽样方差
                  </span>
                </div>

              </div>

            </div>

            {/* Right: MLE Estimator & Guess Submission Console */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-5">
              
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  最大似然估计 (MLE) 推断控制台
                </h3>
                <p className="text-xs text-slate-500">
                  根据样本均值 X̄ = (Σ k_i) / N 倒推总体二项参数 p̂_MLE。
                </p>
              </div>

              {/* Sample Live Stats Card */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-600">样本均值 X̄:</span>
                  <span className="font-bold text-slate-900">{empiricalMean.toFixed(3)} 槽</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">MLE 点估计 p̂ = X̄ / n:</span>
                  <span className="font-bold text-teal-700">{mleEstimatedP.toFixed(3)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-[11px]">
                  <span className="text-slate-500">95% 置信区间 C.I.:</span>
                  <span className="font-bold text-indigo-700">
                    [{ciLow.toFixed(3)}, {ciHigh.toFixed(3)}]
                  </span>
                </div>
              </div>

              {/* Guess Input Controls */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-800">
                      你的估算参数值 ({targetType === "probability" ? "p" : "e"}):
                    </span>
                    <span className="text-base font-bold text-teal-700 font-mono">
                      {targetType === "probability" ? guessedP.toFixed(2) : guessedRestitution.toFixed(2)}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0.10}
                    max={0.90}
                    step={0.01}
                    value={targetType === "probability" ? guessedP : guessedRestitution}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (targetType === "probability") setGuessedP(val);
                      else setGuessedRestitution(val);
                    }}
                    disabled={guessSubmitted}
                    className="w-full accent-teal-600 bg-slate-200 h-2 rounded cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>0.10 (左偏/低弹性)</span>
                    <span>0.50 (对称)</span>
                    <span>0.90 (右偏/高弹性)</span>
                  </div>
                </div>

                {!guessSubmitted ? (
                  <button
                    onClick={handleSubmitGuess}
                    disabled={droppedBalls < 50}
                    className={`w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition shadow-2xs flex items-center justify-center gap-2 ${
                      droppedBalls < 50 ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{droppedBalls < 50 ? "请先投放至少 50 粒小球" : "提交估算结果并揭晓真相"}</span>
                  </button>
                ) : (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                        <Award className="w-5 h-5 text-emerald-600" />
                        得分: {score} / 100 PTS
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-300">
                        误差 Δ = {Math.abs((targetType === "probability" ? guessedP : guessedRestitution) - (targetType === "probability" ? secretP : secretRestitution)).toFixed(3)}
                      </span>
                    </div>

                    <p className="text-xs text-emerald-800 leading-relaxed">
                      {targetType === "probability"
                        ? `内部真实右偏概率 p = ${secretP.toFixed(2)}。你的 MLE 估算值是 ${guessedP.toFixed(2)}，落在 95% 置信区间内！`
                        : `内部真实恢复系数 e = ${secretRestitution.toFixed(2)}。成功还原小球碰撞能量耗散！`}
                    </p>

                    <button
                      onClick={generateNewCase}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <span>开启下一案 ➔</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Math Explanation Footer */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
                <span className="font-bold text-slate-800">💡 为什么叫“最大似然”？</span>
                <p>
                  MLE 方法寻找使得当前观测到的直方图出现概率（似然函数 L(θ)）最大化的未知参数 θ。当样本量 N 趋近无穷大时，似然估计量 θ̂ 具有一致性与渐近正态性。
                </p>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* SUB-TAB 2: HISTORICAL PRESETS SHOWCASE */}
      {subTab === "presets" && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {historicalPresets.map((preset) => (
              <div
                key={preset.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4 flex flex-col justify-between hover:border-indigo-300 transition"
              >
                <div className="space-y-3">
                  
                  {/* Badge & Category Header */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                      {preset.category}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      {preset.year} 年
                    </span>
                  </div>

                  <div className="flex items-start gap-3 pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                      {preset.icon}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {preset.title}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {preset.author}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {preset.description}
                  </p>

                  {/* Context Cards */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs text-slate-700">
                    <div>
                      <strong className="text-slate-900">📜 历史背景：</strong> {preset.historicalContext}
                    </div>
                    <div className="pt-1.5 border-t border-slate-200 text-indigo-900">
                      <strong>📐 统计学意义：</strong> {preset.mathematicalSignificance}
                    </div>
                  </div>

                  {preset.mappedLabel && (
                    <div className="text-[11px] font-mono font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                      {preset.mappedLabel}
                    </div>
                  )}

                </div>

                {/* Preset Parameter Summary & Apply Button */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-600">
                    <span>钉层 n={preset.layers}</span>
                    <span>概率 p={preset.probability}</span>
                    <span>目标 N={preset.ballGoal}</span>
                  </div>

                  <button
                    onClick={() => handleApplyPreset(preset)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-bold rounded-xl text-xs transition shadow-2xs flex items-center justify-center gap-2"
                  >
                    <FlaskConical className="w-4 h-4 text-teal-400" />
                    <span>一键载入物理沙盒模拟 ➔</span>
                  </button>
                </div>

              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};
