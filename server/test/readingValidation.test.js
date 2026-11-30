import test from 'node:test';
import assert from 'node:assert/strict';
import { isCalendarDate, todayInTimeZone, validateReading } from '../src/utils/readingValidation.js';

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
  assert.equal(isCalendarDate('2026-02-29'), false);
  assert.equal(isCalendarDate('2024-02-29'), true);
  assert.equal(isCalendarDate(['2026-01-15']), false);
  assert.equal(validateReading({ ...valid, date: '2026-02-30' }), 'Please enter a valid date.');
  assert.match(validateReading({ ...valid, slot: 'midnight' }), /valid time slot/);
});

test('compares future dates in the browser-provided time zone', () => {
  const instant = new Date('2026-11-29T19:00:00.000Z');
  assert.equal(todayInTimeZone('Asia/Kolkata', instant), '2026-11-30');
  assert.equal(validateReading({ ...valid, date: '2026-11-30', timeZone: 'Asia/Kolkata' }, instant), null);
  assert.equal(validateReading({ ...valid, date: '2026-11-30', timeZone: 'UTC' }, instant), 'Date cannot be in the future.');
  assert.match(validateReading({ ...valid, timeZone: 'Not/A_Zone' }, instant), /valid time zone/);
});
