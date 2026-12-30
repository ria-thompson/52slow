(()=>{
      const root=document.getElementById('site'), board=root.querySelector('.board'), labels=root.querySelector('.labels'), shell=root.querySelector('.shell'), detail=root.querySelector('.detail'), read=root.querySelector('.read'), about=root.querySelector('.about');
      const months='january february march april may june july august september october november december'.split(' '), counts=[4,4,5,4,5,4,4,5,4,4,5,4], weeks=Array.from({length:52},(_,i)=>i+1);
      const year=2027,start=new Date(year,0,4),track=root.querySelector('.track');
      let current=0,activeWeek=0,lastDay='';
      function dateState(date){
        const days=Math.floor((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(year,0,4))/86400000);
        return {current:days<0?0:Math.min(52,Math.floor(days/7)+1),activeWeek:days>=0&&days<52*7?Math.floor(days/7)+1:0,days};
      }
      function canOpenWeek(n,date=new Date()){return n>=1&&n<=dateState(date).current}
      function setWeekAvailability(button,n){
        const unlocked=canOpenWeek(n);
        button.setAttribute('aria-disabled',String(!unlocked));
        button.tabIndex=unlocked?0:-1;
      }
      function openWeek(n){if(canOpenWeek(n))location.href='week.html?week='+n}
      const ticker=root.querySelector('.ticker');
      let tickerLabel='',tickerStamp='';
      function tickerPair(row){
        for(const value of [tickerLabel,tickerStamp]){
          const t=document.createElement('span');t.textContent=value;row.append(t);
        }
      }
      function renderTicker(){
        if(!tickerLabel||!tickerStamp)return;
        const row=document.createElement('div');
        for(let i=0;i<6;i++)tickerPair(row);
        track.replaceChildren(row);
        const required=ticker.clientWidth+96;
        for(let i=6;i<64&&row.getBoundingClientRect().width<required;i++)tickerPair(row);
        const length=row.getBoundingClientRect().width;
        track.append(row.cloneNode(true));
        track.style.setProperty('--ticker-duration',Math.max(10,length/52)+'s');
        track.dataset.ready='true';
        ticker.setAttribute('aria-label',tickerLabel+' — '+tickerStamp);
      }
      function updateClock(){
        const date=new Date(),stamp=date.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).toLowerCase();
        if(stamp===lastDay)return false;
        lastDay=stamp;const today=dateState(date);current=today.current;activeWeek=today.activeWeek;
        tickerLabel=today.days<0?'starts january 4, 2027':activeWeek?'week '+activeWeek:'52 weeks complete';
        tickerStamp=stamp;
        renderTicker();
        return true;
      }
      updateClock();
      let mode='grid', ordering='ordered', order=weeks.slice(), running=new Map(), initialized=false, generation=0;
      // The same shuffle ranking is used in every view, but grouped views
      // only assign weeks to slots within their own month or season.
      const monthGroups=[];let offset=0;
      counts.forEach(count=>{monthGroups.push(weeks.slice(offset,offset+count));offset+=count});
      const seasonGroups=[[1,2,3,4,5,6,7,8,49,50,51,52],weeks.slice(8,22),weeks.slice(22,35),weeks.slice(35,48)];
      function displayOrder(){
        if(mode==='timeline')return order;
        if(ordering==='ordered'||mode==='grid')return order;
        const groups=mode==='season'?seasonGroups:monthGroups;
        const result=weeks.slice();
        groups.forEach(group=>{
          const members=new Set(group);
          const shuffled=order.filter(n=>members.has(n));
          group.forEach((slotWeek,i)=>{result[slotWeek-1]=shuffled[i]});
        });
        return result;
      }
      const tiles=new Map();
      weeks.forEach(n=>{const b=document.createElement('button');b.className='tile'+(n===activeWeek?' current':n<=current?' past':'');b.style.setProperty('--intro-delay',(200+(n-1)*6)+'ms');const face=document.createElement('span');face.className='tile-face';const number=document.createElement('span');number.className='tile-number';number.textContent=String(n).padStart(2,'0');face.append(number);b.append(face);b.setAttribute('aria-label','Week '+n+(n===activeWeek?', current week':''));if(n===activeWeek)b.setAttribute('aria-current','date');setWeekAvailability(b,n);b.addEventListener('click',()=>openWeek(n));board.append(b);tiles.set(n,b)});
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
      function arrange(){
        const w=board.clientWidth,g=5;
        // Determine the mobile breakpoint from the full page, not the
        // narrower board while the read-me panel is open.
        const shellStyle=getComputedStyle(shell);
        const fullWidth=root.clientWidth-parseFloat(shellStyle.paddingLeft)-parseFloat(shellStyle.paddingRight);
        const colsGrid=fullWidth<580?4:13;
        const gridWidth=colsGrid===4?w:Math.min(w,Math.min(fullWidth,1550)*.60);
        const s=Math.min(82,Math.max(1,Math.floor((gridWidth-(colsGrid-1)*g)/colsGrid))),pitch=s+g,pos=[],names=[];let height=0;
        const at=(x,y,size=s)=>pos.push({x,y,size});
        const label=(text,x,y,align='left')=>names.push({text,x,y,align});
        if(mode==='grid'){const x=(w-(colsGrid*pitch-g))/2;for(let i=0;i<52;i++)at(x+i%colsGrid*pitch,Math.floor(i/colsGrid)*pitch);height=Math.ceil(52/colsGrid)*pitch-g}
        if(mode==='month'){
          const ms=Math.min(s,Math.floor((w-90-4*g)/5)), p=ms+g, x=(w-(80+5*p-g))/2;
          counts.forEach((c,m)=>{label(months[m],x,m*p+(ms-14)/2);for(let j=0;j<c;j++)at(x+80+j*p,m*p,ms)});height=12*p-g
        }
        if(mode==='season'){
          const cols=w>=550?4:2, gap=cols===4?24:18, ss=Math.min(s,Math.floor((w-(cols-1)*gap-cols*3*g)/(cols*4))), p=ss+g, group=4*p-g, x=(w-(cols*group+(cols-1)*gap))/2;
          const groups=seasonGroups;
          const seasonSlots=new Map();groups.forEach((items,i)=>{const gx=x+(i%cols)*(group+gap), gy=Math.floor(i/cols)*(4*p+40);label(['winter','spring','summer','fall'][i],gx,gy);items.forEach((n,j)=>seasonSlots.set(n,{x:gx+j%4*p,y:gy+21+Math.floor(j/4)*p,size:ss}))});
          weeks.forEach(n=>pos.push(seasonSlots.get(n)));height=Math.ceil(4/cols)*(4*p+40)-14
        }
        if(mode==='timeline'){
          // A chronological strip, folded into equal rows on narrower screens.
          const tg=3,gutter=8,available=Math.max(1,w-gutter*2),cols=available>=52*14+51*tg?52:available>=26*14+25*tg?26:13;
          const ts=Math.min(28,Math.max(1,(available-(cols-1)*tg)/cols)),p=ts+tg;
          const span=cols*p-tg,x=(w-span)/2,rowHeight=ts+8,rows=52/cols;
          label('start',x,0);
          label('end',x+span,rows===1?0:23+(rows-1)*rowHeight+ts+8,'right');
          for(let i=0;i<52;i++)at(x+(i%cols)*p,23+Math.floor(i/cols)*rowHeight,ts);
          height=23+(rows-1)*rowHeight+ts+(rows===1?0:30);
        }
        return {pos,names,height:Math.max(height,220)};
      }
      let renderedLabelKey=null;
      function draw(animate=true){
        if(shell.hidden)return;
        board.classList.toggle('timeline',mode==='timeline');
        const id=++generation, layout=arrange(), oldHeight=board.offsetHeight, bounds=board.getBoundingClientRect();
        const old=new Map();tiles.forEach((b,n)=>{const r=b.getBoundingClientRect();old.set(n,{x:r.left-bounds.left,y:r.top-bounds.top});});running.forEach(a=>a.cancel());running.clear();
        const motion=animate&&initialized&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
        board.style.height=(motion?Math.max(oldHeight,layout.height):layout.height)+'px';
        // Keep the same label nodes in place for shuffle and in-order changes.
        const labelKey=JSON.stringify(layout.names);
        if(labelKey!==renderedLabelKey){
          labels.getAnimations().forEach(a=>a.cancel());
          labels.replaceChildren();layout.names.forEach(l=>{const e=document.createElement('div');e.className='group-label';e.textContent=l.text;e.style.left=l.x+'px';e.style.top=l.y+'px';if(l.align==='right')e.style.transform='translateX(-100%)';labels.append(e)});
          if(motion)labels.animate([{opacity:0},{opacity:1}],{duration:210,fill:'none',easing:'ease-out'});
          renderedLabelKey=labelKey;
        }
        displayOrder().forEach((n,i)=>{const b=tiles.get(n),p=layout.pos[i],o=old.get(n);if(!p)return;
          b.dataset.timelineRow=mode==='timeline'?String(p.y):'';b.dataset.timelineColumn=mode==='timeline'?String(p.x):'';
          b.style.width=b.style.height=p.size+'px';b.classList.toggle('tiny',mode==='timeline');b.style.setProperty('--timeline-number-size',Math.min(12,Math.max(8,p.size*.47))+'px');b.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';
          if(motion&&Math.hypot(p.x-o.x,p.y-o.y)>1){
            const distance=Math.hypot(p.x-o.x,p.y-o.y), delay=(i%13)*9+Math.floor(i/13)*12, duration=680+Math.min(160,distance*.24);
            const dx=p.x-o.x,dy=p.y-o.y, bend=Math.min(15,distance*.055)*(n%2?1:-1), len=distance||1;
            const mx=o.x+dx*.5-dy/len*bend,my=o.y+dy*.5+dx/len*bend;
            const a=b.animate([{transform:'translate3d('+o.x+'px,'+o.y+'px,0)',offset:0},{transform:'translate3d('+mx+'px,'+my+'px,0)',offset:.5},{transform:b.style.transform,offset:1}],{duration,delay,easing:'cubic-bezier(.23,.05,.18,1)',fill:'both'});
            running.set(n,a);a.onfinish=()=>{a.cancel();if(running.get(n)===a)running.delete(n)};
          }
        });
        nudgeTimeline();
        if(motion)setTimeout(()=>{if(id===generation)board.style.height=layout.height+'px'},1050);
        initialized=true;
        root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
        root.querySelectorAll('[data-order]').forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed',String(b.dataset.order===ordering))});
      }
      root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.view){mode=b.dataset.view;draw()}});
      root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{ordering=b.dataset.order;order=weeks.slice();if(ordering==='shuffle'){for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}}draw()});
      let readingScroll=0,readCloseTimer=0,mobileLocked=false;
      const readMobile=matchMedia('(max-width:650px)');
      const readReduced=matchMedia('(prefers-reduced-motion: reduce)');
      function setMobileTakeover(active){
        if(active===mobileLocked)return;
        mobileLocked=active;
        if(active){
          readingScroll=window.scrollY;
          
          document.documentElement.classList.add('read-scroll-locked');
          root.classList.add('read-takeover');
          shell.inert=true;detail.inert=true;root.querySelector('.ticker').inert=true;
        }else{
          root.classList.remove('read-takeover');
          document.documentElement.classList.remove('read-scroll-locked');
          
          shell.inert=false;detail.inert=false;root.querySelector('.ticker').inert=false;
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
          if(readReduced.matches)setMobileTakeover(false);
          else readCloseTimer=setTimeout(()=>setMobileTakeover(false),300);
        }
      }
      readMobile.addEventListener('change',()=>{
        clearTimeout(readCloseTimer);
        setMobileTakeover(readMobile.matches&&root.classList.contains('read-open'));
      });
      function showGrid(){if(document.body.dataset.page==='week'){location.href='index.html';return}detail.hidden=true;setRead(false);shell.hidden=false;draw(false)}
      function showDetail(n){shell.hidden=true;setRead(false);detail.hidden=false;const from=new Date(start);from.setDate(from.getDate()+(n-1)*7);const to=new Date(from);to.setDate(to.getDate()+6);const f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});const dateRange=from.getFullYear()===to.getFullYear()?f(from)+' – '+f(to)+', '+to.getFullYear():f(from)+', '+from.getFullYear()+' – '+f(to)+', '+to.getFullYear();detail.innerHTML='<div><div class="main-img"></div><div class="small-imgs"><div></div><div></div></div></div><div><p>Week '+n+'<br><em>[Project title]</em><br>'+dateRange+'</p><p>This week’s project will live here.</p><p>Made with<br><em>[Materials, tools or place]</em></p>where this sits in the year<div class="mini"></div><nav><button class="prev ">← week '+Math.max(1,n-1)+'</button><button class="all ">all weeks</button><button class="next ">week '+Math.min(52,n+1)+' →</button></nav></div>';const mini=detail.querySelector('.mini');weeks.forEach(k=>{const b=document.createElement('button');b.className=''+(k===n?' active':'');b.setAttribute('aria-label','Week '+k);if(k===activeWeek){b.classList.add('current');b.setAttribute('aria-current','date');b.setAttribute('aria-label','Week '+k+', current week')}else if(k<=current)b.classList.add('past');setWeekAvailability(b,k);b.onclick=()=>openWeek(k);mini.append(b)});detail.querySelector('.prev').onclick=()=>{if(n>1)openWeek(n-1)};detail.querySelector('.next').onclick=()=>{if(n<52)openWeek(n+1)};detail.querySelector('.all').onclick=showGrid;detail.querySelector('.prev').disabled=n===1;detail.querySelector('.next').disabled=n===52||!canOpenWeek(n+1);document.title='52slow — week '+n;applyProject(n)}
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
      let projects={};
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
      if(document.body.dataset.page==='week'){if(!canOpenWeek(selectedWeek)){location.replace('index.html');return}showDetail(selectedWeek)}else draw(false);
      if(document.documentElement.classList.contains('first-entrance'))setTimeout(()=>document.documentElement.classList.remove('first-entrance'),850);
      fetch('projects.json').then(r=>{if(!r.ok)throw Error('Projects not available');return r.json()}).then(data=>{
        projects=data;tiles.forEach((tile,n)=>{const project=projects[String(n)];tile.classList.toggle('has-project',!!project&&Object.keys(project).length>0);if(project?.image){tile.querySelector('.tile-face').style.backgroundImage='url('+JSON.stringify(project.image)+')';tile.classList.add('has-image')}});
        if(document.body.dataset.page==='week')applyProject(selectedWeek);
      }).catch(()=>{ /* Empty archive still works when opened directly. */ });
      function refreshDate(){
        if(!updateClock())return;
        const update=(b,n)=>{
          b.classList.toggle('current',n===activeWeek);b.classList.toggle('past',n!==activeWeek&&n<=current);
          if(n===activeWeek)b.setAttribute('aria-current','date');else b.removeAttribute('aria-current');
          b.setAttribute('aria-label','Week '+n+(n===activeWeek?', current week':''));
          setWeekAvailability(b,n);
        };
        tiles.forEach((b,n)=>update(b,n));
        detail.querySelectorAll('.mini button').forEach((b,i)=>update(b,i+1));
        const next=detail.querySelector('.next');if(next)next.disabled=selectedWeek===52||!canOpenWeek(selectedWeek+1);
      }
      const viewport=window.visualViewport;
      const tickerReduced=matchMedia('(prefers-reduced-motion: reduce)');
      function fitTicker(){
        const offset=viewport&&Math.abs(viewport.scale-1)<.01?Math.max(0,document.documentElement.clientHeight-viewport.height-viewport.offsetTop):0;
        root.style.setProperty('--ticker-viewport-offset',Math.round(offset)+'px');
        if(!track.firstElementChild||track.children.length!==2||track.firstElementChild.getBoundingClientRect().width<ticker.clientWidth+64)renderTicker();
      }
      function wakeTicker(){
        refreshDate();fitTicker();
        if(!tickerReduced.matches&&!document.hidden){
          for(const animation of (track.getAnimations?.()||[])){
            if(animation.playState==='paused'||animation.playState==='idle')animation.play();
          }
        }
      }
      let tickerFrame=0;
      function scheduleTickerFit(){
        if(!tickerFrame)tickerFrame=requestAnimationFrame(()=>{tickerFrame=0;fitTicker()});
      }
      setInterval(wakeTicker,30000);
      window.addEventListener('pageshow',wakeTicker);
      window.addEventListener('focus',wakeTicker);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeTicker()});
      viewport?.addEventListener('resize',scheduleTickerFit);viewport?.addEventListener('scroll',scheduleTickerFit);
      window.addEventListener('resize',scheduleTickerFit);
      document.fonts?.ready.then(scheduleTickerFit);
      fitTicker();
      let width=board.clientWidth;new ResizeObserver(()=>{if(!shell.hidden&&board.clientWidth!==width){width=board.clientWidth;draw(false)}}).observe(board);
    })();
