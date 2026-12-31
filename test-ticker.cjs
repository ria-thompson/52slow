const {test} = require('node:test');
const assert = require('node:assert/strict');
const {advance} = require('./ticker');
test('one second at 60 Hz travels 28px, independent of repeat width', () => {
  for (const width of [400, 800, 3000]) {
    let offset=0;
    for(let i=0;i<60;i++) offset=advance(offset,1000/60,width);
    assert.ok(Math.abs(offset-28)<1e-9);
  }
});
test('a stale timestamp never catches up in a single frame', () => {
  assert.equal(advance(0,60_000,1000),28*64/1000);
});
test('wrap is seamless and missing width is safe', () => {
  assert.ok(Math.abs(advance(99,50,100)-0.4)<1e-9);
  assert.equal(advance(0,16,0),0);
  assert.equal(advance(4,-5,100),4);
});
test('first frame, resize, background return and reduced motion use one clock', () => {
  const {createTicker}=require('./ticker');
  let next=0, callbacks=new Map(), motionListener;
  global.requestAnimationFrame=fn=>{callbacks.set(++next,fn);return next};
  global.cancelAnimationFrame=id=>callbacks.delete(id);
  const motion={matches:false,addEventListener:(_,fn)=>motionListener=fn};
  global.matchMedia=()=>motion;
  class Element {
    constructor(){this.children=[];this.style={};this.dataset={};this.clientWidth=390;}
    append(child){child.parent=this;this.children.push(child)}
    replaceChildren(...children){this.children=[];children.forEach(c=>this.append(c))}
    remove(){this.parent.children=this.parent.children.filter(c=>c!==this)}
    cloneNode(){const e=new Element();e.children=this.children.slice();return e}
    getBoundingClientRect(){return {width:this.children.length*200}}
    setAttribute(){}
  }
  global.document={hidden:false,createElement:()=>new Element()};
  const track=new Element(), container=new Element();
  const ticker=createTicker(track,container);
  const step=t=>{assert.equal(callbacks.size,1);const [id,fn]=callbacks.entries().next().value;callbacks.delete(id);fn(t)};
  const x=()=>Number(track.style.transform.match(/\((-?[\d.]+)px/)[1]);
  ticker.setText('week 1','monday'); step(10000);assert.equal(x(),0);
  step(10016);assert.ok(Math.abs(x()+.448)<1e-9);
  container.clientWidth=3000;ticker.fit();ticker.wake();assert.equal(callbacks.size,1);
  step(10032);assert.ok(Math.abs(x()+.896)<1e-9);
  document.hidden=true;ticker.pause();assert.equal(callbacks.size,0);
  document.hidden=false;ticker.wake();step(120000);assert.ok(Math.abs(x()+.896)<1e-9);
  motion.matches=true;motionListener();assert.equal(callbacks.size,0);assert.equal(x(),0);
});
