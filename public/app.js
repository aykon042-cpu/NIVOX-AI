const chat = document.querySelector("#chat");
const form = document.querySelector("#composer");
const input = document.querySelector("#message");
const provider = document.querySelector("#provider");
const send = document.querySelector("#send");
const status = document.querySelector("#status");
const clear = document.querySelector("#clear");

let history = [];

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

async function checkStatus() {
  try {
    const response = await fetch("/api/status");
    const data = await response.json();
    const ready = data.openaiConfigured || data.anthropicConfigured;
    status.textContent = ready ? "Servidor conectado" : "Configure uma API";
  } catch {
    status.textContent = "Servidor indisponível";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || send.disabled) return;

  const chosen = provider.value;
  history.push({ role: "user", content });
  addMessage("user", content);
  input.value = "";
  send.disabled = true;
  send.textContent = "…";

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: chosen, messages: history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível obter resposta.");
    history.push({ role: "assistant", content: data.reply });
    addMessage("assistant", data.reply);
  } catch (error) {
    const message = `Erro: ${error.message}`;
    addMessage("assistant", message);
    history.pop();
  } finally {
    send.disabled = false;
    send.textContent = "Enviar";
    input.focus();
  }
});

clear.addEventListener("click", () => {
  history = [];
  chat.innerHTML = '<div class="welcome"><div class="orb">✦</div><h2>O que vamos criar hoje?</h2><p>Escolha um provedor e envie sua primeira mensagem.</p></div>';
  input.focus();
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 150) + "px";
});

checkStatus();
