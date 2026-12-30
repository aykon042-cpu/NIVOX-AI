const form = document.getElementById("apkForm");
const fileInput = document.getElementById("apkFile");
const statusBox = document.getElementById("status");
const resultBox = document.getElementById("result");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = fileInput.files[0];
  if (!file) {
    statusBox.textContent = "Selecione um APK.";
    return;
  }

  const data = new FormData();
  data.append("apk", file);

  statusBox.textContent = "Analisando estrutura...";
  resultBox.textContent = "";

  try {
    const response = await fetch("/api/apk/analyze", {
      method: "POST",
      body: data
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Falha na análise.");
    }

    statusBox.textContent = "Análise concluída.";
    resultBox.textContent = JSON.stringify(result, null, 2);
  } catch (error) {
    statusBox.textContent = "Erro na análise.";
    resultBox.textContent = error.message;
  }
});
