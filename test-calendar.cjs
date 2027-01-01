const {test} = require('node:test');
const assert = require('node:assert/strict');
const {WEEKS, MONTH_GROUPS, SEASON_GROUPS, dateState, canOpenWeek, canVisitProjectWeek, weekDateRange, tickerDateRange, shuffledWeeks, displayOrder, arrange} = require('./calendar');

test('the journal unlocks one week at a time, from January 1 through week 52', () => {
  const date = (month, day) => new Date(2027, month - 1, day);
  assert.deepEqual(dateState(new Date(2026,11,31)), {current:0, activeWeek:0, days:-1});
  assert.deepEqual(dateState(date(1,1)), {current:1, activeWeek:1, days:0});
  assert.equal(canOpenWeek(2, date(1,7)), false);
  assert.equal(canOpenWeek(2, date(1,8)), true);
  assert.equal(canOpenWeek(1.5, date(1,11)), false);
  assert.equal(dateState(date(12,24)).activeWeek, 52);
  assert.equal(dateState(date(12,31)).activeWeek, 0);
  assert.equal(canOpenWeek(53, new Date(2028,0,3)), false);
  assert.equal(weekDateRange(1), 'Jan 1 – Jan 7, 2027');
  assert.equal(weekDateRange(52), 'Dec 24 – Dec 30, 2027');
  assert.equal(tickerDateRange(1), 'january 1–7, 2027');
  assert.equal(tickerDateRange(5), 'january 29–february 4, 2027');
});

test('current week stays closed until its project is added', () => {
  const jan1 = new Date(2027,0,1), jan8 = new Date(2027,0,8);
  assert.equal(canVisitProjectWeek(1, {}, jan1), false);
  assert.equal(canVisitProjectWeek(1, {1:{}}, jan1), false);
  assert.equal(canVisitProjectWeek(1, {1:{title:'my first project'}}, jan1), true);
  assert.equal(canVisitProjectWeek(2, {2:{title:'future'}}, jan1), false);
  assert.equal(canVisitProjectWeek(1, {}, jan8), true);
});

test('month and season groups contain all weeks once; shuffle never leaks across groups', () => {
  const sorted = a => a.slice().sort((x,y)=>x-y);
  const order = shuffledWeeks(() => 0.34);
  for (const [mode,groups] of [['month',MONTH_GROUPS],['season',SEASON_GROUPS]]) {
    assert.deepEqual(sorted(groups.flat()), WEEKS);
    const output = displayOrder(mode, 'shuffle', order);
    for (const group of groups) assert.deepEqual(sorted(group.map(n=>output[n-1])), sorted(group));
  }
  assert.deepEqual(sorted(order), WEEKS);
  assert.notDeepEqual(order, WEEKS);
  assert.deepEqual(displayOrder('timeline','shuffle',order), order);
  assert.deepEqual(displayOrder('grid','shuffle',order), order);
});

test('every arrangement provides 52 finite, non-overlapping slots on phone, tablet and desktop', () => {
  for (const w of [288, 358, 600, 960, 1440, 1550]) {
    for (const mode of ['grid','month','season','timeline']) {
      const {pos,names,height}=arrange(mode,w,w);
      assert.equal(pos.length,52, mode+' '+w);
      for (const p of pos) {
        assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.size>0);
        assert.ok(p.x>=-0.01 && p.x+p.size<=w+0.01, mode+' '+w+' '+JSON.stringify(p));
        assert.ok(p.y>=0 && p.y+p.size<=height+0.01);
      }
      for(let i=0;i<pos.length;i++) for(let j=i+1;j<pos.length;j++){
        const a=pos[i],b=pos[j];
        assert.ok(a.x+a.size<=b.x+0.01 || b.x+b.size<=a.x+0.01 || a.y+a.size<=b.y+0.01 || b.y+b.size<=a.y+0.01);
      }
      if(mode==='timeline') assert.deepEqual(names.map(l=>l.text),['start','end']);
    }
  }
});

test('timeline folds at the expected widths; drawer never changes desktop grid column count', () => {
  for (const [w,rows] of [[358,4],[600,2],[1440,1]]) {
    const p=arrange('timeline',w,w).pos;
    assert.equal(new Set(p.map(p=>p.y)).size,rows);
  }
  const {pos}=arrange('grid',360,1000);
  assert.equal(pos.filter(p=>p.y===0).length,13);
});
