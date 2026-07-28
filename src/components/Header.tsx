import React from "react";
import { 
  BookOpen, 
  FlaskConical, 
  GitCommitHorizontal, 
  Layers, 
  Terminal, 
  Sparkles, 
  FileText,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Download,
  Search
} from "lucide-react";
import { TabType, SimulationStats } from "../types";

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  stats: SimulationStats;
  layers: number;
  probability: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  stats,
  layers,
  probability
}) => {
  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: "sandbox", label: "物理沙盒", icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: "guide", label: "概念解构", icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: "detective", label: "侦探与历史预设", icon: <Search className="w-3.5 h-3.5" /> },
    { id: "pascal", label: "帕斯卡应用", icon: <GitCommitHorizontal className="w-3.5 h-3.5" /> },
    { id: "variations", label: "机制与变体", icon: <Layers className="w-3.5 h-3.5" /> },
    { id: "python", label: "Python 验证", icon: <Terminal className="w-3.5 h-3.5" /> },
    { id: "insights", label: "AI 智算", icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: "report", label: "实验报告", icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <header id="lab-header" className="bg-white border-b border-[#E0E0E0] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Header Slice */}
        <div className="flex flex-col md:flex-row md:items-center justify-between py-3 gap-3">
          
          {/* Logo & Brand Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-teal-600 rounded-xs transform rotate-45 flex items-center justify-center shrink-0 shadow-2xs">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-[#2D3436] tracking-tight">
                  高尔顿顶板物理与统计智能实验室
                </h1>
                <span className="text-[10px] font-mono bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded text-gray-500 uppercase tracking-wider">
                  Galton Lab v2.5
                </span>
              </div>
              <p className="text-[11px] text-gray-500 font-sans hidden sm:block">
                伯努利试验 B(n,p) ➔ 高斯正态收敛 N(μ,σ²) · Python 验证 · AI 诊断
              </p>
            </div>
          </div>

          {/* Quick Metrics & Action Slice */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 text-xs">
            {/* Balls Chip */}
            <div className="flex items-center gap-1.5 px-2 py-1 border border-[#E0E0E0] bg-[#F9FAFB] rounded text-[11px] text-gray-700 whitespace-nowrap">
              <Activity className="w-3 h-3 text-teal-600" />
              <span>球数:</span>
              <span className="font-bold text-gray-900 font-mono">{stats.totalCollected}</span>
            </div>

            {/* Layer & p Chip */}
            <div className="flex items-center gap-1.5 px-2 py-1 border border-[#E0E0E0] bg-[#F9FAFB] rounded text-[11px] text-gray-700 whitespace-nowrap">
              <span>层数:</span>
              <span className="font-bold text-teal-700 font-mono">{layers}</span>
              <span className="text-gray-300">|</span>
              <span>P:</span>
              <span className="font-bold text-teal-700 font-mono">{probability.toFixed(2)}</span>
            </div>

            {/* CLT Status Chip */}
            <div className={`flex items-center gap-1.5 px-2 py-1 border rounded text-[11px] whitespace-nowrap ${
              stats.cltValid 
                ? "bg-teal-50 border-teal-200 text-teal-800" 
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}>
              {stats.cltValid ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-teal-600" />
                  <span>正态收敛 (np≥5)</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span>偏态警告 (np&lt;5)</span>
                </>
              )}
            </div>

            {/* Quick Export Report Button */}
            <button
              onClick={() => setActiveTab("report")}
              className="ml-1 px-3 py-1 bg-[#1E1E1E] hover:bg-black text-white text-xs font-medium rounded transition-all flex items-center gap-1 shrink-0"
            >
              <Download className="w-3 h-3 text-teal-400" />
              <span>导出报告</span>
            </button>
          </div>

        </div>

        {/* Tab Navigation Slice */}
        <div className="flex items-center space-x-1 border-t border-[#E0E0E0] py-1 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap border-b-2 ${
                  isActive
                    ? "text-teal-600 border-teal-600 font-bold"
                    : "text-gray-500 border-transparent hover:text-gray-800"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
