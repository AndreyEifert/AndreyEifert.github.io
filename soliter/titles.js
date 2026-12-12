const PASTEL_PALETTE = [
  "#98d8aa", // пастельный шалфей
  "#a2c4f5", // пастельный небесно-лавандовый
  "#f7b7a3", // пастельный персиковый
  "#f5dfa0"  // пастельный сливочно-золотой
];

const TITLES = [
  // Блок 1 (4 разных иконки — пастельный шалфей)
  { rating: 0,    tier: 1,  name: "Ученик тасовки", desc: "Первые шаги в мире пасьянсов" },
  { rating: 900,  tier: 2,  name: "Искатель удачи", desc: "Освоение базовых раскладов" },
  { rating: 1000, tier: 3,  name: "Новичок стола", desc: "Стартовый ранг игрока" },
  { rating: 1080, tier: 4,  name: "Бронзовый пасьянсист", desc: "Уверенное понимание правил" },

  // Блок 2 (4 разных иконки — пастельный небесно-лавандовый)
  { rating: 1160, tier: 5,  name: "Ловкий раскладчик", desc: "Быстрый поиск нужных карт" },
  { rating: 1250, tier: 6,  name: "Серебряный тактик", desc: "Умение просчитывать ходы вперёд" },
  { rating: 1350, tier: 7,  name: "Следопыт мастей", desc: "Безошибочная навигация по колоде" },
  { rating: 1460, tier: 8,  name: "Золотой стратег", desc: "Высокий процент успешных партий" },

  // Блок 3 (4 разных иконки — пастельный персиковый)
  { rating: 1580, tier: 9,  name: "Хранитель тузов", desc: "Мастер своевременного сброса" },
  { rating: 1710, tier: 10, name: "Рыцарь четырёх мастей", desc: "Покоритель сложных закрытых рядов" },
  { rating: 1850, tier: 11, name: "Провидец колоды", desc: "Интуитивное чутье скрытых карт" },
  { rating: 2000, tier: 12, name: "Платиновый виртуоз", desc: "Безупречная техника и скорость" },

  // Блок 4 (4 разных иконки — пастельный сливочно-золотой)
  { rating: 2180, tier: 13, name: "Магистр пасьянса", desc: "Признанный эксперт карточного стола" },
  { rating: 2380, tier: 14, name: "Король Косынки", desc: "Властелин любой раздачи" },
  { rating: 2600, tier: 15, name: "Гроссмейстер расклада", desc: "Элитный уровень мастерства" },
  { rating: 2850, tier: 16, name: "Астральный картомант", desc: "Почти стопроцентная эффективность" },

  // Высшие титулы (продолжают цикл в пастельном шалфее)
  { rating: 3150, tier: 17, name: "Дракон сукна", desc: "Легенда карточных залов" },
  { rating: 3500, tier: 18, name: "Абсолютный Архитектор Колоды", desc: "Высший титул в игре" }
];

function getTitleBadgeSVG(title, locked = false) {
  const colorGroup = Math.floor((title.tier - 1) / 4) % PASTEL_PALETTE.length;
  const shapeIndex = (title.tier - 1) % 4;
  const color = locked ? "#777777" : PASTEL_PALETTE[colorGroup];
  let innerShape = "";

  if (shapeIndex === 0) {
    innerShape = `<circle cx="12" cy="11.5" r="3.2" fill="${color}" />`;
  } else if (shapeIndex === 1) {
    innerShape = `<polygon points="12,7.5 16,11.5 12,15.5 8,11.5" fill="${color}" />`;
  } else if (shapeIndex === 2) {
    innerShape = `<polygon points="12,7 13.5,10.2 17,10.6 14.4,13 15.1,16.4 12,14.7 8.9,16.4 9.6,13 7,10.6 10.5,10.2" fill="${color}" />`;
  } else {
    innerShape = `<path d="M7.5 14.5L6.5 9L10 11.5L12 8L14 11.5L17.5 9L16.5 14.5H7.5Z" fill="${color}" />`;
  }

  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://w3.org">
      <path d="M12 2.5L4.5 5.8V11.8C4.5 16.7 7.7 21.1 12 22.3C16.3 21.1 19.5 16.7 19.5 11.8V5.8L12 2.5Z"
            fill="#363636" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
      ${innerShape}
    </svg>
  `;
}

const STATS_KEY = "solitaire_dark_stats_v1";

function loadStats() {
  const fallback = {
    rating: 1000,
    played: 0,
    won: 0,
    streak: 0,
    bestStreak: 0,
    bestTime: null,
    bestScore: 0,
    gamesHistory: []
  };
  try {
    const raw = localStorage.getItem(STATS_KEY);
    const parsed = raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    if (!Array.isArray(parsed.gamesHistory)) parsed.gamesHistory = [];
    return parsed;
  } catch {
    return fallback;
  }
}

function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function recordGameEntry(stats, entry) {
  const now = new Date();
  const dateStr = now.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
  stats.gamesHistory.unshift({
    date: dateStr,
    ...entry
  });
  if (stats.gamesHistory.length > 50) {
    stats.gamesHistory.length = 50;
  }
}

function getTitleInfo(rating) {
  let currentIndex = 0;
  for (let i = 0; i < TITLES.length; i++) {
    if (rating >= TITLES[i].rating) {
      currentIndex = i;
    } else {
      break;
    }
  }
  const current = TITLES[currentIndex];
  const next = TITLES[currentIndex + 1] || null;
  let progress = 100;
  let remaining = 0;

  if (next) {
    const span = next.rating - current.rating;
    const gained = Math.max(0, rating - current.rating);
    progress = Math.min(100, Math.round((gained / span) * 100));
    remaining = next.rating - rating;
  }

  return { current, next, currentIndex, progress, remaining };
}

function calculateWinRatingGain(stats, score, seconds) {
  const base = 30;
  const speedBonus = seconds < 120 ? 20 : seconds < 240 ? 12 : seconds < 400 ? 5 : 0;
  const streakBonus = Math.min(25, stats.streak * 4);
  const scoreBonus = Math.max(0, Math.floor(score / 100));
  return base + speedBonus + streakBonus + scoreBonus;
}

function formatDuration(sec) {
  if (sec === null || sec === undefined) return "—";
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function renderRankAndStatsUI() {
  const stats = loadStats();
  const info = getTitleInfo(stats.rating);

  document.getElementById("menu-title-icon").innerHTML = getTitleBadgeSVG(info.current, false);
  document.getElementById("menu-title-name").textContent = info.current.name;
  document.getElementById("menu-rating").textContent = stats.rating;
  document.getElementById("menu-progress-fill").style.width = `${info.progress}%`;
  document.getElementById("menu-next-info").textContent = info.next
    ? `До «${info.next.name}»: ${info.remaining}`
    : "Максимальный титул достигнут!";

  document.getElementById("game-title-icon").innerHTML = getTitleBadgeSVG(info.current, false);
  document.getElementById("game-title-name").textContent = info.current.name;
  document.getElementById("game-title-rating").textContent = stats.rating;

  document.getElementById("stat-rating").textContent = stats.rating;
  document.getElementById("stat-played").textContent = stats.played;
  document.getElementById("stat-won").textContent = stats.won;
  const winrate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  document.getElementById("stat-winrate").textContent = `${winrate}%`;
  document.getElementById("stat-streak").textContent = stats.streak;
  document.getElementById("stat-best-streak").textContent = stats.bestStreak;
  document.getElementById("stat-best-time").textContent = formatDuration(stats.bestTime);
  document.getElementById("stat-best-score").textContent = stats.bestScore;

  const listEl = document.getElementById("titles-list");
  listEl.innerHTML = "";
  let unlockedCount = 0;

  TITLES.forEach((t, idx) => {
    const unlocked = stats.rating >= t.rating;
    if (unlocked) unlockedCount++;
    const isCurrent = idx === info.currentIndex;

    const item = document.createElement("div");
    item.className = `title-item ${unlocked ? "unlocked" : "locked"} ${isCurrent ? "current" : ""}`;
    item.innerHTML = `
      <div class="title-item-icon">${getTitleBadgeSVG(t, !unlocked)}</div>
      <div class="title-item-info">
        <div class="title-item-name">${t.name}</div>
        <div class="title-item-req">${t.rating} очков · ${t.desc}</div>
      </div>
    `;
    listEl.appendChild(item);
  });

  document.getElementById("titles-unlocked-count").textContent = unlockedCount;

  const historyListEl = document.getElementById("games-history-list");
  const historyCountEl = document.getElementById("games-history-count");
  historyCountEl.textContent = stats.gamesHistory.length;
  historyListEl.innerHTML = "";

  if (stats.gamesHistory.length === 0) {
    historyListEl.innerHTML = `<div class="history-empty">Сыгранных партий пока нет. Завершите или начните новую раздачу, чтобы она появилась в журнале.</div>`;
  } else {
    stats.gamesHistory.forEach((g) => {
      const isWin = g.result === "win";
      const deltaSign = g.ratingDelta >= 0 ? `+${g.ratingDelta}` : `${g.ratingDelta}`;
      const row = document.createElement("div");
      row.className = `game-row-item ${isWin ? "win" : "loss"}`;
      row.innerHTML = `
        <div class="game-row-main">
          <div class="game-row-status">
            <span>${isWin ? "Победа" : "Не завершена"}</span>
            <span class="game-row-date">${g.date}</span>
          </div>
          <div class="game-row-meta">
            Счет: ${g.score} · Ходов: ${g.moves} · Время: ${formatDuration(g.seconds)}
          </div>
        </div>
        <div class="game-row-rating ${g.ratingDelta >= 0 ? "plus" : "minus"}">${deltaSign}</div>
      `;
      historyListEl.appendChild(row);
    });
  }
}