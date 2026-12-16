import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type DiceGame,
  type Face,
  challenge,
  countMatching,
  createDiceGame,
  forfeit,
  isHigherBid,
  nextRound,
  placeBid,
  playerView,
  resolveChallenge,
  rollDice,
  standings,
  totalDice
} from '../src/index.js';

const PLAYERS = [
  { id: 1, name: 'ann' },
  { id: 2, name: 'bo' },
  { id: 3, name: 'cy' }
];

// A game with dice we choose, so the challenges have known answers.
function fixedGame(hands: Face[][]): DiceGame {
  const game = createDiceGame(PLAYERS);
  return {
    ...game,
    players: game.players.map((player, i) => ({ ...player, dice: hands[i] }))
  };
}

function ok(result: ReturnType<typeof placeBid>): DiceGame {
  if (!result.ok) throw new Error(result.reason);
  return result.game;
}

test('rollDice rolls the right number of faces from 1 to 6', () => {
  const dice = rollDice(500);
  assert.equal(dice.length, 500);
  assert.ok(dice.every((face) => Number.isInteger(face) && face >= 1 && face <= 6));
  assert.deepEqual(rollDice(3, () => 0), [1, 1, 1]);
  assert.deepEqual(rollDice(2, () => 0.9999999), [6, 6]);
  assert.deepEqual(rollDice(0), []);
});

test('a bid raises with more dice, or the same dice and a higher face', () => {
  assert.equal(isHigherBid({ quantity: 1, face: 2 }, null), true);
  assert.equal(isHigherBid({ quantity: 3, face: 2 }, { quantity: 2, face: 6 }), true);
  assert.equal(isHigherBid({ quantity: 2, face: 5 }, { quantity: 2, face: 4 }), true);
  assert.equal(isHigherBid({ quantity: 2, face: 4 }, { quantity: 2, face: 4 }), false);
  assert.equal(isHigherBid({ quantity: 2, face: 3 }, { quantity: 2, face: 4 }), false);
  assert.equal(isHigherBid({ quantity: 1, face: 6 }, { quantity: 2, face: 2 }), false);
});

test('ones are wild, so nobody bids on them', () => {
  assert.equal(isHigherBid({ quantity: 5, face: 1 }, null), false);
  assert.equal(isHigherBid({ quantity: 0, face: 3 }, null), false);
  assert.equal(isHigherBid({ quantity: 1.5, face: 3 }, null), false);
});

test('countMatching counts ones toward every face', () => {
  const dice: Face[] = [1, 3, 3, 5, 1, 6];
  assert.equal(countMatching(dice, 3), 4);
  assert.equal(countMatching(dice, 6), 3);
  assert.equal(countMatching(dice, 2), 2);
  assert.equal(countMatching(dice, 1), 2);
});

test('a bid that is exactly right stands', () => {
  const dice: Face[] = [4, 4, 1, 2, 6];
  assert.deepEqual(resolveChallenge({ quantity: 3, face: 4 }, dice), { count: 3, bidStands: true });
  assert.deepEqual(resolveChallenge({ quantity: 4, face: 4 }, dice), { count: 3, bidStands: false });
});

test('players bid in seat order and only on their turn', () => {
  const game = createDiceGame(PLAYERS, () => 0.5);
  assert.equal(game.turn, 1);
  assert.equal(totalDice(game), 15);

  const outOfTurn = placeBid(game, 2, { quantity: 2, face: 3 });
  assert.deepEqual(outOfTurn, { ok: false, reason: "It's not your turn" });

  const afterAnn = ok(placeBid(game, 1, { quantity: 2, face: 3 }));
  assert.equal(afterAnn.turn, 2);

  const lower = placeBid(afterAnn, 2, { quantity: 2, face: 2 });
  assert.equal(lower.ok, false);

  const tooMany = placeBid(afterAnn, 2, { quantity: 16, face: 3 });
  assert.deepEqual(tooMany, { ok: false, reason: 'There are only 15 dice on the table' });

  // The original game is untouched.
  assert.equal(game.bids.length, 0);
});

test('you cannot challenge before anyone has bid', () => {
  const game = createDiceGame(PLAYERS);
  assert.deepEqual(challenge(game, 1), { ok: false, reason: 'There is no bid to challenge yet' });
});

test('a wrong bid costs the bidder a die, and the loser starts the next round', () => {
  const game = fixedGame([
    [2, 2, 3, 4, 5],
    [6, 6, 6, 3, 3],
    [1, 2, 4, 4, 5]
  ]);
  // There are four 2s counting the wild one. Ann claims five.
  const bid = ok(placeBid(game, 1, { quantity: 5, face: 2 }));
  const called = ok(challenge(bid, 2));

  assert.equal(called.phase, 'reveal');
  assert.equal(called.turn, null);
  assert.deepEqual(
    { count: called.reveal?.count, stands: called.reveal?.bidStands, loser: called.reveal?.loser },
    { count: 4, stands: false, loser: 1 }
  );
  assert.equal(called.players[0].dice.length, 4);

  const next = nextRound(called, () => 0);
  assert.equal(next.phase, 'bidding');
  assert.equal(next.round, 2);
  assert.equal(next.turn, 1);
  assert.deepEqual(next.bids, []);
  assert.deepEqual(
    next.players.map((p) => p.dice.length),
    [4, 5, 5]
  );
});

test('a bid that holds costs the challenger a die', () => {
  const game = fixedGame([
    [6, 6, 1, 2, 3],
    [6, 2, 2, 2, 2],
    [3, 3, 3, 3, 3]
  ]);
  const bid = ok(placeBid(game, 1, { quantity: 4, face: 6 }));
  const called = ok(challenge(bid, 2));
  assert.equal(called.reveal?.bidStands, true);
  assert.equal(called.reveal?.loser, 2);
  assert.equal(nextRound(called).turn, 2);
});

test('the last player holding dice wins', () => {
  let game = fixedGame([[2], [3], [4, 4]]);

  // Ann bids three 2s, Bo calls it and Ann goes out.
  game = ok(challenge(ok(placeBid(game, 1, { quantity: 3, face: 2 })), 2));
  assert.equal(game.phase, 'reveal');
  assert.deepEqual(game.eliminated, [1]);

  // Ann is out, so Bo (next seat) starts.
  game = nextRound(game, () => 0.2);
  assert.equal(game.turn, 2);
  game = ok(placeBid(game, 2, { quantity: 3, face: 6 }));
  game = ok(challenge(game, 3));

  assert.equal(game.phase, 'finished');
  assert.equal(game.winner, 3);
  assert.deepEqual(standings(game), [3, 2, 1]);
  // Nothing more can happen.
  assert.equal(nextRound(game), game);
  assert.equal(placeBid(game, 3, { quantity: 1, face: 2 }).ok, false);
});

test('a player view hides everyone else\'s dice', () => {
  const game = fixedGame([
    [2, 2, 3, 4, 5],
    [6, 6, 6, 3, 3],
    [1, 2, 4, 4, 5]
  ]);
  const view = playerView(game, 2);

  assert.deepEqual(view.yourDice, [6, 6, 6, 3, 3]);
  assert.deepEqual(
    view.players,
    [
      { id: 1, name: 'ann', diceCount: 5 },
      { id: 2, name: 'bo', diceCount: 5 },
      { id: 3, name: 'cy', diceCount: 5 }
    ]
  );
  // No other player's faces anywhere in what gets sent.
  const sent = JSON.stringify(view);
  assert.ok(!sent.includes('[2,2,3,4,5]'));
  assert.ok(!sent.includes('[1,2,4,4,5]'));
  assert.deepEqual(playerView(game, null).yourDice, []);
});

test('forfeiting takes the dice off the table and restarts the round', () => {
  let game = createDiceGame([...PLAYERS, { id: 4, name: 'di' }], () => 0.3);
  game = ok(placeBid(game, 1, { quantity: 6, face: 4 }));

  const after = forfeit(game, 2, () => 0.3);
  assert.equal(after.phase, 'bidding');
  assert.equal(after.round, 2);
  assert.deepEqual(after.bids, []);
  assert.equal(after.turn, 3);
  assert.equal(totalDice(after), 15);
  assert.deepEqual(after.eliminated, [2]);
});

test('forfeits that leave one player end the game', () => {
  let game = createDiceGame(PLAYERS);
  game = forfeit(game, 1);
  assert.equal(game.phase, 'bidding');
  game = forfeit(game, 3);
  assert.equal(game.phase, 'finished');
  assert.equal(game.winner, 2);
  assert.deepEqual(standings(game), [2, 3, 1]);
  // Forfeiting twice does nothing.
  assert.equal(forfeit(game, 3), game);
});
