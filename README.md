# @xuanye-zeng/arcade-core

The game logic for 2048, Battleship and Liar's Dice, as pure functions. No
Svelte, no DOM, no Node, no globals, and it never changes the board or game you
pass in.

The SvelteKit app and the API both import it, so they share the rules. Since
1.3.0 it's written in TypeScript, ships `.d.ts` files, and also holds the
Liar's Dice socket message types.

## Install

```sh
npm install @xuanye-zeng/arcade-core
```

## 2048

### The board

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

### Usage

```js
import { move, spawn, hasMoves, canMove, score, createBoard } from '@xuanye-zeng/arcade-core';

let board = spawn(spawn(createBoard()));

if (canMove(board, 'left')) {
  const gained = score(board, 'left');
  board = spawn(move(board, 'left'));
}

if (!hasMoves(board)) console.log('game over');
```

#### `move(board, direction)`

Slides every tile as far as it will go, merges equal neighbours once each, and
returns a new board. The board you passed in is untouched. A move that changes
nothing returns an equal board, so the caller decides whether a tile should spawn.

```js
move([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left');
// [[4, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
```

#### `score(board, direction)`

Returns the points that move would earn: the total of every tile created by a
merge. `2 2 4 4` sliding left makes a 4 and an 8, so it earns 12.

#### `canMove(board, direction)`

`true` if that direction would change the board, `false` if nothing would move.
Check this before a move: a move that changes nothing is not a move, so no tile
should spawn.

#### `spawn(board, rng)`

Puts a 2 or a 4 (90/10) in a random empty cell and returns a new board. `rng` is
any function returning a number in `[0, 1)` and defaults to `Math.random`. It is
called twice: first to pick the cell, then to pick the value. Pass a seeded
generator to replay the same game.

```js
spawn(board, mulberry32(1234));
```

If the board is full, you get an equal board back.

#### `hasMoves(board)`

`true` while some direction would still change the board, `false` when the game
is over.

#### `slideRow(row)`

The helper the three functions above are built on, exported because it is the
easiest part to test. It takes one row, slides and merges it toward index 0, and
returns the merged row, the points it earned, and where each tile came from.

```js
slideRow([4, 4, 8, 0]);
// { row: [8, 8, 0, 0], gained: 8, moves: [...] }
```

#### `moveTiles(board, direction)`

`move`, `score` and the path of every tile in one pass: `{ board, gained, moves }`,
where each entry in `moves` is `{ from, to, value, merged }` with `from` and `to`
as `{ x, y }` cells. A renderer can use this to carry a tile's identity from one
board to the next, which is what makes tiles slide instead of flicker. `merged`
marks the tile that lands on top of another and disappears into it.

#### `createBoard(size)`

An empty board, 4×4 unless you say otherwise.

## Battleship

### The board

A Battleship board is 10 rows of 10 squares, read as `board[y][x]`. Every
square is an object with two fields:

- `ship`: the name of the ship on that square, or `null` for open water
- `shot`: `null` until someone fires at it, then `'hit'` or `'miss'`

```js
board[2][6]; // { ship: 'cruiser', shot: null }
```

The fleet is `FLEET`, five ships placed biggest first:

| Ship | Length |
| --- | --- |
| `carrier` | 5 |
| `battleship` | 4 |
| `cruiser` | 3 |
| `submarine` | 3 |
| `destroyer` | 2 |

### Usage

```js
import {
  createRandomBoard,
  hideShips,
  isGameComplete,
  isSunk,
  isValidShot,
  updateBoard
} from '@xuanye-zeng/arcade-core';

let board = createRandomBoard();

if (isValidShot(board, 4, 7)) {
  board = updateBoard(board, 4, 7);
  const { ship, shot } = board[7][4];
  if (shot === 'hit' && isSunk(board, ship)) console.log(`sank the ${ship}`);
}

if (isGameComplete(board)) console.log('fleet destroyed');
```

#### `createRandomBoard(random)`

A board with all five ships placed horizontally or vertically, never
overlapping and never off the edge. `random` works like `spawn`'s `rng`: any
function returning a number in `[0, 1)`, `Math.random` by default. It is called
exactly once per ship, to pick from the list of spots that ship can legally go,
so a fixed or seeded function always gives the same board and can't get stuck
retrying.

#### `isValidShot(board, x, y)`

`true` if `(x, y)` is on the board and hasn't been fired at yet. Coordinates
must be integers; `'3'` is not `3`.

#### `updateBoard(board, x, y)`

Returns a new board with the shot recorded on that square: `'hit'` if a ship is
there, `'miss'` if not. An invalid shot returns an equal board, the same way
`move` does for a direction that changes nothing.

#### `isGameComplete(board)`

`true` when every ship in `FLEET` has been sunk.

#### `isSunk(board, name)`

`true` when every square of that ship has been hit. A ship with no squares on
the board counts as afloat, which is what makes it safe to call on a board from
`hideShips`.

#### `hideShips(board)`

The board as the opponent is allowed to see it: every shot stays, but `ship` is
set to `null` on every square whose ship is still afloat. Sunk ships keep their
names, so both players can see what went down. `isValidShot`, `isSunk` and
`isGameComplete` all give the right answer on the result.

## Liar's Dice

### Rules this package enforces

Liar's Dice has a lot of house rules. This is the set The Arcade uses:

- 3 to 6 players, five dice each, rolled in secret at the start of every round.
- **Ones are wild.** They count toward every face, so nobody bids on ones: a
  bid is a quantity and a face from 2 to 6.
- A bid has to raise the last one: more dice of any face, or the same number
  of dice with a higher face. It can't name more dice than are on the table.
- On your turn you can challenge the last bid instead. Every die is revealed.
  If the table has at least as many as the bid said (ones included), the bid
  stands and the challenger loses a die. Otherwise the bidder loses one.
- The loser starts the next round, or the next player if the loser just went out.
- A player with no dice is out. The last player holding dice wins.

### The four required functions

```js
import { rollDice, isHigherBid, countMatching, resolveChallenge } from '@xuanye-zeng/arcade-core';

rollDice(5, Math.random);                                  // [3, 1, 6, 6, 2]
isHigherBid({ quantity: 3, face: 4 }, { quantity: 3, face: 2 }); // true
countMatching([1, 4, 4, 2, 6], 4);                         // 3, the 1 is wild
resolveChallenge({ quantity: 4, face: 4 }, [1, 4, 4, 2, 6]);    // { count: 3, bidStands: false }
```

`rollDice(count, random)` takes the same kind of `random` as `spawn`. Pass a
fixed function in a test and the roll is fixed too.

`isHigherBid(bid, previousBid)` is `true` for any valid opening bid when
`previousBid` is `null`.

### A whole game

The rest of the rules are functions on a `DiceGame` object. Each one returns a
new game and leaves the old one alone. The moves a player makes return an
`Outcome`: `{ ok: true, game }`, or `{ ok: false, reason }` with a sentence the
server can send straight back.

```js
let game = createDiceGame([{ id: 1, name: 'ann' }, { id: 2, name: 'bo' }, { id: 3, name: 'cy' }]);

const bid = placeBid(game, 1, { quantity: 2, face: 5 });
if (bid.ok) game = bid.game;

const call = challenge(game, 2);   // game.phase is now 'reveal' (or 'finished')
if (call.ok) game = nextRound(call.game);

playerView(game, 2);               // what player 2 is allowed to see
```

| Function | What it does |
| --- | --- |
| `createDiceGame(players, random)` | Seats 3 to 6 players and rolls everyone's first hand. |
| `placeBid(game, playerId, bid)` | Checks the turn, the raise and the table limit. |
| `challenge(game, playerId)` | Reveals, takes a die from the loser, and ends the game if one player is left. |
| `nextRound(game, random)` | After a reveal: everyone rolls again and the loser goes first. |
| `forfeit(game, playerId, random)` | Takes a player out (they left or never came back) and restarts the round. |
| `playerView(game, viewerId)` | The viewer's own dice and a count for everyone else. The server only ever sends this. |
| `standings(game)` | Player ids from first place to last. |

## The socket protocol

`ClientMessage` and `ServerMessage` are unions, each variant marked by its
`type`. Every message is `{ type, payload }`.

```ts
import type { ClientMessage, ServerMessage } from '@xuanye-zeng/arcade-core';
```

`parseClientMessage(raw)` checks parsed JSON at runtime and returns a
`ClientMessage` with only the expected fields, or `null`. Its parser table is
typed with one entry per message type, so a new message without a parser
won't compile.

Besides the game messages, the protocol covers spectators (`watch`, which
needs no ticket and gets the room with every hand hidden) and the `/chat` room
(`chat_join`, `chat_send`, `chat_history`, `chat_message`). Chat text is
trimmed and capped at `CHAT_MAX_LENGTH` (500) characters.

The full list of messages is in the `arcade-api` README.

## Development

```sh
npm install
npm test          # every test, run straight from the TypeScript source
npm run check     # tsc --noEmit, on the source and the tests
npm run build     # dist/ with .js and .d.ts files
npm publish       # builds first (prepack)
```

`tsconfig.build.json` leaves out the Node types and the DOM lib, so `src/`
can't use `process`, `Buffer` or `document`.

## License

MIT
