const STORAGE_KEY = `sudoku_${location.pathname.replace(/\//g, "_")}`;

const TITLES = [
  { min: 0, name: "Новичок" },
  { min: 150, name: "Ученик логики" },
  { min: 400, name: "Искатель цифр" },
  { min: 800, name: "Любитель головоломок" },
  { min: 1400, name: "Тактик сетки" },
  { min: 2200, name: "Аналитик" },
  { min: 3200, name: "Стратег квадратов" },
  { min: 4500, name: "Знаток комбинаций" },
  { min: 6200, name: "Мастер дедукции" },
  { min: 8500, name: "Виртуоз чисел" },
  { min: 11500, name: "Гроссмейстер Судоку" },
  { min: 15000, name: "Хранитель матриц" },
  { min: 20000, name: "Архитектор логики" },
  { min: 27000, name: "Оракул цифр" },
  { min: 35000, name: "Повелитель Судоку" }
];

function getTitleInfo(score) {
  let current = TITLES[0];
  let next = null;
  for (let i = 0; i < TITLES.length; i++) {
    if (score >= TITLES[i].min) {
      current = TITLES[i];
      next = TITLES[i + 1] || null;
    }
  }
  return { current, next };
}

function calculateMatchScore({ difficulty, seconds, mistakes, hintsUsed }) {
  const baseMap = { easy: 100, medium: 250, hard: 550 };
  const targetTimeMap = { easy: 240, medium: 480, hard: 900 };

  const base = baseMap[difficulty] || 100;
  const targetTime = targetTimeMap[difficulty] || 300;
  const speedBonus = Math.max(0, Math.round((targetTime - seconds) * 0.4));
  const flawlessBonus = mistakes === 0 ? Math.round(base * 0.3) : 0;
  const penalty = mistakes * 35 + hintsUsed * 50;

  return Math.max(25, base + speedBonus + flawlessBonus - penalty);
}

function createDefaultStats() {
  return {
    gamesPlayed: 0,
    winsByDiff: { easy: 0, medium: 0, hard: 0 },
    bestTime: { easy: null, medium: null, hard: null },
    streak: 0,
    bestStreak: 0,
    historyLog: []
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { totalScore: 0, wins: 0, soundEnabled: true, stats: createDefaultStats(), activeGame: null };
    const parsed = JSON.parse(raw);
    const mergedStats = { ...createDefaultStats(), ...(parsed.stats || {}) };
    if (!Array.isArray(mergedStats.historyLog)) mergedStats.historyLog = [];
    return {
      totalScore: parsed.totalScore || 0,
      wins: parsed.wins || 0,
      soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true,
      stats: mergedStats,
      activeGame: parsed.activeGame || null
    };
  } catch {
    return { totalScore: 0, wins: 0, soundEnabled: true, stats: createDefaultStats(), activeGame: null };
  }
}

function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Не удалось сохранить в localStorage:", e);
  }
}