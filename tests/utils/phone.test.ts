import { describe, expect, it } from 'vitest';
import { normalizeEthiopianPhone } from '@/utils/phone';

describe('normalizeEthiopianPhone (FR-001)', () => {
  it.each([
    ['0912345678', '+251912345678'],
    ['0712345678', '+251712345678'],
    ['+251912345678', '+251912345678'],
    ['+251712345678', '+251712345678'],
    ['091 234 5678', '+251912345678'],
    ['091-234-5678', '+251912345678'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeEthiopianPhone(input)).toBe(expected);
  });

  it.each(['', '0812345678', '091234567', '09123456789', '251912345678', '+1 555 0100', 'abc'])(
    'rejects %s',
    (input) => {
      expect(normalizeEthiopianPhone(input)).toBeNull();
    }
  );
});
