/**
 * Ethiopian mobile numbers (FR-001): 09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX or
 * +2517XXXXXXXX. Returns E.164 (`+2519…` or `+2517…`), or null if the number is not valid.
 */
export function normalizeEthiopianPhone(input: string): string | null {
  const compact = input.replace(/[\s-]/g, '');
  const match = /^(?:\+251|0)([79]\d{8})$/.exec(compact);
  return match ? `+251${match[1]}` : null;
}
