const STORAGE_KEY = `sudoku_${location.pathname.replace(/\//g, "_")}`;

const BASE_SCORE_MAP = { easy: 100, medium: 500, hard: 1100 };

const TITLES = [
  { min: 0, name: "Новичок" },
  { min: 300, name: "Ученик логики" },
  { min: 800, name: "Искатель цифр" },
  { min: 1600, name: "Любитель головоломок" },
  { min: 2800, name: "Тактик сетки" },
  { min: 4400, name: "Аналитик" },
  { min: 6400, name: "Стратег квадратов" },
  { min: 9000, name: "Знаток комбинаций" },
  { min: 12400, name: "Мастер дедукции" },
  { min: 17000, name: "Виртуоз чисел" },
  { min: 23000, name: "Гроссмейстер Судоку" },
  { min: 30000, name: "Хранитель матриц" },
  { min: 40000, name: "Архитектор логики" },
  { min: 54000, name: "Оракул цифр" },
  { min: 70000, name: "Повелитель Судоку" }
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

function getBaseMatchScore(difficulty, autoCandidatesUsed = false, mistakes = 0, hintsUsed = 0) {
  const raw = BASE_SCORE_MAP[difficulty] || 100;
  const penalty = mistakes * 35 + hintsUsed * 50;
  let current = Math.max(25, raw - penalty);
  if (autoCandidatesUsed) {
    current = Math.max(15, Math.floor(current / 2));
  }
  return current;
}

function calculateMatchScore({ difficulty, seconds, mistakes, hintsUsed, autoCandidatesUsed }) {
  const targetTimeMap = { easy: 240, medium: 600, hard: 1200 };
  const base = BASE_SCORE_MAP[difficulty] || 100;
  const targetTime = targetTimeMap[difficulty] || 300;
  const speedBonus = Math.max(0, Math.round((targetTime - seconds) * 0.4));
  const flawlessBonus = mistakes === 0 ? Math.round(base * 0.3) : 0;
  const penalty = mistakes * 35 + hintsUsed * 50;

  let total = Math.max(25, base + speedBonus + flawlessBonus - penalty);
  if (autoCandidatesUsed) {
    total = Math.max(15, Math.floor(total / 2));
  }
  return total;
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