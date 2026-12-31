/* Calendar and layout are pure: no browser or DOM dependencies. */
(function (global) {
  const YEAR = 2027;
  const START_DAY = 4;
  const WEEK_COUNT = 52;
  const WEEKS = Array.from({length: WEEK_COUNT}, (_, i) => i + 1);
  const MONTHS = 'january february march april may june july august september october november december'.split(' ');
  const MONTH_COUNTS = [4,4,5,4,5,4,4,5,4,4,5,4];
  const MONTH_GROUPS = [];
  let offset = 0;
  for (const count of MONTH_COUNTS) {
    MONTH_GROUPS.push(WEEKS.slice(offset, offset + count));
    offset += count;
  }
  const SEASON_GROUPS = [[1,2,3,4,5,6,7,8,49,50,51,52], WEEKS.slice(8,22), WEEKS.slice(22,35), WEEKS.slice(35,48)];

  // Local calendar dates converted to UTC avoid a one-hour DST error.
  function dateState(date) {
    const days = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(YEAR, 0, START_DAY)) / 86400000);
    return {
      current: days < 0 ? 0 : Math.min(WEEK_COUNT, Math.floor(days / 7) + 1),
      activeWeek: days >= 0 && days < WEEK_COUNT * 7 ? Math.floor(days / 7) + 1 : 0,
      days
    };
  }

  function canOpenWeek(n, date = new Date()) {
    return Number.isInteger(n) && n >= 1 && n <= dateState(date).current;
  }

  function weekDateRange(n) {
    const from = new Date(YEAR, 0, START_DAY + (n - 1) * 7);
    const to = new Date(YEAR, 0, START_DAY + (n - 1) * 7 + 6);
    const format = date => date.toLocaleDateString('en-US', {month:'short', day:'numeric'});
    return from.getFullYear() === to.getFullYear()
      ? format(from) + ' – ' + format(to) + ', ' + to.getFullYear()
      : format(from) + ', ' + from.getFullYear() + ' – ' + format(to) + ', ' + to.getFullYear();
  }

  function shuffledWeeks(random = Math.random) {
    const order = WEEKS.slice();
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  function displayOrder(mode, ordering, order) {
    if (mode === 'timeline' || ordering === 'ordered' || mode === 'grid') return order;
    const groups = mode === 'season' ? SEASON_GROUPS : MONTH_GROUPS;
    const result = WEEKS.slice();
    for (const group of groups) {
      const members = new Set(group);
      const shuffled = order.filter(n => members.has(n));
      group.forEach((slotWeek, i) => { result[slotWeek - 1] = shuffled[i]; });
    }
    return result;
  }

  function arrange(mode, w, fullWidth, g = 5) {
    const colsGrid = fullWidth < 580 ? 4 : 13;
    const gridWidth = colsGrid === 4 ? w : Math.min(w, Math.min(fullWidth, 1550) * .60);
    const s = Math.min(82, Math.max(1, Math.floor((gridWidth - (colsGrid - 1) * g) / colsGrid)));
    const pitch = s + g, pos = [], names = [];
    let height = 0;
    const at = (x, y, size = s) => pos.push({x, y, size});
    const label = (text, x, y, align = 'left') => names.push({text, x, y, align});

    if (mode === 'grid') {
      const x = (w - (colsGrid * pitch - g)) / 2;
      for (let i = 0; i < WEEK_COUNT; i++) at(x + i % colsGrid * pitch, Math.floor(i / colsGrid) * pitch);
      height = Math.ceil(WEEK_COUNT / colsGrid) * pitch - g;
    } else if (mode === 'month') {
      const ms = Math.max(1, Math.min(s, Math.floor((w - 90 - 4 * g) / 5)));
      const p = ms + g, x = (w - (80 + 5 * p - g)) / 2;
      MONTH_COUNTS.forEach((c, m) => {
        label(MONTHS[m], x, m * p + (ms - 14) / 2);
        for (let j = 0; j < c; j++) at(x + 80 + j * p, m * p, ms);
      });
      height = 12 * p - g;
    } else if (mode === 'season') {
      const cols = w >= 550 ? 4 : 2, gap = cols === 4 ? 24 : 18;
      const ss = Math.max(1, Math.min(s, Math.floor((w - (cols - 1) * gap - cols * 3 * g) / (cols * 4))));
      const p = ss + g, group = 4 * p - g, x = (w - (cols * group + (cols - 1) * gap)) / 2;
      const seasonSlots = new Map();
      SEASON_GROUPS.forEach((items, i) => {
        const gx = x + i % cols * (group + gap), gy = Math.floor(i / cols) * (4 * p + 40);
        label(['winter', 'spring', 'summer', 'fall'][i], gx, gy);
        items.forEach((n, j) => seasonSlots.set(n, {x:gx + j % 4 * p, y:gy + 21 + Math.floor(j / 4) * p, size:ss}));
      });
      WEEKS.forEach(n => pos.push(seasonSlots.get(n)));
      height = Math.ceil(4 / cols) * (4 * p + 40) - 14;
    } else if (mode === 'timeline') {
      // A chronological strip, folded into equal rows on narrower screens.
      const tg = 3, gutter = 8, available = Math.max(1, w - gutter * 2);
      const cols = available >= 52 * 14 + 51 * tg ? 52 : available >= 26 * 14 + 25 * tg ? 26 : 13;
      const ts = Math.min(28, Math.max(1, (available - (cols - 1) * tg) / cols)), p = ts + tg;
      const span = cols * p - tg, x = (w - span) / 2, rowHeight = ts + 8, rows = WEEK_COUNT / cols;
      label('start', x, 0);
      label('end', x + span, rows === 1 ? 0 : 23 + (rows - 1) * rowHeight + ts + 8, 'right');
      for (let i = 0; i < WEEK_COUNT; i++) at(x + i % cols * p, 23 + Math.floor(i / cols) * rowHeight, ts);
      height = 23 + (rows - 1) * rowHeight + ts + (rows === 1 ? 0 : 30);
    }
    return {pos, names, height: Math.max(height, 220)};
  }

  const api = {YEAR, WEEKS, MONTH_GROUPS, SEASON_GROUPS, dateState, canOpenWeek, weekDateRange, shuffledWeeks, displayOrder, arrange};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.SlowCalendar = api;
})(typeof window !== 'undefined' ? window : globalThis);
