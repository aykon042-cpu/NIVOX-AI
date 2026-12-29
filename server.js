require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const REQUEST_TIMEOUT_MS = 60_000;

app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "public")));

function configuredModels(variable, fallback) {
  const models = (process.env[variable] || fallback)
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  return [...new Set(models)].slice(0, 20);
}

function cleanMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((message) =>
      message &&
      ["user", "assistant"].includes(message.role) &&
      typeof message.content === "string" &&
      message.content.trim()
    )
    .slice(-20)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 12_000)
    }));
}

function providerError(data, status, provider) {
  const message = data?.error?.message;
  if (typeof message === "string" && message.length < 500) return message;
  return `${provider} respondeu com HTTP ${status}.`;
}

function localEndpoint() {
  const raw = (process.env.LOCAL_AI_URL || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const loopback = ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
    if (!loopback || !["http:", "https:"].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function askOpenAI(messages, model, systemPrompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OpenAI não está configurada no arquivo .env.");

  const requestMessages = systemPrompt
    ? [{ role: "system", content: systemPrompt }, ...messages]
    : messages;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: requestMessages,
      temperature: 0.7
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(providerError(data, response.status, "OpenAI"));
  return data.choices?.[0]?.message?.content || "Não recebi uma resposta em texto.";
}

async function askClaude(messages, model, systemPrompt) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Anthropic não está configurada no arquivo .env.");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(providerError(data, response.status, "Anthropic"));
  return (data.content || [])
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n") || "Não recebi uma resposta em texto.";
}

// Adaptador local compatível com APIs OpenAI, como llama.cpp server.
// O endpoint precisa estar no próprio aparelho (loopback).
async function askLocal(messages, model, systemPrompt) {
  const endpoint = localEndpoint();
  if (!endpoint) {
    throw new Error("Configure LOCAL_AI_URL com o endereço local do motor de IA no arquivo .env.");
  }

  const headers = { "Content-Type": "application/json" };
  if (process.env.LOCAL_AI_API_KEY) {
    headers.Authorization = `Bearer ${process.env.LOCAL_AI_API_KEY}`;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers,
    body: JSON.stringify({
      model,
      messages: systemPrompt
        ? [{ role: "system", content: systemPrompt }, ...messages]
        : messages,
      temperature: 0.7,
      stream: false
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(providerError(data, response.status, "Motor local"));
  return data.choices?.[0]?.message?.content || "O motor local não retornou texto.";
}

app.get("/api/status", (_req, res) => {
  res.set("Cache-Control", "no-store");
  const openaiConfigured = Boolean(process.env.OPENAI_API_KEY);
  const anthropicConfigured = Boolean(process.env.ANTHROPIC_API_KEY);
  const localConfigured = Boolean(localEndpoint());
  res.json({
    openaiConfigured,
    anthropicConfigured,
    localConfigured,
    models: {
      openai: openaiConfigured
        ? configuredModels("OPENAI_MODELS", process.env.OPENAI_MODEL || "gpt-4.1-mini")
        : [],
      claude: anthropicConfigured
        ? configuredModels("ANTHROPIC_MODELS", process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest")
        : [],
      local: localConfigured
        ? configuredModels("LOCAL_AI_MODELS", process.env.LOCAL_AI_MODEL || "local-model")
        : []
    }
  });
});

app.post("/api/chat", async (req, res) => {
  const provider = req.body?.provider;
  const messages = cleanMessages(req.body?.messages);
  const systemPrompt = typeof req.body?.systemPrompt === "string"
    ? req.body.systemPrompt.trim().slice(0, 3000)
    : "";

  if (!["openai", "claude", "local"].includes(provider)) {
    return res.status(400).json({ error: "Escolha um provedor válido." });
  }
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Envie uma mensagem válida." });
  }

  const modelVariable = provider === "openai" ? "OPENAI_MODELS"
    : provider === "claude" ? "ANTHROPIC_MODELS" : "LOCAL_AI_MODELS";
  const fallbackModel = provider === "openai" ? (process.env.OPENAI_MODEL || "gpt-4.1-mini")
    : provider === "claude" ? (process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest")
      : (process.env.LOCAL_AI_MODEL || "local-model");
  const modelList = provider === "local" && !localEndpoint()
    ? []
    : configuredModels(modelVariable, fallbackModel);
  const model = typeof req.body?.model === "string" ? req.body.model : modelList[0];

  if (!modelList.includes(model)) {
    return res.status(400).json({
      error: provider === "local"
        ? "Motor local não configurado. Configure LOCAL_AI_URL no .env."
        : "Modelo não permitido. Confira a lista no .env."
    });
  }

  try {
    const reply = provider === "openai"
      ? await askOpenAI(messages, model, systemPrompt)
      : provider === "claude"
        ? await askClaude(messages, model, systemPrompt)
        : await askLocal(messages, model, systemPrompt);
    res.json({ reply, model, provider });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    const message = timedOut
      ? "O provedor demorou demais para responder. Tente novamente."
      : (error.message || "Falha ao consultar o provedor.");
    res.status(502).json({ error: message });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "O corpo da requisição não contém JSON válido." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "A requisição é muito grande." });
  }
  res.status(500).json({ error: "Erro interno do servidor." });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`NIVOX AI disponível em http://127.0.0.1:${PORT}`);
});
