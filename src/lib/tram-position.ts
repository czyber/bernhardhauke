export interface Stop {
  name: string;
  /** metres along the track */
  at: number;
  /** reported departure, in seconds */
  leaves: number;
}

/** Where a tram is at second `t`, if all we know is when it leaves each stop. */
export function tramPosition(stops: Stop[], t: number): number {
  if (t <= stops[0].leaves) return stops[0].at;
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    if (t < to.leaves) {
      const share = (t - from.leaves) / (to.leaves - from.leaves);
      return from.at + share * (to.at - from.at);
    }
  }
  return stops[stops.length - 1].at;
}
