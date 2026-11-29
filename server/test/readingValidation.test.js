import test from 'node:test';
import assert from 'node:assert/strict';
import { isCalendarDate, validateReading } from '../src/utils/readingValidation.js';

const valid = { date: '2026-01-15', slot: 'morning', value: 110 };

test('accepts inclusive glucose limits and whole-number readings', () => {
  assert.equal(validateReading({ ...valid, value: 40 }), null);
  assert.equal(validateReading({ ...valid, value: 600 }), null);
  assert.match(validateReading({ ...valid, value: 40.5 }), /between 40 and 600/);
});

test('requires a value and rejects values outside the range', () => {
  assert.equal(validateReading({ ...valid, value: '' }), 'Please enter a glucose value.');
  assert.match(validateReading({ ...valid, value: 39 }), /between 40 and 600/);
  assert.match(validateReading({ ...valid, value: 601 }), /between 40 and 600/);
});

test('rejects impossible dates and unknown slots', () => {
  assert.equal(isCalendarDate('2026-02-30'), false);
  assert.equal(validateReading({ ...valid, date: '2026-02-30' }), 'Please enter a valid date.');
  assert.match(validateReading({ ...valid, slot: 'midnight' }), /valid time slot/);
});

test('rejects dates after the current local calendar day', () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const date = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  assert.equal(validateReading({ ...valid, date }), 'Date cannot be in the future.');
});
