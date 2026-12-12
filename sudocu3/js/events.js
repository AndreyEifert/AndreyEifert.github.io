(() => {
  const autoNotesBtnEl = document.getElementById("autoNotesBtn");
  const baseRewardEl = document.getElementById("baseRewardBadge");

  function canPlaceCandidate(board, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (board[row][i] === num || board[i][col] === num) return false;
    }
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (board[br + r][bc + c] === num) return false;
      }
    }
    return true;
  }

  function fillAllCandidates() {
    if (!state || state.finished || isPaused) return;
    const changes = [];

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (state.board[r][c] !== 0) continue;
        const candidates = [];
        for (let n = 1; n <= 9; n++) {
          if (canPlaceCandidate(state.board, r, c, n)) candidates.push(n);
        }
        changes.push({
          r,
          c,
          prevVal: 0,
          prevNotes: [...state.notes[r][c]]
        });
        state.notes[r][c] = candidates;
      }
    }

    if (changes.length === 0) return;

    state.history.push({ batch: changes });
    state.autoCandidatesUsed = true;
    vibrate(18);
    playSound("line");
    persist();
    renderAll();
    showToast("Кандидаты расставлены (очки за игру ÷2)");
  }

  let lastTrackedSeed = null;
  let lastTrackedPts = null;

  function triggerRewardPenaltyAnim(diffText) {
    if (!baseRewardEl) return;
    baseRewardEl.classList.remove("penalty-flash");
    void baseRewardEl.offsetWidth;
    baseRewardEl.classList.add("penalty-flash");

    const pop = document.createElement("span");
    pop.className = "reward-delta-pop";
    pop.textContent = diffText;
    baseRewardEl.appendChild(pop);
    setTimeout(() => pop.remove(), 900);
  }

  const origRenderAll = renderAll;
  renderAll = function () {
    origRenderAll();
    if (!state) return;
    const halved = Boolean(state.autoCandidatesUsed);
    if (baseRewardEl) {
      const basePts = getBaseMatchScore(
        state.difficulty,
        halved,
        state.mistakes || 0,
        state.hintsUsed || 0
      );
      baseRewardEl.textContent = halved ? `Награда: ${basePts} (÷2)` : `Награда: ${basePts}`;
      baseRewardEl.classList.toggle("halved", halved || basePts < (BASE_SCORE_MAP[state.difficulty] || 100));

      if (lastTrackedSeed === state.seed && lastTrackedPts !== null && basePts < lastTrackedPts) {
        const delta = basePts - lastTrackedPts;
        triggerRewardPenaltyAnim(`${delta}`);
      }
      lastTrackedSeed = state.seed;
      lastTrackedPts = basePts;
    }
  };

  if (autoNotesBtnEl) {
    autoNotesBtnEl.addEventListener("click", fillAllCandidates);
  }

  const statsTabs = document.querySelectorAll(".stats-tab");
  const gamesLogListEl = document.getElementById("gamesLogList");
  const titlesListEl = document.getElementById("titlesList");

  statsTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      statsTabs.forEach((t) => {
        const isActive = t.dataset.tab === target;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });
      if (gamesLogListEl) gamesLogListEl.classList.toggle("hidden", target !== "history");
      if (titlesListEl) titlesListEl.classList.toggle("hidden", target !== "titles");
    });
  });

  const resetBtn = document.getElementById("resetStatsBtn");
  let resetTimer = null;
  if (resetBtn) {
    resetBtn.addEventListener("click", (e) => {
      e.stopImmediatePropagation();
      if (!resetBtn.classList.contains("confirming")) {
        resetBtn.classList.add("confirming");
        showToast("Нажмите корзину ещё раз для сброса");
        resetTimer = setTimeout(() => resetBtn.classList.remove("confirming"), 3500);
        return;
      }
      clearTimeout(resetTimer);
      progress.totalScore = 0;
      progress.wins = 0;
      progress.stats = createDefaultStats();
      saveProgress(progress);
      resetBtn.classList.remove("confirming");
      updateRankHeader();
      openStatsModal();
      showToast("Статистика обнулена");
    }, true);
  }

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
    if (Array.isArray(last.batch)) {
      last.batch.forEach((item) => {
        state.board[item.r][item.c] = item.prevVal;
        state.notes[item.r][item.c] = item.prevNotes;
      });
    } else {
      state.board[last.r][last.c] = last.prevVal;
      state.notes[last.r][last.c] = last.prevNotes;
    }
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