import test from "node:test";
import assert from "node:assert/strict";

import { DIRECTIONS, FOOD_COLORS, advanceState, createInitialState, placeFood, setDirection } from "../src/snakeLogic.js";

test("moves snake one cell each tick", () => {
  const state = createInitialState(10, () => 0);
  const next = advanceState(state, () => 0);

  assert.deepEqual(next.snake[0], { x: state.snake[0].x + 1, y: state.snake[0].y });
  assert.equal(next.snake.length, state.snake.length);
});

test("blocks immediate reverse direction", () => {
  const state = createInitialState(10, () => 0);
  const next = setDirection(state, DIRECTIONS.LEFT);

  assert.equal(next.nextDirection, DIRECTIONS.RIGHT);
});

test("grows and increments score when eating food", () => {
  const state = {
    gridSize: 10,
    snake: [
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 0, y: 2 }
    ],
    snakeColor: "#3b845f",
    direction: DIRECTIONS.RIGHT,
    nextDirection: DIRECTIONS.RIGHT,
    food: { x: 3, y: 2, color: "#2e86de" },
    score: 0,
    isGameOver: false
  };

  const next = advanceState(state, () => 0);
  assert.equal(next.score, 1);
  assert.equal(next.snake.length, 4);
  assert.deepEqual(next.snake[0], { x: 3, y: 2 });
  assert.equal(next.snakeColor, "#2e86de");
});

test("sets game over on wall collision", () => {
  const state = {
    gridSize: 6,
    snake: [{ x: 5, y: 2 }],
    snakeColor: "#3b845f",
    direction: DIRECTIONS.RIGHT,
    nextDirection: DIRECTIONS.RIGHT,
    food: { x: 0, y: 0, color: "#e67e22" },
    score: 0,
    isGameOver: false
  };

  const next = advanceState(state, () => 0);
  assert.equal(next.isGameOver, true);
});

test("sets game over on self collision", () => {
  const state = {
    gridSize: 10,
    snake: [
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 }
    ],
    snakeColor: "#3b845f",
    direction: DIRECTIONS.LEFT,
    nextDirection: DIRECTIONS.LEFT,
    food: { x: 9, y: 9, color: "#8e44ad" },
    score: 0,
    isGameOver: false
  };

  const next = advanceState(state, () => 0);
  assert.equal(next.isGameOver, true);
});

test("food never spawns on snake", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 }
  ];
  const food = placeFood(snake, 3, null, () => 0);

  assert.notEqual(food, null);
  assert.equal(food.x === 0 && food.y === 0, false);
  assert.equal(food.x === 1 && food.y === 0, false);
  assert.equal(food.x === 2 && food.y === 0, false);
});

test("new food color is different from previous food color", () => {
  const snake = [{ x: 1, y: 1 }];
  const previousColor = FOOD_COLORS[0];
  const food = placeFood(snake, 3, previousColor, () => 0);
  assert.notEqual(food.color, previousColor);
});
