<script lang="ts">
  let text = '';
  let file: File | null = null;
  let result = '';
  let error = '';
  let busy = false;
  function clearResult() { result = ''; error = ''; }
  async function copyResult() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result); }
    catch { error = 'Clipboard access is unavailable.'; }
  }
  async function run() {
    busy = true; error = ''; result = '';
    try {
      if (file && file.size > 25 * 1024 * 1024) throw new Error('File too large for this browser tool (25 MB max).');
      const bytes = file ? await file.arrayBuffer() : new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      result = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    } catch (e) { error = e instanceof Error ? e.message : 'Hashing failed.'; }
    finally { busy = false; }
  }
</script>
<section class="tool-frame" aria-label="SHA-256 hashing">
  <div class="tool-frame-heading">SHA-256</div><div class="tool-frame-content">
    <label class="form-field" for="hash-text"><span>text</span><textarea id="hash-text" class="textarea" bind:value={text} on:input={clearResult} rows="5" placeholder="paste text…" disabled={busy}></textarea></label>
    <label class="form-field" for="hash-file"><span>or choose a file (max 25 MB)</span><input id="hash-file" class="input" type="file" disabled={busy} on:change={event => { file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null; clearResult(); }} /></label>
    <p class="entry-meta">If a file is selected, the file takes precedence over the text field.</p>
    <button class="button" disabled={busy} on:click={run}>{busy ? 'hashing…' : 'calculate SHA-256 →'}</button>
    {#if error}<p class="status error" role="alert">{error}</p>{/if}
    {#if result}<p class="field-label">digest (hex)</p><pre class="tool-output">{result}</pre><button class="button secondary" on:click={copyResult}>copy hash</button>{/if}
  </div>
</section>
