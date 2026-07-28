import React from "react";
import { 
  Layers, 
  AlertTriangle, 
  GitBranch, 
  Activity, 
  Sliders, 
  Sparkles,
  ShieldAlert
} from "lucide-react";
import { GaltonConfig } from "../types";
import { VariantAnimationShowcase } from "./VariantAnimationShowcase";

interface VariationsProps {
  config: GaltonConfig;
  setConfig: React.Dispatch<React.SetStateAction<GaltonConfig>>;
}

export const VariationsBreakdown: React.FC<VariationsProps> = ({ config, setConfig }) => {
  const np = config.layers * config.probability;
  const nq = config.layers * (1 - config.probability);
  const isNormalBreakdown = np < 5 || nq < 5;

  return (
    <div className="space-y-6">
      
      {/* Overview Banner Slice */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">
              高尔顿板机制变体与极限统计失效分析
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              理想高尔顿板假设钉子完全等距排列、碰撞完全弹性且每次独立同分布（i.i.d）。
              当引入非对称空间概率梯度、有损/粘性碰撞或极端参数时，经典的高斯正态分布将发生畸变或严重统计失效。
            </p>
          </div>
        </div>
      </div>

      {/* 3 Mechanism Variant Interactive Physics Animation Showcase */}
      <VariantAnimationShowcase
        config={config}
        setConfig={setConfig}
      />

      {/* 3 Interactive Mode Selection Slices */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Mode 1: Asymmetrical Pegs */}
        <div className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
          config.mode === 'asymmetric'
            ? "bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/40"
            : "bg-white border-slate-200 hover:border-slate-300"
        }`}
        onClick={() => setConfig({ ...config, mode: 'asymmetric' })}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded border border-amber-200">
              变体一
            </span>
            <GitBranch className="w-4 h-4 text-amber-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">不对称钉排 (空间梯度 p)</h3>
          <p className="text-xs text-slate-600 leading-relaxed mb-4">
            钉子的弹射概率 p(x, y) 随空间位置或深度发生演化，不再是常数 0.5。可促使小球向边缘聚拢生成非对称偏态或双峰分布（Bimodal）。
          </p>
          {config.mode === 'asymmetric' && (
            <div className="space-y-2 pt-2 border-t border-amber-200 text-xs">
              <div className="flex justify-between font-mono text-amber-900">
                <span>梯度强度 (Gradient):</span>
                <span className="font-bold">{config.asymmetricFactor.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={config.asymmetricFactor}
                onChange={(e) => setConfig({ ...config, asymmetricFactor: parseFloat(e.target.value) })}
                className="w-full accent-amber-600 h-1.5 bg-amber-200 rounded-lg"
              />
            </div>
          )}
        </div>

        {/* Mode 2: Inelastic / Jitter */}
        <div className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
          config.mode === 'jitter' || config.restitution < 0.5
            ? "bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-400/40"
            : "bg-white border-slate-200 hover:border-slate-300"
        }`}
        onClick={() => setConfig({ ...config, mode: 'jitter' })}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2.5 py-0.5 rounded border border-indigo-200">
              变体二
            </span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">粘性/有损碰撞与钉子抖动</h3>
          <p className="text-xs text-slate-600 leading-relaxed mb-4">
            小球碰撞时存在能量损耗（恢复系数 ε &lt; 0.5），或钉子位置存在随机几何微扰（Jitter），破坏规则对称晶格与运动学独立性。
          </p>
          {(config.mode === 'jitter' || config.restitution < 0.5) && (
            <div className="space-y-3 pt-2 border-t border-indigo-200 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between font-mono text-indigo-900">
                  <span>恢复系数 ε (弹性保留):</span>
                  <span className="font-bold">{config.restitution.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={config.restitution}
                  onChange={(e) => setConfig({ ...config, restitution: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600 h-1.5 bg-indigo-200 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-mono text-indigo-900">
                  <span>钉子位置扰动 Jitter:</span>
                  <span className="font-bold">{config.pegJitter.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.0}
                  step={0.05}
                  value={config.pegJitter}
                  onChange={(e) => setConfig({ ...config, pegJitter: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600 h-1.5 bg-indigo-200 rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        {/* Mode 3: Standard Elastic */}
        <div className={`p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
          config.mode === 'elastic'
            ? "bg-teal-50/80 border-teal-300 ring-2 ring-teal-400/40"
            : "bg-white border-slate-200 hover:border-slate-300"
        }`}
        onClick={() => setConfig({ ...config, mode: 'elastic', pegJitter: 0, restitution: 0.75 })}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded border border-teal-200">
              标准模式
            </span>
            <Sparkles className="w-4 h-4 text-teal-600" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">理想标准弹性阵列</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            标准对称点阵排列，完全弹性反射（ε=0.75），完美符合二项分布与中心极限定理收敛曲线。
          </p>
        </div>

      </div>

      {/* Extreme Boundary Conditions Breakdown Slice */}
      <div className={`p-6 rounded-2xl border space-y-4 shadow-2xs ${
        isNormalBreakdown 
          ? "bg-amber-50/90 border-amber-300" 
          : "bg-white border-slate-200/80"
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className={`w-6 h-6 ${isNormalBreakdown ? "text-amber-600" : "text-teal-600"}`} />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                中心极限定理（CLT）正态连续近似生效条件诊断
              </h3>
              <p className="text-xs text-slate-500">
                拉普拉斯极限定理准则：当且仅当 np ≥ 5 且 n(1-p) ≥ 5 时，二项离散分布方可安全套用正态分布
              </p>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${
            isNormalBreakdown
              ? "bg-amber-200 text-amber-900 border-amber-400"
              : "bg-emerald-100 text-emerald-800 border-emerald-300"
          }`}>
            {isNormalBreakdown ? "⚠️ 正态近似失效 (np < 5)" : "✓ 正态近似有效"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3 bg-white/80 border border-slate-200 rounded-xl space-y-1">
            <span className="text-slate-500">参数一: np (成功期望)</span>
            <div className="text-base font-bold text-slate-800">
              {config.layers} × {config.probability.toFixed(2)} = <span className={np < 5 ? "text-amber-600" : "text-emerald-600"}>{np.toFixed(2)}</span>
            </div>
            <div className="text-[11px] text-slate-400">判定阈值: ≥ 5.0</div>
          </div>

          <div className="p-3 bg-white/80 border border-slate-200 rounded-xl space-y-1">
            <span className="text-slate-500">参数二: n(1-p) (失败期望)</span>
            <div className="text-base font-bold text-slate-800">
              {config.layers} × {(1 - config.probability).toFixed(2)} = <span className={nq < 5 ? "text-amber-600" : "text-emerald-600"}>{nq.toFixed(2)}</span>
            </div>
            <div className="text-[11px] text-slate-400">判定阈值: ≥ 5.0</div>
          </div>
        </div>

        {isNormalBreakdown && (
          <div className="p-4 bg-amber-100/80 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              高尔顿板实验诊断警报：
            </div>
            <p className="leading-relaxed">
              检测到当前参数配置下 np = {np.toFixed(2)} 或 n(1-p) = {nq.toFixed(2)} 低于安全阈值 5。
              离散二项分布偏斜极度显著，若直接使用对称正态分布 N(μ, σ²) 进行逼近，将会在尾部产生巨大偏差。
              对于极端概率（p → 0 或 p → 1），通常需要使用<strong>泊松分布（Poisson Distribution）</strong>代替正态近似。
            </p>
          </div>
        )}
      </div>

    </div>
  );
};
