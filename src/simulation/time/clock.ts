import { SimDate } from '../../types';

export const DAYS_PER_MONTH = 30;
export const MONTHS_PER_YEAR = 12;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function createSimDate(year: number, month = 1, day = 1): SimDate {
  return {
    year,
    month,
    day,
    totalDays: (year - 1980) * MONTHS_PER_YEAR * DAYS_PER_MONTH + (month - 1) * DAYS_PER_MONTH + (day - 1),
  };
}

export function advanceSimDate(date: SimDate): {
  nextDate: SimDate;
  isNewWeek: boolean;
  isNewMonth: boolean;
  isNewYear: boolean;
} {
  let day = date.day + 1;
  let month = date.month;
  let year = date.year;
  let isNewMonth = false;
  let isNewYear = false;

  if (day > DAYS_PER_MONTH) {
    day = 1;
    month += 1;
    isNewMonth = true;
    if (month > MONTHS_PER_YEAR) {
      month = 1;
      year += 1;
      isNewYear = true;
    }
  }

  const totalDays = date.totalDays + 1;
  const isNewWeek = totalDays % 7 === 0;

  return {
    nextDate: { year, month, day, totalDays },
    isNewWeek,
    isNewMonth,
    isNewYear,
  };
}

export function formatSimDate(date: SimDate): string {
  const m = MONTH_NAMES[(date.month - 1) % 12] ?? 'Jan';
  const d = String(date.day).padStart(2, '0');
  return `${m} ${d}, ${date.year}`;
}

export function formatMonthYear(year: number, month: number): string {
  const m = MONTH_NAMES[(month - 1) % 12] ?? 'Jan';
  return `${m} ${year}`;
}
