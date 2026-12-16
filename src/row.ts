export interface RowMove {
  from: number;
  to: number;
  merged: boolean;
}

export interface SlideResult {
  row: number[];
  gained: number;
  moves: RowMove[];
}

export function slideRow(row: number[]): SlideResult {
  const tiles: { value: number; index: number }[] = [];
  row.forEach((value, index) => {
    if (value !== 0) tiles.push({ value, index });
  });

  const fused: number[] = [];
  const moves: RowMove[] = [];
  let gained = 0;

  for (let i = 0; i < tiles.length; i += 1) {
    const target = fused.length;
    const next = tiles[i + 1];

    if (next && next.value === tiles[i].value) {
      const merged = tiles[i].value * 2;
      fused.push(merged);
      gained += merged;
      moves.push({ from: tiles[i].index, to: target, merged: false });
      moves.push({ from: next.index, to: target, merged: true });
      i += 1;
    } else {
      fused.push(tiles[i].value);
      moves.push({ from: tiles[i].index, to: target, merged: false });
    }
  }

  while (fused.length < row.length) fused.push(0);

  return { row: fused, gained, moves };
}
