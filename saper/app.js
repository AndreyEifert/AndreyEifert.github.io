const SVG_ICONS = {
  mine: '<svg class="cell-svg" viewBox="0 0 24 24"><circle cx="10.5" cy="13.5" r="7.5"/><path d="M14.5 7c.5-2 2.5-2.5 3-4.5"/></svg>',
  flag: '<svg class="cell-svg" viewBox="0 0 24 24"><path d="M6 21V4m0 0h11l-2 4.5L17 13H6"/></svg>',
  faceNeutral: '<svg class="ui-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M9 15h6"/></svg>',
  faceWin: '<svg class="ui-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M7 10h4v2H7zm6 0h4v2h-4zM9 15c1.5 1.5 4.5 1.5 6 0"/></svg>',
  faceLose: '<svg class="ui-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8.5 8.5 2 2m0-2-2 2m5-2 2 2m0-2-2 2M9 16c1.5-1.5 4.5-1.5 6 0"/></svg>',
  shield: '<svg class="title-svg" viewBox="0 0 24 24"><path d="M12 3 5 6v6c0 5 3.5 8 7 9 3.5-1 7-4 7-9V6l-7-3Z"/></svg>',
  compass: '<svg class="title-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>',
  radar: '<svg class="title-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12 18 6"/></svg>',
  pickaxe: '<svg class="title-svg" viewBox="0 0 24 24"><path d="M14.5 5.5 18.5 9.5M4 20l9.5-9.5M11 4c3.5 0 7.5 2.5 9 7m-7-7c-2.5 1.5-4 3.5-4.5 5.5"/></svg>',
  flagRank: '<svg class="title-svg" viewBox="0 0 24 24"><path d="M6 21V4m0 0h11l-2 4.5L17 13H6"/></svg>',
  medal: '<svg class="title-svg" viewBox="0 0 24 24"><circle cx="12" cy="14" r="5"/><path d="M9 3h6l-1.5 6h-3L9 3Z"/></svg>',
  star: '<svg class="title-svg" viewBox="0 0 24 24"><polygon points="12 3 14.8 8.8 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.8 12 3"/></svg>',
  crown: '<svg class="title-svg" viewBox="0 0 24 24"><path d="M4 18h16l1-10-5 4-4-6-4 6-5-4 1 10Z"/></svg>',
  diamond: '<svg class="title-svg" viewBox="0 0 24 24"><polygon points="12 3 20 12 12 21 4 12 12 3"/></svg>'
};

const DIFFICULTIES = {
  easy: { name: 'Новичок', rows: 9, cols: 9, mines: 10, basePoints: 100, targetTime: 45 },
  medium: { name: 'Любитель', rows: 14, cols: 10, mines: 22, basePoints: 260, targetTime: 110 },
  hard: { name: 'Профи', rows: 18, cols: 12, mines: 40, basePoints: 520, targetTime: 220 },
  expert: { name: 'Эксперт', rows: 22, cols: 14, mines: 65, basePoints: 950, targetTime: 360 }
};

const TITLES = [
  { points: 0, name: 'Новобранец полигона', icon: 'shield' },
  { points: 100, name: 'Стажёр-миноискатель', icon: 'compass' },
  { points: 250, name: 'Осторожный разведчик', icon: 'radar' },
  { points: 450, name: 'Младший сапёр', icon: 'pickaxe' },
  { points: 700, name: 'Полевой минёр', icon: 'pickaxe' },
  { points: 1000, name: 'Специалист по детонаторам', icon: 'radar' },
  { points: 1400, name: 'Мастер флажков', icon: 'flagRank' },
  { points: 1900, name: 'Хладнокровный техник', icon: 'compass' },
  { points: 2500, name: 'Старший сапёр', icon: 'medal' },
  { points: 3200, name: 'Инженер-взрывотехник', icon: 'shield' },
  { points: 4000, name: 'Укротитель минных полей', icon: 'shield' },
  { points: 5000, name: 'Интуитивный тактик', icon: 'radar' },
  { points: 6200, name: 'Мастер чистых секторов', icon: 'compass' },
  { points: 7600, name: 'Ветеран без единой царапины', icon: 'medal' },
  { points: 9200, name: 'Гроссмейстер логики', icon: 'star' },
  { points: 11000, name: 'Командир сапёрного батальона', icon: 'star' },
  { points: 13200, name: 'Неуязвимый виртуоз', icon: 'medal' },
  { points: 15800, name: 'Архитектор разминирования', icon: 'crown' },
  { points: 19000, name: 'Легенда минного поля', icon: 'crown' },
  { points: 23000, name: 'Абсолютный Оракул Сапёра', icon: 'diamond' }
];

const STORAGE_KEY = 'minesweeper_mobile_save_v1';

let profile = loadProfile();
let currentDiff = 'easy';
let board = [];
let gameOver = false;
let firstMove = true;
let minesPlacedOnMap = false;
let inputMode = 'dig';
let flagsPlaced = 0;
let revealedCount = 0;
let timerSeconds = 0;
let timerInterval = null;
let deferredPrompt = null;

function loadProfile() {
  const fallback = {
    points: 0,
    stats: {
      easy: { played: 0, won: 0, bestTime: null },
      medium: { played: 0, won: 0, bestTime: null },
      hard: { played: 0, won: 0, bestTime: null },
      expert: { played: 0, won: 0, bestTime: null }
    }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function saveProfile() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  updateProfileUI();
}

function getCurrentTitleInfo(points) {
  let current = TITLES[0];
  let next = null;
  for (let i = 0; i < TITLES.length; i++) {
    if (points >= TITLES[i].points) {
      current = TITLES[i];
      next = TITLES[i + 1] || null;
    }
  }
  return { current, next };
}

function updateProfileUI() {
  const { current, next } = getCurrentTitleInfo(profile.points);
  const iconSvg = SVG_ICONS[current.icon] || SVG_ICONS.shield;

  document.getElementById('current-title-icon').innerHTML = iconSvg;
  document.getElementById('current-title-badge').textContent = current.name;
  document.getElementById('current-xp-label').textContent = `${profile.points} очк.`;
  document.getElementById('modal-current-title').innerHTML = `${iconSvg}<span>${current.name}</span>`;
  document.getElementById('modal-total-points').textContent = profile.points;

  const fill = document.getElementById('title-progress-fill');
  const hint = document.getElementById('title-next-hint');
  if (next) {
    const span = next.points - current.points;
    const gained = profile.points - current.points;
    const pct = Math.min(100, Math.round((gained / span) * 100));
    fill.style.width = `${pct}%`;
    hint.textContent = `До титула «${next.name}»: ${next.points - profile.points} очк.`;
  } else {
    fill.style.width = '100%';
    hint.textContent = 'Достигнут максимальный титул!';
  }

  const list = document.getElementById('titles-list');
  list.innerHTML = TITLES.map((t) => {
    const unlocked = profile.points >= t.points;
    const tIcon = SVG_ICONS[t.icon] || SVG_ICONS.shield;
    return `<li class="title-item ${unlocked ? 'unlocked' : 'locked'}">
      <span class="title-item-left">${tIcon}<strong>${t.name}</strong></span>
      <span>${t.points} очк.</span>
    </li>`;
  }).join('');

  const records = document.getElementById('records-container');
  records.innerHTML = Object.entries(DIFFICULTIES).map(([key, cfg]) => {
    const st = profile.stats[key];
    const winRate = st.played ? Math.round((st.won / st.played) * 100) : 0;
    const best = st.bestTime !== null ? `${st.bestTime} сек.` : '—';
    return `<div class="record-card">
      <div>
        <strong>${cfg.name}</strong> (${cfg.cols}×${cfg.rows}, ${cfg.mines} мин)<br>
        <small style="color:var(--text-secondary)">Побед: ${st.won}/${st.played} (${winRate}%)</small>
      </div>
      <div style="text-align:right">
        <span style="color:var(--accent-warm);font-weight:700">${best}</span><br>
        <small style="color:var(--text-muted)">рекорд</small>
      </div>
    </div>`;
  }).join('');
}

function initGame(diffKey = currentDiff) {
  currentDiff = diffKey;
  const cfg = DIFFICULTIES[currentDiff];
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 0;
  gameOver = false;
  firstMove = true;
  minesPlacedOnMap = false;
  flagsPlaced = 0;
  revealedCount = 0;

  document.getElementById('btn-reset').innerHTML = SVG_ICONS.faceNeutral;
  document.getElementById('result-toast').classList.add('hidden');
  updateHud();

  board = Array.from({ length: cfg.rows }, (_, r) =>
    Array.from({ length: cfg.cols }, (_, c) => ({
      r, c, mine: false, open: false, flag: false, hit: false, count: 0
    }))
  );

  renderBoard();
}

function replayCurrentMap() {
  if (!minesPlacedOnMap) {
    initGame();
    return;
  }
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 0;
  gameOver = false;
  firstMove = false;
  flagsPlaced = 0;
  revealedCount = 0;

  board.flat().forEach((cell) => {
    cell.open = false;
    cell.flag = false;
    cell.hit = false;
  });

  document.getElementById('btn-reset').innerHTML = SVG_ICONS.faceNeutral;
  document.getElementById('result-toast').classList.add('hidden');
  updateHud();
  startTimer();
  renderBoard();
}

function placeMines(safeR, safeC) {
  const cfg = DIFFICULTIES[currentDiff];
  let placed = 0;
  while (placed < cfg.mines) {
    const r = Math.floor(Math.random() * cfg.rows);
    const c = Math.floor(Math.random() * cfg.cols);
    const isSafeZone = Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1;
    if (!board[r][c].mine && !isSafeZone) {
      board[r][c].mine = true;
      placed++;
    }
  }
  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      if (!board[r][c].mine) {
        board[r][c].count = getNeighbors(r, c).filter((n) => n.mine).length;
      }
    }
  }
  minesPlacedOnMap = true;
}

function getNeighbors(r, c) {
  const cfg = DIFFICULTIES[currentDiff];
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < cfg.rows && nc >= 0 && nc < cfg.cols) {
        list.push(board[nr][nc]);
      }
    }
  }
  return list;
}

function renderBoard() {
  const cfg = DIFFICULTIES[currentDiff];
  const boardEl = document.getElementById('board');
  const viewport = document.querySelector('.board-viewport');
  const availW = viewport.clientWidth - 2;
  const availH = viewport.clientHeight - 2;
  const byWidth = (availW - (cfg.cols - 1) * 1) / cfg.cols;
  const byHeight = (availH - (cfg.rows - 1) * 1) / cfg.rows;
  const cellSize = Math.max(14, Math.min(byWidth, byHeight));

  boardEl.style.setProperty('--cell-size', `${cellSize}px`);
  boardEl.style.gridTemplateColumns = `repeat(${cfg.cols}, 1fr)`;
  boardEl.style.gridTemplateRows = `repeat(${cfg.rows}, 1fr)`;
  boardEl.style.width = `${cellSize * cfg.cols + (cfg.cols - 1) * 1}px`;
  boardEl.style.height = `${cellSize * cfg.rows + (cfg.rows - 1) * 1}px`;
  boardEl.innerHTML = '';

  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const cell = board[r][c];
      const div = document.createElement('div');
      div.className = 'cell';
      div.dataset.r = r;
      div.dataset.c = c;

      if (cell.open) {
        div.classList.add('open');
        if (cell.mine) {
          div.innerHTML = SVG_ICONS.mine;
          if (cell.hit) div.classList.add('mine-hit');
        } else if (cell.count > 0) {
          div.textContent = cell.count;
          div.classList.add(`n${cell.count}`);
        }
      } else if (cell.flag) {
        div.innerHTML = SVG_ICONS.flag;
        if (gameOver && !cell.mine) div.classList.add('mine-wrong');
      }

      attachCellEvents(div, r, c);
      boardEl.appendChild(div);
    }
  }
}

function attachCellEvents(el, r, c) {
  let pressTimer = null;
  let longPressed = false;

  el.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    longPressed = false;
    pressTimer = setTimeout(() => {
      longPressed = true;
      toggleFlag(r, c);
      if (navigator.vibrate) navigator.vibrate(25);
    }, 320);
  });

  el.addEventListener('pointerup', () => clearTimeout(pressTimer));
  el.addEventListener('pointerleave', () => clearTimeout(pressTimer));
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    toggleFlag(r, c);
  });

  el.addEventListener('click', () => {
    if (longPressed || gameOver) return;
    const cell = board[r][c];
    if (cell.open) {
      chordCell(r, c);
      return;
    }
    if (inputMode === 'flag') {
      toggleFlag(r, c);
    } else {
      revealCell(r, c);
    }
  });
}

function toggleFlag(r, c) {
  if (gameOver) return;
  const cell = board[r][c];
  if (cell.open) return;
  cell.flag = !cell.flag;
  flagsPlaced += cell.flag ? 1 : -1;
  updateHud();
  renderBoard();
}

function revealCell(r, c) {
  const cell = board[r][c];
  if (cell.open || cell.flag || gameOver) return;

  if (firstMove) {
    firstMove = false;
    placeMines(r, c);
    startTimer();
  }

  if (cell.mine) {
    cell.hit = true;
    finishGame(false);
    return;
  }

  const stack = [cell];
  while (stack.length) {
    const curr = stack.pop();
    if (curr.open || curr.flag) continue;
    curr.open = true;
    revealedCount++;
    if (curr.count === 0) {
      getNeighbors(curr.r, curr.c).forEach((n) => {
        if (!n.open && !n.flag && !n.mine) stack.push(n);
      });
    }
  }

  checkWin();
  renderBoard();
}

function chordCell(r, c) {
  const cell = board[r][c];
  if (!cell.open || cell.count === 0) return;
  const neighbors = getNeighbors(r, c);
  const flagged = neighbors.filter((n) => n.flag).length;
  if (flagged === cell.count) {
    neighbors.forEach((n) => {
      if (!n.open && !n.flag) revealCell(n.r, n.c);
    });
  }
}

function checkWin() {
  const cfg = DIFFICULTIES[currentDiff];
  const safeCells = cfg.rows * cfg.cols - cfg.mines;
  if (revealedCount >= safeCells) {
    finishGame(true);
  }
}

function finishGame(won) {
  gameOver = true;
  clearInterval(timerInterval);
  const cfg = DIFFICULTIES[currentDiff];
  const st = profile.stats[currentDiff];
  st.played++;

  board.flat().forEach((cell) => {
    if (cell.mine && !won) cell.open = true;
    if (cell.mine && won) cell.flag = true;
  });

  const toast = document.getElementById('result-toast');
  const titleEl = document.getElementById('toast-title');
  const descEl = document.getElementById('toast-desc');

  if (won) {
    st.won++;
    if (st.bestTime === null || timerSeconds < st.bestTime) {
      st.bestTime = timerSeconds;
    }
    const speedBonus = Math.max(0, (cfg.targetTime - timerSeconds) * 2);
    const earned = cfg.basePoints + speedBonus;
    const prevTitle = getCurrentTitleInfo(profile.points).current.name;
    profile.points += earned;
    const newTitle = getCurrentTitleInfo(profile.points).current;

    document.getElementById('btn-reset').innerHTML = SVG_ICONS.faceWin;
    titleEl.textContent = prevTitle !== newTitle.name
      ? `Новый титул: ${newTitle.name}!`
      : `Победа за ${timerSeconds} сек.!`;
    descEl.textContent = `+${earned} очков рейтинга (бонус скорости: +${speedBonus})`;
    if (navigator.vibrate) navigator.vibrate([40, 40, 80]);
  } else {
    document.getElementById('btn-reset').innerHTML = SVG_ICONS.faceLose;
    titleEl.textContent = 'Подрыв на мине';
    descEl.textContent = 'Попробуйте ещё раз — поле уже готово';
    if (navigator.vibrate) navigator.vibrate(140);
  }

  saveProfile();
  renderBoard();
  toast.classList.remove('hidden');
}

function startTimer() {
  timerInterval = setInterval(() => {
    timerSeconds = Math.min(999, timerSeconds + 1);
    updateHud();
  }, 1000);
}

function updateHud() {
  const cfg = DIFFICULTIES[currentDiff];
  const left = Math.max(-99, cfg.mines - flagsPlaced);
  document.getElementById('mines-count').textContent = String(left).padStart(3, '0');
  document.getElementById('timer-count').textContent = String(timerSeconds).padStart(3, '0');
}

document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    initGame(btn.dataset.diff);
  });
});

document.getElementById('mode-dig').addEventListener('click', () => {
  inputMode = 'dig';
  document.getElementById('mode-dig').classList.add('active');
  document.getElementById('mode-flag').classList.remove('active');
});

document.getElementById('mode-flag').addEventListener('click', () => {
  inputMode = 'flag';
  document.getElementById('mode-flag').classList.add('active');
  document.getElementById('mode-dig').classList.remove('active');
});

document.getElementById('btn-reset').addEventListener('click', () => initGame());
document.getElementById('btn-new-map').addEventListener('click', () => initGame());
document.getElementById('toast-again').addEventListener('click', () => initGame());

const modal = document.getElementById('modal-stats');
document.getElementById('btn-profile').addEventListener('click', () => modal.classList.remove('hidden'));
document.getElementById('btn-close-modal').addEventListener('click', () => modal.classList.add('hidden'));

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('btn-install').classList.remove('hidden');
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  document.getElementById('btn-install').classList.add('hidden');
});

document.getElementById('btn-install').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  if (outcome === 'accepted') {
    document.getElementById('btn-install').classList.add('hidden');
  }
});

if ('serviceWorker' in navigator) {
  const swUrl = new URL('./sw.js', window.location.href.endsWith('/') || window.location.pathname.includes('.') ? window.location.href : `${window.location.href}/`);
  navigator.serviceWorker.register(swUrl.href).catch(() => {});
}

window.addEventListener('resize', () => renderBoard());

updateProfileUI();
initGame('easy');