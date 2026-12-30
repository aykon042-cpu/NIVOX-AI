const AdmZip = require("adm-zip");

function analyzeApk(buffer) {
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries();

  if (!entries.length) {
    throw new Error("APK vazio ou inválido.");
  }

  if (entries.length > 20000) {
    throw new Error("APK contém arquivos demais para esta versão.");
  }

  let totalSize = 0;

  const files = entries.map(entry => {
    const size = Number(entry.header.size || 0);
    totalSize += size;

    return {
      name: entry.entryName,
      size,
      directory: entry.isDirectory
    };
  });

  if (totalSize > 1024 * 1024 * 1024) {
    throw new Error("Conteúdo descompactado excede o limite de 1 GB.");
  }

  const libraries = files.filter(f =>
    /(^|\/)lib\/.*\.so$/i.test(f.name)
  );

  const dex = files.filter(f =>
    /^classes\d*\.dex$/i.test(f.name.split("/").pop())
  );

  const assets = files.filter(f =>
    f.name.startsWith("assets/")
  );

  const resources = files.filter(f =>
    f.name.startsWith("res/")
  );

  const manifestEntry = entries.find(e =>
    e.entryName === "AndroidManifest.xml"
  );

  let manifest = {
    found: Boolean(manifestEntry),
    format: "não identificado",
    content: null
  };

  if (manifestEntry) {
    const data = manifestEntry.getData();

    if (data.length <= 4 * 1024 * 1024) {
      const text = data.toString("utf8");

      if (text.trimStart().startsWith("<")) {
        manifest.format = "XML legível";
        manifest.content = text.slice(0, 100000);
      } else {
        manifest.format = "XML binário Android (AXML)";
      }
    }
  }

  return {
    validZip: true,
    totalFiles: files.length,
    totalUncompressedBytes: totalSize,
    libraries,
    dex,
    assetsCount: assets.length,
    resourcesCount: resources.length,
    manifest,
    files: files.slice(0, 500)
  };
}

module.exports = { analyzeApk };
