import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const outputConfigPath = resolve('.vercel/output/config.json');
const config = JSON.parse(await readFile(outputConfigPath, 'utf8'));
if (config.version !== 3 || !Array.isArray(config.routes)) {
  throw new Error('Expected Vercel Build Output API v3 configuration with routes.');
}

const securityHeaders = {
  'Content-Security-Policy': "base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
};

const route = { src: '^/.*$', headers: securityHeaders, continue: true };
config.routes = [route, ...config.routes.filter((entry) => entry.src !== route.src)];
await writeFile(outputConfigPath, `${JSON.stringify(config, null, 2)}\n`);
console.log('Applied global security headers to Vercel Build Output routes.');
