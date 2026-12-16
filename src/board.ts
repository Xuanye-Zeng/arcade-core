export type Board = number[][];
export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Cell {
  x: number;
  y: number;
}

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export function createBoard(size = 4): Board {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function sameBoard(a: Board, b: Board): boolean {
  return a.every((row, y) => row.every((value, x) => value === b[y][x]));
}

export function emptyCells(board: Board): Cell[] {
  const cells: Cell[] = [];
  board.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value === 0) cells.push({ x, y });
    });
  });
  return cells;
}

function transpose(board: Board): Board {
  return board[0].map((_, x) => board.map((row) => row[x]));
}

function flipRows(board: Board): Board {
  return board.map((row) => [...row].reverse());
}

// Every direction is solved as a left slide, so the board is turned on the way
// in and turned back the same number of steps on the way out.
export function toRows(board: Board, direction: Direction): Board {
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
      throw new Error(`Unknown direction: ${String(direction)}`);
  }
}

export function fromRows(rows: Board, direction: Direction): Board {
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
      throw new Error(`Unknown direction: ${String(direction)}`);
  }
}

// Undoes the turn in toRows for a single cell, so a position inside a row maps
// back to a position on the board.
export function cellAt(rowIndex: number, columnIndex: number, direction: Direction, size: number): Cell {
  switch (direction) {
    case 'left':
      return { x: columnIndex, y: rowIndex };
    case 'right':
      return { x: size - 1 - columnIndex, y: rowIndex };
    case 'up':
      return { x: rowIndex, y: columnIndex };
    case 'down':
      return { x: rowIndex, y: size - 1 - columnIndex };
    default:
      throw new Error(`Unknown direction: ${String(direction)}`);
  }
}
