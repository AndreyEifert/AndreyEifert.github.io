(() => {
  function renderPngIcon(size) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#0e0e0e";
    ctx.fillRect(0, 0, size, size);

    const pad = Math.round(size * 0.11);
    const box = size - pad * 2;
    ctx.fillStyle = "#171717";
    ctx.fillRect(pad, pad, box, box);

    ctx.strokeStyle = "#686868";
    ctx.lineWidth = Math.max(2, Math.round(size * 0.022));
    ctx.strokeRect(pad, pad, box, box);

    const cell = box / 3;
    ctx.fillStyle = "#9a4d12";
    ctx.fillRect(pad + cell, pad + cell, cell, cell);

    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(pad + cell * i, pad);
      ctx.lineTo(pad + cell * i, pad + box);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pad, pad + cell * i);
      ctx.lineTo(pad + box, pad + cell * i);
      ctx.stroke();
    }

    ctx.font = `800 ${Math.round(size * 0.16)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f2f2f2";
    ctx.fillText("9", pad + cell * 0.5, pad + cell * 0.53);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("4", pad + cell * 1.5, pad + cell * 1.53);
    ctx.fillStyle = "#ff9944";
    ctx.fillText("7", pad + cell * 2.5, pad + cell * 2.53);

    return canvas.toDataURL("image/png");
  }

  const icon192 = renderPngIcon(192);
  const icon512 = renderPngIcon(512);

  const manifestData = {
    name: "Судоку — Тёмная классика",
    short_name: "Судоку",
    start_url: location.href.split("?")[0],
    display: "standalone",
    orientation: "portrait",
    background_color: "#0e0e0e",
    theme_color: "#0e0e0e",
    icons: [
      { src: icon192, sizes: "192x192", type: "image/png", purpose: "any maskable" },
      { src: icon512, sizes: "512x512", type: "image/png", purpose: "any maskable" }
    ]
  };

  const manifestLink = document.querySelector('link[rel="manifest"]');
  if (manifestLink) {
    const blob = new Blob([JSON.stringify(manifestData)], { type: "application/manifest+json" });
    manifestLink.href = URL.createObjectURL(blob);
  }

  let deferredPrompt = null;
  const installBtn = document.getElementById("installBtn");

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.classList.remove("hidden");
  });

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        installBtn.classList.add("hidden");
      }
      deferredPrompt = null;
    });
  }

  window.addEventListener("appinstalled", () => {
    if (installBtn) installBtn.classList.add("hidden");
    showToast("Приложение установлено");
  });
})();