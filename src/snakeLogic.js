export const DIRECTIONS = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 }
};

export const FOOD_COLORS = ["#d73f3f", "#e67e22", "#2e86de", "#8e44ad", "#16a085", "#c0392b"];

export function createInitialState(gridSize = 20, randomFn = Math.random) {
  const mid = Math.floor(gridSize / 2);
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid }
  ];

  return {
    gridSize,
    snake,
    snakeColor: "#3b845f",
    direction: DIRECTIONS.RIGHT,
    nextDirection: DIRECTIONS.RIGHT,
    food: placeFood(snake, gridSize, null, randomFn),
    score: 0,
    isGameOver: false
  };
}

export function setDirection(state, candidateDirection) {
  if (!candidateDirection) return state;
  const current = state.nextDirection || state.direction;
  if (isOpposite(current, candidateDirection)) return state;
  return { ...state, nextDirection: candidateDirection };
}

export function advanceState(state, randomFn = Math.random) {
  if (state.isGameOver) return state;

  const direction = state.nextDirection || state.direction;
  const nextHead = {
    x: state.snake[0].x + direction.x,
    y: state.snake[0].y + direction.y
  };

  if (hitsWall(nextHead, state.gridSize)) {
    return { ...state, direction, isGameOver: true };
  }

  const eatsFood = Boolean(state.food) && nextHead.x === state.food.x && nextHead.y === state.food.y;
  const nextSnake = [nextHead, ...state.snake];

  if (!eatsFood) {
    nextSnake.pop();
  }

  if (hitsSelf(nextSnake)) {
    return { ...state, direction, isGameOver: true };
  }

  return {
    ...state,
    snake: nextSnake,
    snakeColor: eatsFood && state.food ? state.food.color : state.snakeColor,
    direction,
    nextDirection: direction,
    food: eatsFood ? placeFood(nextSnake, state.gridSize, state.food ? state.food.color : null, randomFn) : state.food,
    score: eatsFood ? state.score + 1 : state.score
  };
}

export function placeFood(snake, gridSize, previousColor = null, randomFn = Math.random) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const freeCells = [];

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) freeCells.push({ x, y });
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const idx = Math.floor(randomFn() * freeCells.length);
  const color = pickFoodColor(previousColor, randomFn);
  return { ...freeCells[idx], color };
}

function pickFoodColor(previousColor, randomFn) {
  if (FOOD_COLORS.length === 1) return FOOD_COLORS[0];

  let color = FOOD_COLORS[Math.floor(randomFn() * FOOD_COLORS.length)];
  if (previousColor && color === previousColor) {
    const alternatives = FOOD_COLORS.filter((candidate) => candidate !== previousColor);
    color = alternatives[Math.floor(randomFn() * alternatives.length)];
  }
  return color;
}

function hitsWall(point, gridSize) {
  return point.x < 0 || point.x >= gridSize || point.y < 0 || point.y >= gridSize;
}

function hitsSelf(snake) {
  const [head, ...body] = snake;
  return body.some((segment) => segment.x === head.x && segment.y === head.y);
}

function isOpposite(a, b) {
  return a.x + b.x === 0 && a.y + b.y === 0;
}
