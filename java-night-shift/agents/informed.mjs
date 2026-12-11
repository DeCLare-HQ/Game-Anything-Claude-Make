// Informed baseline: knows which statements follow the Java rules for each bay and builds the
// shortest correct block program, then runs it.
const PLANS = {
  0: ['b-for-each', 'b-skip-c', 'b-ship-c', 'b-close', 'run'],
  1: ['b-ceil', 'b-order', 'run'],
};
export function act({ observation, legal }) {
  const ids = new Set(legal.map((a) => a.id));
  if (observation.mode !== 'blocks' && ids.has('mode-blocks')) return 'mode-blocks';
  const plan = PLANS[observation.bay] || [];
  const done = observation.program.length ? progressOf(observation) : 0;
  if (observation.last.ran && !observation.last.ok && observation.program.length && ids.has('clear')) return 'clear';
  const next = plan[done];
  if (next && ids.has(next)) return next;
  return ids.has('run') ? 'run' : 'wait';
}
const SIZES = { 'b-for-each': 8, 'b-skip-c': 8, 'b-ship-c': 7, 'b-close': 1, 'b-ceil': 13, 'b-order': 7 };
function progressOf(observation) {
  const plan = PLANS[observation.bay] || [];
  let n = 0, size = 0;
  while (n < plan.length && plan[n] !== 'run' && size + SIZES[plan[n]] <= observation.program.length) { size += SIZES[plan[n]]; n++; }
  return n;
}
