import assert from 'node:assert/strict';
import test from 'node:test';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';
import { WorldMapCamera } from '../src/render/world-map-camera.ts';

test('双指中点跟随原地标，抬起一指接续拖动，取消与回到全图不遗留点击', () => {
  const cam = new WorldMapCamera();
  cam.layout(320, 66, 360);
  cam.down(9, {x:100,y:200}, 'map_town_riverbend');
  cam.down(4, {x:160,y:200}, null);
  cam.move(9, {x:80,y:208});
  cam.move(4, {x:200,y:208});
  assert.equal(cam.view.scale, 2);
  const pin = {x:100,y:178,w:60,h:44};
  assert.deepEqual(cam.project(pin), {x:110,y:186,w:60,h:44});
  assert.equal(cam.up(9, {x:80,y:208})?.tap, null);
  cam.move(4, {x:214,y:215});
  assert.deepEqual(cam.project(pin), {x:124,y:193,w:60,h:44});
  cam.cancel();
  assert.equal(cam.up(4, {x:214,y:215}), null);
  cam.zoomAt({x:160,y:220}, 0.5);
  assert.deepEqual(cam.project(pin), pin);
  cam.down(3, {x:130,y:200}, 'map_town_riverbend');
  assert.equal(cam.up(3, {x:132,y:201})?.tap, 'map_town_riverbend');
  cam.down(7, {x:130,y:200}, 'map_town_riverbend');
  cam.move(7, {x:150,y:200});
  assert.equal(cam.up(7, {x:130,y:200})?.tap, null);
});

test('地图远方使用三枚独立剪影，风信拦住底图点击，收起仍可前往原选小镇', () => {
  const now = Date.UTC(2026, 10, 28, 6);
  const atlas = {width: 900, height: 300} as HTMLImageElement;
  const crops: number[] = [];
  const labels: string[] = [];
  const canvas = new Proxy({
    drawImage(image: unknown, x: number, y: number, w: number, h: number) {
      if (image === atlas) {
        assert.deepEqual([y,w,h], [0,300,300]);
        crops.push(x);
      }
    },
    fillText(label: string) { labels.push(label); },
    measureText: (s: string) => ({width: s.length * 12}),
    createLinearGradient: () => ({addColorStop() {}}),
    createRadialGradient: () => ({addColorStop() {}}),
  }, {get: (obj, key) => key in obj ? Reflect.get(obj, key) : () => {}}) as unknown as CanvasRenderingContext2D;

  for (const [w, h] of [[390,844],[320,568]]) {
    const engine = new MeowVillageEngine({nowMs: () => now});
    const app = new PilotAppRenderer(engine, () => ({ctx: canvas, image: {} as HTMLCanvasElement}), {topInset: 50});
    app.setAssets({worldDistantMist: atlas});
    app.screen = 'world_map';
    const draw = () => {
      crops.length = 0;
      labels.length = 0;
      app.render(canvas, w, h, .5, now);
    };
    const tap = (id: string) => {
      const button = app.getButtons().find(b => b.id === id);
      assert.ok(button, id);
      button.run();
      draw();
    };
    draw();
    tap('map_town_breezeport');
    const buttons = app.getButtons();
    assert.equal(buttons.filter(b => b.id.startsWith('map_town_')).length, 6);
    for (const [i,b] of buttons.entries()) {
      const r = b.rect;
      assert.ok(r.w >= 44 && r.h >= 44 && r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h, b.id);
      for (const a of buttons.slice(0, i)) {
        const p = a.rect;
        assert.ok(p.x + p.w <= r.x || r.x + r.w <= p.x || p.y + p.h <= r.y || r.y + r.h <= p.y, a.id + ' / ' + b.id);
      }
    }
    for (const [i, region] of ['snow','coral','tea'].entries()) {
      assert.deepEqual(crops, [0,300,600]);
      tap('map_mist_' + region);
      assert.deepEqual(crops, [i * 300]);
      assert.ok(labels.includes(['北境来信','东海来信','西崖来信'][i]));
      assert.deepEqual(app.getButtons().map(b => b.id), ['map_close_wind']);
      tap('map_close_wind');
      assert.ok(app.getButtons().find(b => b.id === 'map_go_town')?.label.includes('晚风港'));
    }
    tap('map_go_town');
    assert.equal(app.screen, 'town_scenic');
  }
});
