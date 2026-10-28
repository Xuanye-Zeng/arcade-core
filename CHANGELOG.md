# Changelog

## 1.1.0

- Added `canMove(board, direction)`, which answers whether a direction would
  change anything without building the board twice at the call site.
- Added `moveTiles(board, direction)`, which returns the new board, the points
  earned, and where every tile travelled. The app needs the paths to animate
  tiles sliding; without them a renderer can only see the before and after.
- `slideRow` now also returns `moves`, the per-row version of the same paths.
- `score` stays. The assignment replaced it with `canMove` after it was already
  written and published in 1.0.0, and the app still uses it to add up the points
  a move earned, so removing it would have been a breaking change for nothing.

## 1.0.0

First release: `move`, `score`, `spawn`, `hasMoves`, `createBoard` and the
`slideRow` row helper.
