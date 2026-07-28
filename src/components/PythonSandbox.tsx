import React, { useState } from "react";
import { 
  Terminal, 
  Play, 
  Copy, 
  Check, 
  Code2, 
  Sparkles,
  Loader2,
  Cpu,
  Download
} from "lucide-react";
import { GaltonConfig, SimulationStats } from "../types";
import { binomialPmf, normalPdf } from "../lib/galtonEngine";
import { runGaltonPythonScript, PythonExecutionResult } from "../lib/pythonRunner";

interface PythonSandboxProps {
  config: GaltonConfig;
  stats: SimulationStats;
}

export const PythonSandbox: React.FC<PythonSandboxProps> = ({ config, stats }) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [executionResult, setExecutionResult] = useState<PythonExecutionResult | null>(null);

  // Python code synced with UI parameters
  const pythonCode = `import numpy as np
import matplotlib.pyplot as plt
from scipy.stats import binom, norm

# ==========================================
# 高尔顿顶板二项分布与正态拟合 Python 验证脚本
# 实验参数自动同步:
# - 钉层数 n_layers = ${config.layers}
# - 下落概率 p_right  = ${config.probability.toFixed(2)}
# - 模拟小球数 n_balls = ${config.ballGoal}
# ==========================================

n_layers = ${config.layers}
p_right = ${config.probability.toFixed(2)}
n_balls = ${config.ballGoal}

# 1. 模拟伯努利试验累加过程 (小球在 n 层钉子中的下落)
binom_samples = np.random.binomial(n_layers, p_right, n_balls)

# 2. 统计经验分布特征
emp_mean = np.mean(binom_samples)
emp_std = np.std(binom_samples, ddof=1)
theo_mean = n_layers * p_right
theo_std = np.sqrt(n_layers * p_right * (1 - p_right))

print(f"=== 高尔顿板物理与统计模拟结果 (N={n_balls}) ===")
print(f"经验均值 X̄: {emp_mean:.4f}  |  理论均值 μ: {theo_mean:.4f}")
print(f"经验标准差 s: {emp_std:.4f}  |  理论标准差 σ: {theo_std:.4f}")

# 3. 绘制频数直方图与理论二项/正态拟合曲线
bins = np.arange(n_layers + 2) - 0.5
plt.figure(figsize=(10, 5), dpi=120)

# 经验频数柱状图
plt.hist(binom_samples, bins=bins, density=True, color='#0d9488', alpha=0.65, rwidth=0.8, label='Galton Board Simulation')

# 理论二项分布点图
k_values = np.arange(n_layers + 1)
binom_pmf = binom.pmf(k_values, n_layers, p_right)
plt.plot(k_values, binom_pmf, 'o--', color='#0f766e', linewidth=2, label=f'Binomial B({n_layers}, {p_right:.2f})')

# 连续正态拟合曲线
x_grid = np.linspace(0, n_layers, 300)
norm_pdf = norm.pdf(x_grid, loc=theo_mean, scale=theo_std)
plt.plot(x_grid, norm_pdf, '-', color='#4338ca', linewidth=2, label=f'Normal N({theo_mean:.2f}, {theo_std**2:.2f})')

plt.title(f"Galton Board Simulation (n={n_layers}, p={p_right:.2f}, N={n_balls})", fontsize=12, fontweight='bold')
plt.xlabel("Collector Bin Index (k)")
plt.ylabel("Probability Density")
plt.legend(loc='upper right')
plt.grid(axis='y', linestyle=':', alpha=0.5)
plt.tight_layout()
plt.show()
`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRunPython = async () => {
    setIsExecuting(true);
    setStatusMessage("正在启动 Python 引擎...");

    try {
      const res = await runGaltonPythonScript(
        config.layers,
        config.probability,
        config.ballGoal,
        (msg) => setStatusMessage(msg)
      );
      setExecutionResult(res);
    } catch (err) {
      console.error("Run Python error:", err);
    } finally {
      setIsExecuting(false);
      setStatusMessage("");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Banner Slices */}
      <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#1E1E1E] text-teal-400 flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#2D3436] tracking-tight flex items-center gap-2">
                Python 验证模块 (In-Project Python Runtime)
                <span className="text-[10px] font-mono bg-teal-50 border border-teal-200 text-teal-700 px-2 py-0.5 rounded">
                  Pyodide / WebAssembly Real Python
                </span>
              </h2>
              <p className="text-slate-600 text-xs mt-1 leading-relaxed">
                在浏览器/项目内部直接运行真实 Python 代码，加载 <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-teal-700">numpy</code>、
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-teal-700">scipy.stats</code> 及 
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-teal-700">matplotlib</code> 实时输出数据特征与科学拟合图。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono rounded transition border border-slate-200"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "已复制" : "复制代码"}</span>
            </button>

            <button
              onClick={handleRunPython}
              disabled={isExecuting}
              className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-mono font-bold rounded shadow-2xs transition disabled:opacity-50"
            >
              {isExecuting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isExecuting ? "运行中..." : "运行 Python 代码"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Editor & Output Grid (Sleek Theme Slices) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Code Editor */}
        <div className="lg:col-span-7 bg-[#1E1E1E] rounded-lg border border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <Code2 className="w-4 h-4 text-teal-400" />
              <span>galton_simulation.py</span>
              <span className="text-slate-500">• (In-Browser Execution)</span>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
              <span>n={config.layers}</span>
              <span>p={config.probability.toFixed(2)}</span>
              <span>N={config.ballGoal}</span>
            </div>
          </div>

          <pre className="p-4 text-xs font-mono text-teal-300/90 overflow-x-auto leading-relaxed scrollbar-thin max-h-[460px]">
            <code>{pythonCode}</code>
          </pre>
        </div>

        {/* Right 5 Cols: Terminal Stdout & Matplotlib Figure */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Terminal Console Slice */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-teal-400" />
                Python Console (stdout)
              </span>
              <div className="flex items-center gap-2">
                {executionResult && (
                  <span className="text-[10px] text-teal-400 font-mono">
                    {executionResult.executionTimeMs}ms ({executionResult.engine})
                  </span>
                )}
                <span className={`w-2 h-2 rounded-full ${isExecuting ? "bg-amber-400 animate-pulse" : "bg-emerald-500"}`} />
              </div>
            </div>

            {isExecuting ? (
              <div className="py-8 flex flex-col items-center justify-center text-teal-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs font-mono">{statusMessage || "正在计算中..."}</span>
              </div>
            ) : (
              <pre className="text-slate-300 whitespace-pre-wrap font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[160px]">
                {executionResult?.stdout || `=== 点击“运行 Python 代码”执行计算 ===
提示：脚本将根据当前选择的参数 (n=${config.layers}, p=${config.probability.toFixed(2)}, N=${config.ballGoal}) 在项目内实时执行伯努利试验，并渲染 Matplotlib 科学图表。`}
              </pre>
            )}
          </div>

          {/* Matplotlib Interactive Chart Rendering Output */}
          <div className="bg-white border border-[#E0E0E0] rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Matplotlib 实时科学图表输出
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {executionResult?.plotBase64 ? "Pyodide PNG" : "Dynamic Render"}
              </span>
            </div>

            {executionResult?.plotBase64 ? (
              <div className="bg-slate-50 border border-slate-200 rounded p-2 flex justify-center">
                <img
                  src={executionResult.plotBase64}
                  alt="Matplotlib Generated Galton Simulation Plot"
                  className="max-w-full h-auto rounded shadow-2xs"
                />
              </div>
            ) : (
              <div className="bg-[#F9FAFB] border border-slate-200 rounded-md p-4 space-y-3">
                <div className="flex justify-between items-center text-xs text-slate-600 font-mono">
                  <span>二项与正态密度 (Density)</span>
                  <span className="text-teal-700 font-bold">B({config.layers}, {config.probability.toFixed(2)})</span>
                </div>

                {/* SVG Matplotlib Chart Replica */}
                <div className="h-44 flex items-end justify-between gap-1 border-b border-slate-300 pb-1 relative pt-4">
                  {Array.from({ length: config.layers + 1 }).map((_, k) => {
                    const prob = binomialPmf(config.layers, k, config.probability);
                    const maxP = binomialPmf(config.layers, Math.round(config.layers * config.probability), config.probability) || 1;
                    const heightPct = (prob / maxP) * 85;

                    return (
                      <div key={k} className="flex-1 flex flex-col items-center gap-1 group relative">
                        <div
                          style={{ height: `${Math.max(4, heightPct)}%` }}
                          className="w-full bg-teal-600/75 hover:bg-teal-600 rounded-t-xs transition"
                          title={`k=${k}: P=${(prob * 100).toFixed(2)}%`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>k = 0</span>
                  <span>μ = {(config.layers * config.probability).toFixed(2)}</span>
                  <span>k = {config.layers}</span>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
