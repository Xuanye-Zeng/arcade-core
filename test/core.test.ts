import test from 'node:test';
import assert from 'node:assert/strict';
import { canMove, createBoard, hasMoves, move, moveTiles, score, slideRow, spawn } from '../src/index.js';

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
  const next = spawn(board, () => values.shift() ?? 0);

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

test('canMove rejects a direction that changes nothing', () => {
  const board = [
    [2, 4, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];
  assert.equal(canMove(board, 'left'), false);
  assert.equal(canMove(board, 'right'), true);
  assert.equal(canMove(board, 'up'), false);
  assert.equal(canMove(board, 'down'), true);
});

test('moveTiles says where every tile went', () => {
  const board = [
    [0, 2, 0, 2],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];
  const result = moveTiles(board, 'left');

  assert.deepEqual(result.board[0], [4, 0, 0, 0]);
  assert.equal(result.gained, 4);
  assert.deepEqual(result.moves, [
    { from: { x: 1, y: 0 }, to: { x: 0, y: 0 }, value: 2, merged: false },
    { from: { x: 3, y: 0 }, to: { x: 0, y: 0 }, value: 2, merged: true }
  ]);
});

test('moveTiles maps rows back for every direction', () => {
  const board = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 8, 0]
  ];

  assert.deepEqual(moveTiles(board, 'up').moves, [
    { from: { x: 2, y: 3 }, to: { x: 2, y: 0 }, value: 8, merged: false }
  ]);
  assert.deepEqual(moveTiles(board, 'right').moves, [
    { from: { x: 2, y: 3 }, to: { x: 3, y: 3 }, value: 8, merged: false }
  ]);
});
