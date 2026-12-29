/**
 * The cheapest cut from the top row to the bottom row of a grid of costs.
 * A cell may be entered from its four sides and its corners. Returns one
 * [row, column] per step, or null when every way down is blocked.
 */
export function cheapestCut(cost: number[][]): [number, number][] | null {
  const rows = cost.length;
  const columns = cost[0]?.length ?? 0;
  const id = (r: number, c: number) => r * columns + c;
  const total = new Array<number>(rows * columns).fill(Infinity);
  const from = new Array<number>(rows * columns).fill(-1);
  const done = new Array<boolean>(rows * columns).fill(false);
  for (let c = 0; c < columns; c++) total[id(0, c)] = cost[0][c];

  for (;;) {
    let best = -1;
    for (let k = 0; k < total.length; k++)
      if (
        !done[k] &&
        total[k] < Infinity &&
        (best < 0 || total[k] < total[best])
      )
        best = k;
    if (best < 0) return null;
    done[best] = true;
    const r = Math.floor(best / columns);
    const c = best % columns;
    if (r === rows - 1) {
      const path: [number, number][] = [];
      for (let k = best; k >= 0; k = from[k])
        path.push([Math.floor(k / columns), k % columns]);
      return path.reverse();
    }
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if ((!dr && !dc) || nr < 0 || nr >= rows || nc < 0 || nc >= columns)
          continue;
        const next = total[best] + cost[nr][nc] * (dr && dc ? Math.SQRT2 : 1);
        if (next < total[id(nr, nc)]) {
          total[id(nr, nc)] = next;
          from[id(nr, nc)] = best;
        }
      }
  }
}
