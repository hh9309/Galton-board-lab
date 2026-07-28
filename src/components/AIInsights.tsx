import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Bot, 
  Send, 
  AlertTriangle, 
  CheckCircle2, 
  Settings, 
  Key, 
  Eye, 
  EyeOff, 
  Check, 
  Trash2, 
  User, 
  Cpu,
  HelpCircle,
  X,
  MessageSquare,
  ShieldCheck
} from "lucide-react";
import { GaltonConfig, SimulationStats } from "../types";
import { 
  SelectedModel, 
  ChatMessage, 
  getStoredApiKey, 
  saveStoredApiKey, 
  getStoredModel, 
  saveStoredModel, 
  askLLMAssistant 
} from "../lib/llmService";

interface AIInsightsProps {
  config: GaltonConfig;
  stats: SimulationStats;
}

export const AIInsights: React.FC<AIInsightsProps> = ({ config, stats }) => {
  // Model & API Key Settings State
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>("");
  const [showKey, setShowKey] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<SelectedModel>("gemini-3-flash");
  const [settingsSavedSuccess, setSettingsSavedSuccess] = useState<boolean>(false);

  // Conversation State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  const np = config.layers * config.probability;
  const nq = config.layers * (1 - config.probability);
  const isSkewed = np < 5 || nq < 5;

  // Load stored settings on mount
  useEffect(() => {
    const key = getStoredApiKey();
    const model = getStoredModel();
    setApiKeyInput(key);
    setSelectedModel(model);

    // Initial greeting message from AI Assistant
    setChatMessages([
      {
        id: "msg-init",
        sender: "ai",
        text: `你好！我是高尔顿板 AI 智算助手。
当前实验配置为：钉层数 n = ${config.layers}，右偏概率 p = ${config.probability.toFixed(2)}，收集目标球数 N = ${config.ballGoal}。
${isSkewed 
  ? "⚠️ 偏态提示：当前 np < 5，二项分布呈现不对称偏斜，正态高斯拟合可能存在尾部偏差。" 
  : "✅ 极限定理提示：当前 np ≥ 5 且 n(1-p) ≥ 5，满足德莫佛-拉普拉斯中心极限定理，收敛效果优异。"}
您可以点击右上角⚙️图标配置 API Key 启动 Gemini 3 Flash / DeepSeek-V4-Pro 大模型实时对话，或在此向我提问高尔顿板与数理统计问题！`,
        timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
        modelUsed: model === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"
      }
    ]);
  }, [config.layers, config.probability, config.ballGoal, isSkewed]);

  // Auto scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isLoading]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoredApiKey(apiKeyInput);
    saveStoredModel(selectedModel);
    setSettingsSavedSuccess(true);
    setTimeout(() => {
      setSettingsSavedSuccess(false);
      setShowSettingsModal(false);
    }, 1200);
  };

  const presetQuestions = [
    "解析当前实验样本偏度与理论均值偏差的原因",
    "解释为什么当 np < 5 时正态分布逼近失效？",
    "高尔顿板下落的马尔可夫链性质与大数定律",
    "如何通过改变钉子形状调整碰撞概率分布？"
  ];

  const generateLocalPhysicsResponse = (question: string): string => {
    const diffMean = Math.abs(stats.empiricalMean - stats.theoreticalMean);
    const diffStd = Math.abs(stats.empiricalStd - stats.theoreticalStd);

    return `[本地统计引擎诊断与物理解析]

针对您提出的问题：「${question}」

1. 当前高尔顿板实验数据状态：
- 钉层数 n = ${config.layers} | 右偏概率 p = ${config.probability.toFixed(2)} | 落球样本 N = ${stats.totalCollected}
- 经验均值 X̄ = ${stats.empiricalMean.toFixed(4)} (理论 μ = ${stats.theoreticalMean.toFixed(4)}，绝对偏差 ${diffMean.toFixed(4)})
- 经验标准差 s = ${stats.empiricalStd.toFixed(4)} (理论 σ = ${stats.theoreticalStd.toFixed(4)}，绝对偏差 ${diffStd.toFixed(4)})
- 经验偏度 Skewness = ${stats.skewness.toFixed(4)} (高斯标准值为 0)

2. 数理定理与收敛特性：
${isSkewed 
  ? `• 当前 np = ${np.toFixed(2)} < 5，处于离散二项偏态区域。根据 Skewness = (1 - 2p) / √(n p (1-p))，概率 p 偏离 0.5 会在有限层数 n 内产生明显不对称。建议增大层数 n 以消除偏斜。` 
  : `• 当前满足 np = ${np.toFixed(1)} ≥ 5 且 n(1-p) = ${nq.toFixed(1)} ≥ 5。伯努利试验累加过程已充分收敛至正态高斯概率密度函数 f(x) = 1/(σ√(2π)) * exp(-(x-μ)²/(2σ²))。`}

3. 大数定律 (LLN) 效应：
落球总数 N = ${stats.totalCollected}。当 N 越接近目标球数 ${config.ballGoal} 时，经验直方图在槽位 k 的频率 k/N 将以 O(1/√N) 的方差依概率收敛于二项概率质量 PMF P(K=k) = C(n,k) p^k (1-p)^(n-k)。

💡 提示：若需更强大的大模型深度思考与公式推导，请点击右上角 ⚙️ 图标输入 API Key 即可切换 Gemini 3 Flash 或 DeepSeek-V4-Pro！`;
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputMessage;
    if (!query.trim() || isLoading) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage("");
    setIsLoading(true);
    setChatError(null);

    const systemPrompt = `你是一位精通物理学、概率论与数理统计的高尔顿板 (Galton Board) 智算教授助手。
请根据以下高尔顿板当前实验参数，专业、准确地解答用户的问题：
- 钉层数 n = ${config.layers}
- 单次下落右偏概率 p = ${config.probability.toFixed(2)}
- 收集小球总数 N = ${config.ballGoal}
- 碰撞物理模式 = ${config.mode}
- 经验均值 X̄ = ${stats.empiricalMean.toFixed(4)} (理论 μ = ${stats.theoreticalMean.toFixed(4)})
- 经验标准差 s = ${stats.empiricalStd.toFixed(4)} (理论 σ = ${stats.theoreticalStd.toFixed(4)})
- 偏度 Skewness = ${stats.skewness.toFixed(4)}
- 是否满足中心极限定理 (np≥5, n(1-p)≥5) = ${stats.cltValid ? "是 (满足)" : "否 (偏态警告)"}

请以清晰、有条理且专业优雅的中文格式回答。`;

    const storedApiKey = getStoredApiKey();
    const storedModel = getStoredModel();
    const modelNameDisplay = storedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro";

    try {
      if (storedApiKey) {
        // Direct browser call to configured LLM (Gemini or DeepSeek)
        const aiText = await askLLMAssistant(storedModel, storedApiKey, systemPrompt, query);
        setChatMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: "ai",
            text: aiText,
            timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
            modelUsed: modelNameDisplay
          }
        ]);
      } else {
        // Fallback to internal native physics engine diagnosis
        setTimeout(() => {
          const fallbackText = generateLocalPhysicsResponse(query);
          setChatMessages((prev) => [
            ...prev,
            {
              id: `ai-${Date.now()}`,
              sender: "ai",
              text: fallbackText,
              timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
              modelUsed: `${modelNameDisplay} (内置高阶引擎)`
            }
          ]);
          setIsLoading(false);
        }, 400);
        return;
      }
    } catch (err: any) {
      console.warn("LLM direct invocation fallback:", err);
      setChatError(err.message || "大模型 API 调用遇到问题");
      // Provide local intelligent fallback so interaction never breaks
      const fallbackText = generateLocalPhysicsResponse(query);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text: `${fallbackText}\n\n⚠️ (注: ${err.message || "API 调用失败"}。已自动切至本地高阶物理推导引擎)`,
          timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
          modelUsed: `${modelNameDisplay} (内置高阶引擎)`
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setChatMessages([
      {
        id: "msg-cleared",
        sender: "ai",
        text: "对话历史已清空。您可以随时重新向我提问关于高尔顿板碰撞与二项/正态分布的问题！",
        timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
        modelUsed: selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"
      }
    ]);
  };

  return (
    <div className="space-y-6">
      
      {/* Banner & Title Bar with Gear Icon Settings Button */}
      <div className="bg-white border border-[#E0E0E0] rounded-lg p-6 shadow-2xs relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#2D3436] tracking-tight">
                  AI 物理与统计智算对话助手 (AI Assistant)
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-100 text-teal-800 border border-teal-200">
                  {selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"}
                </span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                评估高尔顿板物理参数与二项-正态拟合，支持通过 GitHub / Netlify 浏览器端直接调用大模型，实时对话推导高尔顿板物理与统计学特征。
              </p>
            </div>
          </div>

          {/* Settings Trigger Gear Icon */}
          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
            <button
              onClick={() => setShowSettingsModal(!showSettingsModal)}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-all flex items-center gap-2 text-xs font-medium border border-slate-200"
              title="配置大模型与 API Key"
            >
              <Settings className="w-4 h-4 text-teal-600 animate-spin-slow" />
              <span className="hidden sm:inline">大模型设置</span>
            </button>
          </div>
        </div>

        {/* Model Settings Drawer / Modal Overlay */}
        {showSettingsModal && (
          <div className="mt-4 pt-4 border-t border-slate-200 bg-slate-50 p-4 rounded-lg border border-slate-300 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold text-[#2D3436] uppercase tracking-wider flex items-center gap-2">
                <Key className="w-4 h-4 text-teal-600" />
                1. 手工输入 API Key & 2. 大模型选择 (Model Config)
              </h3>
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              
              {/* API Key Input */}
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-semibold flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-teal-600" />
                  API Key 手工配置 (用于 GitHub / Netlify 浏览器直接调用):
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showKey ? "text" : "password"}
                    placeholder="输入 Gemini API Key 或 DeepSeek API Key..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-2 pr-10 text-xs text-slate-800 font-mono focus:outline-hidden focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Key 将仅加密存储在您的浏览器本地 `localStorage` 中，绝不会泄露或发往第三方服务器。若未填写，将自动使用项目内置高阶物理引擎推导。
                </p>
              </div>

              {/* Model Choice Radios */}
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-semibold flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-teal-600" />
                  选择推理大模型 (Select AI Model):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`p-3 rounded border cursor-pointer flex items-center gap-3 transition ${
                    selectedModel === "gemini-3-flash"
                      ? "bg-teal-50 border-teal-500 text-teal-900 font-bold"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}>
                    <input
                      type="radio"
                      name="modelChoice"
                      value="gemini-3-flash"
                      checked={selectedModel === "gemini-3-flash"}
                      onChange={() => setSelectedModel("gemini-3-flash")}
                      className="accent-teal-600"
                    />
                    <div>
                      <div className="text-xs font-bold">Gemini 3 Flash</div>
                      <div className="text-[10px] text-slate-500 font-normal">Google 高速数理推理引擎</div>
                    </div>
                  </label>

                  <label className={`p-3 rounded border cursor-pointer flex items-center gap-3 transition ${
                    selectedModel === "deepseek-v4-pro"
                      ? "bg-teal-50 border-teal-500 text-teal-900 font-bold"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}>
                    <input
                      type="radio"
                      name="modelChoice"
                      value="deepseek-v4-pro"
                      checked={selectedModel === "deepseek-v4-pro"}
                      onChange={() => setSelectedModel("deepseek-v4-pro")}
                      className="accent-teal-600"
                    />
                    <div>
                      <div className="text-xs font-bold">DeepSeek-V4-Pro</div>
                      <div className="text-[10px] text-slate-500 font-normal">DeepSeek 深度逻辑推演模型</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Confirmation Button */}
              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] text-emerald-700 flex items-center gap-1">
                  {settingsSavedSuccess && (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>3. 大模型选择与 API Key 保存成功！</span>
                    </>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded text-xs transition flex items-center gap-1.5 shadow-2xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>3. 确认大模型选择</span>
                </button>
              </div>

            </form>
          </div>
        )}
      </div>

      {/* Grid: Auto Diagnostic Alert Slices + Interactive Multi-Turn AI Assistant Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 5 Cols: Automated Parameter Diagnostic Alert & Quick Presets */}
        <div className="lg:col-span-5 bg-white border border-[#E0E0E0] rounded-lg p-6 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#2D3436] flex items-center gap-2">
                <Bot className="w-4 h-4 text-teal-600" />
                物理参数实时诊断
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Auto Diagnostic</span>
            </div>

            {/* Diagnostic Badge */}
            <div className={`p-4 rounded-lg border space-y-2 text-xs ${
              isSkewed
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}>
              <div className="font-bold flex items-center gap-2 text-sm">
                {isSkewed ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>极限定理告警：分布显著偏斜</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>正态极限定理：拟合条件良好</span>
                  </>
                )}
              </div>

              <p className="leading-relaxed text-xs">
                {isSkewed ? (
                  `当前碰撞概率 p = ${config.probability.toFixed(2)}，钉层数 n = ${config.layers}。由于 np = ${np.toFixed(2)} < 5 或 n(1-p) = ${nq.toFixed(2)} < 5，分布偏斜明显。`
                ) : (
                  `当前 np = ${np.toFixed(1)} ≥ 5 且 n(1-p) = ${nq.toFixed(1)} ≥ 5，小球下落碰撞累加对称，逼近高斯正态分布 N(${stats.theoreticalMean.toFixed(2)}, ${stats.theoreticalStd.toFixed(2)}²)。`
                )}
              </p>
            </div>

            {/* Presets */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-700">点击一键向 AI 助手提问:</span>
              <div className="space-y-1.5">
                {presetQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    disabled={isLoading}
                    className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-xs transition flex items-center justify-between group"
                  >
                    <span>{q}</span>
                    <Send className="w-3 h-3 text-slate-400 group-hover:text-teal-600" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 space-y-1">
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>GitHub / Netlify 部署调用说明:</span>
            </div>
            <p>
              在 GitHub Pages / Netlify 上运行时，只需点击上方齿轮设置填写 API Key，即可免后端直接调用 Gemini 或 DeepSeek 大模型！
            </p>
          </div>
        </div>

        {/* Right 7 Cols: Multi-turn Conversational AI Assistant Chat Window */}
        <div className="lg:col-span-7 bg-white border border-[#E0E0E0] rounded-lg p-6 shadow-2xs flex flex-col h-[560px] justify-between space-y-3">
          
          {/* Chat Window Header */}
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-[#2D3436]">
                AI 物理对话助手
              </h3>
              <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-600">
                {selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"}
              </span>
            </div>

            <button
              onClick={handleClearHistory}
              className="text-xs text-slate-400 hover:text-red-500 transition flex items-center gap-1 font-mono"
              title="清空对话历史"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清空</span>
            </button>
          </div>

          {/* Chat Message Scrollable Container */}
          <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-200"
          >
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* Avatar Icon */}
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  msg.sender === "user"
                    ? "bg-[#1E1E1E] text-white"
                    : "bg-teal-600 text-white"
                }`}>
                  {msg.sender === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Message Bubble */}
                <div className={`max-w-[85%] rounded-lg p-3.5 text-xs space-y-1.5 ${
                  msg.sender === "user"
                    ? "bg-slate-900 text-white rounded-tr-none"
                    : "bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none"
                }`}>
                  <div className="flex items-center justify-between gap-4 text-[10px] opacity-75 border-b border-slate-200/20 pb-1">
                    <span className="font-mono">{msg.sender === "user" ? "提问者" : msg.modelUsed || "AI 智算助手"}</span>
                    <span className="font-mono">{msg.timestamp}</span>
                  </div>

                  <div className="whitespace-pre-wrap leading-relaxed font-sans text-xs">
                    {msg.text}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 items-center text-xs text-slate-500 py-2">
                <div className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center animate-spin">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce [animation-delay:0.4s]" />
                  <span className="font-mono text-[11px] text-slate-600 ml-1">
                    {selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"} 正在思考与回答...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Chat Input Area */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            {chatError && (
              <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded flex items-center justify-between">
                <span>{chatError}</span>
                <span className="text-[10px] underline cursor-pointer" onClick={() => setShowSettingsModal(true)}>
                  配置 API Key ⚙️
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="向大模型提问高尔顿板物理碰撞、中心极限定理或二项分布..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendMessage();
                }}
                disabled={isLoading}
                className="flex-1 bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-xs text-slate-800 focus:outline-hidden focus:border-teal-500 disabled:opacity-50"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={isLoading || !inputMessage.trim()}
                className="px-4 py-2.5 bg-[#1E1E1E] hover:bg-black text-white rounded text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>发送</span>
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
