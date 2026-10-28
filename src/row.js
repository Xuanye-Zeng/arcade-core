export function slideRow(row) {
  const tiles = row.filter((value) => value !== 0);
  const fused = [];
  let gained = 0;

  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2;
      fused.push(merged);
      gained += merged;
      i += 1;
    } else {
      fused.push(tiles[i]);
    }
  }

  while (fused.length < row.length) fused.push(0);

  return { row: fused, gained };
}
