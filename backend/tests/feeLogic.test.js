const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateFeeAmount, calculateDueDate, getMonthLabel } = require('../utils/feeLogic');

test('adds previous unpaid balance and late fine once', () => {
  const amount = calculateFeeAmount({ currentAmount: 12000, previousUnpaidAmount: 12000, includeLateFine: true });
  assert.equal(amount, 24500);
});

test('calculates the due date as seven days after generation date', () => {
  const generationDate = new Date('2026-08-05T00:00:00');
  const dueDate = calculateDueDate(generationDate);
  assert.equal(dueDate.toISOString().slice(0, 10), '2026-08-12');
});

test('formats month labels from a date value', () => {
  const label = getMonthLabel(new Date('2026-08-15T00:00:00'));
  assert.equal(label, 'August 2026');
});
