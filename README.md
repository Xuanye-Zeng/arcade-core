# @xuanye-zeng/arcade-core

The board logic for 2048, as pure functions. No Svelte, no DOM, no globals — it
runs anywhere Node or a browser runs, and it never changes the board you pass in.

## Install

```sh
npm install @xuanye-zeng/arcade-core
```

## The board

A board is an array of rows, each row an array of numbers, with `0` for an empty
cell. Boards are square; 2048 uses 4×4.

```js
const board = [
  [2, 2, 0, 0],
  [0, 0, 0, 0],
  [4, 0, 0, 4],
  [0, 0, 0, 0]
];
```

A direction is one of `'up'`, `'down'`, `'left'`, `'right'`.

## Usage

```js
import { move, spawn, hasMoves, score, createBoard } from '@xuanye-zeng/arcade-core';

let board = spawn(spawn(createBoard()));

const gained = score(board, 'left');
board = move(board, 'left');
board = spawn(board);

if (!hasMoves(board)) console.log('game over');
```

### `move(board, direction)`

Slides every tile as far as it will go, merges equal neighbours once each, and
returns a new board. The board you passed in is untouched. A move that changes
nothing returns an equal board, so the caller decides whether a tile should spawn.

```js
move([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left');
// [[4, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
```

### `score(board, direction)`

Returns the points that move would earn: the total of every tile created by a
merge. `2 2 4 4` sliding left makes a 4 and an 8, so it earns 12.

### `spawn(board, rng)`

Puts a 2 or a 4 (90/10) in a random empty cell and returns a new board. `rng` is
any function returning a number in `[0, 1)` and defaults to `Math.random`. It is
called twice: first to pick the cell, then to pick the value. Pass a seeded
generator to replay the same game.

```js
spawn(board, mulberry32(1234));
```

If the board is full, you get an equal board back.

### `hasMoves(board)`

`true` while some direction would still change the board, `false` when the game
is over.

### `slideRow(row)`

The helper the three functions above are built on, exported because it is the
easiest part to test. It takes one row, slides and merges it toward index 0, and
returns `{ row, gained }`.

```js
slideRow([4, 4, 8, 0]); // { row: [8, 8, 0, 0], gained: 8 }
```

### `createBoard(size)`

An empty board, 4×4 unless you say otherwise.

## Tests

```sh
npm test
```

## License

MIT
