// Response bodies of the API's HTTP endpoints.

import type { SeaBoard, ShipName, Shot } from './battleship.js';
import type { RoomStatus } from './protocol.js';

export interface Account {
  id: number;
  email: string;
  username: string;
  hasAvatar: boolean;
}

export interface ApiError {
  error: string;
}

// Battleship

export type BattleshipStatus = 'waiting' | 'playing' | 'finished';

export interface BattleshipPlayer {
  id: number;
  username: string;
  hasAvatar: boolean;
}

export interface BattleshipSummary {
  id: number;
  status: BattleshipStatus;
  turn: number | null;
  winner: number | null;
  createdAt: string;
  updatedAt: string;
  players: BattleshipPlayer[];
}

export interface LastShot {
  by: number;
  x: number;
  y: number;
  result: Shot;
  sunk: ShipName | null;
}

export interface BattleshipGame extends Omit<BattleshipSummary, 'players'> {
  players: (BattleshipPlayer & { board: SeaBoard | null })[];
  lastShot: LastShot | null;
}

export interface ShotReport {
  x: number;
  y: number;
  result: Shot;
  sunk: ShipName | null;
  gameOver: boolean;
}

export interface BattleshipLists {
  waiting: BattleshipSummary[];
  mine: BattleshipSummary[];
  finished: BattleshipSummary[];
}

// Liar's Dice

export interface RoomPlayer {
  id: number;
  username: string;
  connected: boolean;
}

// no dice in here
export interface RoomSummary {
  code: string;
  status: RoomStatus;
  players: RoomPlayer[];
  createdAt: string;
}

export interface DiceRecordPlayer {
  id: number;
  username: string;
  hasAvatar: boolean;
  // 1 for the winner.
  place: number;
}

export interface DiceGameRecord {
  code: string;
  status: 'finished' | 'abandoned';
  rounds: number;
  startedAt: string;
  finishedAt: string;
  winner: number | null;
  players: DiceRecordPlayer[];
}

export type RoomLookup = { room: RoomSummary } | { record: DiceGameRecord };

export interface DiceLists {
  open: RoomSummary[];
  // games in progress that anyone can watch (added in 1.4.0)
  live?: RoomSummary[];
  mine: DiceGameRecord[];
  recent: DiceGameRecord[];
}

export interface SocketTicket {
  ticket: string;
  expiresIn: number;
}

// /high-score: Liar's Dice wins, most first. Abandoned games don't count.
export interface HighScore {
  id: number;
  username: string;
  hasAvatar: boolean;
  wins: number;
  played: number;
}

export interface HighScores {
  players: HighScore[];
}
