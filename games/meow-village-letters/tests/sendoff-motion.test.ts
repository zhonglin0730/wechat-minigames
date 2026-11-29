import assert from 'node:assert/strict';
import test from 'node:test';
import { courtyardRunPoint } from '../src/render/bento-doorstep.ts';

test('整段小跑按石板路距离前进，六次换脚与穿门时身体持续加速', () => {
  const distances: number[] = [];
  let last = courtyardRunPoint(0);
  for (let i = 1; i <= 120; i++) {
    const elapsed = i / 120;
    const point = courtyardRunPoint(elapsed * (.78 + .22 * elapsed));
    distances.push(Math.hypot((point.x - last.x) * 2/3, point.y - last.y));
    last = point;
  }
  for (let i = 3; i < distances.length; i++) {
    assert.ok(distances[i] >= distances[i - 3] * .975, '换脚或转弯时重心突然减速');
  }
});
