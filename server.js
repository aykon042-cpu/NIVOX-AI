require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const REQUEST_TIMEOUT_MS = 60_000;

app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "public")));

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

async function askOpenAI(messages) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("Configure OPENAI_API_KEY no arquivo .env.");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      messages,
      temperature: 0.7
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(providerError(data, response.status, "OpenAI"));
  return data.choices?.[0]?.message?.content || "Não recebi uma resposta em texto.";
}

async function askClaude(messages) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Configure ANTHROPIC_API_KEY no arquivo .env.");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
      max_tokens: 1200,
      messages: messages.map(({ role, content }) => ({ role, content }))
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(providerError(data, response.status, "Anthropic"));
  return (data.content || [])
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n") || "Não recebi uma resposta em texto.";
}

app.get("/api/status", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
    anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  const provider = req.body?.provider;
  const messages = cleanMessages(req.body?.messages);

  if (!["openai", "claude"].includes(provider)) {
    return res.status(400).json({ error: "Escolha um provedor válido." });
  }

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Envie uma mensagem válida." });
  }

  try {
    const reply = provider === "openai"
      ? await askOpenAI(messages)
      : await askClaude(messages);
    res.json({ reply });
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
