import { describe, expect, it } from 'vitest';
import { withVerifiedSslMode } from '../src/lib/server/neon-auth';

describe('Neon connection TLS mode', () => {
  it('explicitly verifies the certificate and hostname while preserving pooled URL parameters', () => {
    const result = new URL(withVerifiedSslMode(
      'postgresql://nomu:example%40password@ep-example-pooler.eu-central-1.aws.neon.tech/nomu?sslmode=require&connect_timeout=5'
    ));

    expect(result.searchParams.get('sslmode')).toBe('verify-full');
    expect(result.searchParams.get('connect_timeout')).toBe('5');
    expect(result.hostname).toContain('-pooler.');
  });

  it('rejects non-PostgreSQL URLs', () => {
    expect(() => withVerifiedSslMode('https://example.com')).toThrow('DATABASE_URL must use PostgreSQL.');
  });
});
