const progress = loadProgress();
let state = null;
let timerInterval = null;
let isPaused = false;
let audioCtx = null;
let flashDelays = new Map();

const boardEl = document.getElementById("board");
const numpadEl = document.getElementById("numpad");
const rankBadgeEl = document.getElementById("rankBadge");
const rankProgressFillEl = document.getElementById("rankProgressFill");
const diffPills = document.querySelectorAll(".diff-pill");
const mistakesEl = document.getElementById("mistakesDisplay");
const timerEl = document.getElementById("timerDisplay");
const timerBoxEl = document.getElementById("timerBox");
const pauseOverlayEl = document.getElementById("pauseOverlay");
const notesBtn = document.getElementById("notesBtn");
const soundBtn = document.getElementById("soundBtn");
const soundOnIcon = document.getElementById("soundOnIcon");
const soundOffIcon = document.getElementById("soundOffIcon");

function vibrate(ms = 12) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function getAudioContext() {
  if (!progress.soundEnabled) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playTone(freq, duration = 0.08, type = "sine", volume = 0.08, delay = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  } catch {}
}

function playSound(kind) {
  if (!progress.soundEnabled) return;
  if (kind === "tap") playTone(440, 0.05, "sine", 0.05);
  else if (kind === "note") playTone(620, 0.045, "triangle", 0.045);
  else if (kind === "error") {
    playTone(190, 0.14, "sawtooth", 0.08, 0);
    playTone(150, 0.18, "sawtooth", 0.08, 0.08);
  } else if (kind === "line") {
    playTone(523.25, 0.1, "triangle", 0.08, 0);
    playTone(783.99, 0.16, "triangle", 0.09, 0.07);
  } else if (kind === "win") {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, i === 3 ? 0.42 : 0.16, "triangle", 0.13, i * 0.1);
    });
  }
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2200);
}

function updateSoundBtn() {
  const enabled = Boolean(progress.soundEnabled);
  soundBtn.setAttribute("aria-pressed", String(enabled));
  soundOnIcon.classList.toggle("hidden", !enabled);
  soundOffIcon.classList.toggle("hidden", enabled);
}

soundBtn.addEventListener("click", () => {
  progress.soundEnabled = !progress.soundEnabled;
  saveProgress(progress);
  updateSoundBtn();
  if (progress.soundEnabled) {
    playSound("line");
    showToast("Звук включён");
  } else {
    showToast("Звук выключен");
  }
});

function buildRelativeQuery(seed, difficulty) {
  const params = new URLSearchParams(window.location.search);
  params.set("seed", seed);
  params.set("diff", difficulty);
  return `?${params.toString()}`;
}

function syncUrl(seed, difficulty) {
  window.history.replaceState({}, "", buildRelativeQuery(seed, difficulty));
}

function getUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get("seed");
  const diff = params.get("diff");
  const validDiff = ["easy", "medium", "hard"].includes(diff) ? diff : null;
  return { seed, diff: validDiff };
}

function updateRankHeader() {
  const { current, next } = getTitleInfo(progress.totalScore);
  const nextText = next ? ` (до «${next.name}»: ${next.min - progress.totalScore})` : " (МАКС)";
  rankBadgeEl.textContent = `${current.name} • ${progress.totalScore} очк.${nextText}`;

  if (next) {
    const span = next.min - current.min;
    const gained = progress.totalScore - current.min;
    const pct = Math.min(100, Math.max(4, Math.round((gained / span) * 100)));
    rankProgressFillEl.style.width = `${pct}%`;
  } else {
    rankProgressFillEl.style.width = "100%";
  }
}

function persist() {
  progress.activeGame = state;
  saveProgress(progress);
}

function setActiveDiffPill(diff) {
  diffPills.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.diff === diff);
  });
}

function getSelectedDiff() {
  const active = document.querySelector(".diff-pill.active");
  return active ? active.dataset.diff : "medium";
}

function startNewGame(customSeed = null, customDiff = null) {
  const difficulty = customDiff || getSelectedDiff();
  const seed = customSeed || generateSeed();
  const { puzzle, solution } = generatePuzzle(seed, difficulty);

  state = {
    seed,
    difficulty,
    initial: puzzle.map((r) => [...r]),
    board: puzzle.map((r) => [...r]),
    solution,
    notes: Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [])),
    selected: [0 + 0, 0 + 0],
    notesMode: false,
    mistakes: 0,
    hintsUsed: 0,
    seconds: 0,
    history: [],
    finished: false
  };

  isPaused = false;
  pauseOverlayEl.classList.add("hidden");
  timerBoxEl.querySelector(".label").textContent = "Время ❚❚";
  setActiveDiffPill(difficulty);
  syncUrl(seed, difficulty);
  persist();
  startTimer();
  renderAll();
}

function setPaused(paused) {
  if (!state || state.finished) return;
  isPaused = paused;
  pauseOverlayEl.classList.toggle("hidden", !isPaused);
  timerBoxEl.querySelector(".label").textContent = isPaused ? "Время ▶" : "Время ❚❚";
  if (isPaused) persist();
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!state || state.finished || isPaused || document.hidden) return;
    state.seconds++;
    renderTimer();
    if (state.seconds % 5 === 0) persist();
  }, 1000);
}

function renderTimer() {
  const mins = String(Math.floor(state.seconds / 60)).padStart(2, "0");
  const secs = String(state.seconds % 60).padStart(2, "0");
  timerEl.textContent = `${mins}:${secs}`;
}

function hasConflict(board, row, col) {
  const val = board[row][col];
  if (val === 0) return false;
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === val) return true;
    if (i !== row && board[i][col] === val) return true;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const rr = br + r;
      const cc = bc + c;
      if ((rr !== row || cc !== col) && board[rr][cc] === val) return true;
    }
  }
  return false;
}

function triggerCompletionWave(row, col) {
  flashDelays.clear();
  const isCellValid = (r, c) => state.board[r][c] !== 0 && !hasConflict(state.board, r, c);
  let rowComplete = true;
  let colComplete = true;
  for (let i = 0; i < 9; i++) {
    if (!isCellValid(row, i)) rowComplete = false;
    if (!isCellValid(i, col)) colComplete = false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  let boxComplete = true;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (!isCellValid(br + r, bc + c)) boxComplete = false;
    }
  }
  const addCell = (r, c) => {
    const dist = Math.abs(r - row) + Math.abs(c - col);
    flashDelays.set(`${r},${c}`, dist * 28);
  };
  if (rowComplete) for (let c = 0; c < 9; c++) addCell(row, c);
  if (colComplete) for (let r = 0; r < 9; r++) addCell(r, col);
  if (boxComplete) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) addCell(br + r, bc + c);
    }
  }
  if (flashDelays.size > 0) playSound("line");
}

function renderBoard() {
  boardEl.innerHTML = "";
  const [sr, sc] = state.selected;
  const selectedVal = state.board[sr][sc];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      if (r === 2 || r === 5) cell.classList.add("border-bottom-thick");

      const val = state.board[r][c];
      const isGiven = state.initial[r][c] !== 0;

      if (isGiven) cell.classList.add("given");
      else if (val !== 0) cell.classList.add("user-val");

      const sameBox = Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3);
      if (r === sr || c === sc || sameBox) cell.classList.add("related");
      if (selectedVal !== 0 && val === selectedVal) cell.classList.add("same-number");
      if (r === sr && c === sc) cell.classList.add("selected");
      if (val !== 0 && hasConflict(state.board, r, c)) cell.classList.add("error");

      const delay = flashDelays.get(`${r},${c}`);
      if (delay !== undefined) {
        cell.classList.add("complete-flash");
        cell.style.setProperty("--flash-delay", `${delay}ms`);
      }

      if (val !== 0) {
        cell.textContent = val;
      } else if (state.notes[r][c].length > 0) {
        const ng = document.createElement("div");
        ng.className = "notes-grid";
        for (let n = 1; n <= 9; n++) {
          const span = document.createElement("span");
          span.className = "note-num";
          span.textContent = state.notes[r][c].includes(n) ? n : "";
          ng.appendChild(span);
        }
        cell.appendChild(ng);
      }

      cell.addEventListener("click", () => {
        state.selected = [r, c];
        renderBoard();
      });
      boardEl.appendChild(cell);
    }
  }
  flashDelays.clear();
}

function renderNumpad() {
  numpadEl.innerHTML = "";
  const counts = Array(10).fill(0);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = state.board[r][c];
      if (v > 0 && !hasConflict(state.board, r, c)) counts[v]++;
    }
  }
  for (let n = 1; n <= 9; n++) {
    const btn = document.createElement("button");
    btn.className = "num-btn";
    if (counts[n] >= 9) btn.classList.add("completed");
    btn.innerHTML = `<span>${n}</span><span class="rem-count">${Math.max(0, 9 - counts[n])}</span>`;
    btn.addEventListener("click", () => handleNumberInput(n));
    numpadEl.appendChild(btn);
  }
}

function handleNumberInput(num) {
  if (state.finished || isPaused) return;
  const [r, c] = state.selected;
  if (state.initial[r][c] !== 0) return;

  state.history.push({
    r,
    c,
    prevVal: state.board[r][c],
    prevNotes: [...state.notes[r][c]]
  });

  if (state.notesMode) {
    vibrate(8);
    playSound("note");
    state.board[r][c] = 0;
    const idx = state.notes[r][c].indexOf(num);
    if (idx >= 0) state.notes[r][c].splice(idx, 1);
    else state.notes[r][c].push(num);
  } else {
    state.board[r][c] = num;
    state.notes[r][c] = [];
    if (hasConflict(state.board, r, c)) {
      vibrate(45);
      playSound("error");
      state.mistakes++;
      if (state.mistakes >= 3) {
        finishGame(false);
        return;
      }
    } else {
      vibrate(12);
      playSound("tap");
      clearRelatedNotes(r, c, num);
      triggerCompletionWave(r, c);
      if (checkWin()) {
        finishGame(true);
        return;
      }
    }
  }
  persist();
  renderAll();
}

function clearRelatedNotes(row, col, num) {
  for (let i = 0; i < 9; i++) {
    state.notes[row][i] = state.notes[row][i].filter((n) => n !== num);
    state.notes[i][col] = state.notes[i][col].filter((n) => n !== num);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      state.notes[br + r][bc + c] = state.notes[br + r][bc + c].filter((n) => n !== num);
    }
  }
}

function checkWin() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (state.board[r][c] === 0 || hasConflict(state.board, r, c)) return false;
    }
  }
  return true;
}

function renderAll() {
  mistakesEl.textContent = `${state.mistakes} / 3`;
  notesBtn.setAttribute("aria-pressed", String(state.notesMode));
  updateRankHeader();
  renderTimer();
  renderBoard();
  renderNumpad();
}

function finishGame(isWin) {
  state.finished = true;
  clearInterval(timerInterval);
  const modal = document.getElementById("endModal");
  const title = document.getElementById("modalTitle");
  const sub = document.getElementById("modalSubtitle");
  const stats = document.getElementById("modalStats");

  progress.stats.gamesPlayed += 1;

  if (isWin) {
    playSound("win");
    vibrate([30, 40, 60]);
    const earned = calculateMatchScore(state);
    const oldRank = getTitleInfo(progress.totalScore).current.name;
    progress.totalScore += earned;
    progress.wins += 1;
    progress.stats.winsByDiff[state.difficulty] = (progress.stats.winsByDiff[state.difficulty] || 0) + 1;
    progress.stats.streak += 1;
    progress.stats.bestStreak = Math.max(progress.stats.bestStreak, progress.stats.streak);

    const prevBest = progress.stats.bestTime[state.difficulty];
    if (prevBest === null || state.seconds < prevBest) {
      progress.stats.bestTime[state.difficulty] = state.seconds;
    }

    progress.stats.historyLog.unshift({
      seed: state.seed,
      difficulty: state.difficulty,
      seconds: state.seconds,
      score: earned
    });
    if (progress.stats.historyLog.length > 30) progress.stats.historyLog.length = 30;

    const newRank = getTitleInfo(progress.totalScore).current.name;
    title.textContent = "Победа!";
    sub.textContent = oldRank !== newRank ? `Новый титул: ${newRank}!` : `Титул: ${newRank}`;
    stats.innerHTML = `
      Сид игры: <b>${state.seed}</b><br>
      Заработано очков: <b>+${earned}</b><br>
      Всего очков: <b>${progress.totalScore}</b><br>
      Время: <b>${timerEl.textContent}</b> | Ошибок: <b>${state.mistakes}</b>
    `;
  } else {
    progress.stats.streak = 0;
    title.textContent = "Игра окончена";
    sub.textContent = "Допущено 3 конфликта по правилам";
    stats.innerHTML = `Сид игры: <b>${state.seed}</b><br>Попробуйте этот же сид снова или начните новый!`;
  }

  progress.activeGame = null;
  saveProgress(progress);
  updateRankHeader();
  renderAll();
  modal.classList.remove("hidden");
}

function formatSeconds(sec) {
  if (sec === null || sec === undefined) return "—";
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function openStatsModal() {
  const s = progress.stats;
  const winRate = s.gamesPlayed > 0 ? Math.round((progress.wins / s.gamesPlayed) * 100) : 0;

  document.getElementById("statsSummary").innerHTML = `
    <div class="stat-box"><div class="stat-box-val">${progress.wins}</div><div class="stat-box-lbl">Побед</div></div>
    <div class="stat-box"><div class="stat-box-val">${winRate}%</div><div class="stat-box-lbl">Винрейт</div></div>
    <div class="stat-box"><div class="stat-box-val">${s.bestStreak}</div><div class="stat-box-lbl">Макс. серия</div></div>
  `;

  document.getElementById("bestTimesBox").innerHTML = `
    <div class="best-time-item"><span>Лёгкая (${s.winsByDiff.easy || 0})</span><b>${formatSeconds(s.bestTime.easy)}</b></div>
    <div class="best-time-item"><span>Средняя (${s.winsByDiff.medium || 0})</span><b>${formatSeconds(s.bestTime.medium)}</b></div>
    <div class="best-time-item"><span>Сложная (${s.winsByDiff.hard || 0})</span><b>${formatSeconds(s.bestTime.hard)}</b></div>
  `;

  const diffLabels = { easy: "Лёгкая", medium: "Средняя", hard: "Сложная" };
  const logEl = document.getElementById("gamesLogList");
  logEl.innerHTML = "";
  if (!s.historyLog || s.historyLog.length === 0) {
    logEl.innerHTML = `<div class="games-log-empty">Пока нет завершённых победных партий</div>`;
  } else {
    s.historyLog.forEach((item) => {
      const row = document.createElement("div");
      row.className = "game-log-row";
      row.innerHTML = `
        <span class="game-log-diff">${diffLabels[item.difficulty] || item.difficulty}</span>
        <span class="game-log-time">${formatSeconds(item.seconds)}</span>
        <span class="game-log-score">+${item.score} очк.</span>
      `;
      logEl.appendChild(row);
    });
  }

  const { current } = getTitleInfo(progress.totalScore);
  const listEl = document.getElementById("titlesList");
  listEl.innerHTML = "";
  TITLES.forEach((t) => {
    const row = document.createElement("div");
    row.className = "title-row";
    if (progress.totalScore >= t.min) row.classList.add("unlocked");
    if (t.name === current.name) row.classList.add("current");
    row.innerHTML = `<span>${t.name}</span><span>${t.min} очк.</span>`;
    listEl.appendChild(row);
  });

  document.getElementById("statsModal").classList.remove("hidden");
}

function copyShareUrl() {
  const relQuery = buildRelativeQuery(state.seed, state.difficulty);
  const shareText = window.location.protocol === "file:"
    ? relQuery
    : `${window.location.origin}${window.location.pathname}${relQuery}`;
  navigator.clipboard?.writeText(shareText);
  showToast("Ссылка скопирована!");
}

const resetStatsBtn = document.getElementById("resetStatsBtn");
let resetConfirmTimer = null;

function resetStatsConfirmState() {
  clearTimeout(resetConfirmTimer);
  resetStatsBtn.classList.remove("confirming");
  resetStatsBtn.textContent = "Сбросить статистику";
}

resetStatsBtn.addEventListener("click", () => {
  if (!resetStatsBtn.classList.contains("confirming")) {
    resetStatsBtn.classList.add("confirming");
    resetStatsBtn.textContent = "Нажмите ещё раз для подтверждения";
    resetConfirmTimer = setTimeout(resetStatsConfirmState, 3500);
    return;
  }
  progress.totalScore = 0;
  progress.wins = 0;
  progress.stats = createDefaultStats();
  saveProgress(progress);
  resetStatsConfirmState();
  updateRankHeader();
  openStatsModal();
});

document.getElementById("statsBtn").addEventListener("click", () => { resetStatsConfirmState(); openStatsModal(); });
document.querySelector(".title-block").addEventListener("click", () => { resetStatsConfirmState(); openStatsModal(); });
document.getElementById("closeStatsBtn").addEventListener("click", () => {
  resetStatsConfirmState();
  document.getElementById("statsModal").classList.add("hidden");
});
document.getElementById("statsModal").addEventListener("click", (e) => {
  if (e.target.id === "statsModal") {
    resetStatsConfirmState();
    e.target.classList.add("hidden");
  }
});

document.getElementById("newGameBtn").addEventListener("click", () => startNewGame());
document.getElementById("restartBtn").addEventListener("click", () => {
  if (!state) return;
  startNewGame(state.seed, state.difficulty);
  showToast(`Сид ${state.seed} начат сначала`);
});
document.getElementById("modalNewBtn").addEventListener("click", () => {
  document.getElementById("endModal").classList.add("hidden");
  startNewGame();
});
document.getElementById("modalRestartBtn").addEventListener("click", () => {
  document.getElementById("endModal").classList.add("hidden");
  startNewGame(state.seed, state.difficulty);
});

const seedModal = document.getElementById("seedModal");
const customSeedInput = document.getElementById("customSeedInput");

function openSeedModal() {
  customSeedInput.value = state ? state.seed : "";
  seedModal.classList.remove("hidden");
  customSeedInput.focus();
  customSeedInput.select();
}

function launchCustomSeed() {
  const raw = customSeedInput.value.trim().toUpperCase();
  if (!raw) {
    showToast("Введите код сида");
    return;
  }
  seedModal.classList.add("hidden");
  startNewGame(raw, getSelectedDiff());
  showToast(`Запущен сид: ${raw}`);
}

document.getElementById("shareBtn").addEventListener("click", openSeedModal);
document.getElementById("copyCurrentSeedBtn").addEventListener("click", () => { copyShareUrl(); seedModal.classList.add("hidden"); });
document.getElementById("launchSeedBtn").addEventListener("click", launchCustomSeed);
document.getElementById("closeSeedBtn").addEventListener("click", () => seedModal.classList.add("hidden"));
seedModal.addEventListener("click", (e) => { if (e.target.id === "seedModal") seedModal.classList.add("hidden"); });
customSeedInput.addEventListener("keydown", (e) => { if (e.key === "Enter") launchCustomSeed(); });
document.getElementById("modalShareBtn").addEventListener("click", copyShareUrl);

document.addEventListener("keydown", (e) => {
  if (!state || state.finished || isPaused) return;
  if (e.key >= "1" && e.key <= "9") handleNumberInput(Number(e.key));
  if (e.key === "Backspace" || e.key === "Delete") document.getElementById("eraseBtn").click();
  if (e.key.toLowerCase() === "n") notesBtn.click();
});

updateSoundBtn();

const urlParams = getUrlParams();
if (urlParams.seed) {
  if (
    progress.activeGame &&
    progress.activeGame.seed === urlParams.seed &&
    (!urlParams.diff || progress.activeGame.difficulty === urlParams.diff)
  ) {
    state = progress.activeGame;
    setActiveDiffPill(state.difficulty);
    startTimer();
    renderAll();
  } else {
    startNewGame(urlParams.seed, urlParams.diff || "medium");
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
  window.addEventListener("load", () => {
    const basePath = window.location.pathname.endsWith("/")
      ? window.location.pathname
      : window.location.pathname.replace(/[^/]*$/, "");
    navigator.serviceWorker.register(`${basePath}sw.js`).catch(() => {});
  });
}