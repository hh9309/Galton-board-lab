import React, { useState } from "react";
import { Header } from "./components/Header";
import { ConceptualGuide } from "./components/ConceptualGuide";
import { PhysicsSandbox } from "./components/PhysicsSandbox";
import { PascalApplications } from "./components/PascalApplications";
import { VariationsBreakdown } from "./components/VariationsBreakdown";
import { PythonSandbox } from "./components/PythonSandbox";
import { AIInsights } from "./components/AIInsights";
import { ReportExport } from "./components/ReportExport";
import { GamifiedPedagogy } from "./components/GamifiedPedagogy";
import { GaltonConfig, SimulationStats, TabType } from "./types";
import { calculateStatistics } from "./lib/galtonEngine";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("sandbox");

  const [config, setConfig] = useState<GaltonConfig>({
    layers: 12,
    probability: 0.5,
    ballGoal: 1000,
    gravity: 1.0,
    restitution: 0.75,
    mode: "elastic",
    pegJitter: 0.0,
    asymmetricFactor: 0.3,
    ballSpeed: 4,
  });

  const [stats, setStats] = useState<SimulationStats>(() =>
    calculateStatistics(new Array(13).fill(0), 12, 0.5, 0)
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#2D3436] font-sans selection:bg-teal-100 selection:text-teal-900 flex flex-col justify-between">
      
      {/* Sleek Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stats={stats}
        layers={config.layers}
        probability={config.probability}
      />

      {/* Main Active Module Slices */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        {activeTab === "guide" && <ConceptualGuide />}
        {activeTab === "detective" && (
          <GamifiedPedagogy
            config={config}
            setConfig={setConfig}
            setActiveTab={setActiveTab}
          />
        )}
        {activeTab === "sandbox" && (
          <PhysicsSandbox
            config={config}
            setConfig={setConfig}
            stats={stats}
            setStats={setStats}
          />
        )}
        {activeTab === "pascal" && <PascalApplications />}
        {activeTab === "variations" && (
          <VariationsBreakdown config={config} setConfig={setConfig} />
        )}
        {activeTab === "python" && <PythonSandbox config={config} stats={stats} />}
        {activeTab === "insights" && <AIInsights config={config} stats={stats} />}
        {activeTab === "report" && <ReportExport config={config} stats={stats} />}
      </main>

      {/* Sleek Lab Footer */}
      <footer className="h-9 bg-[#1E1E1E] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between px-4 sm:px-8 uppercase tracking-wider font-mono">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            STATUS: <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            <span className="text-emerald-400">REAL-TIME SIMULATION ACTIVE</span>
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline">KERNEL: CANVAS 2D & WEBWORKER</span>
        </div>
        <div className="flex items-center gap-4">
          <span>GITHUB & NETLIFY READY</span>
          <span>•</span>
          <span className="text-teal-400 font-bold">GALTON LAB V2.5</span>
        </div>
      </footer>

    </div>
  );
}
