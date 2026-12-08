(() => {
  diffPills.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.diff === state.difficulty && !state.finished) return;
      startNewGame(null, btn.dataset.diff);
    });
  });

  notesBtn.addEventListener("click", () => {
    if (isPaused) return;
    state.notesMode = !state.notesMode;
    persist();
    renderAll();
  });

  document.getElementById("eraseBtn").addEventListener("click", () => {
    if (state.finished || isPaused) return;
    const [r, c] = state.selected;
    if (state.initial[r][c] !== 0) return;
    state.board[r][c] = 0;
    state.notes[r][c] = [];
    persist();
    renderAll();
  });

  document.getElementById("undoBtn").addEventListener("click", () => {
    if (state.finished || isPaused || state.history.length === 0) return;
    const last = state.history.pop();
    state.board[last.r][last.c] = last.prevVal;
    state.notes[last.r][last.c] = last.prevNotes;
    persist();
    renderAll();
  });

  document.getElementById("hintBtn").addEventListener("click", () => {
    if (state.finished || isPaused) return;
    const [r, c] = state.selected;
    if (state.initial[r][c] !== 0) return;
    if (state.board[r][c] === state.solution[r][c]) return;
    state.board[r][c] = state.solution[r][c];
    state.notes[r][c] = [];
    state.hintsUsed++;
    clearRelatedNotes(r, c, state.solution[r][c]);
    triggerCompletionWave(r, c);
    if (checkWin()) finishGame(true);
    else {
      persist();
      renderAll();
    }
  });

  timerBoxEl.addEventListener("click", () => setPaused(!isPaused));
  document.getElementById("resumeBtn").addEventListener("click", () => setPaused(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state && !state.finished) setPaused(true);
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    persist();
    const payload = JSON.stringify(progress, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sudoku-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Прогресс сохранён в файл");
  });

  const importFileInput = document.getElementById("importFileInput");
  document.getElementById("importBtn").addEventListener("click", () => {
    importFileInput.value = "";
    importFileInput.click();
  });

  importFileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (typeof parsed !== "object" || parsed === null || typeof parsed.totalScore !== "number") {
          showToast("Неверный формат файла");
          return;
        }
        progress.totalScore = parsed.totalScore || 0;
        progress.wins = parsed.wins || 0;
        if (parsed.soundEnabled !== undefined) progress.soundEnabled = Boolean(parsed.soundEnabled);
        progress.stats = { ...createDefaultStats(), ...(parsed.stats || {}) };
        if (!Array.isArray(progress.stats.historyLog)) progress.stats.historyLog = [];
        progress.activeGame = parsed.activeGame || null;

        saveProgress(progress);
        updateSoundBtn();
        updateRankHeader();
        openStatsModal();

        if (progress.activeGame && !progress.activeGame.finished) {
          state = progress.activeGame;
          isPaused = false;
          pauseOverlayEl.classList.add("hidden");
          setActiveDiffPill(state.difficulty);
          syncUrl(state.seed, state.difficulty);
          startTimer();
          renderAll();
        }
        showToast("Прогресс восстановлен");
      } catch {
        showToast("Ошибка чтения файла");
      }
    };
    reader.readAsText(file);
  });

  document.addEventListener("keydown", (e) => {
    if (!state || state.finished || isPaused) return;
    if (e.key >= "1" && e.key <= "9") handleNumberInput(Number(e.key));
    if (e.key === "Backspace" || e.key === "Delete") document.getElementById("eraseBtn").click();
    if (e.key.toLowerCase() === "n") notesBtn.click();
  });

  updateSoundBtn();

  const currentParams = getUrlParams();
  if (currentParams.seed) {
    if (
      progress.activeGame &&
      progress.activeGame.seed === currentParams.seed &&
      (!currentParams.diff || progress.activeGame.difficulty === currentParams.diff)
    ) {
      state = progress.activeGame;
      setActiveDiffPill(state.difficulty);
      startTimer();
      renderAll();
    } else {
      startNewGame(currentParams.seed, currentParams.diff || "medium");
    }
  } else if (progress.activeGame && !progress.activeGame.finished) {
    state = progress.activeGame;
    setActiveDiffPill(state.difficulty);
    syncUrl(state.seed, state.difficulty);
    startTimer();
    renderAll();
  } else {
    startNewGame();
  }

  if ("serviceWorker" in navigator && (window.location.protocol === "http:" || window.location.protocol === "https:")) {
    window.addEventListener("load", async () => {
      try {
        const scriptEl = document.querySelector('script[src$="events.js"]');
        const swUrl = scriptEl ? new URL("../sw.js", scriptEl.src).href : "./sw.js";
        await navigator.serviceWorker.register(swUrl);
      } catch {}
    });
  }
})();