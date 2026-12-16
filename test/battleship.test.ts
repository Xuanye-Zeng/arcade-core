import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type SeaBoard,
  type ShipName,
  BATTLESHIP_SIZE,
  FLEET,
  createRandomBoard,
  hideShips,
  isGameComplete,
  isSunk,
  isValidShot,
  updateBoard
} from '../src/index.js';

const LETTERS: Record<string, ShipName> = {
  C: 'carrier',
  B: 'battleship',
  R: 'cruiser',
  S: 'submarine',
  D: 'destroyer'
};

// Builds a board from ten strings, one letter per square ('.' is water).
function drawBoard(rows: string[]): SeaBoard {
  return rows.map((line) =>
    [...line].map((letter) => ({ ship: LETTERS[letter] ?? null, shot: null }))
  );
}

const FIXED = drawBoard([
  'CCCCC.....',
  '..........',
  'B.....RRR.',
  'B.........',
  'B...S.....',
  'B...S.....',
  '....S.....',
  '..........',
  '.......DD.',
  '..........'
]);

function fireAll(board: SeaBoard, squares: number[][]): SeaBoard {
  return squares.reduce((current, [x, y]) => updateBoard(current, x, y), board);
}

function squaresOf(board: SeaBoard, name: ShipName) {
  const found: { x: number; y: number }[] = [];
  board.forEach((row, y) =>
    row.forEach((square, x) => {
      if (square.ship === name) found.push({ x, y });
    })
  );
  return found;
}

// Same rng as the 2048 seed games, so a failing board can be reproduced.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('a random board is 10 by 10 with every ship in one straight line', () => {
  for (let seed = 1; seed <= 300; seed += 1) {
    const board = createRandomBoard(mulberry32(seed));

    assert.equal(board.length, BATTLESHIP_SIZE);
    assert.ok(board.every((row) => row.length === BATTLESHIP_SIZE));
    assert.ok(board.flat().every((square) => square.shot === null));

    for (const ship of FLEET) {
      const squares = squaresOf(board, ship.name);
      assert.equal(squares.length, ship.length, `seed ${seed}: ${ship.name}`);

      const sameRow = squares.every((s) => s.y === squares[0].y);
      const sameColumn = squares.every((s) => s.x === squares[0].x);
      assert.ok(sameRow || sameColumn, `seed ${seed}: ${ship.name} is bent`);

      // Consecutive squares, no gaps.
      const along = squares.map((s) => (sameRow ? s.x : s.y));
      along.forEach((value, i) => {
        if (i > 0) assert.equal(value, along[i - 1] + 1, `seed ${seed}: ${ship.name} has a gap`);
      });
    }

    const used = board.flat().filter((square) => square.ship !== null).length;
    assert.equal(used, 17, `seed ${seed}: ships overlap`);
  }
});

test('the same random function gives the same board', () => {
  assert.deepEqual(createRandomBoard(mulberry32(42)), createRandomBoard(mulberry32(42)));
  assert.notDeepEqual(createRandomBoard(mulberry32(42)), createRandomBoard(mulberry32(43)));
});

test('createRandomBoard calls random once per ship and copes with the extremes', () => {
  let calls = 0;
  createRandomBoard(() => {
    calls += 1;
    return 0.5;
  });
  assert.equal(calls, FLEET.length);

  // Always 0 packs the ships into the top-left corner.
  const low = createRandomBoard(() => 0);
  assert.deepEqual(squaresOf(low, 'carrier'), [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 })));
  assert.deepEqual(squaresOf(low, 'battleship'), [5, 6, 7, 8].map((x) => ({ x, y: 0 })));

  const high = createRandomBoard(() => 0.9999999);
  assert.equal(high.flat().filter((square) => square.ship).length, 17);
});

test('isValidShot accepts untouched squares on the board only', () => {
  assert.equal(isValidShot(FIXED, 0, 0), true);
  assert.equal(isValidShot(FIXED, 9, 9), true);
  assert.equal(isValidShot(FIXED, 10, 0), false);
  assert.equal(isValidShot(FIXED, 0, -1), false);
  assert.equal(isValidShot(FIXED, 1.5, 2), false);
  // @ts-expect-error: a string straight out of a JSON body
  assert.equal(isValidShot(FIXED, '3', 2), false);

  const shot = updateBoard(FIXED, 3, 3);
  assert.equal(isValidShot(shot, 3, 3), false);
});

test('updateBoard records a hit or a miss on a new board', () => {
  const hit = updateBoard(FIXED, 2, 0);
  assert.deepEqual(hit[0][2], { ship: 'carrier', shot: 'hit' });

  const miss = updateBoard(hit, 9, 9);
  assert.deepEqual(miss[9][9], { ship: null, shot: 'miss' });
  assert.deepEqual(miss[0][2], { ship: 'carrier', shot: 'hit' });

  // Neither the board nor its squares were touched.
  assert.equal(FIXED[0][2].shot, null);
  assert.notEqual(hit[1], FIXED[1]);
  assert.notEqual(hit[1][1], FIXED[1][1]);
});

test('firing at the same square twice changes nothing', () => {
  const once = updateBoard(FIXED, 6, 2);
  const twice = updateBoard(once, 6, 2);
  assert.deepEqual(twice, once);
  assert.deepEqual(updateBoard(FIXED, 12, 0), FIXED);
});

test('a ship sinks when every square of it is hit', () => {
  const twoHits = fireAll(FIXED, [[6, 2], [7, 2]]);
  assert.equal(isSunk(twoHits, 'cruiser'), false);

  const sunk = updateBoard(twoHits, 8, 2);
  assert.equal(isSunk(sunk, 'cruiser'), true);
  assert.equal(isSunk(sunk, 'destroyer'), false);
});

test('the game is complete only when the whole fleet is down', () => {
  const allShips = FLEET.flatMap((ship) =>
    squaresOf(FIXED, ship.name).map(({ x, y }) => [x, y])
  );

  const almost = fireAll(FIXED, allShips.slice(0, -1));
  assert.equal(isGameComplete(almost), false);

  const done = fireAll(almost, allShips.slice(-1));
  assert.equal(isGameComplete(done), true);
  assert.equal(isGameComplete(FIXED), false);
});

test('hideShips keeps the shots but not the ships still afloat', () => {
  // Sink the destroyer, hit the carrier once, miss once.
  const board = fireAll(FIXED, [[7, 8], [8, 8], [0, 0], [9, 9]]);
  const hidden = hideShips(board);

  assert.deepEqual(hidden[8][7], { ship: 'destroyer', shot: 'hit' });
  assert.deepEqual(hidden[0][0], { ship: null, shot: 'hit' });
  assert.deepEqual(hidden[9][9], { ship: null, shot: 'miss' });
  assert.deepEqual(hidden[0][1], { ship: null, shot: null });

  const names = new Set(hidden.flat().map((square) => square.ship));
  assert.deepEqual([...names].sort(), ['destroyer', null].sort());
});

test('the rules still hold on a board run through hideShips', () => {
  const allShips = FLEET.flatMap((ship) =>
    squaresOf(FIXED, ship.name).map(({ x, y }) => [x, y])
  );
  const early = hideShips(fireAll(FIXED, [[7, 8], [8, 8]]));

  // Only the destroyer is visible, and it is sunk, but the game is not over.
  assert.equal(isSunk(early, 'destroyer'), true);
  assert.equal(isSunk(early, 'carrier'), false);
  assert.equal(isGameComplete(early), false);
  assert.equal(isValidShot(early, 7, 8), false);
  assert.equal(isValidShot(early, 0, 0), true);

  assert.equal(isGameComplete(hideShips(fireAll(FIXED, allShips))), true);
});
