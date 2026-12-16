# Changelog

## 1.3.0

- Rewritten in TypeScript. The package now ships `dist/` with `.d.ts` files
  next to the JavaScript. Every 2048 and Battleship export is unchanged, so
  code using 1.2.0 keeps working.
- Added Liar's Dice: `rollDice`, `isHigherBid`, `countMatching` and
  `resolveChallenge`, plus `createDiceGame`, `placeBid`, `challenge`,
  `nextRound`, `forfeit`, `playerView` and `standings` for a whole game.
- Added the Liar's Dice socket protocol: the `ClientMessage` and
  `ServerMessage` unions, `RoomView`, and `parseClientMessage` for checking
  what comes in over the socket.

## 1.2.0

- Added Battleship, alongside 2048 and without changing any 2048 export:
  `createRandomBoard`, `isValidShot`, `updateBoard` and `isGameComplete`, plus
  the `FLEET` and `BATTLESHIP_SIZE` constants.
- Added `isSunk(board, name)`, so the app and the API agree on when a ship has
  gone down.
- Added `hideShips(board)`, which strips every ship that is still afloat. The
  API runs the opponent's board through it before sending it anywhere.

## 1.1.0

- Added `canMove(board, direction)`, which answers whether a direction would
  change anything without building the board twice at the call site.
- Added `moveTiles(board, direction)`, which returns the new board, the points
  earned, and where every tile travelled. The app needs the paths to animate
  tiles sliding; without them a renderer can only see the before and after.
- `slideRow` now also returns `moves`, the per-row version of the same paths.
- `score` stays. The assignment replaced it with `canMove` after it was already
  written and published in 1.0.0, and removing a published export would have
  been a breaking change for anyone already using it.

## 1.0.0

First release: `move`, `score`, `spawn`, `hasMoves`, `createBoard` and the
`slideRow` row helper.
