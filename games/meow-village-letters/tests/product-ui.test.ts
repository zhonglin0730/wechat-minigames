import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { FULL_CAT_ROSTER } from '../src/content/catalog.ts';
import { PROLOGUE_SCRIPTS } from '../src/content/letters.ts';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

function makeMockCtx(): CanvasRenderingContext2D {
  return {
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    drawImage() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    clip() {},
    setLineDash() {},
    fillText() {},
    measureText: (txt: string) => ({ width: txt.length * 12 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => null,
  } as unknown as CanvasRenderingContext2D;
}

test('新账户默认启动于正式封面首页，支持设置BGM静音与归家信件视图安全排版', () => {
  let now = Date.UTC(2026, 4, 12, 3, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });
  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  assert.equal(app.screen, 'title_home');
  assert.equal(engine.state.settings.bgmMuted, false);

  engine.selectOrSwitchCat('xiaoju');
  engine.startTrip();
  now += 95_000;
  engine.settleActiveTrip();
  app.screen = 'letter_modal';

  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    app.render(makeMockCtx(), w, h, 0.5, now);
    for (const b of app.getButtons()) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `letter_modal/${b.id} @ ${w}x${h} 热区过小`);
      assert.ok(
        b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
        `letter_modal/${b.id} @ ${w}x${h} 越界`
      );
    }
  }

  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    app.screen = 'title_home';
    app.render(makeMockCtx(), w, h, 0.5, now);
    const titleBtns = app.getButtons();
    assert.equal(titleBtns.some((b) => b.id.startsWith('nav_')), false);
    assert.ok(titleBtns.some((b) => b.id === 'title_enter_game'), `${w}x${h} 首页应有主进入按钮`);
    assert.ok(titleBtns.some((b) => b.id === 'title_open_weather'), `${w}x${h} 首页应有时间与天气入口`);
    for (const b of titleBtns) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `title_home/${b.id} @ ${w}x${h} 热区过小`);
      assert.ok(
        b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
        `title_home/${b.id} @ ${w}x${h} 越界`
      );
    }
  }

  // 在首页直接点「时间与天气」胶囊打开手账气象卡弹窗
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  const weatherBtn = app.getButtons().find((b) => b.id === 'title_open_weather')!;
  weatherBtn.run();
  assert.equal(app.screen, 'weather_modal');

  app.screen = 'world_map';
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  assert.equal(
    app.getButtons().some((b) => b.id.startsWith('nav_')),
    false
  );
});

test('八猫名册全员具备详实故事缘由与剧情衔接字段，且双视口下全猫切换与初入小院按钮 >=44px 不越界', () => {
  assert.equal(FULL_CAT_ROSTER.length, 8);
  for (const cat of FULL_CAT_ROSTER) {
    assert.ok(cat.chapterTitle.length >= 2, `${cat.name} 缺少篇名`);
    assert.ok(cat.quote.length >= 8, `${cat.name} 缺少口头禅`);
    assert.ok(cat.backstory.length >= 35, `${cat.name} backstory 过短(${cat.backstory.length}字)`);
    assert.ok(cat.storyHook.length >= 8, `${cat.name} 缺少 storyHook`);
  }
  assert.ok(PROLOGUE_SCRIPTS.xiaoju.welcomeIntro.length >= 30);
  assert.ok(PROLOGUE_SCRIPTS.momo.welcomeIntro.length >= 30);

  const now = Date.UTC(2026, 4, 12, 3, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });
  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    app.screen = 'cat_roster';
    for (const cat of FULL_CAT_ROSTER) {
      app.render(makeMockCtx(), w, h, 0.5, now);
      const pickBtn = app.getButtons().find((b) => b.id === `roster_pick_${cat.id}`);
      assert.ok(pickBtn, `未找到 ${cat.id} 切换按钮`);
      pickBtn.run();
      app.render(makeMockCtx(), w, h, 0.6, now);
      for (const b of app.getButtons()) {
        assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `cat_roster(${cat.id})/${b.id} @ ${w}x${h} < 44px`);
        assert.ok(
          b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
          `cat_roster(${cat.id})/${b.id} @ ${w}x${h} 越界`
        );
      }
    }

    // 验证选猫进入小院的「初入小院 · 启程衔接信笺」热区与边界
    engine.selectOrSwitchCat('xiaoju');
    app.screen = 'courtyard';
    app.render(makeMockCtx(), w, h, 0.5, now);
    const welcomeBtns = app.getButtons().filter((b) => b.id.startsWith('welcome_'));
    assert.equal(welcomeBtns.length, 2, `@ ${w}x${h} 应渲染初入小院衔接卡按钮`);
    for (const b of app.getButtons()) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `welcome_courtyard/${b.id} @ ${w}x${h} < 44px`);
      assert.ok(
        b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
        `welcome_courtyard/${b.id} @ ${w}x${h} 越界`
      );
    }
  }
});

test('正式版全源码不包含“试玩快进”“小样后续开放”“【模拟广告】”“拨快钟”等半成品或枯燥卡钟用语', async () => {
  const srcRoot = resolve(import.meta.dirname, '../src');
  const forbidden = ['试玩快进', '小样后续开放', '【模拟广告】', '拨快钟'];

  async function scanDir(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        await scanDir(full);
      } else if (entry.name.endsWith('.ts')) {
        const txt = await readFile(full, 'utf8');
        for (const word of forbidden) {
          assert.equal(txt.includes(word), false, `${entry.name} 不应包含半成品测试用语「${word}」`);
        }
      }
    }
  }

  await scanDir(srcRoot);
});
