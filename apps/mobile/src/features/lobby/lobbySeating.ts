/**
 * Mafia: After Dark - Deterministic Responsive Lobby Seating
 * Computes non-overlapping seat bounding boxes for 1-6 players around a table,
 * with automatic fallback to an adaptive grid if measured container space is too narrow.
 */

export interface SeatBox {
  index: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SeatingLayoutResult {
  mode: 'table' | 'grid';
  seats: SeatBox[];
}

const SEAT_WIDTH = 92;
const SEAT_HEIGHT = 76;

const NORMALIZED_SEATS: Record<number, ReadonlyArray<[number, number]>> = {
  1: [[0.50, 0.34]],
  2: [
    [0.26, 0.44],
    [0.74, 0.44],
  ],
  3: [
    [0.50, 0.22],
    [0.22, 0.74],
    [0.78, 0.74],
  ],
  4: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.24, 0.74],
    [0.76, 0.74],
  ],
  5: [
    [0.50, 0.18],
    [0.83, 0.42],
    [0.70, 0.80],
    [0.30, 0.80],
    [0.17, 0.42],
  ],
  6: [
    [0.50, 0.17],
    [0.83, 0.35],
    [0.83, 0.70],
    [0.50, 0.84],
    [0.17, 0.70],
    [0.17, 0.35],
  ],
};

export function boxesOverlap(a: SeatBox, b: SeatBox, gap = 4): boolean {
  return !(
    a.left + a.width + gap <= b.left ||
    b.left + b.width + gap <= a.left ||
    a.top + a.height + gap <= b.top ||
    b.top + b.height + gap <= a.top
  );
}

export function computeLobbySeatingLayout(
  playerCount: number,
  containerWidth: number,
  containerHeight: number
): SeatingLayoutResult {
  if (playerCount <= 0 || containerWidth <= 0 || containerHeight <= 0) {
    return { mode: 'grid', seats: [] };
  }

  const coords = NORMALIZED_SEATS[playerCount];
  if (!coords || containerWidth < 280 || containerHeight < 210) {
    return { mode: 'grid', seats: [] };
  }

  const padX = 8;
  const padY = 6;
  const seats: SeatBox[] = coords.map(([nx, ny], index) => {
    const rawLeft = Math.round(nx * containerWidth - SEAT_WIDTH / 2);
    const rawTop = Math.round(ny * containerHeight - SEAT_HEIGHT / 2);
    const left = Math.max(padX, Math.min(containerWidth - SEAT_WIDTH - padX, rawLeft));
    const top = Math.max(padY, Math.min(containerHeight - SEAT_HEIGHT - padY, rawTop));
    return {
      index,
      left,
      top,
      width: SEAT_WIDTH,
      height: SEAT_HEIGHT,
    };
  });

  // Verify zero pairwise overlap; if any pair overlaps, fall back to adaptive grid
  for (let i = 0; i < seats.length; i++) {
    for (let j = i + 1; j < seats.length; j++) {
      if (boxesOverlap(seats[i], seats[j], 2)) {
        return { mode: 'grid', seats: [] };
      }
    }
  }

  return { mode: 'table', seats };
}
