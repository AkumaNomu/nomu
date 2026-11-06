// Export CSS custom properties for Figma/agent consumers. CSS remains canonical.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const input = await readFile(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const tokens = {};
for (const [,name,value] of input.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) tokens[name] = value.trim();
await mkdir(new URL('../design/', import.meta.url), { recursive: true });
await writeFile(new URL('../design/tokens.json', import.meta.url), JSON.stringify({name:'NOMU / WWW',source:'src/styles/tokens.css',tokens},null,2)+'\n');
console.log(`Exported ${Object.keys(tokens).length} tokens.`);
