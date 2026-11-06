import { describe, expect, it } from 'vitest';
import { internalAuthEmail } from '../src/lib/server/neon-auth';
const secret = 'this-is-a-test-secret-at-least-32-characters-long';
describe('internal auth address', () => {
  it('is stable and case insensitive', () => {
    expect(internalAuthEmail('Nomu',secret,'auth.example.com')).toBe(internalAuthEmail('nomu',secret,'auth.example.com'));
  });
  it('does not expose the username', () => {
    expect(internalAuthEmail('nomu',secret,'auth.example.com')).not.toContain('nomu');
  });
  it('rejects weak configuration', () => {
    expect(() => internalAuthEmail('nomu','short','auth.example.com')).toThrow();
  });
});
