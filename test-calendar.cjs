const {test} = require('node:test');
const assert = require('node:assert/strict');
const {WEEKS, MONTH_GROUPS, SEASON_GROUPS, dateState, canOpenWeek, weekDateRange, shuffledWeeks, displayOrder, arrange} = require('./calendar');

test('the journal unlocks one week at a time, from January 4 through week 52', () => {
  const date = (month, day) => new Date(2027, month - 1, day);
  assert.deepEqual(dateState(date(1,3)), {current:0, activeWeek:0, days:-1});
  assert.deepEqual(dateState(date(1,4)), {current:1, activeWeek:1, days:0});
  assert.equal(canOpenWeek(2, date(1,10)), false);
  assert.equal(canOpenWeek(2, date(1,11)), true);
  assert.equal(canOpenWeek(1.5, date(1,11)), false);
  assert.equal(dateState(date(12,27)).activeWeek, 52);
  assert.equal(dateState(new Date(2028,0,3)).activeWeek, 0);
  assert.equal(canOpenWeek(53, new Date(2028,0,3)), false);
  assert.equal(weekDateRange(1), 'Jan 4 – Jan 10, 2027');
  assert.equal(weekDateRange(52), 'Dec 27, 2027 – Jan 2, 2028');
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
