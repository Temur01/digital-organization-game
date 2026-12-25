export type AccessLevel = 0 | 1 | 2;

export interface AccessCell {
  need: AccessLevel;
  /** Kerakli ruxsat yetmasa nima to‘xtaydi */
  miss?: string;
  /** Ortiqcha ruxsatdan nima kelib chiqadi */
  extra?: string;
}

export interface AccessBoard {
  /** 1 — bor/yo‘q, 2 — yo‘q/ko‘rish/tahrirlash */
  max: 1 | 2;
  corner: string;
  cols: string[];
  rows: { name: string; role: string; job: string; start?: AccessLevel[]; cells: AccessCell[] }[];
}

export type AccessGrid = AccessLevel[][];

export interface AccessProblem {
  row: number;
  col: number;
  type: 'miss' | 'extra';
  text: string;
}

export const startGrid = (board: AccessBoard): AccessGrid => board.rows.map((r) => r.start ?? r.cells.map(() => 0 as const));

export function cycleCell(board: AccessBoard, grid: AccessGrid, row: number, col: number): AccessGrid {
  return grid.map((r, i) => (i === row ? r.map((v, j) => (j === col ? (((v + 1) % (board.max + 1)) as AccessLevel) : v)) : r));
}

export function auditAccess(board: AccessBoard, grid: AccessGrid): AccessProblem[] {
  return board.rows.flatMap((r, row) =>
    r.cells.flatMap((cell, col): AccessProblem[] => {
      const level = grid[row]?.[col] ?? 0;
      if (level < cell.need) return [{ row, col, type: 'miss', text: cell.miss ?? '' }];
      if (level > cell.need) return [{ row, col, type: 'extra', text: cell.extra ?? '' }];
      return [];
    }),
  );
}

/** Bitta katak xato — yarim ball */
export function gradeAccess(board: AccessBoard, grid: AccessGrid): 0 | 1 | 2 {
  const wrong = auditAccess(board, grid).length;
  return wrong === 0 ? 2 : wrong === 1 ? 1 : 0;
}
