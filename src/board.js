export const DIRECTIONS = ['up', 'down', 'left', 'right'];

export function createBoard(size = 4) {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}

export function cloneBoard(board) {
  return board.map((row) => [...row]);
}

export function sameBoard(a, b) {
  return a.every((row, y) => row.every((value, x) => value === b[y][x]));
}

export function emptyCells(board) {
  const cells = [];
  board.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value === 0) cells.push({ x, y });
    });
  });
  return cells;
}

function transpose(board) {
  return board[0].map((_, x) => board.map((row) => row[x]));
}

function flipRows(board) {
  return board.map((row) => [...row].reverse());
}

// Every direction is solved as a left slide, so the board is turned on the way
// in and turned back the same number of steps on the way out.
export function toRows(board, direction) {
  switch (direction) {
    case 'left':
      return cloneBoard(board);
    case 'right':
      return flipRows(board);
    case 'up':
      return transpose(board);
    case 'down':
      return flipRows(transpose(board));
    default:
      throw new Error(`Unknown direction: ${direction}`);
  }
}

export function fromRows(rows, direction) {
  switch (direction) {
    case 'left':
      return rows;
    case 'right':
      return flipRows(rows);
    case 'up':
      return transpose(rows);
    case 'down':
      return transpose(flipRows(rows));
    default:
      throw new Error(`Unknown direction: ${direction}`);
  }
}
