/* /gym — pure logic (no DOM): week maths, sets for a week, time estimates. */
(function (root) {
  'use strict';
  const DAY = 86400000;

  function localMidnight(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function mondayOf(d) { const x = localMidnight(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
  function isoDate(d) { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }

  /** Absolute training week (0-based) for a date, given the start date (any day of week 1). */
  function weekIndex(startISO, date) {
    const diff = Math.round((mondayOf(date) - mondayOf(parseISO(startISO))) / DAY);
    return Math.max(0, Math.floor(diff / 7));
  }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /** Where a Monday sits in its calendar month: { wom (0-based), nWeeks (4 or 5), month, year, monthName }.
      A week belongs to the month its Monday is in. */
  function monthWeek(date) {
    const mon = mondayOf(date), y = mon.getFullYear(), m = mon.getMonth();
    const first = new Date(y, m, 1); first.setDate(1 + (8 - first.getDay()) % 7);          // first Monday of the month
    let n = 0; for (const d = new Date(first); d.getMonth() === m; d.setDate(d.getDate() + 7)) n++;
    return { wom: Math.round((mon - first) / DAY / 7), nWeeks: n, month: m, year: y, monthName: MONTHS[m], monday: mon };
  }
  /** Week info for absolute week `abs` since the start date. Program months are calendar months:
      week 1 Base, 2 Build, 3 Push, last week Easy (a 5-week month gets a second Build week).
      block = calendar months since the start month (picks the exercise rotation). */
  function weekInfo(abs, plan, startISO) {
    const len = plan.weeks.length;
    if (!startISO) return { abs, block: Math.floor(abs / len), wib: abs % len, wom: abs % len, nWeeks: len, monthName: 'Month ' + (Math.floor(abs / len) + 1), cfg: plan.weeks[abs % len] };
    const start = mondayOf(parseISO(startISO)), mon = new Date(start); mon.setDate(mon.getDate() + abs * 7);
    const mw = monthWeek(mon), s0 = monthWeek(start);
    const map = mw.nWeeks === 5 ? [0, 1, 1, 2, 3] : [0, 1, 2, 3];
    const wib = Math.min(len - 1, map[mw.wom] != null ? map[mw.wom] : len - 1);
    const block = Math.max(0, (mw.year * 12 + mw.month) - (s0.year * 12 + s0.month));
    return { abs, block, wib, wom: mw.wom, nWeeks: mw.nWeeks, monthName: mw.monthName, year: mw.year, cfg: plan.weeks[wib] };
  }

  function exerciseFor(slot, block, swaps) {
    return (swaps && swaps[slot.slot]) || slot.rotation[block % slot.rotation.length];
  }
  /** Sets for an exercise in a given week of the month: [{ reps, level }] */
  function setsFor(plan, ex, wib) {
    const scheme = plan.schemes[ex.type] || plan.schemes.compound;
    return scheme[wib % scheme.length].map(([reps, level]) => ({ reps, level }));
  }

  function exerciseTime(plan, ex, sets, rest) {
    const t = plan.timing, sides = ex.side ? 2 : 1;
    const perRep = ex.type === 'hold' ? 1 : t.secPerRep;   // holds: the number is seconds
    const work = sets.reduce((s, x) => s + x.reps * perRep * sides + t.setSetup + (ex.side ? t.perSideSwitch : 0), 0);
    return work + (sets.length - 1) * rest + t.exerciseSetup;
  }
  function sessionTime(plan, key, block, wib, swaps) {
    const s = plan.sessions[key];
    const items = s.exercises.map(slot => {
      const id = exerciseFor(slot, block, swaps), ex = plan.exercises[id], sets = setsFor(plan, ex, wib);
      return { id, slot: slot.slot, sets, sec: exerciseTime(plan, ex, sets, slot.rest) };
    });
    const work = items.reduce((a, b) => a + b.sec, 0);
    const warm = (s.warmup || []).reduce((a, x) => a + x.sec, 0), cool = (s.cooldown || []).reduce((a, x) => a + x.sec, 0);
    return { warm, work, cool, total: warm + work + cool, items };
  }

  const api = { DAY, MONTHS, monthWeek, mondayOf, isoDate, parseISO, weekIndex, weekInfo, exerciseFor, setsFor, exerciseTime, sessionTime };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GymCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
