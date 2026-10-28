import { slideRow } from './row.js';
import {
  DIRECTIONS,
  cloneBoard,
  createBoard,
  emptyCells,
  fromRows,
  sameBoard,
  toRows
} from './board.js';

export { DIRECTIONS, createBoard };

export function move(board, direction) {
  const rows = toRows(board, direction).map((row) => slideRow(row).row);
  return fromRows(rows, direction);
}

export function score(board, direction) {
  return toRows(board, direction).reduce((total, row) => total + slideRow(row).gained, 0);
}

export function spawn(board, rng = Math.random) {
  const cells = emptyCells(board);
  if (cells.length === 0) return cloneBoard(board);

  const { x, y } = cells[Math.min(cells.length - 1, Math.floor(rng() * cells.length))];
  const value = rng() < 0.9 ? 2 : 4;

  const next = cloneBoard(board);
  next[y][x] = value;
  return next;
}

export function hasMoves(board) {
  return DIRECTIONS.some((direction) => !sameBoard(board, move(board, direction)));
}

export { slideRow };
