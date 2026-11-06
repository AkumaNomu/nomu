import { describe, expect, it } from 'vitest';
import { normalizeUsername, validUsername, validPassword, validSlug, validComment } from '../src/lib/security/validation';
describe('account validation', () => {
  it('normalizes case and whitespace', () => expect(normalizeUsername('  NOMU_07 ')).toBe('nomu_07'));
  it('accepts a basic handle', () => expect(validUsername('nomu_07')).toBe(true));
  it('rejects invalid handles', () => {
    for (const value of ['a','a@b','no spaces','-starts-with-hyphen','éà','']) expect(validUsername(value)).toBe(false);
  });
  it('enforces password length', () => { expect(validPassword('hello')).toBe(false); expect(validPassword('a'.repeat(12))).toBe(true); });
  it('restricts slugs', () => { expect(validSlug('the-small-web')).toBe(true); expect(validSlug('../etc/passwd')).toBe(false); });
  it('enforces comment length', () => { expect(validComment('hi')).toBe(false); expect(validComment('nice post')).toBe(true); });
});
