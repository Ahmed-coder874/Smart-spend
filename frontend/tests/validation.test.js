import { test } from 'node:test';
import assert from 'node:assert/strict';

import { validateExpenseForm, isRealISODate } from '../src/utils/validation.js';

const validValues = {
  title: 'Coffee',
  amount: '120.50',
  category: 'Food',
  date: '2026-12-15',
  description: 'Cappuccino',
};

test('valid form values pass with zero errors', () => {
  assert.deepEqual(validateExpenseForm(validValues), {});
});

test('BUG-10: rejects sub-paise 0.004 and >2 decimal 12.345 client-side', () => {
  assert.ok(validateExpenseForm({ ...validValues, amount: '0.004' }).amount);
  assert.ok(validateExpenseForm({ ...validValues, amount: '12.345' }).amount);
  assert.ok(validateExpenseForm({ ...validValues, amount: 1.005 }).amount);
});

test('BUG-10: rejects hex strings and scientific notation client-side', () => {
  assert.ok(validateExpenseForm({ ...validValues, amount: '0x10' }).amount);
  assert.ok(validateExpenseForm({ ...validValues, amount: '1e3' }).amount);
});

test('amount boundary rules: min ₹0.01 accepted, zero/negative show greater-than-zero message', () => {
  assert.equal(validateExpenseForm({ ...validValues, amount: '0.01' }).amount, undefined);
  assert.equal(validateExpenseForm({ ...validValues, amount: 250 }).amount, undefined);
  assert.match(validateExpenseForm({ ...validValues, amount: '0' }).amount, /greater than zero/);
  assert.match(validateExpenseForm({ ...validValues, amount: '-5' }).amount, /greater than zero/);
  assert.equal(validateExpenseForm({ ...validValues, amount: '' }).amount, 'Please enter an amount.');
  assert.match(validateExpenseForm({ ...validValues, amount: 'abc' }).amount, /valid number/);
  assert.match(validateExpenseForm({ ...validValues, amount: true }).amount, /valid number/);
  assert.match(
    validateExpenseForm({ ...validValues, amount: '10000001' }).amount,
    /too large/
  );
});

test('required fields and length limits are enforced', () => {
  const emptyErrors = validateExpenseForm({
    title: '   ',
    amount: '',
    category: '',
    date: '',
    description: '',
  });
  assert.equal(emptyErrors.title, 'Please enter an expense title.');
  assert.equal(emptyErrors.amount, 'Please enter an amount.');
  assert.equal(emptyErrors.category, 'Please select a category.');
  assert.equal(emptyErrors.date, 'Please select a date.');

  assert.ok(validateExpenseForm({ ...validValues, title: 'x'.repeat(101) }).title);
  assert.equal(validateExpenseForm({ ...validValues, title: 'x'.repeat(100) }).title, undefined);
  assert.ok(validateExpenseForm({ ...validValues, description: 'x'.repeat(301) }).description);
  assert.ok(validateExpenseForm({ ...validValues, category: 'Crypto' }).category);
});

test('date validation rejects impossible calendar dates and bad formats', () => {
  assert.equal(isRealISODate('2024-02-29'), true);
  assert.equal(isRealISODate('2026-02-29'), false);
  assert.equal(isRealISODate('2026-02-30'), false);
  assert.equal(isRealISODate('2026-1-5'), false);
  assert.ok(validateExpenseForm({ ...validValues, date: '2026-02-30' }).date);
});
