// Browser LLM Integration Service for Gemini & DeepSeek Models

export type SelectedModel = "gemini-3-flash" | "deepseek-v4-pro";

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  modelUsed?: string;
  cltValidity?: string;
}

const API_KEY_STORAGE_KEY = "galton_lab_ai_api_key";
const MODEL_CHOICE_STORAGE_KEY = "galton_lab_selected_model";

export function getStoredApiKey(): string {
  return localStorage.getItem(API_KEY_STORAGE_KEY) || "";
}

export function saveStoredApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
}

export function getStoredModel(): SelectedModel {
  const model = localStorage.getItem(MODEL_CHOICE_STORAGE_KEY) as SelectedModel;
  return model || "gemini-3-flash";
}

export function saveStoredModel(model: SelectedModel): void {
  localStorage.setItem(MODEL_CHOICE_STORAGE_KEY, model);
}

// Call Gemini API directly from browser
async function callGeminiApi(
  apiKey: string,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: `${systemPrompt}\n\n[用户提问与高尔顿板实验上下文]: ${userMessage}` }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024
      }
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Gemini API 请求失败 (HTTP ${response.status})`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini 返回了空数据");
  }

  return text;
}

// Call DeepSeek API directly from browser
async function callDeepSeekApi(
  apiKey: string,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  const url = "https://api.deepseek.com/v1/chat/completions";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      temperature: 0.7,
      max_tokens: 1024
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `DeepSeek API 请求失败 (HTTP ${response.status})`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("DeepSeek 返回了空数据");
  }

  return text;
}

export async function askLLMAssistant(
  model: SelectedModel,
  apiKey: string,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  if (model === "gemini-3-flash") {
    return await callGeminiApi(apiKey, systemPrompt, userMessage);
  } else if (model === "deepseek-v4-pro") {
    return await callDeepSeekApi(apiKey, systemPrompt, userMessage);
  }

  throw new Error("未知的模型选择");
}
