(() => {
  const root=document.getElementById('site'), board=root.querySelector('.board'), labels=root.querySelector('.labels'), shell=root.querySelector('.shell'), detail=root.querySelector('.detail'), read=root.querySelector('.read'), about=root.querySelector('.about');
  const {WEEKS: weeks, dateState, canOpenWeek, canVisitProjectWeek, weekDateRange, tickerDateRange, shuffledWeeks, displayOrder, arrange} = SlowCalendar;
  const track = root.querySelector('.track');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current=0,activeWeek=0,lastDay='',projects={};
  const canVisitWeek=n=>canVisitProjectWeek(n,projects);
  function setWeekAvailability(button,n){
    const unlocked=canVisitWeek(n);
    button.setAttribute('aria-disabled',String(!unlocked));
    button.tabIndex=unlocked?0:-1;
  }
  function openWeek(n){if(canVisitWeek(n))location.href='week.html?week='+n}
  const ticker=root.querySelector('.ticker');
  const marquee=SlowTicker.createTicker(track,ticker);
  function updateClock(){
    const date=new Date(),stamp=date.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).toLowerCase();
    if(stamp===lastDay)return false;
    lastDay=stamp;const today=dateState(date);current=today.current;activeWeek=today.activeWeek;
    marquee.setText(today.days<0?'starts january 1, 2027':activeWeek?'week '+activeWeek:'52 weeks complete',activeWeek?tickerDateRange(activeWeek):stamp);
    return true;
  }
  updateClock();
  let mode='grid', ordering='ordered', order=weeks.slice(), running=new Map(), initialized=false, generation=0;
  const tiles=new Map();
  function updateWeekButton(button, n) {
    button.classList.toggle('current', n === activeWeek);
    button.classList.toggle('past', n !== activeWeek && n <= current);
    if (n === activeWeek) button.setAttribute('aria-current', 'date');
    else button.removeAttribute('aria-current');
    button.setAttribute('aria-label', 'Week ' + n + (n === activeWeek ? ', current week' : ''));
    setWeekAvailability(button, n);
  }
  for (const n of weeks) {
    const button = document.createElement('button');
    button.className = 'tile';
    button.type = 'button';
    button.style.setProperty('--intro-delay', (200 + (n - 1) * 6) + 'ms');
    const face = document.createElement('span');
    face.className = 'tile-face';
    const number = document.createElement('span');
    number.className = 'tile-number';
    number.textContent = String(n).padStart(2, '0');
    face.append(number);
    button.append(face);
    updateWeekButton(button, n);
    button.addEventListener('click', () => openWeek(n));
    board.append(button);
    tiles.set(n, button);
  }
  // Nudge the entire visual tile (including its number), while keeping its hit target stable.
  let timelineHover=null,timelineFocus=null;
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  function nudgeTimeline(){
    const active=mode==='timeline'?(timelineHover||timelineFocus):null;
    const shift=active?Math.min(8,active.offsetWidth*.17+2):0;
    tiles.forEach(b=>{
      const sameRow=active&&b.dataset.timelineRow===active.dataset.timelineRow;
      const dx=sameRow?Math.sign(Number(b.dataset.timelineColumn)-Number(active.dataset.timelineColumn))*shift:0;
      b.style.setProperty('--timeline-nudge',dx+'px');
    });
  }
  tiles.forEach(b=>{
    b.addEventListener('pointerenter',e=>{if(mode==='timeline'&&finePointer.matches&&e.pointerType!=='touch'){timelineHover=b;nudgeTimeline()}});
    b.addEventListener('pointerleave',()=>{if(timelineHover===b){timelineHover=null;nudgeTimeline()}});
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible')){timelineFocus=b;nudgeTimeline()}});
    b.addEventListener('blur',()=>{if(timelineFocus===b){timelineFocus=null;nudgeTimeline()}});
  });
  function measureLayout(){
    const shellStyle = getComputedStyle(shell);
    // The open read-me panel narrows the board, not the page breakpoint.
    const fullWidth = root.clientWidth - parseFloat(shellStyle.paddingLeft) - parseFloat(shellStyle.paddingRight);
    const gap = parseFloat(getComputedStyle(root).getPropertyValue('--gap')) || 5;
    return arrange(mode, board.clientWidth, fullWidth, gap);
  }
  let renderedLabelKey = null;
  let heightTimer = null;

  function renderLabels(names, motion) {
    // Keep the existing label nodes for shuffle and in-order changes.
    const key = JSON.stringify(names);
    if (key === renderedLabelKey) return;
    labels.getAnimations().forEach(animation => animation.cancel());
    labels.replaceChildren();
    for (const label of names) {
      const element = document.createElement('div');
      element.className = 'group-label';
      element.textContent = label.text;
      element.style.left = label.x + 'px';
      element.style.top = label.y + 'px';
      if (label.align === 'right') element.style.transform = 'translateX(-100%)';
      labels.append(element);
    }
    if (motion) labels.animate([{opacity:0}, {opacity:1}], {duration:210, fill:'none', easing:'ease-out'});
    renderedLabelKey = key;
  }

  function moveTile(button, n, index, destination, origin) {
    const dx = destination.x - origin.x, dy = destination.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 1) return;
    const delay = (index % 13) * 9 + Math.floor(index / 13) * 12;
    const duration = 680 + Math.min(160, distance * .24);
    const bend = Math.min(15, distance * .055) * (n % 2 ? 1 : -1);
    const mx = origin.x + dx * .5 - dy / distance * bend;
    const my = origin.y + dy * .5 + dx / distance * bend;
    const animation = button.animate([
      {transform: 'translate3d(' + origin.x + 'px,' + origin.y + 'px,0)', offset:0},
      {transform: 'translate3d(' + mx + 'px,' + my + 'px,0)', offset:.5},
      {transform: button.style.transform, offset:1}
    ], {duration, delay, easing:'cubic-bezier(.23,.05,.18,1)', fill:'both'});
    running.set(n, animation);
    animation.onfinish = () => {
      animation.cancel();
      if (running.get(n) === animation) running.delete(n);
    };
  }

  function draw(animate = true) {
    if (shell.hidden) return;
    const motion = animate && initialized && !reducedMotion.matches;
    board.classList.toggle('timeline', mode === 'timeline');
    const id = ++generation;
    const layout = measureLayout();
    const oldHeight = board.offsetHeight;
    const old = new Map();

    // Snapshot positions before canceling motion; interrupted rearrangements
    // continue from the tiles' current visual position.
    if (motion) {
      const bounds = board.getBoundingClientRect();
      tiles.forEach((button, n) => {
        const rect = button.getBoundingClientRect();
        old.set(n, {x:rect.left - bounds.left, y:rect.top - bounds.top});
      });
    }
    running.forEach(animation => animation.cancel());
    running.clear();
    clearTimeout(heightTimer);
    board.style.height = (motion ? Math.max(oldHeight, layout.height) : layout.height) + 'px';
    renderLabels(layout.names, motion);

    displayOrder(mode, ordering, order).forEach((n, index) => {
      const button = tiles.get(n);
      const destination = layout.pos[index];
      if (!destination) return;
      const {x, y, size} = destination;
      button.dataset.timelineRow = mode === 'timeline' ? String(y) : '';
      button.dataset.timelineColumn = mode === 'timeline' ? String(x) : '';
      button.style.width = button.style.height = size + 'px';
      button.classList.toggle('tiny', mode === 'timeline');
      button.style.setProperty('--timeline-number-size', Math.min(12, Math.max(8, size * .47)) + 'px');
      button.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (motion) moveTile(button, n, index, destination, old.get(n));
    });
    nudgeTimeline();
    if (motion) {
      heightTimer = setTimeout(() => {
        if (id === generation) board.style.height = layout.height + 'px';
      }, 1050);
    }
    initialized = true;
    root.querySelectorAll('[data-view]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.view === mode)));
    root.querySelectorAll('[data-order]').forEach(button => {
      button.disabled = false;
      button.setAttribute('aria-pressed', String(button.dataset.order === ordering));
    });
  }
  root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.view){mode=b.dataset.view;timelineHover=null;timelineFocus=null;draw()}});
  root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
    ordering=b.dataset.order;
    order=ordering==='shuffle' ? shuffledWeeks() : weeks.slice();
    draw();
  });
  let readingScroll=0,readCloseTimer=0,mobileLocked=false;
  const readMobile=matchMedia('(max-width:650px)');
  function setMobileTakeover(active){
    if(active===mobileLocked)return;
    mobileLocked=active;
    if(active){
      readingScroll=window.scrollY;
      document.documentElement.classList.add('read-scroll-locked');
      root.classList.add('read-takeover');
      shell.inert=true;detail.inert=true;ticker.inert=true;
    }else{
      root.classList.remove('read-takeover');
      document.documentElement.classList.remove('read-scroll-locked');
      shell.inert=false;detail.inert=false;ticker.inert=false;
      if(Math.abs(window.scrollY-readingScroll)>1)window.scrollTo({top:readingScroll,behavior:'instant'});
    }
  }
  function setRead(open){
    const wasOpen=root.classList.contains('read-open');
    clearTimeout(readCloseTimer);
    if(open&&readMobile.matches){
      setMobileTakeover(true);
      if(!wasOpen)read.scrollTop=0;
    }
    root.classList.toggle('read-open',open);
    about.setAttribute('aria-expanded',String(open));
    about.querySelector('.read-label').textContent=open?'close':'read me';
    read.setAttribute('aria-hidden',String(!open));
    read.inert=!open;
    if(!open&&mobileLocked){
      if(reducedMotion.matches)setMobileTakeover(false);
      else readCloseTimer=setTimeout(()=>setMobileTakeover(false),300);
    }
  }
  readMobile.addEventListener('change',()=>{
    clearTimeout(readCloseTimer);
    setMobileTakeover(readMobile.matches&&root.classList.contains('read-open'));
  });
  function showGrid() {
    if (document.body.dataset.page === 'week') {
      location.href = 'index.html';
      return;
    }
    detail.hidden = true;
    setRead(false);
    shell.hidden = false;
    draw(false);
  }

  function showDetail(n) {
    shell.hidden = true;
    setRead(false);
    detail.hidden = false;
    detail.innerHTML = `
      <div>
        <div class="main-img"></div>
        <div class="small-imgs"><div></div><div></div></div>
      </div>
      <div>
        <p>Week ${n}<br><em>[Project title]</em><br>${weekDateRange(n)}</p>
        <p>This week’s project will live here.</p>
        <p>Made with<br><em>[Materials, tools or place]</em></p>
        where this sits in the year
        <div class="mini"></div>
        <nav aria-label="Week navigation">
          <button type="button" class="prev">← week ${Math.max(1,n-1)}</button>
          <button type="button" class="all">all weeks</button>
          <button type="button" class="next">week ${Math.min(52,n+1)} →</button>
        </nav>
      </div>`;
    const mini = detail.querySelector('.mini');
    for (const k of weeks) {
      const button = document.createElement('button');
      button.type = 'button';
      button.classList.toggle('active', k === n);
      updateWeekButton(button, k);
      button.onclick = () => openWeek(k);
      mini.append(button);
    }
    const prev = detail.querySelector('.prev'), next = detail.querySelector('.next');
    prev.onclick = () => { if (n > 1) openWeek(n - 1); };
    next.onclick = () => { if (n < 52) openWeek(n + 1); };
    detail.querySelector('.all').onclick = showGrid;
    prev.disabled = n === 1;
    next.disabled = n === 52 || !canVisitWeek(n + 1);
    document.title = '52slow — week ' + n;
    applyProject(n);
  }
  const logoButton=root.querySelector('.logo');
  logoButton.onclick=showGrid;
  function moveMetalLight(e){
    if(e.pointerType==='touch'||!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;
    const r=logoButton.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const pct=(v,origin,size)=>Math.max(0,Math.min(100,(v-origin)/size*100))+'%';
    logoButton.style.setProperty('--metal-x',pct(e.clientX,r.left,r.width));
    logoButton.style.setProperty('--metal-y',pct(e.clientY,r.top,r.height));
  }
  logoButton.addEventListener('pointerenter',moveMetalLight);
  logoButton.addEventListener('pointermove',moveMetalLight,{passive:true});
  logoButton.addEventListener('pointerleave',()=>{logoButton.style.removeProperty('--metal-x');logoButton.style.removeProperty('--metal-y')});
  about.onclick=()=>setRead(about.getAttribute('aria-expanded')!=='true');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&about.getAttribute('aria-expanded')==='true'){setRead(false);about.focus()}});
  // Add one entry to projects.json for each finished project.
  function applyProject(n){
    const p=projects[String(n)];if(!p||detail.hidden)return;
    const info=detail.querySelectorAll('p');
    if(p.title){info[0].querySelector('em').textContent=p.title}
    if(p.description){info[1].textContent=p.description}
    if(p.madeWith){info[2].querySelector('em').textContent=p.madeWith}
    const images=[p.image,...(p.details||[])];
    const elements=[detail.querySelector('.main-img'),...detail.querySelectorAll('.small-imgs div')];
    elements.forEach((el,i)=>{if(images[i]){const img=document.createElement('img');img.src=images[i];img.alt=i===0?(p.title||'Project image'):'Project detail '+i;el.replaceChildren(img)}});
  }
  const selectedWeek=Math.max(1,Math.min(52,parseInt(new URLSearchParams(location.search).get('week'),10)||1));
  const isWeekPage=document.body.dataset.page==='week';
  if(isWeekPage){if(!canOpenWeek(selectedWeek)){location.replace('index.html');return}if(selectedWeek!==activeWeek)showDetail(selectedWeek)}else draw(false);
  if(document.documentElement.classList.contains('first-entrance'))setTimeout(()=>document.documentElement.classList.remove('first-entrance'),850);
  fetch('projects.json').then(r=>{if(!r.ok)throw Error('Projects not available');return r.json()}).then(data=>{
    projects=data;tiles.forEach((tile,n)=>{updateWeekButton(tile,n);const project=projects[String(n)];tile.classList.toggle('has-project',!!project&&Object.keys(project).length>0);if(project?.image){tile.querySelector('.tile-face').style.backgroundImage='url('+JSON.stringify(project.image)+')';tile.classList.add('has-image')}});
    if(isWeekPage){if(!canVisitWeek(selectedWeek)){location.replace('index.html');return}if(detail.hidden)showDetail(selectedWeek);else {applyProject(selectedWeek);detail.querySelectorAll('.mini button').forEach((b,i)=>updateWeekButton(b,i+1));const next=detail.querySelector('.next');if(next)next.disabled=selectedWeek===52||!canVisitWeek(selectedWeek+1)}}
  }).catch(()=>{if(isWeekPage&&selectedWeek===activeWeek)location.replace('index.html');});
  function refreshDate(){
    if(!updateClock())return;
    tiles.forEach((b,n)=>updateWeekButton(b,n));
    detail.querySelectorAll('.mini button').forEach((b,i)=>updateWeekButton(b,i+1));
    const next=detail.querySelector('.next');if(next)next.disabled=selectedWeek===52||!canVisitWeek(selectedWeek+1);
  }
  const viewport=window.visualViewport;
  function fitTicker(){
    const offset=viewport&&Math.abs(viewport.scale-1)<.01?Math.max(0,document.documentElement.clientHeight-viewport.height-viewport.offsetTop):0;
    root.style.setProperty('--ticker-viewport-offset',Math.round(offset)+'px');
    marquee.fit();
  }
  function wakeTicker(){
    refreshDate();fitTicker();marquee.wake();
  }
  let tickerFrame=0;
  function scheduleTickerFit(){
    if(!tickerFrame)tickerFrame=requestAnimationFrame(()=>{tickerFrame=0;fitTicker()});
  }
  setInterval(wakeTicker,30000);
  window.addEventListener('pageshow',wakeTicker);
  window.addEventListener('focus',wakeTicker);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)marquee.pause();else wakeTicker()});
  window.addEventListener('pagehide',marquee.pause);
  viewport?.addEventListener('resize',scheduleTickerFit);viewport?.addEventListener('scroll',scheduleTickerFit);
  window.addEventListener('resize',scheduleTickerFit);
  document.fonts?.ready.then(scheduleTickerFit);
  fitTicker();
  new ResizeObserver(scheduleTickerFit).observe(ticker);
  let width=board.clientWidth;new ResizeObserver(()=>{if(!shell.hidden&&board.clientWidth!==width){width=board.clientWidth;draw(false)}}).observe(board);
})();
