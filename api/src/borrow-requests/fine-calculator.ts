export const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates the late fee for a returned book.
 *
 * - Returned on or before the due date: no fine (0).
 * - Returned late: every started day past the due date counts as a full late day,
 *   so 1 hour late is 1 day and 25 hours late is 2 days.
 * - The result is rounded to 2 decimal places.
 *
 * It is a pure function: it reads no clock, database or environment, so it is easy to test.
 *
 * @param dueDate     when the book was due
 * @param returnDate  when the book was actually returned
 * @param ratePerDay  fine charged for each late day (0 or more)
 */
export function calculateFine(dueDate: Date, returnDate: Date, ratePerDay: number): number {
  if (!(dueDate instanceof Date) || Number.isNaN(dueDate.getTime())) {
    throw new RangeError('dueDate must be a valid Date');
  }
  if (!(returnDate instanceof Date) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('returnDate must be a valid Date');
  }
  if (typeof ratePerDay !== 'number' || !Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a finite number that is 0 or more');
  }

  const lateMs = returnDate.getTime() - dueDate.getTime();
  if (lateMs <= 0) {
    return 0;
  }

  const lateDays = Math.ceil(lateMs / MS_PER_DAY);
  return Math.round(lateDays * ratePerDay * 100) / 100;
}
