import { describe, expect, it } from 'vitest';
import { normalizeUsername, validUsername, validPassword, validSlug, validComment, validCommentReport } from '../src/lib/security/validation';
import { mayRemoveAccount } from '../src/lib/security/account-removal';
import { mayBanAccount } from '../src/lib/security/account-moderation';
describe('account validation', () => {
  it('normalizes case and whitespace', () => expect(normalizeUsername('  NOMU_07 ')).toBe('nomu_07'));
  it('accepts a basic handle', () => expect(validUsername('nomu_07')).toBe(true));
  it('rejects invalid handles', () => {
    for (const value of ['a','a@b','no spaces','-starts-with-hyphen','éà','']) expect(validUsername(value)).toBe(false);
  });
  it('enforces password length', () => { expect(validPassword('hello')).toBe(false); expect(validPassword('a'.repeat(12))).toBe(true); });
  it('restricts slugs', () => { expect(validSlug('the-small-web')).toBe(true); expect(validSlug('../etc/passwd')).toBe(false); });
  it('enforces comment length', () => { expect(validComment('hi')).toBe(false); expect(validComment('nice post')).toBe(true); });
  it('accepts bounded comment reports and rejects malformed or oversized fields', () => {
    expect(validCommentReport({ reason: 'spam' })).toBe(true);
    expect(validCommentReport({ reason: 'private-info', details: 'Contains a phone number.' })).toBe(true);
    expect(validCommentReport({ reason: 'other', details: 'x'.repeat(501) })).toBe(false);
    expect(validCommentReport({ reason: 'unknown' })).toBe(false);
    expect(validCommentReport({ reason: 'spam', details: 3 })).toBe(false);
    expect(validCommentReport(null)).toBe(false);
  });
  it('prevents removing the last administrator', () => {
    expect(mayRemoveAccount('admin', 1)).toBe(false);
    expect(mayRemoveAccount('admin', 2)).toBe(true);
    expect(mayRemoveAccount('member', 1)).toBe(true);
    expect(mayRemoveAccount('member', -1)).toBe(false);
  });
  it('prevents banning administrators while allowing members and idempotent bans', () => {
    expect(mayBanAccount('member')).toBe(true);
    expect(mayBanAccount('banned')).toBe(true);
    expect(mayBanAccount('admin')).toBe(false);
    expect(mayBanAccount('unknown')).toBe(false);
  });
});
