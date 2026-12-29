const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const provider = document.querySelector("#provider");
const model = document.querySelector("#model");
const systemPrompt = document.querySelector("#systemPrompt");
const send = document.querySelector("#send");
const status = document.querySelector("#status");
const clear = document.querySelector("#clear");

let history = [];
let sending = false;
let availableModels = { openai: [], claude: [], local: [] };

function addMessage(role, content) {
  const welcome = chat.querySelector(".welcome");
  if (welcome) welcome.remove();

  const bubble = document.createElement("article");
  bubble.className = `msg ${role}`;
  const label = document.createElement("small");
  label.textContent = role === "user" ? "Você" : "NIVOX AI";
  const body = document.createElement("div");
  body.textContent = content;
  bubble.append(label, body);
  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
}

function setSending(value) {
  sending = value;
  send.disabled = value;
  send.textContent = value ? "Respondendo…" : "Enviar";
  input.disabled = value;
  provider.disabled = value;
  model.disabled = value || !availableModels[provider.value]?.length;
}

function refreshModels() {
  const models = availableModels[provider.value] || [];
  model.replaceChildren();

  if (!models.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Nenhum modelo configurado";
    model.append(option);
    model.disabled = true;
    return;
  }

  for (const modelName of models) {
    const option = document.createElement("option");
    option.value = modelName;
    option.textContent = modelName;
    model.append(option);
  }
  model.disabled = sending;
}

async function checkStatus() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) throw new Error("Status indisponível");
    const data = await response.json();

    availableModels = data.models || { openai: [], claude: [], local: [] };
    provider.querySelector('option[value="openai"]').disabled = !data.openaiConfigured;
    provider.querySelector('option[value="claude"]').disabled = !data.anthropicConfigured;
    provider.querySelector('option[value="local"]').disabled = !data.localConfigured;

    const configured = [
      data.openaiConfigured,
      data.anthropicConfigured,
      data.localConfigured
    ];
    if (!configured[provider.selectedIndex]) {
      const firstReady = ["openai", "claude", "local"].find((name) =>
        availableModels[name]?.length
      );
      if (firstReady) provider.value = firstReady;
    }

    refreshModels();
    const readyCount = configured.filter(Boolean).length;
    status.textContent = readyCount
      ? `${readyCount} modo(s) configurado(s)`
      : "Configure um provedor ou motor local";
    status.dataset.ready = String(readyCount > 0);
  } catch {
    status.textContent = "Servidor indisponível";
    status.dataset.ready = "false";
  }
}

provider.addEventListener("change", refreshModels);

try {
  systemPrompt.value = localStorage.getItem("nivox-system-prompt") || "";
} catch {
  systemPrompt.value = "";
}

systemPrompt.addEventListener("change", () => {
  try {
    localStorage.setItem("nivox-system-prompt", systemPrompt.value.slice(0, 3000));
  } catch {
    // O chat continua funcionando mesmo se o navegador bloquear o armazenamento.
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || sending) return;

  if (!model.value) {
    addMessage("assistant", "Esse modo ainda não está configurado. Confira o arquivo .env.");
    return;
  }

  const chosen = provider.value;
  const chosenModel = model.value;
  const requestMessages = [...history, { role: "user", content }];
  addMessage("user", content);
  input.value = "";
  input.style.height = "auto";
  setSending(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: chosen,
        model: chosenModel,
        systemPrompt: systemPrompt.value.trim(),
        messages: requestMessages
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Não foi possível obter resposta.");
    history = [...requestMessages, { role: "assistant", content: data.reply }];
    addMessage("assistant", data.reply);
  } catch (error) {
    addMessage("assistant", `Não consegui responder: ${error.message}`);
  } finally {
    setSending(false);
    input.focus();
  }
});

clear.addEventListener("click", () => {
  if (sending) return;
  history = [];
  chat.innerHTML = '<div class="welcome"><div class="orb" aria-hidden="true">✦</div><h2>O que vamos criar hoje?</h2><p>Escolha um modo de IA para começar.</p></div>';
  input.focus();
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
});

checkStatus();
