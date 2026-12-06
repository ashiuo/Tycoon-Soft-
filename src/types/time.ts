export type GameSpeed = 0 | 1 | 2 | 4;

export interface SimDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-30
  totalDays: number;
}
