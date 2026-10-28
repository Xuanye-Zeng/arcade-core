import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, slideRow, hasMoves, move, score, spawn } from '../src/index.js';

test('a row merges each tile at most once', () => {
  assert.deepEqual(slideRow([2, 2, 2, 2]).row, [4, 4, 0, 0]);
  assert.deepEqual(slideRow([4, 4, 8, 0]).row, [8, 8, 0, 0]);
  assert.deepEqual(slideRow([2, 0, 0, 2]).row, [4, 0, 0, 0]);
});

test('merging a row reports the points it earned', () => {
  assert.equal(slideRow([2, 2, 2, 2]).gained, 8);
  assert.equal(slideRow([2, 4, 8, 16]).gained, 0);
});

test('move slides tiles in every direction', () => {
  const board = [
    [2, 0, 0, 2],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [4, 0, 0, 0]
  ];

  assert.deepEqual(move(board, 'left')[0], [4, 0, 0, 0]);
  assert.deepEqual(move(board, 'right')[0], [0, 0, 0, 4]);
  assert.deepEqual(move(board, 'up')[0], [2, 0, 0, 2]);
  assert.deepEqual(move(board, 'down')[3], [4, 0, 0, 2]);
});

test('move leaves the original board untouched', () => {
  const board = [
    [2, 2, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];
  const before = JSON.stringify(board);
  move(board, 'left');
  assert.equal(JSON.stringify(board), before);
});

test('score counts every tile created by a move', () => {
  const board = [
    [2, 2, 4, 4],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];
  assert.equal(score(board, 'left'), 12);
  assert.equal(score(board, 'up'), 0);
});

test('spawn fills one empty cell and takes a seeded rng', () => {
  const board = createBoard();
  const values = [0, 0.95];
  const next = spawn(board, () => values.shift());

  assert.equal(next[0][0], 4);
  assert.equal(next.flat().filter((value) => value !== 0).length, 1);
  assert.equal(board.flat().every((value) => value === 0), true);
});

test('hasMoves is false only when the board is locked', () => {
  const locked = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2]
  ];
  assert.equal(hasMoves(locked), false);
  assert.equal(hasMoves(createBoard()), false);

  const open = [
    [2, 2, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2]
  ];
  assert.equal(hasMoves(open), true);
});
