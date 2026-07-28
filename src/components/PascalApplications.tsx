import React, { useState } from "react";
import { 
  GitCommitHorizontal, 
  Sparkles, 
  Activity, 
  Dna, 
  Cpu, 
  TrendingUp, 
  Check, 
  ChevronRight
} from "lucide-react";
import { combinations } from "../lib/galtonEngine";
import { RealWorldCase } from "../types";

export const PascalApplications: React.FC = () => {
  const [pascalRows, setPascalRows] = useState<number>(6); // 0 to 6 layers
  const [selectedK, setSelectedK] = useState<number | null>(3);
  const [selectedLayer, setSelectedLayer] = useState<number>(6);
  const [activeCaseId, setActiveCaseId] = useState<string>("measurement-error");

  const realWorldCases: RealWorldCase[] = [
    {
      id: "measurement-error",
      title: "1. 仪器测量误差叠加 (Measurement Errors)",
      category: "物理与气象测绘",
      description: "在精密物理实验或天文学测绘中，最终观测误差是成百上千个极其微小、互不相关的独立微小扰动（如微风、温度抖动、电压涨落）累加的结果。每次扰动相当于一层高尔顿板钉子，大量随机误差叠加必然服从高斯正态分布。",
      formula: "Err = ∑ ε_i,  ε_i ~ i.i.d (±δ)",
      physicsConnection: "高斯在 1809 年导出误差分布律，证明最小二乘法的合理性正是源于高尔顿板式的随机累加机制。",
      parameters: { n: 20, p: 0.5, label: "零偏零误差" }
    },
    {
      id: "biological-genetics",
      title: "2. 生物遗传特征与身高分布 (Galton's Genetics)",
      category: "生物学与高尔顿原初发现",
      description: "高尔顿在1889年研究人类身高、果实大小等遗传特征时发现，多基因遗传（Polygenic inheritance）是由成百上千个微小效用基因（Additive genes）共同决定的。每个基因开关就像一个钉子，促使身高偏高或偏矮，因而种群身高呈现完美的高尔顿钟形正态分布。",
      formula: "Trait = Base + ∑ g_i,  g_i ∈ {0, +Δ}",
      physicsConnection: "高尔顿由此发现了“向均值回归”(Regression to the mean)，这也是现代统计学名称的由来。",
      parameters: { n: 24, p: 0.5, label: "多基因加性遗传" }
    },
    {
      id: "shot-noise",
      title: "3. 半导体与光电散粒噪声 (Semiconductor Shot Noise)",
      category: "微电子与光子计数",
      description: "在光电探测器或PN结中，电子/光子的到达是离散的伯努利随机事件。在固定时间间隔内，大量离散载流子的碰撞与漂移形成高斯白噪声。散粒噪声的涨落正是高尔顿二项分布在大样本下的体现。",
      formula: "i_n² = 2q I Δf",
      physicsConnection: "肖特基（Schottky）在 1918 年通过二项-正态模型成功解释了真空管与半导体的底噪极限。",
      parameters: { n: 30, p: 0.5, label: "离散载流子漂移" }
    },
    {
      id: "financial-walk",
      title: "4. 金融资产收益率随机游走 (Asset Price Random Walk)",
      category: "量化金融与随机过程",
      description: "在黑-斯克尔斯（Black-Scholes）期权定价模型中，股票价格在微小时间段内的对数收益率被建模为无数微小买卖博弈的二项树（Binomial Tree）。高尔顿板模型正是离散二项树衍生品定价的物理直观演示。",
      formula: "S_t = S_0 · exp(∑ r_i)",
      physicsConnection: "当高尔顿板层数 n → ∞，离散二项树无缝收敛为连续布朗运动（Geometric Brownian Motion）。",
      parameters: { n: 16, p: 0.52, label: "带有微弱漂移的资产游走" }
    }
  ];

  const activeCase = realWorldCases.find((c) => c.id === activeCaseId) || realWorldCases[0];

  return (
    <div className="space-y-6">
      
      {/* Title & Introduction Banner */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
            <GitCommitHorizontal className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">
              帕斯卡三角（杨辉三角）与现实物理模型的深刻映照
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              高尔顿板中每一个小球从顶端落至底部的路径选择，与古老的帕斯卡三角（杨辉三角）在组合数层面完全等价。
              到达第 n 层第 k 个槽位的不同路径总数，正好是组合数 <span className="font-mono font-bold text-indigo-700">C(n, k) = n! / [k!(n-k)!]</span>。
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Pascal Triangle Interactive Mapping & Path Count */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Columns: Interactive Pascal Triangle Grid */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                帕斯卡三角路径映射 (杨辉三角)
              </h3>
              <p className="text-xs text-slate-500">
                点击任意节点高亮显示到达该节点的组合数 C(n, k) 与路径方案
              </p>
            </div>
            
            {/* Rows selector */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600">选择层数:</span>
              <select
                value={pascalRows}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setPascalRows(val);
                  setSelectedLayer(val);
                }}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-indigo-700"
              >
                {[4, 5, 6, 7, 8].map((r) => (
                  <option key={r} value={r}>n = {r} 层</option>
                ))}
              </select>
            </div>
          </div>

          {/* Render Triangle Rows */}
          <div className="py-4 overflow-x-auto flex flex-col items-center space-y-2.5 font-mono select-none">
            {Array.from({ length: pascalRows + 1 }).map((_, layer) => (
              <div key={layer} className="flex items-center justify-center gap-2">
                <span className="text-[10px] text-slate-400 font-mono w-10 text-right pr-2 border-r border-slate-100">
                  n={layer}
                </span>

                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: layer + 1 }).map((_, k) => {
                    const cVal = combinations(layer, k);
                    const isSelected = selectedLayer === layer && selectedK === k;

                    return (
                      <button
                        key={k}
                        onClick={() => {
                          setSelectedLayer(layer);
                          setSelectedK(k);
                        }}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold transition-all shadow-2xs ${
                          isSelected
                            ? "bg-indigo-600 text-white ring-2 ring-indigo-400 ring-offset-2 scale-110"
                            : "bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800"
                        }`}
                      >
                        {cVal}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Node Selected Breakdown Card */}
          {selectedK !== null && (
            <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between text-indigo-900 font-bold">
                <span>选中高尔顿节点: Layer n = {selectedLayer}, Slot k = {selectedK}</span>
                <span className="font-mono text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200">
                  C({selectedLayer}, {selectedK}) = {combinations(selectedLayer, selectedK)}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                这意味着小球从最顶端出发，下落穿过 {selectedLayer} 层钉子后，共有 <strong className="text-indigo-800">{combinations(selectedLayer, selectedK)} 条不同的可达路径</strong> 精确落入第 {selectedK} 个槽位。
                每条路径在完全随机条件下发生概率均等，因而槽位高度直接与帕斯卡组合数成正比！
              </p>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Real-World Physical & Statistical Cases */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" />
              高尔顿板在现实世界中的经典应用模型
            </h3>
            <p className="text-xs text-slate-500">
              探索从微观量子噪声到宏观生物遗传的四类现实概率映射
            </p>
          </div>

          {/* Case Tabs Buttons */}
          <div className="grid grid-cols-2 gap-2">
            {realWorldCases.map((c) => {
              const isActive = activeCaseId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCaseId(c.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    isActive
                      ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                  }`}
                >
                  <div className="text-xs font-bold truncate">{c.title.split(" ")[1]}</div>
                  <div className={`text-[10px] truncate ${isActive ? "text-slate-300" : "text-slate-400"}`}>
                    {c.category}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Case Detail Slice */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{activeCase.title}</span>
              <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 font-mono font-medium">
                {activeCase.parameters.label}
              </span>
            </div>

            <p className="text-slate-600 leading-relaxed">
              {activeCase.description}
            </p>

            <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono space-y-1 text-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">数理公式表示:</span>
              <div className="text-teal-700 font-bold">{activeCase.formula}</div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-lg text-amber-900 space-y-1">
              <span className="font-bold text-amber-900">物理与统计意义:</span>
              <p className="text-amber-800">{activeCase.physicsConnection}</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
