require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function cleanMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 12000) }));
}

async function askOpenAI(messages) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY não configurada no arquivo .env.");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      messages,
      temperature: 0.7
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || `OpenAI respondeu com HTTP ${response.status}`);
  }
  return data.choices?.[0]?.message?.content || "Não recebi uma resposta em texto.";
}

async function askClaude(messages) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY não configurada no arquivo .env.");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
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
  if (!response.ok) {
    throw new Error(data.error?.message || `Anthropic respondeu com HTTP ${response.status}`);
  }
  return (data.content || []).filter((part) => part.type === "text").map((part) => part.text).join("\n")
    || "Não recebi uma resposta em texto.";
}

app.get("/api/status", (_req, res) => {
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
    res.status(502).json({ error: error.message || "Falha ao consultar o provedor." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`NIVOX AI disponível em http://localhost:${PORT}`);
});
