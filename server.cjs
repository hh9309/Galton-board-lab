var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json({ limit: "5mb" }));
var ai = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new import_genai.GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  } catch (err) {
    console.warn("Gemini client initialization warning:", err);
  }
}
app.post("/api/ai-insight", async (req, res) => {
  try {
    const { n, p, ballCount, mode, empiricalMean, empiricalStd, theoreticalMean, theoreticalStd, skewness, customPrompt } = req.body;
    const ruleAlerts = [];
    const np = n * p;
    const nq = n * (1 - p);
    if (np < 5 || nq < 5) {
      ruleAlerts.push(
        `\u62C9\u666E\u62C9\u65AF\u4E2D\u5FC3\u6781\u9650\u5B9A\u7406\u9002\u7528\u6761\u4EF6\u4E0D\u6EE1\u8DB3\uFF1Anp = ${np.toFixed(2)}, n(1-p) = ${nq.toFixed(2)}\u3002\u5F53 np < 5 \u6216 n(1-p) < 5 \u65F6\uFF0C\u4E8C\u9879\u5206\u5E03\u5448\u73B0\u660E\u663E\u504F\u6001\uFF0C\u76F4\u63A5\u91C7\u7528\u6B63\u6001\u8FDE\u7EED\u5206\u5E03\u62DF\u5408\u4F1A\u4EA7\u751F\u8F83\u5927\u5C3E\u90E8\u8BEF\u5DEE\u3002`
      );
    }
    if (ballCount < 300) {
      ruleAlerts.push(`\u6837\u672C\u5BB9\u91CF\u5C0F (N = ${ballCount} < 300)\uFF0C\u53D7\u5927\u6570\u5B9A\u5F8B(LLN)\u91C7\u6837\u6DA8\u843D\u5F71\u54CD\uFF0C\u7ECF\u9A8C\u76F4\u65B9\u56FE\u53EF\u80FD\u6CE2\u52A8\u8F83\u5927\u3002`);
    }
    if (!process.env.GEMINI_API_KEY || !ai) {
      return res.json({
        success: true,
        source: "local-rule-engine",
        insight: {
          summary: `\u9AD8\u5C14\u987F\u677F\u7269\u7406\u4E0E\u7EDF\u8BA1\u8BCA\u65AD\u62A5\u544A (${n}\u5C42, p=${p})`,
          cltValidity: np >= 5 && nq >= 5 ? "\u826F\u597D\u6EE1\u8DB3 (np >= 5 & n(1-p) >= 5)" : "\u5B58\u5728\u504F\u6001\u98CE\u9669 (np < 5 \u6216 n(1-p) < 5)",
          details: ruleAlerts.length > 0 ? ruleAlerts.join("\n\n") : "\u5F53\u524D\u53C2\u6570\u914D\u7F6E\u4E0B\uFF0C\u5C0F\u7403\u4E0B\u843D\u7684\u968F\u673A\u4F2F\u52AA\u5229\u8FC7\u7A0B\u80FD\u6781\u597D\u5730\u6536\u655B\u81F3\u6807\u51C6\u6B63\u6001\u5206\u5E03\u66F2\u7EBF\uFF0C\u5206\u5E03\u5BF9\u79F0\u6027\u6781\u4F73\u3002",
          recommendation: np < 5 || nq < 5 ? "\u5EFA\u8BAE\u5C06\u9489\u5B50\u5C42\u6570 n \u63D0\u9AD8\u81F3 20 \u4EE5\u4E0A\uFF0C\u6216\u8C03\u8282\u503E\u659C\u89D2\u4F7F\u78B0\u649E\u6982\u7387 p \u63A5\u8FD1 0.5\u3002" : "\u53EF\u5C1D\u8BD5\u589E\u52A0\u5C0F\u7403\u603B\u91CF\u81F3 5000+ \u4EE5\u964D\u4F4E\u7ECF\u9A8C\u5747\u503C\u7684\u62BD\u6837\u6807\u51C6\u8BEF\u5DEE\uFF0C\u89C2\u5BDF\u62DF\u5408\u4F18\u5EA6 \u03C7\xB2 \u68C0\u9A8C\u8868\u73B0\u3002"
        }
      });
    }
    const systemPrompt = `\u4F60\u662F\u4E00\u4F4D\u4E25\u8C28\u7684\u7269\u7406\u5B66\u4E0E\u6982\u7387\u7EDF\u8BA1\u5B66\u6559\u6388\uFF0C\u4E13\u95E8\u89E3\u7B54\u9AD8\u5C14\u987F\u677F(Galton Board)\u3001\u4F2F\u52AA\u5229\u8BD5\u9A8C\u3001\u4E8C\u9879\u5206\u5E03\u4E0E\u6B63\u6001\u5206\u5E03\u6536\u655B(\u4E2D\u5FC3\u6781\u9650\u5B9A\u7406)\u76F8\u5173\u79D1\u5B66\u95EE\u9898\u3002
\u8BF7\u7528\u4E13\u4E1A\u3001\u6DE1\u96C5\u3001\u903B\u8F91\u6E05\u6670\u7684\u4E2D\u6587\u56DE\u7B54\u3002\u7ED3\u6784\u5305\u542B\uFF1A1. \u7269\u7406/\u7EDF\u8BA1\u73B0\u8C61\u8BCA\u65AD 2. \u6570\u5B66\u672C\u8D28\u89E3\u6790 3. \u4F18\u5316\u4E0E\u5B9E\u9A8C\u5EFA\u8BAE\u3002`;
    const userPromptText = `
\u9AD8\u5C14\u987F\u677F\u5F53\u524D\u7269\u7406\u4E0E\u7EDF\u8BA1\u53C2\u6570\uFF1A
- \u9489\u5B50\u5C42\u6570 n: ${n}
- \u78B0\u649E\u53F3\u504F\u6982\u7387 p: ${p}
- \u5C0F\u7403\u603B\u6570 N: ${ballCount}
- \u78B0\u649E\u6A21\u5F0F: ${mode || "\u6807\u51C6\u5F39\u6027\u78B0\u649E"}
- \u7ECF\u9A8C\u5747\u503C/\u7406\u8BBA\u5747\u503C: ${empiricalMean?.toFixed(3) ?? "N/A"} / ${theoreticalMean?.toFixed(3) ?? "N/A"}
- \u7ECF\u9A8C\u6807\u51C6\u5DEE/\u7406\u8BBA\u6807\u51C6\u5DEE: ${empiricalStd?.toFixed(3) ?? "N/A"} / ${theoreticalStd?.toFixed(3) ?? "N/A"}
- \u504F\u5EA6 (Skewness): ${skewness?.toFixed(3) ?? "N/A"}
${customPrompt ? `\u7528\u6237\u7279\u5B9A\u63D0\u95EE: "${customPrompt}"` : "\u8BF7\u6839\u636E\u4EE5\u4E0A\u53C2\u6570\uFF0C\u5BF9\u5F53\u524D\u5B9E\u9A8C\u7684\u4F2F\u52AA\u5229\u6536\u655B\u6027\u3001\u6B63\u6001\u8FD1\u4F3C\u8D28\u91CF\u53CA\u7269\u7406\u5F02\u5E38\u8FDB\u884C\u6DF1\u5EA6\u8BCA\u65AD\u3002"}
`;
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPromptText,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7
      }
    });
    return res.json({
      success: true,
      source: "gemini-3.6-flash",
      insight: {
        summary: `AI \u7269\u7406\u4E0E\u7EDF\u8BA1\u667A\u80FD\u8BCA\u65AD (Gemini 3.6 Flash)`,
        cltValidity: np >= 5 && nq >= 5 ? "\u6EE1\u8DB3\u6B63\u6001\u8FD1\u4F3C\u6761\u4EF6" : "\u6B63\u6001\u8FD1\u4F3C\u6761\u4EF6\u53D7\u9650",
        details: response.text || "\u672A\u80FD\u83B7\u53D6\u8BCA\u65AD\u5185\u5BB9\u3002",
        recommendation: ruleAlerts.length > 0 ? ruleAlerts[0] : "\u7EE7\u7EED\u63A2\u7D22\u4E0D\u540C\u5C42\u6570\u4E0E\u975E\u5BF9\u79F0\u78B0\u649E\u6A21\u5F0F\u4E0B\u7684\u6781\u9650\u5206\u5E03\u3002"
      }
    });
  } catch (error) {
    console.error("AI Insight Error:", error);
    return res.status(500).json({
      success: false,
      error: error?.message || "AI \u8BCA\u65AD\u63A5\u53E3\u5F02\u5E38"
    });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Galton Lab Server] running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
