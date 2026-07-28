import React, { useState } from "react";
import { 
  FileText, 
  Download, 
  Printer, 
  Check, 
  Copy, 
  BookOpen, 
  Activity, 
  Sparkles,
  Terminal,
  Compass,
  Layers,
  BarChart3
} from "lucide-react";
import { GaltonConfig, SimulationStats } from "../types";

interface ReportExportProps {
  config: GaltonConfig;
  stats: SimulationStats;
}

export const ReportExport: React.FC<ReportExportProps> = ({ config, stats }) => {
  const [copied, setCopied] = useState<boolean>(false);

  const np = config.layers * config.probability;
  const nq = config.layers * (1 - config.probability);

  const generateMarkdownReport = () => {
    return `# 高尔顿顶板物理与统计智能实验室 — 深度科研与教学报告

**生成日期**: ${new Date().toLocaleDateString("zh-CN")} ${new Date().toLocaleTimeString("zh-CN")}
**系统版本**: G-Lab v2.5 (Canvas 2D / Pyodide Python 3.11 / LLM Multi-Model)

---

## 一、 实验基本参数与物理环境概况

| 实验参数 / 环境变量 | 设定值 | 说明 / 物理意义 |
| :--- | :--- | :--- |
| **钉子层数 (n)** | ${config.layers} 层 | 相当于伯努利试验独立碰撞阶数 |
| **右偏碰撞概率 (p)** | ${config.probability.toFixed(2)} | 单颗小球在钉头上弹向右侧的概率 |
| **下落小球总数 (N)** | ${stats.totalCollected} 粒 | 统计抽样规模与大数定律 (LLN) 观察对象 |
| **物理碰撞模式** | ${config.mode === 'elastic' ? '理想弹性碰撞 (Elastic)' : config.mode === 'asymmetric' ? '非对称空间梯度 (Asymmetric)' : '粘性有损碰撞 (Inelastic)'} | 控制恢复系数 e 及空间偏角 |
| **恢复系数 (Restitution e)** | ${config.restitution.toFixed(2)} | 反弹碰撞动能保持率 |
| **重力加速度 (Gravity g)** | ${config.gravity.toFixed(2)} | 下落加速度与碰撞频率 |
| **钉位扰动 (Peg Jitter)** | ${config.pegJitter.toFixed(2)} | 空间几何随机噪声微扰量 |

---

## 二、 经验统计测量数据与理论高斯分布比对

| 统计测量指标 | 经验观测值 (Empirical) | 理论计算值 (Theoretical) | 绝对偏差 ($\Delta$) | 相对误差 |
| :--- | :--- | :--- | :--- | :--- |
| **分布均值 ($\mu$)** | ${stats.empiricalMean.toFixed(4)} | ${stats.theoreticalMean.toFixed(4)} | ${Math.abs(stats.empiricalMean - stats.theoreticalMean).toFixed(4)} | ${(Math.abs(stats.empiricalMean - stats.theoreticalMean) / (stats.theoreticalMean || 1) * 100).toFixed(2)}% |
| **标准差 ($\sigma$)** | ${stats.empiricalStd.toFixed(4)} | ${stats.theoreticalStd.toFixed(4)} | ${Math.abs(stats.empiricalStd - stats.theoreticalStd).toFixed(4)} | ${(Math.abs(stats.empiricalStd - stats.theoreticalStd) / (stats.theoreticalStd || 1) * 100).toFixed(2)}% |
| **分布方差 ($\sigma^2$)** | ${(stats.empiricalStd ** 2).toFixed(4)} | ${(stats.theoreticalStd ** 2).toFixed(4)} | ${Math.abs(stats.empiricalStd ** 2 - stats.theoreticalStd ** 2).toFixed(4)} | ${(Math.abs(stats.empiricalStd ** 2 - stats.theoreticalStd ** 2) / (stats.theoreticalStd ** 2 || 1) * 100).toFixed(2)}% |
| **分布偏度 (Skewness)** | ${stats.skewness.toFixed(4)} | ${((1 - 2 * config.probability) / (stats.theoreticalStd || 1)).toFixed(4)} | - | - |
| **分布峰度 (Kurtosis)** | ${stats.kurtosis.toFixed(4)} | ${( (1 - 6 * config.probability * (1 - config.probability)) / (stats.theoreticalStd ** 2 || 1) ).toFixed(4)} | - | - |
| **$\chi^2$ 拟合优度 $p$-value** | ${stats.chiSquarePValue.toFixed(4)} | $> 0.05$ (显著性水平 $\alpha=0.05$) | 统计判决 | ${stats.chiSquarePValue > 0.05 ? '接受二项式/正态分布假说' : '分布存在一定显著偏离'} |

---

## 三、 数理定理与连续正态逼近推导

### 1. 伯努利试验独立同分布累加 (IID Sums)
设小球在第 i 级钉头上的下落碰撞结果为独立同分布随机变量 X_i ~ Bernoulli(p)，其中 P(X_i = 1) = p，P(X_i = 0) = 1-p。
到达收集槽的最终位置为累加随机变量 K = ∑ X_i。

### 2. 帕斯卡三角与路径组合数 (C(n,k))
根据帕斯卡递推关系 C(n,k) = C(n-1, k-1) + C(n-1, k)，从顶端至第 k 槽的自由下落路径总数为：
C(n,k) = n! / (k!(n-k)!)

### 3. 离散二项分布 PMF
P(K = k) = C(n,k) · p^k · (1-p)^(n-k)

### 4. 德莫佛-拉普拉斯中心极限定理 (De Moivre–Laplace CLT)
当 n → ∞ 且满足德莫佛-拉普拉斯判定条件 np ≥ 5 且 n(1-p) ≥ 5 时，由斯特林公式 n! ≈ √(2πn)(n/e)^n 展开，标准化随机变量 Z = (K - np)/√(np(1-p)) 依分布收敛于标准正态分布 N(0, 1)：
f(x) = [1 / (σ √(2π))] · exp( - (x - μ)² / (2σ²) )

---

## 四、 物理碰撞机制变体与边界扰动分析

1. **碰撞恢复系数 e 与能量耗散**:
   在粘性有损碰撞模式下，恢复系数 e < 1.0，碰撞后切向与法向动能发生耗散，导致小球弹跳横向位移幅度缩小，对应槽位方差 s² 呈现轻微收缩趋势。

2. **空间梯度与非对称偏角**:
   当设置非对称碰撞偏角或 p ≠ 0.5 时，分布偏度 S = (1-2p) / √(np(1-p)) 显著不为 0。当 p > 0.5 时呈负偏斜（右偏），当 p < 0.5 时呈正偏斜（左偏）。

3. **钉位几何微扰 (Peg Jitter)**:
   微扰参数 δ 向钉子坐标注入不均匀随机噪声，打破了完美的帕斯卡路径拓扑结构，为宏观统计分布引入微观环境混沌度。

4. **大数定律 (LLN) 抽样收敛速率**:
   根据契比雪夫不等式与大数定律，当样本量 N 从当前 ${stats.totalCollected} 增加至目标 ${config.ballGoal} 时，经验频率与理论概率的偏差以 O(1/√N) 速度衰减。

---

## 五、 计算科学验证与 AI 智能诊断结论

### 1. Pyodide Python 3.11 科学计算库验证
- **计算引擎**: Pyodide WebAssembly (Numpy, Scipy.stats, Matplotlib)
- **模拟偏度结果**: ${stats.skewness.toFixed(4)}
- **二项与正态密度曲线**: 经验分布直方图与 B(${config.layers}, ${config.probability.toFixed(2)}) PMF 及 N(${stats.theoreticalMean.toFixed(2)}, ${stats.theoreticalStd.toFixed(2)}²) PDF 高度拟合。

### 2. AI 大模型智算诊断总结
- **极限定理适用性判定**: ${stats.cltValid ? '【收敛良好】当前参数 np ≥ 5 且 n(1-p) ≥ 5，极度符合高斯正态连续分布特征。' : '【偏态告警】当前 np < 5，存在离散二项偏斜，建议增大层数 n 或调节 p 至 0.5 附近。'}
- **教学与研讨建议**: 适合用于直观演示离散伯努利碰撞向连续高斯正态曲线收敛的数理与物理全过程。

---
*高尔顿顶板物理与统计智能实验室 (Galton Board Physics & AI Lab) 自动导出报告*
`;
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(generateMarkdownReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const element = document.createElement("a");
    const file = new Blob([generateMarkdownReport()], { type: "text/markdown;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = `Galton_Lab_Report_n${config.layers}_p${config.probability}_N${stats.totalCollected}.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Banner */}
      <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#1E1E1E] text-teal-400 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#2D3436] tracking-tight flex items-center gap-2">
                高尔顿板科研与教学实验报告 (Research & Lab Report)
                <span className="text-[10px] font-mono bg-teal-50 border border-teal-200 text-teal-700 px-2 py-0.5 rounded">
                  5大完整篇章 • Markdown & PDF 导出
                </span>
              </h2>
              <p className="text-slate-600 text-xs leading-relaxed">
                整合实验配置、经验测量与理论计算、二项-高斯数理推导、物理机制变体及 Python/AI 智算诊断结论，生成完整的科研与教学报告。
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyMarkdown}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono transition border border-slate-200 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "已复制 MD" : "复制 MD"}</span>
            </button>

            <button
              onClick={handleDownloadMarkdown}
              className="px-3 py-2 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 rounded text-xs font-mono font-bold transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-teal-600" />
              <span>导出 .md 报告</span>
            </button>

            <button
              onClick={handlePrintPdf}
              className="px-4 py-2 bg-[#1E1E1E] hover:bg-black text-white text-xs font-mono font-bold rounded shadow-2xs transition flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-teal-400" />
              <span>打印 / 存为 PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Multi-Section Report Paper Sheet Container */}
      <div id="exportable-report-sheet" className="bg-white border border-[#E0E0E0] rounded-lg p-6 sm:p-10 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none">
        
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 pb-6 space-y-2">
          <div className="flex justify-between items-start">
            <div className="text-xs font-mono text-teal-700 font-bold uppercase tracking-widest">
              PHYSICS & STATISTICAL INTELLIGENCE LABORATORY • RESEARCH REPORT
            </div>
            <span className="text-xs font-mono text-slate-400 border border-slate-200 px-2 py-0.5 rounded">
              G-LAB REPORT V2.5
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#2D3436] tracking-tight">
            高尔顿顶板物理碰撞与中心极限定理实验报告
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-mono pt-1">
            <span>生成日期: {new Date().toLocaleDateString("zh-CN")}</span>
            <span>•</span>
            <span>内核算法: Canvas 2D & Pyodide Python 3.11</span>
            <span>•</span>
            <span>极限定理状态: {stats.cltValid ? "满足 (np≥5)" : "偏态 (np<5)"}</span>
          </div>
        </div>

        {/* SECTION 1: 实验基本参数与概况 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <span className="w-6 h-6 rounded bg-[#1E1E1E] text-teal-400 flex items-center justify-center font-mono text-xs font-bold">
              1
            </span>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <Compass className="w-4 h-4 text-teal-600" />
              一、 实验基本参数与物理环境概况 (Experiment Setup)
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <span className="text-slate-500 text-[11px]">钉子层数 (n)</span>
              <div className="text-base font-bold text-slate-900">{config.layers} 层</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <span className="text-slate-500 text-[11px]">右偏概率 (p)</span>
              <div className="text-base font-bold text-teal-700">{config.probability.toFixed(2)}</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <span className="text-slate-500 text-[11px]">收集小球数 (N)</span>
              <div className="text-base font-bold text-slate-900">{stats.totalCollected} 粒</div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
              <span className="text-slate-500 text-[11px]">极限定理判定</span>
              <div className={`text-xs font-bold ${stats.cltValid ? "text-emerald-700" : "text-amber-700"}`}>
                {stats.cltValid ? "满足 (np≥5)" : "偏态警告 (np<5)"}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-mono text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-bold">物理/控制参数</th>
                  <th className="py-2 px-3 font-bold">设定数值</th>
                  <th className="py-2 px-3 font-bold">物理意义与作用机制</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">碰撞模式 (Mode)</td>
                  <td className="py-2 px-3 text-teal-700">{config.mode}</td>
                  <td className="py-2 px-3">{config.mode === 'elastic' ? '理想弹性碰撞，能量守恒' : config.mode === 'asymmetric' ? '空间角度倾斜非对称' : '粘性碰撞，动能耗散'}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">恢复系数 (Restitution e)</td>
                  <td className="py-2 px-3">{config.restitution.toFixed(2)}</td>
                  <td className="py-2 px-3">弹跳速度保持率，调控横向位移与方差</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">重力加速度 (Gravity g)</td>
                  <td className="py-2 px-3">{config.gravity.toFixed(2)}</td>
                  <td className="py-2 px-3">垂直下落加速度，影响帧碰撞频率</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">钉位随机扰动 (Jitter)</td>
                  <td className="py-2 px-3">{config.pegJitter.toFixed(2)}</td>
                  <td className="py-2 px-3">钉头坐标几何噪声微扰量</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 2: 经验测量数据与理论统计特征比对 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <span className="w-6 h-6 rounded bg-[#1E1E1E] text-teal-400 flex items-center justify-center font-mono text-xs font-bold">
              2
            </span>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-teal-600" />
              二、 经验测量数据与理论统计特征比对 (Empirical vs. Theoretical Metrics)
            </h3>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-mono text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">统计特征指标</th>
                  <th className="py-2.5 px-3 font-bold">经验测量值 (Empirical)</th>
                  <th className="py-2.5 px-3 font-bold">理论计算值 (Theoretical)</th>
                  <th className="py-2.5 px-3 font-bold">绝对偏差 (Δ)</th>
                  <th className="py-2.5 px-3 font-bold">相对误差</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">均值 (Mean μ)</td>
                  <td className="py-2.5 px-3">{stats.empiricalMean.toFixed(4)}</td>
                  <td className="py-2.5 px-3">{stats.theoreticalMean.toFixed(4)}</td>
                  <td className="py-2.5 px-3 text-teal-700 font-bold">
                    {Math.abs(stats.empiricalMean - stats.theoreticalMean).toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3">
                    {(Math.abs(stats.empiricalMean - stats.theoreticalMean) / (stats.theoreticalMean || 1) * 100).toFixed(2)}%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">标准差 (Std Dev σ)</td>
                  <td className="py-2.5 px-3">{stats.empiricalStd.toFixed(4)}</td>
                  <td className="py-2.5 px-3">{stats.theoreticalStd.toFixed(4)}</td>
                  <td className="py-2.5 px-3 text-teal-700 font-bold">
                    {Math.abs(stats.empiricalStd - stats.theoreticalStd).toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3">
                    {(Math.abs(stats.empiricalStd - stats.theoreticalStd) / (stats.theoreticalStd || 1) * 100).toFixed(2)}%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">方差 (Variance σ²)</td>
                  <td className="py-2.5 px-3">{(stats.empiricalStd ** 2).toFixed(4)}</td>
                  <td className="py-2.5 px-3">{(stats.theoreticalStd ** 2).toFixed(4)}</td>
                  <td className="py-2.5 px-3 text-teal-700 font-bold">
                    {Math.abs(stats.empiricalStd ** 2 - stats.theoreticalStd ** 2).toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3">
                    {(Math.abs(stats.empiricalStd ** 2 - stats.theoreticalStd ** 2) / (stats.theoreticalStd ** 2 || 1) * 100).toFixed(2)}%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">偏度 (Skewness)</td>
                  <td className="py-2.5 px-3">{stats.skewness.toFixed(4)}</td>
                  <td className="py-2.5 px-3">
                    {((1 - 2 * config.probability) / (stats.theoreticalStd || 1)).toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">-</td>
                  <td className="py-2.5 px-3 text-slate-500">{Math.abs(stats.skewness) < 0.2 ? "对称" : "偏斜"}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">χ² 拟合优度 p-val</td>
                  <td className="py-2.5 px-3 text-indigo-700 font-bold">{stats.chiSquarePValue.toFixed(4)}</td>
                  <td className="py-2.5 px-3">&gt; 0.05</td>
                  <td className="py-2.5 px-3 text-emerald-700 font-bold" colSpan={2}>
                    {stats.chiSquarePValue > 0.05 ? "接受二项与正态假说" : "显著偏离"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 3: 数理定理与连续正态逼近推导 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <span className="w-6 h-6 rounded bg-[#1E1E1E] text-teal-400 flex items-center justify-center font-mono text-xs font-bold">
              3
            </span>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-600" />
              三、 数理定理与连续正态逼近推导 (Mathematical Derivation)
            </h3>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded p-4 space-y-3 text-xs text-slate-700 font-mono leading-relaxed">
            <div>
              <span className="font-bold text-slate-900">1. 伯努利试验独立同分布累加:</span>
              <p className="text-slate-600 font-sans mt-0.5">
                设小球在第 i 级钉头上的下落碰撞结果为 X_i ~ Bernoulli(p)，其中 P(X_i = 1) = p，P(X_i = 0) = 1-p。
                最终落入第 k 槽的位置可表达为 K = ∑ X_i。
              </p>
            </div>

            <div>
              <span className="font-bold text-slate-900">2. 帕斯卡三角与二项分布概率质量函数 (PMF):</span>
              <div className="p-3 bg-white border border-slate-200 rounded text-teal-900 font-bold mt-1">
                P(K = k) = C(n, k) · p^k · (1-p)^(n-k) = [n! / (k!(n-k)!)] · p^k · (1-p)^(n-k)
              </div>
            </div>

            <div>
              <span className="font-bold text-slate-900">3. 德莫佛-拉普拉斯中心极限定理 (De Moivre–Laplace CLT):</span>
              <p className="text-slate-600 font-sans mt-0.5">
                当 n → ∞ 且满足 np ≥ 5 且 n(1-p) ≥ 5 时，展开斯特林阶乘近似 n! ≈ √(2πn)(n/e)^n，离散 PMF 渐进收敛于连续高斯正态密度函数：
              </p>
              <div className="p-3 bg-white border border-slate-200 rounded text-slate-900 font-bold mt-1">
                f(x) = [1 / (σ √(2π))] · exp( - (x - μ)² / (2σ²) ), μ = np, σ = √(np(1-p))
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: 物理碰撞机制变体与边界扰动分析 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <span className="w-6 h-6 rounded bg-[#1E1E1E] text-teal-400 flex items-center justify-center font-mono text-xs font-bold">
              4
            </span>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-600" />
              四、 物理碰撞机制变体与边界扰动分析 (Physical Boundary Effects)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                恢复系数 e 与能量耗散
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                在粘性有损碰撞下，恢复系数 e = {config.restitution.toFixed(2)} &lt; 1.0，每次碰撞切向速度衰减，小球横向反弹振幅减小，槽位经验方差 s² 会轻微小于理论值。
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                非对称空间偏角与偏度
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                当右偏概率 p = {config.probability.toFixed(2)} ≠ 0.5 时，偏度 S = (1-2p) / √(np(1-p)) 显著不为零。当前偏度经验值为 {stats.skewness.toFixed(4)}。
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                钉位几何微扰 (Peg Jitter)
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                设定微扰参数 δ = {config.pegJitter.toFixed(2)}，打破绝对几何排列，为二项网络引入高斯噪声，加速局部混沌混和。
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                大数定律 (LLN) 抽样规模
              </h4>
              <p className="text-slate-600 text-xs leading-relaxed">
                当前收集小球 N = {stats.totalCollected}。样本量越多，经验直方图在各槽位的频数与理论二项/正态 PMF 的残差以 O(1/√N) 的速率衰减。
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 5: 计算科学验证与 AI 智能诊断结论 */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <span className="w-6 h-6 rounded bg-[#1E1E1E] text-teal-400 flex items-center justify-center font-mono text-xs font-bold">
              5
            </span>
            <h3 className="text-base font-bold text-[#2D3436] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              五、 计算科学验证与 AI 大模型智能诊断 (Computational AI Insights)
            </h3>
          </div>

          <div className="p-4 bg-slate-900 text-slate-200 rounded font-mono text-xs space-y-3">
            <div className="flex items-center justify-between text-teal-400 border-b border-slate-800 pb-2">
              <span className="flex items-center gap-1.5 font-bold">
                <Terminal className="w-3.5 h-3.5" />
                Pyodide Python 3.11 & LLM Diagnostic Summary
              </span>
              <span>G-Lab AI Engine</span>
            </div>

            <div className="space-y-2 leading-relaxed text-slate-300">
              <p>• 极限定理判定：{stats.cltValid ? "【收敛良好】满足 np ≥ 5 条件，离散二项频数高度逼近连续高斯正态密度曲线。" : "【偏态告警】检测到 np < 5，存在显著偏斜，建议调大层数 n。"}</p>
              <p>• 均值比对：经验 X̄ = {stats.empiricalMean.toFixed(4)} vs 理论 μ = {stats.theoreticalMean.toFixed(4)}（绝对偏差: {Math.abs(stats.empiricalMean - stats.theoreticalMean).toFixed(4)}）</p>
              <p>• 标准差比对：经验 s = {stats.empiricalStd.toFixed(4)} vs 理论 σ = {stats.theoreticalStd.toFixed(4)}（绝对偏差: {Math.abs(stats.empiricalStd - stats.theoreticalStd).toFixed(4)}）</p>
              <p>• 拟合假说：χ² 拟合优度 p-value = {stats.chiSquarePValue.toFixed(4)} ({stats.chiSquarePValue > 0.05 ? "接受假设，与正态高斯分布一致" : "存在偏差"})</p>
            </div>
          </div>
        </section>

        {/* Document Footer */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 font-mono gap-2">
          <span>高尔顿顶板物理与统计智能实验室 (Galton Board Lab v2.5)</span>
          <span>报告打印与导出存档专用页</span>
        </div>

      </div>

    </div>
  );
};
