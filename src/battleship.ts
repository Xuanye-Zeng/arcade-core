// A Battleship board is 10 rows of 10 squares, read as board[y][x].
// Each square is { ship, shot }: `ship` is the name of the ship sitting on it
// (or null for open water) and `shot` is null until someone fires at it, then
// 'hit' or 'miss'.

import type { Cell } from './board.js';
import type { Random } from './random.js';

export type ShipName = 'carrier' | 'battleship' | 'cruiser' | 'submarine' | 'destroyer';
export type Shot = 'hit' | 'miss';

export interface Square {
  ship: ShipName | null;
  shot: Shot | null;
}

export type SeaBoard = Square[][];

export const BATTLESHIP_SIZE = 10;

// Placed in this order, biggest first, so the long ships still have room.
export const FLEET: readonly { name: ShipName; length: number }[] = [
  { name: 'carrier', length: 5 },
  { name: 'battleship', length: 4 },
  { name: 'cruiser', length: 3 },
  { name: 'submarine', length: 3 },
  { name: 'destroyer', length: 2 }
];

function emptySea(): SeaBoard {
  return Array.from({ length: BATTLESHIP_SIZE }, () =>
    Array.from({ length: BATTLESHIP_SIZE }, (): Square => ({ ship: null, shot: null }))
  );
}

function copySea(board: SeaBoard): SeaBoard {
  return board.map((row) => row.map((square) => ({ ...square })));
}

function shipSquares(x: number, y: number, length: number, vertical: boolean): Cell[] {
  return Array.from({ length }, (_, i) => (vertical ? { x, y: y + i } : { x: x + i, y }));
}

// Every spot a ship of this length could go without leaving the board or
// touching a ship that is already there.
function openSpots(board: SeaBoard, length: number): Cell[][] {
  const spots: Cell[][] = [];
  for (const vertical of [false, true]) {
    for (let y = 0; y < BATTLESHIP_SIZE; y += 1) {
      for (let x = 0; x < BATTLESHIP_SIZE; x += 1) {
        const squares = shipSquares(x, y, length, vertical);
        const fits = squares.every(
          (s) => s.x < BATTLESHIP_SIZE && s.y < BATTLESHIP_SIZE && board[s.y][s.x].ship === null
        );
        if (fits) spots.push(squares);
      }
    }
  }
  return spots;
}

// Picks from the list of legal spots instead of guessing and retrying, so it
// calls `random` exactly once per ship and a fixed `random` can never loop.
export function createRandomBoard(random: Random = Math.random): SeaBoard {
  const board = emptySea();

  for (const ship of FLEET) {
    const spots = openSpots(board, ship.length);
    const index = Math.min(spots.length - 1, Math.floor(random() * spots.length));
    for (const { x, y } of spots[index]) {
      board[y][x].ship = ship.name;
    }
  }

  return board;
}

// x and y usually come out of a JSON body, so this checks they are really
// integers instead of trusting the type.
export function isValidShot(board: SeaBoard, x: number, y: number): boolean {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (y < 0 || y >= board.length || x < 0 || x >= board[y].length) return false;
  return board[y][x].shot === null;
}

// An invalid shot (off the board, or a square already fired at) gives back
// an equal board, so check isValidShot first if you need to know.
export function updateBoard(board: SeaBoard, x: number, y: number): SeaBoard {
  const next = copySea(board);
  if (!isValidShot(board, x, y)) return next;

  const square = next[y][x];
  square.shot = square.ship ? 'hit' : 'miss';
  return next;
}

// A ship with no squares on the board is not sunk. That matters for a board
// run through hideShips, where ships still afloat have no squares at all.
export function isSunk(board: SeaBoard, name: ShipName): boolean {
  const squares = board.flat().filter((square) => square.ship === name);
  return squares.length > 0 && squares.every((square) => square.shot === 'hit');
}

export function isGameComplete(board: SeaBoard): boolean {
  return FLEET.every((ship) => isSunk(board, ship.name));
}

// What the other player is allowed to see: every shot, but a ship's name only
// once the whole ship has gone down.
export function hideShips(board: SeaBoard): SeaBoard {
  const sunk = new Set(FLEET.map((ship) => ship.name).filter((name) => isSunk(board, name)));

  return board.map((row) =>
    row.map(({ ship, shot }) => ({ ship: ship !== null && sunk.has(ship) ? ship : null, shot }))
  );
}
