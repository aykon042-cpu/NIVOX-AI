const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const provider = document.querySelector("#provider");
const send = document.querySelector("#send");
const status = document.querySelector("#status");
const clear = document.querySelector("#clear");

let history = [];
let sending = false;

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
}

async function checkStatus() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) throw new Error("Status indisponível");
    const data = await response.json();
    const openaiOption = provider.querySelector('option[value="openai"]');
    const claudeOption = provider.querySelector('option[value="claude"]');
    openaiOption.disabled = !data.openaiConfigured;
    claudeOption.disabled = !data.anthropicConfigured;
    if (!data.openaiConfigured && data.anthropicConfigured) provider.value = "claude";
    if (data.openaiConfigured && !data.anthropicConfigured) provider.value = "openai";
    status.textContent = data.openaiConfigured || data.anthropicConfigured
      ? "API configurada"
      : "Configure uma API no .env";
    status.dataset.ready = String(data.openaiConfigured || data.anthropicConfigured);
  } catch {
    status.textContent = "Servidor indisponível";
    status.dataset.ready = "false";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || sending) return;

  const chosen = provider.value;
  const requestMessages = [...history, { role: "user", content }];
  addMessage("user", content);
  input.value = "";
  input.style.height = "auto";
  setSending(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: chosen, messages: requestMessages })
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
  chat.innerHTML = '<div class="welcome"><div class="orb">✦</div><h2>O que vamos criar hoje?</h2><p>Escolha um provedor e envie sua primeira mensagem.</p></div>';
  input.focus();
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
});

checkStatus();
