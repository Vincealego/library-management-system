import { calculateFine, MS_PER_DAY } from './fine-calculator';

describe('calculateFine', () => {
  const dueDate = new Date('2026-03-10T12:00:00.000Z');
  const rate = 10;

  describe('on-time returns', () => {
    it('returns 0 when the book is returned before the due date', () => {
      const returnDate = new Date('2026-03-08T09:00:00.000Z');
      expect(calculateFine(dueDate, returnDate, rate)).toBe(0);
    });

    it('returns 0 when the book is returned exactly on the due date', () => {
      expect(calculateFine(dueDate, new Date(dueDate), rate)).toBe(0);
    });
  });

  describe('late returns', () => {
    it('charges one day for a return a few hours late', () => {
      const returnDate = new Date(dueDate.getTime() + 3 * 60 * 60 * 1000);
      expect(calculateFine(dueDate, returnDate, rate)).toBe(10);
    });

    it('charges one day for a return exactly 24 hours late', () => {
      const returnDate = new Date(dueDate.getTime() + MS_PER_DAY);
      expect(calculateFine(dueDate, returnDate, rate)).toBe(10);
    });

    it('rounds a started day up: 25 hours late is 2 days', () => {
      const returnDate = new Date(dueDate.getTime() + 25 * 60 * 60 * 1000);
      expect(calculateFine(dueDate, returnDate, rate)).toBe(20);
    });

    it('multiplies the late days by the daily rate', () => {
      const returnDate = new Date(dueDate.getTime() + 5 * MS_PER_DAY);
      expect(calculateFine(dueDate, returnDate, 2.5)).toBe(12.5);
    });

    it('returns 0 when the rate is 0', () => {
      const returnDate = new Date(dueDate.getTime() + 4 * MS_PER_DAY);
      expect(calculateFine(dueDate, returnDate, 0)).toBe(0);
    });
  });

  describe('invalid input', () => {
    it('rejects a negative rate', () => {
      expect(() => calculateFine(dueDate, new Date(), -1)).toThrow(RangeError);
    });

    it('rejects an invalid date', () => {
      expect(() => calculateFine(new Date('not a date'), new Date(), rate)).toThrow(RangeError);
      expect(() => calculateFine(dueDate, new Date('nope'), rate)).toThrow(RangeError);
    });

    it('does not change the dates it is given', () => {
      const due = new Date(dueDate);
      const returned = new Date(dueDate.getTime() + 2 * MS_PER_DAY);
      calculateFine(due, returned, rate);
      expect(due.getTime()).toBe(dueDate.getTime());
    });
  });
});
