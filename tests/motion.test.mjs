import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  lerp,
  computeHeroMagnet,
  computeHeroScrollOut,
  stepMarquee,
  computeWordOpacity,
  computeFolderCoverScale,
  computeFooterSunRise,
  computeScrollProgress,
  splitTitleTokens,
} from '../src/lib/motion.ts';

test('clamp and lerp behave accurately', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(Number.NaN, 2, 8), 2);
  assert.equal(lerp(0, 10, 0.25), 2.5);
  assert.equal(lerp(10, 20, 0.5), 15);
});

test('computeHeroMagnet maps pointer range [-1, 1] to exact pixel and angle deltas', () => {
  const maxRight = computeHeroMagnet(1, 1);
  assert.equal(maxRight.frontX, 14);
  assert.equal(maxRight.frontY, 8);
  assert.equal(maxRight.frontRotate, 1.2);
  assert.equal(maxRight.backX, -6);
  assert.equal(maxRight.backY, -3.5);
  assert.equal(maxRight.globeX, -4);
  assert.equal(maxRight.globeY, -2.5);

  const clamped = computeHeroMagnet(4, -5);
  assert.equal(clamped.frontX, 14);
  assert.equal(clamped.frontY, -8);
  assert.equal(clamped.frontRotate, 1.2);
});

test('computeHeroScrollOut moves name at 0.25 and photos at 0.1 up to 1 hero height', () => {
  const mid = computeHeroScrollOut(400, 800);
  assert.equal(mid.nameY, -100);
  assert.equal(mid.photosY, -40);
  assert.equal(mid.progress, 0.5);

  const past = computeHeroScrollOut(1500, 800);
  assert.equal(past.nameY, -200);
  assert.equal(past.photosY, -80);
  assert.equal(past.progress, 1);
});

test('stepMarquee boosts speed from scroll velocity, clamps skew, and wraps seamlessly', () => {
  const left = stepMarquee({ x: -10, skew: 0 }, 1, -1, 100, 1000);
  assert.equal(left.x, -25); // base 1 + min(35, 14) = 15
  assert.ok(Math.abs(left.skew - 0.6) < 0.001); // target skew 6, lerp 0.1 -> 0.6

  const wrappedLeft = stepMarquee({ x: -998, skew: 0 }, 5, -1, 0, 1000);
  assert.equal(wrappedLeft.x, -3);

  const wrappedRight = stepMarquee({ x: -2, skew: 0 }, 5, 1, 0, 1000);
  assert.equal(wrappedRight.x, -997);
});

test('computeWordOpacity ramps words from 0.25 to 1 between 85% and 45% viewport height', () => {
  assert.equal(computeWordOpacity(0, 10, 900, 1000), 0.25);
  assert.equal(computeWordOpacity(9, 10, 400, 1000), 1);
  const midFirst = computeWordOpacity(0, 4, 650, 1000); // progress = 0.5 -> scaled = 2.0
  const midLast = computeWordOpacity(3, 4, 650, 1000);
  assert.equal(midFirst, 1);
  assert.equal(midLast, 0.25);
});

test('computeFolderCoverScale shrinks covered folders by 0.02 each and darkens to 0.92', () => {
  assert.deepEqual(computeFolderCoverScale(0), { scale: 1, brightness: 1 });
  assert.deepEqual(computeFolderCoverScale(1), { scale: 0.98, brightness: 0.92 });
  assert.deepEqual(computeFolderCoverScale(3), { scale: 0.94, brightness: 0.92 });
});

test('computeFooterSunRise starts at 60px below and settles at 0px on entry', () => {
  assert.equal(computeFooterSunRise(950, 700, 900), 60);
  assert.equal(computeFooterSunRise(0, 700, 900), 0);
});

test('computeScrollProgress clamps between 0 and 1', () => {
  assert.equal(computeScrollProgress(0, 3000, 1000), 0);
  assert.equal(computeScrollProgress(1000, 3000, 1000), 0.5);
  assert.equal(computeScrollProgress(2500, 3000, 1000), 1);
  assert.equal(computeScrollProgress(100, 800, 1000), 0);
});

test('splitTitleTokens preserves spaces and soft hyphens for ACHIEVE­MENTS', () => {
  const tokens = splitTitleTokens('ACHIEVE\u00ADMENTS');
  assert.deepEqual(tokens, [
    { type: 'word', value: 'ACHIEVE' },
    { type: 'shy', value: '\u00AD' },
    { type: 'word', value: 'MENTS' },
  ]);

  const multi = splitTitleTokens("LET'S CONNECT");
  assert.deepEqual(multi, [
    { type: 'word', value: "LET'S" },
    { type: 'space', value: ' ' },
    { type: 'word', value: 'CONNECT' },
  ]);
});
