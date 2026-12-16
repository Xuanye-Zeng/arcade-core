import { slideRow } from './row.js';
import {
  DIRECTIONS,
  cellAt,
  cloneBoard,
  createBoard,
  emptyCells,
  fromRows,
  sameBoard,
  toRows,
  type Board,
  type Cell,
  type Direction
} from './board.js';
import type { Random } from './random.js';

export { DIRECTIONS, createBoard, slideRow };
export type { Board, Cell, Direction, Random };
export type { RowMove, SlideResult } from './row.js';

export interface TileMove {
  from: Cell;
  to: Cell;
  value: number;
  merged: boolean;
}

export function move(board: Board, direction: Direction): Board {
  const rows = toRows(board, direction).map((row) => slideRow(row).row);
  return fromRows(rows, direction);
}

export function score(board: Board, direction: Direction): number {
  return toRows(board, direction).reduce((total, row) => total + slideRow(row).gained, 0);
}

export function canMove(board: Board, direction: Direction): boolean {
  return !sameBoard(board, move(board, direction));
}

export function hasMoves(board: Board): boolean {
  return DIRECTIONS.some((direction) => canMove(board, direction));
}

export function spawn(board: Board, rng: Random = Math.random): Board {
  const cells = emptyCells(board);
  if (cells.length === 0) return cloneBoard(board);

  const { x, y } = cells[Math.min(cells.length - 1, Math.floor(rng() * cells.length))];
  const value = rng() < 0.9 ? 2 : 4;

  const next = cloneBoard(board);
  next[y][x] = value;
  return next;
}

export function moveTiles(
  board: Board,
  direction: Direction
): { board: Board; gained: number; moves: TileMove[] } {
  const size = board.length;
  const rows = toRows(board, direction);
  const fused = rows.map((row) => slideRow(row));
  const moves: TileMove[] = [];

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
export type { SeaBoard, ShipName, Shot, Square } from './battleship.js';

export {
  MAX_PLAYERS,
  MIN_PLAYERS,
  STARTING_DICE,
  challenge,
  countMatching,
  createDiceGame,
  currentBid,
  forfeit,
  inPlay,
  isFace,
  isHigherBid,
  isValidBid,
  nextInPlay,
  nextRound,
  placeBid,
  playerView,
  resolveChallenge,
  rollDice,
  standings,
  totalDice
} from './liars-dice.js';
export type {
  Bid,
  BidRecord,
  DiceGame,
  DiceGameView,
  DicePhase,
  DicePlayer,
  DicePlayerView,
  Face,
  Outcome,
  Reveal
} from './liars-dice.js';

export {
  CHAT_HISTORY_LIMIT,
  CHAT_MAX_LENGTH,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  isRoomCode,
  parseClientMessage,
  parseServerMessage
} from './protocol.js';
export type {
  ChatMessage,
  ClientMessage,
  ClientMessageType,
  Empty,
  ErrorCode,
  Member,
  MessageOf,
  RoomStatus,
  RoomView,
  ServerMessage,
  ServerMessageType
} from './protocol.js';

export type {
  Account,
  ApiError,
  BattleshipGame,
  BattleshipLists,
  BattleshipPlayer,
  BattleshipStatus,
  BattleshipSummary,
  DiceGameRecord,
  DiceLists,
  DiceRecordPlayer,
  HighScore,
  HighScores,
  LastShot,
  RoomLookup,
  RoomPlayer,
  RoomSummary,
  ShotReport,
  SocketTicket
} from './http.js';
