import { DIRECTIONS, advanceState, createInitialState, setDirection } from "./snakeLogic.js";

const GRID_SIZE = 20;
const TICK_MS = 140;
const LOOP_MS = 33;
const SPEEDS = {
  delicate: 190,
  getaway: 95
};

const gridEl = document.querySelector("[data-grid]");
const scoreEl = document.querySelector("[data-score]");
const highScoreEl = document.querySelector("[data-high-score]");
const statusEl = document.querySelector("[data-status]");
const restartBtn = document.querySelector("[data-restart]");
const pauseBtn = document.querySelector("[data-pause]");
const startBtn = document.querySelector("[data-start]");
const themeToggleEl = document.querySelector("[data-theme-toggle]");
const speedToggleEl = document.querySelector("[data-speed-toggle]");
const controlButtons = document.querySelectorAll("[data-direction]");
const sparkleLayerEl = document.querySelector("[data-sparkle-layer]");
const endPanelEl = document.querySelector("[data-end-panel]");
const endScoreEl = document.querySelector("[data-end-score]");
const endHighScoreEl = document.querySelector("[data-end-high-score]");
const endCloseBtn = document.querySelector("[data-end-close]");
const HIGH_SCORE_KEY = "snakeHighScore";
const THEME_KEY = "snakeTheme";

let state = createInitialState(GRID_SIZE);
let hasStarted = false;
let isPaused = false;
let lastTickAt = 0;
let endPanelDismissed = false;
let highScore = loadHighScore();
let recordToBeat = highScore;
let didBeatRecordThisRun = false;
let currentTheme = loadTheme();
let speedMode = "delicate";

const directionMap = {
  ArrowUp: DIRECTIONS.UP,
  ArrowDown: DIRECTIONS.DOWN,
  ArrowLeft: DIRECTIONS.LEFT,
  ArrowRight: DIRECTIONS.RIGHT,
  w: DIRECTIONS.UP,
  s: DIRECTIONS.DOWN,
  a: DIRECTIONS.LEFT,
  d: DIRECTIONS.RIGHT,
  W: DIRECTIONS.UP,
  S: DIRECTIONS.DOWN,
  A: DIRECTIONS.LEFT,
  D: DIRECTIONS.RIGHT
};

buildGrid();
applyTheme(currentTheme);
render();

const interval = setInterval(() => {
  if (!hasStarted || isPaused || state.isGameOver) return;
  const now = performance.now();
  if (now - lastTickAt < getCurrentTickMs()) return;
  lastTickAt = now;
  const prevState = state;
  state = advanceState(state);
  handleScoreEffects(prevState, state);
  render();
}, LOOP_MS);

window.addEventListener("keydown", (event) => {
  const nextDirection = directionMap[event.key];
  if (nextDirection) {
    event.preventDefault();
    state = setDirection(state, nextDirection);
  }
  if (event.key === " ") {
    event.preventDefault();
    togglePause();
  }
});

controlButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const direction = button.getAttribute("data-direction");
    state = setDirection(state, DIRECTIONS[direction]);
  });
});

restartBtn.addEventListener("click", () => resetGame(false));

pauseBtn.addEventListener("click", () => {
  togglePause();
});

if (startBtn) {
  startBtn.addEventListener("click", () => {
    startGame();
  });
}

if (endCloseBtn) {
  endCloseBtn.addEventListener("click", () => {
    endPanelDismissed = true;
    render();
  });
}

if (themeToggleEl) {
  themeToggleEl.addEventListener("change", () => {
    currentTheme = themeToggleEl.checked ? "reputation" : "classic";
    applyTheme(currentTheme);
    saveTheme(currentTheme);
    render();
  });
}

if (speedToggleEl) {
  speedToggleEl.addEventListener("change", () => {
    speedMode = speedToggleEl.checked ? "getaway" : "delicate";
  });
}

window.addEventListener("beforeunload", () => {
  clearInterval(interval);
});

function buildGrid() {
  gridEl.style.setProperty("--grid-size", GRID_SIZE);
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    fragment.append(cell);
  }
  gridEl.replaceChildren(fragment);
}

function render() {
  const cells = gridEl.children;
  for (const cell of cells) {
    cell.className = "cell";
  }

  gridEl.style.setProperty("--snake-color", state.snakeColor || "#3b845f");
  gridEl.style.setProperty("--snake-head-color", state.snakeColor || "#3b845f");
  gridEl.style.setProperty("--food-color", state.food?.color || "#d73f3f");

  state.snake.forEach((segment, idx) => {
    const cell = getCell(segment.x, segment.y);
    if (cell) cell.classList.add(idx === 0 ? "snake-head" : "snake");
  });

  if (state.food) {
    const foodCell = getCell(state.food.x, state.food.y);
    if (foodCell) foodCell.classList.add("food");
  }

  scoreEl.textContent = String(state.score);
  highScoreEl.textContent = String(highScore);
  if (startBtn) {
    startBtn.classList.toggle("hidden", hasStarted);
  }
  if (speedToggleEl) {
    speedToggleEl.checked = speedMode === "getaway";
  }
  if (endScoreEl) endScoreEl.textContent = String(state.score);
  if (endHighScoreEl) endHighScoreEl.textContent = String(highScore);

  if (state.isGameOver) {
    statusEl.textContent = isReputationTheme() ? "End Game" : "Game over";
    pauseBtn.disabled = true;
  } else if (!hasStarted) {
    statusEl.textContent = "Ready";
    pauseBtn.disabled = true;
  } else if (isPaused) {
    statusEl.textContent = "Paused";
    pauseBtn.disabled = false;
  } else {
    statusEl.textContent = "Running";
    pauseBtn.disabled = false;
  }

  if (endPanelEl) {
    const showEndPanel = state.isGameOver && isReputationTheme() && !endPanelDismissed;
    endPanelEl.classList.toggle("hidden", !showEndPanel);
  }
}

function togglePause() {
  if (!hasStarted || state.isGameOver) return;
  isPaused = !isPaused;
  pauseBtn.textContent = isPaused ? "Resume" : "Pause";
  render();
}

function getCell(x, y) {
  return gridEl.children[y * GRID_SIZE + x];
}

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch {
    // Ignore storage errors so gameplay still works in restricted browsers.
  }
}

function loadTheme() {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === "classic" ? "classic" : "reputation";
  } catch {
    return "reputation";
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors so gameplay still works in restricted browsers.
  }
}

function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  if (themeToggleEl) {
    themeToggleEl.checked = theme === "reputation";
  }
}

function handleScoreEffects(prevState, nextState) {
  const scoreIncreased = nextState.score > prevState.score;
  if (!scoreIncreased) return;

  if (nextState.score % 10 === 0) {
    triggerSparkleBurst("small");
  }

  if (!didBeatRecordThisRun && nextState.score > recordToBeat) {
    didBeatRecordThisRun = true;
    triggerSparkleBurst("big");
  }

  if (nextState.score > highScore) {
    highScore = nextState.score;
    saveHighScore(highScore);
  }
}

function triggerSparkleBurst(size = "small") {
  if (!sparkleLayerEl) return;

  const sparkleCount = size === "big" ? 70 : 28;
  const minSize = size === "big" ? 8 : 5;
  const maxSize = size === "big" ? 16 : 10;
  const spreadX = size === "big" ? 160 : 90;
  const minRise = size === "big" ? -300 : -190;
  const maxRise = size === "big" ? -120 : -90;

  for (let i = 0; i < sparkleCount; i += 1) {
    const sparkle = document.createElement("span");
    sparkle.className = size === "big" ? "sparkle big" : "sparkle";

    const startX = Math.random() * window.innerWidth;
    const startY = window.innerHeight * (0.52 + Math.random() * 0.45);
    const dx = (Math.random() * spreadX * 2 - spreadX).toFixed(0);
    const dy = (minRise + Math.random() * (maxRise - minRise)).toFixed(0);
    const sparkleSize = (minSize + Math.random() * (maxSize - minSize)).toFixed(0);

    sparkle.style.left = `${startX.toFixed(0)}px`;
    sparkle.style.top = `${startY.toFixed(0)}px`;
    sparkle.style.setProperty("--dx", `${dx}px`);
    sparkle.style.setProperty("--dy", `${dy}px`);
    sparkle.style.setProperty("--sparkle-size", `${sparkleSize}px`);

    sparkleLayerEl.append(sparkle);
    window.setTimeout(() => sparkle.remove(), size === "big" ? 1400 : 1000);
  }
}

function startGame() {
  hasStarted = true;
  isPaused = false;
  lastTickAt = performance.now();
  pauseBtn.textContent = "Pause";
  render();
}

function resetGame(startImmediately) {
  state = createInitialState(GRID_SIZE);
  hasStarted = startImmediately;
  isPaused = false;
  endPanelDismissed = false;
  recordToBeat = highScore;
  didBeatRecordThisRun = false;
  lastTickAt = performance.now();
  pauseBtn.textContent = "Pause";
  render();
}

function isReputationTheme() {
  return currentTheme === "reputation";
}

function getCurrentTickMs() {
  if (!isReputationTheme()) return TICK_MS;
  return speedMode === "getaway" ? SPEEDS.getaway : SPEEDS.delicate;
}
