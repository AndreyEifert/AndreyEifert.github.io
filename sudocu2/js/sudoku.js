function createRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateSeed() {
  return Math.random().toString(36).substring(2, 9).toUpperCase();
}

function isValid(board, row, col, num) {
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

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function fillBoard(board, rng) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
        for (const n of nums) {
          if (isValid(board, r, c, n)) {
            board[r][c] = n;
            if (fillBoard(board, rng)) return true;
            board[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function countSolutions(board, limit = 2) {
  let count = 0;
  function solve() {
    if (count >= limit) return;
    let bestR = -1, bestC = -1, bestOpts = null;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          const opts = [];
          for (let n = 1; n <= 9; n++) {
            if (isValid(board, r, c, n)) opts.push(n);
          }
          if (opts.length === 0) return;
          if (!bestOpts || opts.length < bestOpts.length) {
            bestOpts = opts;
            bestR = r;
            bestC = c;
          }
        }
      }
    }
    if (bestR === -1) {
      count++;
      return;
    }
    for (const n of bestOpts) {
      board[bestR][bestC] = n;
      solve();
      board[bestR][bestC] = 0;
    }
  }
  solve();
  return count;
}

function generatePuzzle(seed, difficulty) {
  const rng = createRng(`${seed}:${difficulty}`);
  const solution = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillBoard(solution, rng);

  const puzzle = solution.map((row) => [...row]);
  const cluesTarget = difficulty === "easy" ? 46 : difficulty === "medium" ? 35 : 25;
  let cellsToRemove = 81 - cluesTarget;

  const positions = shuffle(
    Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9]),
    rng
  );

  for (const [r, c] of positions) {
    if (cellsToRemove <= 0) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    if (difficulty !== "easy") {
      const copy = puzzle.map((row) => [...row]);
      if (countSolutions(copy, 2) !== 1) {
        puzzle[r][c] = backup;
        continue;
      }
    }
    cellsToRemove--;
  }

  return { puzzle, solution };
}