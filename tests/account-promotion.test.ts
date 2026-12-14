import { describe, expect, it } from 'vitest';
import { mayPromoteAccount } from '../src/lib/security/account-promotion';

describe('account promotion', () => {
  it('allows promoting active members', () => {
    expect(mayPromoteAccount('member')).toBe(true);
  });

  it.each(['admin', 'banned', undefined])('rejects role %s', (role) => {
    expect(mayPromoteAccount(role)).toBe(false);
  });
});
