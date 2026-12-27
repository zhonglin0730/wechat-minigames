import assert from 'node:assert/strict';
import test from 'node:test';
import { getLevel } from '../src/content/levels.ts';
import { freshProgress, loadProgress, localDay, type Progress } from '../src/platform/store.ts';
import { createProduct, type Host } from '../src/render/product.ts';
import type { SoundName } from '../src/render/types.ts';

function fixture(progress: Progress) {
  const noop = () => {};
  const sounds: SoundName[] = [];
  const painted: string[] = [];
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    fillText: (value: string) => painted.push(value),
    measureText: (value: string) => ({ width: value.length * 10 }),
  }, { get: (target, key) => Reflect.get(target, key) ?? noop }) as unknown as CanvasRenderingContext2D;
  const port = { value: JSON.stringify(progress), read() { return this.value; }, write(value: string) { this.value = value; } };
  const host = { storage: port, wallTime: () => 1770000000000, sound: (name: SoundName) => sounds.push(name),
    art: { roomProps: { width: 512, height: 512 }, laterRoomProps: { width: 800, height: 640 },
      heads: { width: 512, height: 256 }, materials: { width: 1024, height: 512 },
      courtyard: { width: 768, height: 1152 }, windowRoom: { width: 768, height: 1152 },
      courtyardOrange: { width: 646, height: 646 }, windowOrange: { width: 490, height: 490 },
      courtyardCats: { width: 1680, height: 840 }, courtyardWordmark: { width: 750, height: 235 },
      homeInk:{width:640,height:356},windowPair:{width:470,height:520} },
    makeSurface: () => ({ image: {}, ctx }),
  } as unknown as Host;
  return { app: createProduct(ctx, host), port, sounds, painted };
}

test('第 9 关睡篮预告花花，不提前送猫，旧档已经有花花就不再预告',()=>{
  for(const owned of [false,true]){
    const p=freshProgress();p.growth.cleared=8;
    if(owned)p.owned.push(1);
    const {app,painted}=fixture(p);
    app.resize(320,568);app.activate('start');
    for(const pair of getLevel('9')!.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
    app.draw(1000);
    assert.equal(app.state().screen,'result');
    assert.equal(app.state().progress!.owned.includes(1),owned);
    assert.equal(painted.some(s=>s.includes('第 20 关花花来作伴')),!owned);
    assert.equal(app.ui().feedback?.includes('第 20 关花花来作伴'),!owned);
    assert.ok(app.ui().controls.some(c=>c.id==='basket-room'));
  }
});

test('同天第 2 关碰上章末时招募券合并显示，入账与存档相符',()=>{
  for(const [n,count] of [[9,1],[12,2],[24,2],[36,2],[48,2],[84,3],[140,2]]){
    const p=freshProgress();
    p.growth.cleared=Math.min(n-1,72);p.growth.journeyCleared=Math.max(0,n-73);
    p.growth.day=localDay(1770000000000);p.growth.dailyLevels=[1];
    if(n>20)p.owned.push(1);
    const {app,painted,port}=fixture(p);
    app.resize(320,568);app.activate('start');
    for(const pair of getLevel(app.state().run!.levelId)!.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
    app.draw(1000);
    assert.equal(app.state().screen,'result');
    const lines=painted.filter(s=>s.includes('券'));
    assert.equal(lines.length,1,lines.join('/'));
    assert.equal(lines[0].split('招募券').length,2);
    assert.ok(lines[0].includes('招募券 +'+count),lines[0]);
    assert.equal(lines[0].includes('过第 40 关可用'),n>=12&&n<40);
    if(n===9)assert.ok(lines[0].includes('第 20 关花花来作伴'));
    const saved=loadProgress(port);assert.ok(saved.ok);
    assert.equal(saved.progress.growth.tickets,count);
  }
});

test('bell and lamp results lead to their room, then the next level without granting the reward twice', () => {
  for (const [number, entry, prop, scene] of [
    [12, 'bell-room', 'room-chime', '阳光窗台'],
    [24, 'lamp-room', 'room-lamp', '手作书桌'],
  ] as const) {
    const progress = freshProgress();
    progress.growth.cleared = number - 1;
    const { app, port } = fixture(progress);
    app.activate('start');
    for (const [a, b] of getLevel(String(number))!.stages[0].witness) {
      app.activate('tile-' + a); app.activate('tile-' + b);
    }
    app.draw(0);
    assert.equal(app.state().screen, 'result');
    const primary = app.ui().controls.find(control => control.id === entry)!;
    const skip = app.ui().controls.find(control => control.id === 'next')!;
    assert.ok(primary && skip);
    assert.ok(primary.y < skip.y);
    const earned = app.state().progress!;
    assert.equal(earned.growth.cleared, number);
    assert.equal(earned.growth.tickets, 1);
    app.activate(entry); app.draw(20);
    assert.equal(app.state().screen, 'room');
    assert.ok(app.ui().feedback?.includes(scene));
    assert.ok(app.ui().controls.some(control => control.id === prop && !control.disabled));
    app.activate(prop); app.draw(100);
    app.activate('room-back'); app.draw(120);
    assert.equal(app.state().screen, 'result');
    const next = app.ui().controls.find(control => control.id === 'next')!;
    const revisit = app.ui().controls.find(control => control.id === entry)!;
    assert.ok(next.y < revisit.y);
    assert.deepEqual(app.state().progress!.growth, earned.growth);
    assert.deepEqual(app.state().progress!.records, earned.records);
    app.activate('next');
    assert.equal(app.state().run?.levelId, String(number + 1));
    const saved = loadProgress(port); assert.ok(saved.ok);
    assert.equal(saved.progress.growth.tickets, 1);
    assert.equal(saved.progress.records[String(number)].clears, 1);
  }
});

test('level 50 offers a playable tea note without unlocking the level 51 coaster', () => {
  const progress = freshProgress();
  progress.growth.cleared = 49;
  progress.owned = [0,1,2]; progress.companion = 2;
  const { app, port, sounds } = fixture(progress);
  const has = (id:string) => app.ui().controls.some(c=>c.id===id&&!c.disabled);
  const win = (n:number) => {
    for (const [a,b] of getLevel(String(n))!.stages[0].witness) {
      app.activate('tile-'+a); app.activate('tile-'+b);
    }
    app.draw(n===50?5000:8800);
    assert.equal(app.state().screen,'result');
  };
  app.activate('room'); app.activate('room-next'); app.draw(0);
  assert.ok(!has('room-note')&&!has('room-mat'));
  app.activate('room-back'); app.activate('start'); win(50);
  const saved = port.value;
  assert.ok(has('reward-play'));
  app.activate('reward-play'); app.draw(5600);
  assert.match(app.ui().feedback!,/墨墨追着茶笺看/);
  assert.ok(has('room-note')&&!has('room-mat')&&!has('room-item-mat'));
  app.draw(8000); assert.doesNotMatch(app.ui().feedback!,/追着茶笺/);
  sounds.length = 0; app.activate('room-note'); app.draw(8100);
  assert.deepEqual(sounds,['reveal']);
  assert.match(app.ui().feedback!,/墨墨追着茶笺看/);
  assert.equal(port.value,saved);
  app.activate('room-back'); app.activate('next'); win(51);
  app.activate('home'); app.activate('room'); app.draw(9000);
  assert.ok(!has('room-note')&&has('room-mat')&&has('room-item-mat'));
  app.activate('room-mat'); app.draw(9100);
  assert.match(app.ui().feedback!,/杯垫轻响/);
});

test('the lamp remains locked at 23, toggles at 24 and coexists with pencils until the room changes', () => {
  const before = freshProgress(); before.growth.cleared = 23;
  const locked = fixture(before);
  locked.app.activate('room'); locked.app.draw(0);
  assert.equal(locked.app.ui().controls.some(control => control.id === 'room-lamp' && !control.disabled), false);
  locked.sounds.length = 0;
  locked.app.activate('room-lamp'); locked.app.draw(700);
  assert.equal(locked.app.ui().feedback?.includes('灯下'), false);
  assert.deepEqual(locked.sounds, []);

  const after = freshProgress(); after.growth.cleared = 24;
  const { app } = fixture(after);
  const lamp = () => app.ui().controls.find(control => control.id === 'room-lamp')!;
  app.activate('room'); app.draw(0);
  assert.equal(lamp().pressed, false);
  app.activate('room-lamp'); app.draw(700);
  assert.equal(lamp().pressed, true);
  assert.match(app.ui().feedback!, /凑到灯下/);
  app.activate('room-pencil'); app.draw(900);
  assert.equal(lamp().pressed, true);
  assert.match(app.ui().feedback!, /拨了拨笔/);
  app.draw(2100);
  assert.match(app.ui().feedback!, /凑到灯下/);
  app.activate('room-lamp'); app.draw(2800);
  assert.equal(lamp().pressed, false);
  assert.match(app.ui().feedback!, /灯关好了/);
  app.activate('room-lamp'); app.draw(3500);
  app.activate('room-prev'); app.draw(3600);
  app.activate('room-next'); app.draw(3700);
  assert.equal(lamp().pressed, false);
  assert.equal(app.ui().feedback?.includes('凑到灯下'), false);
});

test('reduced motion and muted sound retain flower-cat chime and lamp feedback', () => {
  const progress = freshProgress(); progress.growth.cleared = 24;
  progress.owned = [0, 1]; progress.companion = 1;
  progress.reducedMotion = true; progress.sound = false;
  const { app, sounds, painted } = fixture(progress);
  app.activate('room'); app.draw(0);
  app.activate('room-lamp'); app.draw(1);
  assert.equal(app.ui().controls.find(control => control.id === 'room-lamp')?.pressed, true);
  assert.match(app.ui().feedback!, /花花凑到灯下/);
  app.activate('room-prev'); app.draw(10);
  app.activate('room-chime'); app.draw(20);
  assert.match(app.ui().feedback!, /花花竖起耳朵，追着铃声看/);
  assert.ok(painted.includes('花花竖起耳朵，追着铃声看 · 回忆已留下'));
  assert.deepEqual(sounds, []);
  app.draw(5000);
  assert.equal(app.ui().feedback?.includes('追着铃声看'), false);
});

test('a return to the moonlit windowsill should not announce the level 12 bell again',()=>{
  const progress=freshProgress();
  progress.growth.cleared=72;progress.growth.journeyCleared=5;
  const {app,painted,port}=fixture(progress);
  const level=getLevel('journey-6')!;
  app.activate('start');
  for(const pair of level.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
  assert.equal(app.state().screen,'result');
  app.draw(500);assert.ok(app.ui().controls.some(c=>c.id==='visit-light'));
  app.activate('visit-light');painted.length=0;app.draw(700);
  assert.ok(painted.includes('月下窗影'));
  assert.ok(painted.includes('点窗台上的摆件'));
  assert.ok(!painted.some(s=>s.includes('找回的风铃')));
  const saved=loadProgress(port);assert.ok(saved.ok);assert.equal(saved.progress.roomLight,1);
});
