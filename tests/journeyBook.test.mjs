import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sortBooksNewestFirst,
  paginatePhotos,
  buildBookLeaves,
  getBookCenterShift,
  getPolaroidRotation,
  computePolaroidWidthCqw,
  computePageWidth,
  parseJourneyHash,
  resolveInitialSpread,
} from '../src/lib/journeyBook.ts';

test('sortBooksNewestFirst sorts descending without mutating input', () => {
  const input = [
    { year: 2023, color: '#F0459A', cover: 'a', photos: [] },
    { year: 2026, color: '#E8392B', cover: 'b', photos: [] },
    { year: 2024, color: '#1F9D55', cover: 'c', photos: [] },
  ];
  const sorted = sortBooksNewestFirst(input);
  assert.deepEqual(
    sorted.map((b) => b.year),
    [2026, 2024, 2023]
  );
  assert.deepEqual(
    input.map((b) => b.year),
    [2023, 2026, 2024]
  );
});

test('paginatePhotos respects pair_with_next and max 2 photos per page', () => {
  const photos = [
    { image: '1', caption: 'one', pair_with_next: false },
    { image: '2', caption: 'two', pair_with_next: true },
    { image: '3', caption: 'three', pair_with_next: true }, // end of pair
    { image: '4', caption: 'four', pair_with_next: false },
    { image: '5', caption: 'five', pair_with_next: true }, // trailing true with no next
  ];
  const pages = paginatePhotos(photos);
  assert.equal(pages.length, 4);
  assert.deepEqual(pages[0].map((p) => p.photoIndex), [0]);
  assert.deepEqual(pages[1].map((p) => p.photoIndex), [1, 2]);
  assert.deepEqual(pages[2].map((p) => p.photoIndex), [3]);
  assert.deepEqual(pages[3].map((p) => p.photoIndex), [4]);
});

test('buildBookLeaves places cover, title, photo pages, optional continued, and back cover accurately', () => {
  // Odd photo page count (1 page -> 2 leaves, no "to be continued…")
  const oddBook = {
    year: 2023,
    color: '#F0459A',
    cover: 'a',
    photos: [{ image: '1', caption: 'one', pair_with_next: false }],
  };
  const oddLeaves = buildBookLeaves(oddBook);
  assert.equal(oddLeaves.length, 2);
  assert.equal(oddLeaves[0].front.kind, 'cover');
  assert.equal(oddLeaves[0].back.kind, 'title');
  assert.equal(oddLeaves[1].front.kind, 'photos');
  assert.equal(oddLeaves[1].back.kind, 'back-cover');

  // Even photo page count (2 pages -> 3 leaves, includes "to be continued…")
  const evenBook = {
    year: 2024,
    color: '#1F9D55',
    cover: 'a',
    photos: [
      { image: '1', caption: 'one', pair_with_next: true },
      { image: '2', caption: 'two', pair_with_next: false },
      { image: '3', caption: 'three', pair_with_next: true },
      { image: '4', caption: 'four', pair_with_next: false },
    ],
  };
  const evenLeaves = buildBookLeaves(evenBook);
  assert.equal(evenLeaves.length, 3);
  assert.equal(evenLeaves[0].front.kind, 'cover');
  assert.equal(evenLeaves[0].back.kind, 'title');
  assert.equal(evenLeaves[1].front.kind, 'photos');
  assert.equal(evenLeaves[1].back.kind, 'photos');
  assert.equal(evenLeaves[2].front.kind, 'continued');
  assert.equal(evenLeaves[2].back.kind, 'back-cover');
});

test('computePolaroidWidthCqw applies exact single/pair formulas and fallback', () => {
  assert.equal(computePolaroidWidthCqw(1.5, 1), 76); // min(76, 138)
  assert.equal(computePolaroidWidthCqw(0.5, 1), 46); // min(76, 46)
  assert.equal(computePolaroidWidthCqw(2.0, 2), 70); // min(70, 88)
  assert.equal(computePolaroidWidthCqw(1.0, 2), 44); // min(70, 44)
  assert.equal(computePolaroidWidthCqw(undefined, 1), 76);
});

test('computePageWidth clamps between 140 and 380', () => {
  assert.equal(computePageWidth(200), 140);
  assert.equal(computePageWidth(600), 296);
  assert.equal(computePageWidth(1200), 380);
});

test('getBookCenterShift centers cover, spine, and back cover', () => {
  assert.equal(getBookCenterShift(0, 3), '-25%');
  assert.equal(getBookCenterShift(1, 3), '0%');
  assert.equal(getBookCenterShift(3, 3), '25%');
});

test('getPolaroidRotation cycles through exact angle list', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6].map((i) => getPolaroidRotation(i)),
    [-3, 2.5, -1.5, 3, -2.5, 1.5, -3]
  );
});

test('parseJourneyHash and resolveInitialSpread handle deep links', () => {
  assert.deepEqual(parseJourneyHash('#journey-2024'), { year: 2024, spread: null });
  assert.deepEqual(parseJourneyHash('#journey-2024-3'), { year: 2024, spread: 3 });
  assert.equal(parseJourneyHash('#projects'), null);
  assert.equal(resolveInitialSpread(null, 4), 1);
  assert.equal(resolveInitialSpread(3, 4), 2);
  assert.equal(resolveInitialSpread(99, 4), 4);
  assert.equal(resolveInitialSpread(0, 4), 0);
});
