<script lang="ts">
  // Versioned payload: nomu1.<base64(JSON {s,iv,c})>; s=salt, iv=nonce, c=ciphertext.
  // AES-GCM/256 and PBKDF2 SHA-256 with 310,000 iterations. Keep format backwards compatible.
  const ITERATIONS = 310_000;
  let message = '';
  let passphrase = '';
  let result = '';
  let error = '';
  let busy = false;
  function clearResult() { result = ''; error = ''; }
  async function copyResult() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result); }
    catch { error = 'Clipboard access is unavailable.'; }
  }
  const toB64 = (bytes: Uint8Array) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
  const fromB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function keyFrom(salt: Uint8Array) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt','decrypt']);
  }
  async function run(mode: 'encrypt' | 'decrypt') {
    busy = true; result = ''; error = '';
    try {
      if (passphrase.length < 12) throw new Error('Use a passphrase of at least 12 characters.');
      if (!message || message.length > 30000) throw new Error('Input must be 1–30,000 characters.');
      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await keyFrom(salt);
        const encrypted = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, new TextEncoder().encode(message));
        const payload = { s: toB64(salt), iv:toB64(iv), c:toB64(new Uint8Array(encrypted)) };
        result = 'nomu1.' + btoa(JSON.stringify(payload));
      } else {
        if (!message.startsWith('nomu1.')) throw new Error('Not a NOMU v1 encrypted message.');
        const decoded: unknown = JSON.parse(atob(message.slice(6)));
        if (!decoded || typeof decoded !== 'object') throw new Error('Malformed envelope.');
        const p = decoded as Record<string,unknown>;
        if (typeof p.s !== 'string' || typeof p.iv !== 'string' || typeof p.c !== 'string') throw new Error('Malformed envelope.');
        const salt=fromB64(p.s), iv=fromB64(p.iv), cipher=fromB64(p.c);
        if (salt.length !== 16 || iv.length !== 12) throw new Error('Invalid salt or nonce.');
        const key = await keyFrom(salt);
        const clear = await crypto.subtle.decrypt({ name:'AES-GCM', iv }, key, cipher);
        result = new TextDecoder('utf-8', { fatal:true }).decode(clear);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      error = message.includes('passphrase') || message.startsWith('Input must be')
        ? message
        : 'Operation failed. Check the passphrase and input format.';
    }
    finally { busy = false; }
  }
</script>
<section class="tool-frame"><div class="tool-frame-heading">Encrypted notes</div><div class="tool-frame-content">
  <p class="status">This is a small browser cryptography utility, not an audited password manager. Never use it as your only copy of irreplaceable secrets.</p>
  <label class="form-field" for="vault-input"><span>text or encrypted NOMU string (max 30,000 characters)</span><textarea id="vault-input" class="textarea" rows="7" maxlength="30000" disabled={busy} bind:value={message} on:input={clearResult}></textarea></label>
  <label class="form-field" for="vault-pass"><span>passphrase (minimum 12 characters)</span><input id="vault-pass" class="input" type="password" autocomplete="off" disabled={busy} bind:value={passphrase} on:input={clearResult} /></label>
  <div class="actions"><button class="button" disabled={busy} on:click={() => run('encrypt')}>encrypt →</button><button class="button secondary" disabled={busy} on:click={() => run('decrypt')}>decrypt →</button></div>
  {#if error}<p class="status error" role="alert">{error}</p>{/if}
  {#if result}<label class="form-field" for="vault-result"><span>result</span><textarea id="vault-result" class="textarea" readonly rows="7" value={result}></textarea></label><button class="button secondary" on:click={copyResult}>copy result</button>{/if}
</div></section>
<style>.actions {display:flex;gap:.65rem;flex-wrap:wrap;margin-block:1rem;}</style>
