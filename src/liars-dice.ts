// House rules: ones are wild (so faces 2-6 only), a bid must raise the last
// one, the loser of a challenge starts the next round. Full list in README.

import { pick, type Random } from './random.js';

export type Face = 1 | 2 | 3 | 4 | 5 | 6;

export interface Bid {
  quantity: number;
  face: Face;
}

export interface BidRecord {
  playerId: number;
  bid: Bid;
}

export interface DicePlayer {
  id: number;
  name: string;
  dice: Face[];
}

export type DicePhase = 'bidding' | 'reveal' | 'finished';

// Everyone's dice at the moment of a challenge. Public once revealed.
export interface Reveal {
  bid: Bid;
  bidder: number;
  challenger: number;
  count: number;
  bidStands: boolean;
  loser: number;
  dice: { playerId: number; dice: Face[] }[];
}

export interface DiceGame {
  players: DicePlayer[];
  round: number;
  phase: DicePhase;
  // null outside the bidding phase
  turn: number | null;
  // this round only, oldest first
  bids: BidRecord[];
  reveal: Reveal | null;
  // in the order players went out
  eliminated: number[];
  winner: number | null;
}

export type Outcome = { ok: true; game: DiceGame } | { ok: false; reason: string };

export const STARTING_DICE = 5;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

const FACES: readonly Face[] = [1, 2, 3, 4, 5, 6];

export function isFace(value: unknown): value is Face {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6;
}

export function rollDice(count: number, random: Random = Math.random): Face[] {
  return Array.from({ length: count }, () => FACES[pick(FACES.length, random)]);
}

export function isValidBid(bid: Bid): boolean {
  return (
    Number.isInteger(bid.quantity) &&
    bid.quantity >= 1 &&
    isFace(bid.face) &&
    bid.face !== 1
  );
}

export function isHigherBid(bid: Bid, previousBid: Bid | null): boolean {
  if (!isValidBid(bid)) return false;
  if (previousBid === null) return true;
  if (bid.quantity > previousBid.quantity) return true;
  return bid.quantity === previousBid.quantity && bid.face > previousBid.face;
}

export function countMatching(allDice: readonly Face[], face: Face): number {
  return allDice.filter((die) => die === face || die === 1).length;
}

export function resolveChallenge(bid: Bid, allDice: readonly Face[]): { count: number; bidStands: boolean } {
  const count = countMatching(allDice, bid.face);
  return { count, bidStands: count >= bid.quantity };
}

export function inPlay(game: DiceGame): DicePlayer[] {
  return game.players.filter((player) => player.dice.length > 0);
}

export function totalDice(game: DiceGame): number {
  return game.players.reduce((total, player) => total + player.dice.length, 0);
}

export function currentBid(game: DiceGame): BidRecord | null {
  return game.bids.at(-1) ?? null;
}

// Next seat after playerId that still has dice (playerId may already be out).
export function nextInPlay(game: DiceGame, playerId: number): number | null {
  const seat = game.players.findIndex((player) => player.id === playerId);
  for (let step = 1; step <= game.players.length; step += 1) {
    const player = game.players[(seat + step) % game.players.length];
    if (player.dice.length > 0) return player.id;
  }
  return null;
}

export function createDiceGame(
  players: readonly { id: number; name: string }[],
  random: Random = Math.random
): DiceGame {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new RangeError(`Liar's Dice needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  }
  return {
    players: players.map(({ id, name }) => ({ id, name, dice: rollDice(STARTING_DICE, random) })),
    round: 1,
    phase: 'bidding',
    turn: players[0].id,
    bids: [],
    reveal: null,
    eliminated: [],
    winner: null
  };
}

function checkTurn(game: DiceGame, playerId: number): string | null {
  if (game.phase !== 'bidding') return 'Wait for the next round to start';
  if (game.turn !== playerId) return "It's not your turn";
  return null;
}

export function placeBid(game: DiceGame, playerId: number, bid: Bid): Outcome {
  const problem = checkTurn(game, playerId);
  if (problem) return { ok: false, reason: problem };

  const last = currentBid(game);
  if (!isValidBid(bid)) {
    return { ok: false, reason: 'A bid is a number of dice and a face from 2 to 6' };
  }
  if (!isHigherBid(bid, last?.bid ?? null)) {
    return { ok: false, reason: 'Your bid has to raise the last one' };
  }
  const onTable = totalDice(game);
  if (bid.quantity > onTable) {
    return { ok: false, reason: `There are only ${onTable} dice on the table` };
  }

  return {
    ok: true,
    game: {
      ...game,
      bids: [...game.bids, { playerId, bid: { quantity: bid.quantity, face: bid.face } }],
      turn: nextInPlay(game, playerId)
    }
  };
}

export function challenge(game: DiceGame, playerId: number): Outcome {
  const problem = checkTurn(game, playerId);
  if (problem) return { ok: false, reason: problem };

  const last = currentBid(game);
  if (!last) return { ok: false, reason: 'There is no bid to challenge yet' };

  const allDice = game.players.flatMap((player) => player.dice);
  const { count, bidStands } = resolveChallenge(last.bid, allDice);
  const loser = bidStands ? playerId : last.playerId;

  const reveal: Reveal = {
    bid: last.bid,
    bidder: last.playerId,
    challenger: playerId,
    count,
    bidStands,
    loser,
    dice: game.players
      .filter((player) => player.dice.length > 0)
      .map((player) => ({ playerId: player.id, dice: [...player.dice] }))
  };

  const players = game.players.map((player) =>
    player.id === loser ? { ...player, dice: player.dice.slice(0, -1) } : player
  );
  const eliminated = players.some((player) => player.id === loser && player.dice.length === 0)
    ? [...game.eliminated, loser]
    : game.eliminated;

  return { ok: true, game: settle({ ...game, players, reveal, eliminated, turn: null, phase: 'reveal' }) };
}

function settle(game: DiceGame): DiceGame {
  const left = inPlay(game);
  if (left.length > 1) return game;
  return { ...game, phase: 'finished', turn: null, winner: left[0]?.id ?? null };
}

function freshRound(game: DiceGame, starter: number | null, random: Random): DiceGame {
  return {
    ...game,
    players: game.players.map((player) => ({ ...player, dice: rollDice(player.dice.length, random) })),
    round: game.round + 1,
    phase: 'bidding',
    turn: starter,
    bids: []
  };
}

// Loser starts, or the next seat if the loser just went out.
export function nextRound(game: DiceGame, random: Random = Math.random): DiceGame {
  if (game.phase !== 'reveal' || !game.reveal) return game;

  const loser = game.reveal.loser;
  const stillIn = game.players.some((player) => player.id === loser && player.dice.length > 0);
  return freshRound(game, stillIn ? loser : nextInPlay(game, loser), random);
}

// Left or never came back. Their dice leave the table, so the round restarts.
export function forfeit(game: DiceGame, playerId: number, random: Random = Math.random): DiceGame {
  const player = game.players.find((p) => p.id === playerId);
  if (!player || player.dice.length === 0 || game.phase === 'finished') return game;

  const removed = settle({
    ...game,
    players: game.players.map((p) => (p.id === playerId ? { ...p, dice: [] } : p)),
    eliminated: [...game.eliminated, playerId]
  });

  if (removed.phase !== 'bidding') return removed;
  return freshRound(removed, nextInPlay(removed, playerId), random);
}

// Player ids, first place to last.
export function standings(game: DiceGame): number[] {
  const out = [...game.eliminated].reverse();
  const rest = game.players.map((p) => p.id).filter((id) => id !== game.winner && !out.includes(id));
  return [...(game.winner === null ? [] : [game.winner]), ...rest, ...out];
}

export interface DicePlayerView {
  id: number;
  name: string;
  diceCount: number;
}

export interface DiceGameView {
  players: DicePlayerView[];
  yourDice: Face[];
  round: number;
  phase: DicePhase;
  turn: number | null;
  bids: BidRecord[];
  reveal: Reveal | null;
  eliminated: number[];
  winner: number | null;
  totalDice: number;
}

// Own dice plus a count for everyone else. Never send a DiceGame directly.
export function playerView(game: DiceGame, viewerId: number | null): DiceGameView {
  const viewer = game.players.find((player) => player.id === viewerId);
  return {
    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      diceCount: player.dice.length
    })),
    yourDice: viewer ? [...viewer.dice] : [],
    round: game.round,
    phase: game.phase,
    turn: game.turn,
    bids: game.bids.map((record) => ({ playerId: record.playerId, bid: { ...record.bid } })),
    reveal: game.reveal,
    eliminated: [...game.eliminated],
    winner: game.winner,
    totalDice: totalDice(game)
  };
}
