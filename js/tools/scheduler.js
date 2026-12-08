// CPU scheduling simulator for the Operating Systems revision topic.
// Each algorithm returns a Gantt chart (segments) plus per-process stats.

export const ALGORITHMS = {
  fcfs: 'First come, first served',
  sjf: 'Shortest job first',
  srtf: 'Shortest remaining time first',
  rr: 'Round robin',
  priority: 'Priority (non-preemptive)',
};

/**
 * processes: [{ id, arrival, burst, priority }]
 * Returns { segments: [{ id | null, start, end }], stats: [...], averages }
 */
export function schedule(processes, algorithm, { quantum = 2 } = {}) {
  const procs = processes.map((p) => ({ ...p, remaining: p.burst, firstRun: null, completion: null }));
  const segments = [];
  let time = 0;

  const push = (id, start, end) => {
    if (end <= start) return;
    const last = segments[segments.length - 1];
    if (last && last.id === id && last.end === start) last.end = end;
    else segments.push({ id, start, end });
  };
  const arrived = () => procs.filter((p) => p.arrival <= time && p.remaining > 0);
  const nextArrival = () => Math.min(...procs.filter((p) => p.remaining > 0).map((p) => p.arrival));
  const byArrival = (a, b) => a.arrival - b.arrival || procs.indexOf(a) - procs.indexOf(b);

  const runToEnd = (p) => {
    if (p.firstRun === null) p.firstRun = time;
    push(p.id, time, time + p.remaining);
    time += p.remaining;
    p.remaining = 0;
    p.completion = time;
  };

  if (algorithm === 'rr') {
    const queue = [];
    const queued = new Set();
    const admit = () => {
      for (const p of [...procs].sort(byArrival)) {
        if (p.arrival <= time && p.remaining > 0 && !queued.has(p)) {
          queue.push(p);
          queued.add(p);
        }
      }
    };
    admit();
    while (procs.some((p) => p.remaining > 0)) {
      if (!queue.length) {
        const t = nextArrival();
        push(null, time, t);
        time = t;
        admit();
        continue;
      }
      const p = queue.shift();
      if (p.firstRun === null) p.firstRun = time;
      const slice = Math.min(quantum, p.remaining);
      push(p.id, time, time + slice);
      time += slice;
      p.remaining -= slice;
      admit(); // new arrivals join before the preempted process goes to the back
      if (p.remaining > 0) queue.push(p);
      else {
        p.completion = time;
        queued.delete(p);
      }
    }
  } else if (algorithm === 'srtf') {
    while (procs.some((p) => p.remaining > 0)) {
      const ready = arrived();
      if (!ready.length) {
        const t = nextArrival();
        push(null, time, t);
        time = t;
        continue;
      }
      const p = ready.reduce((best, q) => (q.remaining < best.remaining || (q.remaining === best.remaining && byArrival(q, best) < 0) ? q : best));
      if (p.firstRun === null) p.firstRun = time;
      // Run until it finishes or the next arrival (which might preempt it).
      const upcoming = procs.filter((q) => q.remaining > 0 && q.arrival > time).map((q) => q.arrival);
      const until = Math.min(time + p.remaining, ...upcoming);
      push(p.id, time, until);
      p.remaining -= until - time;
      time = until;
      if (p.remaining === 0) p.completion = time;
    }
  } else {
    const pick = {
      fcfs: (ready) => ready.sort(byArrival)[0],
      sjf: (ready) => ready.sort((a, b) => a.burst - b.burst || byArrival(a, b))[0],
      priority: (ready) => ready.sort((a, b) => a.priority - b.priority || byArrival(a, b))[0],
    }[algorithm];
    if (!pick) throw new Error(`Unknown algorithm ${algorithm}`);
    while (procs.some((p) => p.remaining > 0)) {
      const ready = arrived();
      if (!ready.length) {
        const t = nextArrival();
        push(null, time, t);
        time = t;
        continue;
      }
      runToEnd(pick(ready));
    }
  }

  const stats = procs.map((p) => ({
    id: p.id,
    arrival: p.arrival,
    burst: p.burst,
    completion: p.completion,
    turnaround: p.completion - p.arrival,
    waiting: p.completion - p.arrival - p.burst,
    response: p.firstRun - p.arrival,
  }));
  const avg = (k) => (stats.length ? stats.reduce((s, x) => s + x[k], 0) / stats.length : 0);
  return {
    segments,
    stats,
    averages: { turnaround: avg('turnaround'), waiting: avg('waiting'), response: avg('response') },
    makespan: time,
    contextSwitches: Math.max(0, segments.filter((s) => s.id !== null).length - 1),
  };
}
