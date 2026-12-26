export interface JourneyPhotoLike {
  image: string;
  caption: string;
  pair_with_next: boolean;
}

export interface JourneyBookLike<T extends JourneyPhotoLike = JourneyPhotoLike> {
  year: number;
  color: string;
  cover: string;
  photos: T[];
}

export interface PagedPhoto<T extends JourneyPhotoLike = JourneyPhotoLike> {
  photo: T;
  photoIndex: number;
}

export type BookFace<T extends JourneyPhotoLike = JourneyPhotoLike> =
  | { kind: 'cover'; book: JourneyBookLike<T> }
  | { kind: 'title'; book: JourneyBookLike<T> }
  | { kind: 'photos'; items: PagedPhoto<T>[]; pageNumber: number }
  | { kind: 'continued'; book: JourneyBookLike<T>; pageNumber: number }
  | { kind: 'back-cover'; book: JourneyBookLike<T> };

export interface BookLeaf<T extends JourneyPhotoLike = JourneyPhotoLike> {
  index: number;
  front: BookFace<T>;
  back: BookFace<T>;
}

export const POLAROID_ROTATIONS = [-3, 2.5, -1.5, 3, -2.5, 1.5] as const;

export function sortBooksNewestFirst<T extends JourneyBookLike>(books: T[]): T[] {
  return [...books].sort((a, b) => b.year - a.year);
}

export function paginatePhotos<T extends JourneyPhotoLike>(photos: T[]): PagedPhoto<T>[][] {
  const pages: PagedPhoto<T>[][] = [];
  let i = 0;
  while (i < photos.length) {
    const current = photos[i];
    if (current.pair_with_next && i + 1 < photos.length) {
      pages.push([
        { photo: current, photoIndex: i },
        { photo: photos[i + 1], photoIndex: i + 1 },
      ]);
      i += 2;
    } else {
      pages.push([{ photo: current, photoIndex: i }]);
      i += 1;
    }
  }
  return pages;
}

export function buildBookLeaves<T extends JourneyPhotoLike>(
  book: JourneyBookLike<T>
): BookLeaf<T>[] {
  const photoPages = paginatePhotos(book.photos);
  const contentFaces: BookFace<T>[] = photoPages.map((items, idx) => ({
    kind: 'photos',
    items,
    pageNumber: idx + 1,
  }));

  // If the number of photo pages is even, add a "to be continued…" face so the
  // back cover always lands cleanly on the reverse side of the final leaf.
  if (contentFaces.length % 2 === 0) {
    contentFaces.push({
      kind: 'continued',
      book,
      pageNumber: contentFaces.length + 1,
    });
  }

  const leaves: BookLeaf<T>[] = [
    {
      index: 0,
      front: { kind: 'cover', book },
      back: { kind: 'title', book },
    },
  ];

  // Pair remaining interior faces; last face pairs with back cover.
  for (let i = 0; i < contentFaces.length; i += 2) {
    const front = contentFaces[i];
    const back: BookFace<T> =
      i + 1 < contentFaces.length ? contentFaces[i + 1] : { kind: 'back-cover', book };
    leaves.push({
      index: leaves.length,
      front,
      back,
    });
  }

  return leaves;
}

export function getBookCenterShift(spread: number, totalLeaves: number): string {
  if (spread <= 0) return '-25%';
  if (spread >= totalLeaves) return '25%';
  return '0%';
}

export function getPolaroidRotation(photoIndex: number): number {
  const idx = ((photoIndex % POLAROID_ROTATIONS.length) + POLAROID_ROTATIONS.length) % POLAROID_ROTATIONS.length;
  return POLAROID_ROTATIONS[idx];
}

export function computePolaroidWidthCqw(ratio: number | undefined, count: 1 | 2): number {
  const safeRatio = ratio && Number.isFinite(ratio) && ratio > 0 ? ratio : 4 / 3;
  if (count === 1) {
    return Number(Math.min(76, 92 * safeRatio).toFixed(2));
  }
  return Number(Math.min(70, 44 * safeRatio).toFixed(2));
}

export function computePageWidth(stageWidth: number): number {
  const candidate = stageWidth / 2 - 4;
  return Math.max(140, Math.min(380, Math.floor(candidate)));
}

export interface JourneyDeepLink {
  year: number;
  spread: number | null;
}

export function parseJourneyHash(hash: string): JourneyDeepLink | null {
  const match = /^#journey-(\d{4})(?:-(\d+))?$/.exec(hash.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const spread = match[2] !== undefined ? Number(match[2]) : null;
  return {
    year,
    spread: spread !== null && Number.isFinite(spread) ? spread : null,
  };
}

export function resolveInitialSpread(deepLinkSpread: number | null, totalLeaves: number): number {
  if (deepLinkSpread === null) {
    return totalLeaves >= 1 ? 1 : 0;
  }
  // 1-indexed deep link (#journey-2024-3 -> spread index 2, displayed "3 / N")
  return Math.max(0, Math.min(totalLeaves, deepLinkSpread - 1));
}
