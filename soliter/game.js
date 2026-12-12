const SUITS = ["spades", "hearts", "diamonds", "clubs"];
const SUIT_SYMBOLS = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
const SUIT_COLORS = { spades: "black", hearts: "red", diamonds: "red", clubs: "black" };
const RANKS = [
  { val: 1, label: "A" }, { val: 2, label: "2" }, { val: 3, label: "3" },
  { val: 4, label: "4" }, { val: 5, label: "5" }, { val: 6, label: "6" },
  { val: 7, label: "7" }, { val: 8, label: "8" }, { val: 9, label: "9" },
  { val: 10, label: "10" }, { val: 11, label: "J" }, { val: 12, label: "Q" },
  { val: 13, label: "K" }
];

const SAVED_GAME_KEY = "solitaire_dark_saved_game_v1";

let state = {
  stock: [],
  waste: [],
  foundations: { spades: [], hearts: [], diamonds: [], clubs: [] },
  tableau: [[], [], [], [], [], [], []],
  score: 0,
  moves: 0,
  seconds: 0,
  started: false,
  finished: false,
  history: []
};

let timerId = null;
let dragData = null;
let animFlags = {
  isDealing: false,
  justDrawnId: null,
  flippedIds: new Set(),
  pulseSuit: null
};

function saveCurrentGame() {
  if (!state.started || state.finished) {
    localStorage.removeItem(SAVED_GAME_KEY);
    return;
  }
  try {
    localStorage.setItem(SAVED_GAME_KEY, JSON.stringify({
      stock: state.stock,
      waste: state.waste,
      foundations: state.foundations,
      tableau: state.tableau,
      score: state.score,
      moves: state.moves,
      seconds: state.seconds,
      started: state.started,
      finished: state.finished,
      history: state.history
    }));
  } catch {
    // Игнорируем переполнение хранилища
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || !saved.started || saved.finished || !Array.isArray(saved.tableau)) {
      return false;
    }
    state = {
      stock: saved.stock || [],
      waste: saved.waste || [],
      foundations: saved.foundations || { spades: [], hearts: [], diamonds: [], clubs: [] },
      tableau: saved.tableau,
      score: saved.score || 0,
      moves: saved.moves || 0,
      seconds: saved.seconds || 0,
      started: true,
      finished: false,
      history: Array.isArray(saved.history) ? saved.history : []
    };
    return true;
  } catch {
    return false;
  }
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
  renderRankAndStatsUI();
  const contBtn = document.getElementById("btn-continue");
  if (state.started && !state.finished) {
    contBtn.classList.remove("hidden");
  } else {
    contBtn.classList.add("hidden");
  }
}

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const r of RANKS) {
      deck.push({
        id: `${suit}-${r.val}`,
        suit,
        val: r.val,
        label: r.label,
        color: SUIT_COLORS[suit],
        faceUp: false
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function startNewGame(recordPreviousAbandon = false) {
  if (recordPreviousAbandon && state.started && !state.finished && state.moves > 0) {
    const stats = loadStats();
    const prevRating = stats.rating;
    stats.played += 1;
    stats.streak = 0;
    stats.rating = Math.max(0, stats.rating - 15);
    recordGameEntry(stats, {
      result: "loss",
      score: state.score,
      moves: state.moves,
      seconds: state.seconds,
      ratingDelta: stats.rating - prevRating
    });
    saveStats(stats);
  }

  const deck = createDeck();
  state = {
    stock: [],
    waste: [],
    foundations: { spades: [], hearts: [], diamonds: [], clubs: [] },
    tableau: [[], [], [], [], [], [], []],
    score: 0,
    moves: 0,
    seconds: 0,
    started: true,
    finished: false,
    history: []
  };

  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deck.pop();
      card.faceUp = row === col;
      state.tableau[col].push(card);
    }
  }
  state.stock = deck;

  animFlags.isDealing = true;
  animFlags.justDrawnId = null;
  animFlags.flippedIds.clear();
  animFlags.pulseSuit = null;

  document.getElementById("win-banner").classList.add("hidden");
  startTimer();
  renderBoard();
  animFlags.isDealing = false;
  saveCurrentGame();
  renderRankAndStatsUI();
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (!state.finished && document.getElementById("screen-game").classList.contains("active")) {
      state.seconds++;
      document.getElementById("hud-time").textContent = formatDuration(state.seconds);
      saveCurrentGame();
    }
  }, 1000);
}

function pushHistory() {
  const snapshot = JSON.stringify({
    stock: state.stock,
    waste: state.waste,
    foundations: state.foundations,
    tableau: state.tableau,
    score: state.score,
    moves: state.moves
  });
  state.history.push(snapshot);
  if (state.history.length > 30) state.history.shift();
}

function undoMove() {
  if (state.history.length === 0 || state.finished) return;
  const prev = JSON.parse(state.history.pop());
  state.stock = prev.stock;
  state.waste = prev.waste;
  state.foundations = prev.foundations;
  state.tableau = prev.tableau;
  state.score = Math.max(0, prev.score - 2);
  state.moves = prev.moves + 1;
  renderBoard();
}

function drawFromStock() {
  if (state.finished) return;
  pushHistory();
  if (state.stock.length > 0) {
    const card = state.stock.pop();
    card.faceUp = true;
    animFlags.justDrawnId = card.id;
    state.waste.push(card);
    state.moves++;
  } else if (state.waste.length > 0) {
    while (state.waste.length > 0) {
      const card = state.waste.pop();
      card.faceUp = false;
      state.stock.push(card);
    }
    state.score = Math.max(0, state.score - 15);
    state.moves++;
  }
  renderBoard();
}

function canMoveToFoundation(card, suit) {
  if (card.suit !== suit) return false;
  const pile = state.foundations[suit];
  if (pile.length === 0) return card.val === 1;
  return card.val === pile[pile.length - 1].val + 1;
}

function canMoveToTableau(card, colIdx) {
  const col = state.tableau[colIdx];
  if (col.length === 0) return card.val === 13;
  const top = col[col.length - 1];
  return top.faceUp && top.color !== card.color && card.val === top.val - 1;
}

function revealTopCards() {
  for (let c = 0; c < 7; c++) {
    const col = state.tableau[c];
    if (col.length > 0 && !col[col.length - 1].faceUp) {
      const top = col[col.length - 1];
      top.faceUp = true;
      animFlags.flippedIds.add(top.id);
      state.score += 5;
    }
  }
}

function autoMoveCardToFoundation(card, source) {
  if (!canMoveToFoundation(card, card.suit)) return false;
  pushHistory();

  if (source.type === "waste") {
    state.waste.pop();
  } else if (source.type === "tableau") {
    const col = state.tableau[source.col];
    if (source.index !== col.length - 1) {
      state.history.pop();
      return false;
    }
    col.pop();
  }

  state.foundations[card.suit].push(card);
  animFlags.pulseSuit = card.suit;
  state.score += 10;
  state.moves++;
  revealTopCards();
  renderBoard();
  checkGameProgress();
  return true;
}

function createCardElement(card, source) {
  const el = document.createElement("div");
  el.className = `card ${card.color} ${card.suit} ${card.faceUp ? "" : "face-down"}`;
  const sym = SUIT_SYMBOLS[card.suit];

  el.innerHTML = `
    <div class="card-header">
      <span>${card.label}</span>
      <span class="card-suit-mini">${sym}</span>
    </div>
    <div class="card-body">${sym}</div>
  `;

  if (card.faceUp && !state.finished) {
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      startDrag(e, source, card);
    });
  }
  return el;
}

function renderBoard() {
  document.getElementById("hud-score").textContent = state.score;
  document.getElementById("hud-moves").textContent = state.moves;
  document.getElementById("hud-time").textContent = formatDuration(state.seconds);
  document.getElementById("btn-undo").disabled = state.history.length === 0 || state.finished;

  const stockEl = document.getElementById("stock");
  stockEl.innerHTML = "";
  if (state.stock.length > 0) {
    const back = document.createElement("div");
    back.className = "card face-down";
    stockEl.appendChild(back);
  }

  const wasteEl = document.getElementById("waste");
  wasteEl.innerHTML = "";
  if (state.waste.length > 0) {
    const topWaste = state.waste[state.waste.length - 1];
    const wasteCardEl = createCardElement(topWaste, { type: "waste" });
    if (animFlags.justDrawnId === topWaste.id) {
      wasteCardEl.classList.add("anim-draw");
    }
    wasteEl.appendChild(wasteCardEl);
  }
  animFlags.justDrawnId = null;

  document.querySelectorAll(".foundation-slot").forEach((slot) => {
    const suit = slot.dataset.suit;
    slot.innerHTML = "";
    slot.classList.remove("anim-pulse");
    if (animFlags.pulseSuit === suit) {
      void slot.offsetWidth;
      slot.classList.add("anim-pulse");
    }
    const pile = state.foundations[suit];
    if (pile.length > 0) {
      const topCard = pile[pile.length - 1];
      slot.appendChild(createCardElement(topCard, { type: "foundation", suit }));
    }
  });
  animFlags.pulseSuit = null;

  document.querySelectorAll(".column").forEach((colEl) => {
    const colIdx = Number(colEl.dataset.col);
    colEl.innerHTML = "";
    const cards = state.tableau[colIdx];
    let offset = 0;

    const isMobile = window.innerWidth <= 600;
    const faceUpStep = isMobile ? 23 : 28;
    const faceDownStep = isMobile ? 9 : 13;

    cards.forEach((card, idx) => {
      const cardEl = createCardElement(card, { type: "tableau", col: colIdx, index: idx });
      if (animFlags.isDealing) {
        cardEl.classList.add("anim-deal");
        cardEl.style.animationDelay = `${(colIdx * 4 + idx) * 18}ms`;
      } else if (animFlags.flippedIds.has(card.id)) {
        cardEl.classList.add("anim-flip");
      }
      cardEl.style.top = `${offset}px`;
      cardEl.style.zIndex = idx + 1;
      colEl.appendChild(cardEl);
      offset += card.faceUp ? faceUpStep : faceDownStep;
    });

    colEl.style.height = `${Math.max(150, offset + 120)}px`;
  });
  animFlags.flippedIds.clear();
  saveCurrentGame();

  const allFaceUp = state.stock.length === 0 && state.waste.length === 0 &&
    state.tableau.every((col) => col.every((c) => c.faceUp));
  const autoBtn = document.getElementById("btn-autocomplete");
  if (allFaceUp && !state.finished) {
    autoBtn.classList.remove("hidden");
  } else {
    autoBtn.classList.add("hidden");
  }
}

function smartTapMove(card, source) {
  if (autoMoveCardToFoundation(card, source)) return;

  let movingCount = 1;
  if (source.type === "tableau") {
    movingCount = state.tableau[source.col].length - source.index;
  }

  for (let c = 0; c < 7; c++) {
    if (source.type === "tableau" && source.col === c) continue;
    if (canMoveToTableau(card, c)) {
      if (card.val === 13 && source.type === "tableau" && source.index === 0) continue;
      executeMove(source, { type: "tableau", col: c }, movingCount);
      return;
    }
  }
}

function startDrag(e, source, card) {
  let movingCards = [];
  if (source.type === "waste") {
    movingCards = [state.waste[state.waste.length - 1]];
  } else if (source.type === "foundation") {
    const pile = state.foundations[source.suit];
    movingCards = [pile[pile.length - 1]];
  } else if (source.type === "tableau") {
    movingCards = state.tableau[source.col].slice(source.index);
  }

  if (movingCards.length === 0) return;

  const rect = e.currentTarget.getBoundingClientRect();
  dragData = {
    source,
    card,
    movingCards,
    startX: e.clientX,
    startY: e.clientY,
    offsetX: e.clientX - rect.left,
    offsetY: e.clientY - rect.top,
    rect,
    ghostContainer: null,
    moved: false
  };
}

window.addEventListener("pointermove", (e) => {
  if (!dragData) return;
  const dx = e.clientX - dragData.startX;
  const dy = e.clientY - dragData.startY;

  if (!dragData.moved && Math.hypot(dx, dy) > 6) {
    dragData.moved = true;
    const ghostContainer = document.createElement("div");
    ghostContainer.style.position = "fixed";
    ghostContainer.style.width = `${dragData.rect.width}px`;
    ghostContainer.style.zIndex = "10000";
    ghostContainer.style.pointerEvents = "none";

    const step = window.innerWidth <= 640 ? 23 : 28;
    dragData.movingCards.forEach((c, idx) => {
      const clone = createCardElement(c, dragData.source);
      clone.classList.add("dragging");
      clone.style.top = `${idx * step}px`;
      ghostContainer.appendChild(clone);
    });

    document.body.appendChild(ghostContainer);
    dragData.ghostContainer = ghostContainer;
  }

  if (dragData.moved && dragData.ghostContainer) {
    dragData.ghostContainer.style.left = `${e.clientX - dragData.offsetX}px`;
    dragData.ghostContainer.style.top = `${e.clientY - dragData.offsetY}px`;
  }
});

window.addEventListener("pointerup", (e) => {
  if (!dragData) return;
  const { source, card, movingCards, ghostContainer, moved } = dragData;
  if (ghostContainer) ghostContainer.remove();
  dragData = null;

  if (!moved) {
    smartTapMove(card, source);
    return;
  }

  const targetEl = document.elementFromPoint(e.clientX, e.clientY);
  if (!targetEl) return;

  const foundationEl = targetEl.closest(".foundation-slot");
  const columnEl = targetEl.closest(".column");

  if (foundationEl && movingCards.length === 1) {
    const suit = foundationEl.dataset.suit;
    if (canMoveToFoundation(movingCards[0], suit)) {
      executeMove(source, { type: "foundation", suit }, 1);
      return;
    }
  }

  if (columnEl) {
    const toCol = Number(columnEl.dataset.col);
    if (source.type === "tableau" && source.col === toCol) return;
    if (canMoveToTableau(movingCards[0], toCol)) {
      executeMove(source, { type: "tableau", col: toCol }, movingCards.length);
    }
  }
});

function executeMove(from, to, count) {
  pushHistory();
  let moved = [];

  if (from.type === "waste") {
    moved = [state.waste.pop()];
  } else if (from.type === "foundation") {
    moved = [state.foundations[from.suit].pop()];
    state.score = Math.max(0, state.score - 10);
  } else if (from.type === "tableau") {
    moved = state.tableau[from.col].splice(from.index, count);
  }

  if (to.type === "foundation") {
    state.foundations[to.suit].push(moved[0]);
    animFlags.pulseSuit = to.suit;
    state.score += 10;
  } else if (to.type === "tableau") {
    state.tableau[to.col].push(...moved);
    if (from.type === "waste") state.score += 5;
  }

  state.moves++;
  revealTopCards();
  renderBoard();
  checkGameProgress();
}

function runAutoComplete() {
  const step = () => {
    if (state.finished) return;
    let movedAny = false;
    for (let c = 0; c < 7; c++) {
      const col = state.tableau[c];
      if (col.length > 0) {
        const card = col[col.length - 1];
        if (canMoveToFoundation(card, card.suit)) {
          col.pop();
          state.foundations[card.suit].push(card);
          animFlags.pulseSuit = card.suit;
          state.score += 10;
          state.moves++;
          movedAny = true;
          break;
        }
      }
    }
    renderBoard();
    if (!checkGameProgress() && movedAny) {
      setTimeout(step, 70);
    }
  };
  step();
}

function checkGameProgress() {
  const totalInFoundations = SUITS.reduce((acc, s) => acc + state.foundations[s].length, 0);
  if (totalInFoundations === 52 && !state.finished) {
    state.finished = true;
    clearInterval(timerId);

    const stats = loadStats();
    const gain = calculateWinRatingGain(stats, state.score, state.seconds);
    stats.played += 1;
    stats.won += 1;
    stats.streak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    stats.rating += gain;
    stats.bestScore = Math.max(stats.bestScore, state.score);
    if (stats.bestTime === null || state.seconds < stats.bestTime) {
      stats.bestTime = state.seconds;
    }
    recordGameEntry(stats, {
      result: "win",
      score: state.score,
      moves: state.moves,
      seconds: state.seconds,
      ratingDelta: gain
    });
    saveStats(stats);
    renderRankAndStatsUI();

    const newTitle = getTitleInfo(stats.rating).current;
    document.getElementById("win-summary").textContent =
      `Счёт: ${state.score} · Время: ${formatDuration(state.seconds)} · Ходов: ${state.moves}`;
    document.getElementById("win-rating-change").textContent =
      `+${gain} рейтинга (Всего: ${stats.rating} · ${newTitle.name})`;
    localStorage.removeItem(SAVED_GAME_KEY);
    document.getElementById("win-banner").classList.remove("hidden");
    launchWinConfetti();
    return true;
  }
  return false;
}

function launchWinConfetti() {
  const symbols = ["♠", "♥", "♦", "♣", "★"];
  for (let i = 0; i < 36; i++) {
    const el = document.createElement("div");
    el.className = "confetti-piece";
    const sym = symbols[i % symbols.length];
    el.textContent = sym;
    el.style.left = `${Math.random() * 96}vw`;
    el.style.color = sym === "♥" || sym === "♦" ? "#ff7070" : "#f0c24b";
    el.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    el.style.animationDelay = `${Math.random() * 0.45}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }
}

let previousScreenBeforeStats = "screen-menu";

document.getElementById("btn-play").addEventListener("click", () => {
  startNewGame(true);
  showScreen("screen-game");
});

document.getElementById("btn-continue").addEventListener("click", () => {
  showScreen("screen-game");
});

document.getElementById("btn-stats").addEventListener("click", () => {
  previousScreenBeforeStats = "screen-menu";
  showScreen("screen-stats");
});

document.getElementById("btn-win-stats").addEventListener("click", () => {
  previousScreenBeforeStats = "screen-game";
  showScreen("screen-stats");
});

document.getElementById("btn-close-stats").addEventListener("click", () => {
  document.getElementById("reset-modal").classList.add("hidden");
  showScreen(previousScreenBeforeStats);
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

document.getElementById("btn-to-menu").addEventListener("click", () => {
  showScreen("screen-menu");
});

document.getElementById("btn-new-deal").addEventListener("click", () => {
  startNewGame(true);
});

document.getElementById("btn-win-new").addEventListener("click", () => {
  startNewGame(false);
});

document.getElementById("btn-undo").addEventListener("click", undoMove);
document.getElementById("stock").addEventListener("click", drawFromStock);
document.getElementById("btn-autocomplete").addEventListener("click", runAutoComplete);

const resetModal = document.getElementById("reset-modal");

document.getElementById("btn-reset-stats").addEventListener("click", () => {
  resetModal.classList.remove("hidden");
});

document.getElementById("btn-reset-confirm-no").addEventListener("click", () => {
  resetModal.classList.add("hidden");
});

resetModal.addEventListener("click", (e) => {
  if (e.target === resetModal) {
    resetModal.classList.add("hidden");
  }
});

document.getElementById("btn-reset-confirm-yes").addEventListener("click", () => {
  localStorage.removeItem(STATS_KEY);
  resetModal.classList.add("hidden");
  renderRankAndStatsUI();
});

let deferredInstallPrompt = null;
const btnInstallPwa = document.getElementById("btn-install-pwa");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (btnInstallPwa) {
    btnInstallPwa.classList.remove("hidden");
  }
});

if (btnInstallPwa) {
  btnInstallPwa.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      btnInstallPwa.classList.add("hidden");
    }
    deferredInstallPrompt = null;
  });
}

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  if (btnInstallPwa) {
    btnInstallPwa.classList.add("hidden");
  }
});

if ("serviceWorker" in navigator) {
  const swUrl = new URL("./sw.js", document.currentScript ? document.currentScript.src : window.location.href).href;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(swUrl).catch(() => {});
  });
}

if (loadSavedGame()) {
  startTimer();
  renderBoard();
  document.getElementById("btn-continue").classList.remove("hidden");
}

renderRankAndStatsUI();