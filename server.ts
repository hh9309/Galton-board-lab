import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  } catch (err) {
    console.warn("Gemini client initialization warning:", err);
  }
}

// API Route for AI Physics & Statistics Insights
app.post("/api/ai-insight", async (req, res) => {
  try {
    const { n, p, ballCount, mode, empiricalMean, empiricalStd, theoreticalMean, theoreticalStd, skewness, customPrompt } = req.body;

    // Rule-based diagnostic check fallback or context enhancer
    const ruleAlerts: string[] = [];
    const np = n * p;
    const nq = n * (1 - p);

    if (np < 5 || nq < 5) {
      ruleAlerts.push(
        `拉普拉斯中心极限定理适用条件不满足：np = ${np.toFixed(2)}, n(1-p) = ${nq.toFixed(2)}。当 np < 5 或 n(1-p) < 5 时，二项分布呈现明显偏态，直接采用正态连续分布拟合会产生较大尾部误差。`
      );
    }
    if (ballCount < 300) {
      ruleAlerts.push(`样本容量小 (N = ${ballCount} < 300)，受大数定律(LLN)采样涨落影响，经验直方图可能波动较大。`);
    }

    if (!process.env.GEMINI_API_KEY || !ai) {
      // Return smart local rule-based insight when API key is not configured
      return res.json({
        success: true,
        source: "local-rule-engine",
        insight: {
          summary: `高尔顿板物理与统计诊断报告 (${n}层, p=${p})`,
          cltValidity: np >= 5 && nq >= 5 ? "良好满足 (np >= 5 & n(1-p) >= 5)" : "存在偏态风险 (np < 5 或 n(1-p) < 5)",
          details: ruleAlerts.length > 0 ? ruleAlerts.join("\n\n") : "当前参数配置下，小球下落的随机伯努利过程能极好地收敛至标准正态分布曲线，分布对称性极佳。",
          recommendation: np < 5 || nq < 5 
            ? "建议将钉子层数 n 提高至 20 以上，或调节倾斜角使碰撞概率 p 接近 0.5。"
            : "可尝试增加小球总量至 5000+ 以降低经验均值的抽样标准误差，观察拟合优度 χ² 检验表现。",
        },
      });
    }

    const systemPrompt = `你是一位严谨的物理学与概率统计学教授，专门解答高尔顿板(Galton Board)、伯努利试验、二项分布与正态分布收敛(中心极限定理)相关科学问题。
请用专业、淡雅、逻辑清晰的中文回答。结构包含：1. 物理/统计现象诊断 2. 数学本质解析 3. 优化与实验建议。`;

    const userPromptText = `
高尔顿板当前物理与统计参数：
- 钉子层数 n: ${n}
- 碰撞右偏概率 p: ${p}
- 小球总数 N: ${ballCount}
- 碰撞模式: ${mode || "标准弹性碰撞"}
- 经验均值/理论均值: ${empiricalMean?.toFixed(3) ?? "N/A"} / ${theoreticalMean?.toFixed(3) ?? "N/A"}
- 经验标准差/理论标准差: ${empiricalStd?.toFixed(3) ?? "N/A"} / ${theoreticalStd?.toFixed(3) ?? "N/A"}
- 偏度 (Skewness): ${skewness?.toFixed(3) ?? "N/A"}
${customPrompt ? `用户特定提问: "${customPrompt}"` : "请根据以上参数，对当前实验的伯努利收敛性、正态近似质量及物理异常进行深度诊断。"}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPromptText,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      },
    });

    return res.json({
      success: true,
      source: "gemini-3.6-flash",
      insight: {
        summary: `AI 物理与统计智能诊断 (Gemini 3.6 Flash)`,
        cltValidity: np >= 5 && nq >= 5 ? "满足正态近似条件" : "正态近似条件受限",
        details: response.text || "未能获取诊断内容。",
        recommendation: ruleAlerts.length > 0 ? ruleAlerts[0] : "继续探索不同层数与非对称碰撞模式下的极限分布。",
      },
    });
  } catch (error: any) {
    console.error("AI Insight Error:", error);
    return res.status(500).json({
      success: false,
      error: error?.message || "AI 诊断接口异常",
    });
  }
});

async function startServer() {
  // Serve Vite in dev mode or static in prod mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Galton Lab Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
