import { slideRow } from './row.js';
import {
  DIRECTIONS,
  cellAt,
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

export function canMove(board, direction) {
  return !sameBoard(board, move(board, direction));
}

export function hasMoves(board) {
  return DIRECTIONS.some((direction) => canMove(board, direction));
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

export function moveTiles(board, direction) {
  const size = board.length;
  const rows = toRows(board, direction);
  const fused = rows.map((row) => slideRow(row));
  const moves = [];

  fused.forEach((result, rowIndex) => {
    result.moves.forEach(({ from, to, merged }) => {
      moves.push({
        from: cellAt(rowIndex, from, direction, size),
        to: cellAt(rowIndex, to, direction, size),
        value: rows[rowIndex][from],
        merged
      });
    });
  });

  return {
    board: fromRows(fused.map((result) => result.row), direction),
    gained: fused.reduce((total, result) => total + result.gained, 0),
    moves
  };
}

export { slideRow };

export {
  BATTLESHIP_SIZE,
  FLEET,
  createRandomBoard,
  hideShips,
  isGameComplete,
  isSunk,
  isValidShot,
  updateBoard
} from './battleship.js';
