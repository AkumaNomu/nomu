<script lang="ts">
  const MAX_INPUT_BYTES = 1_000_000;
  let source = '{"message":"hello, old web","ok":true}';
  let output = '';
  let error = '';
  async function copy() {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); }
    catch { error = 'Clipboard access is unavailable.'; }
  }
  function transform(mode: 'pretty' | 'minify') {
    output = ''; error = '';
    try {
      if (source.length > MAX_INPUT_BYTES || new TextEncoder().encode(source).byteLength > MAX_INPUT_BYTES) throw new Error('Input is limited to 1 MB.');
      const parsed: unknown = JSON.parse(source);
      output = JSON.stringify(parsed, null, mode === 'pretty' ? 2 : 0);
    }
    catch (e) { output = ''; error = e instanceof Error ? e.message : 'Invalid JSON'; }
  }
</script>
<section class="tool-frame" aria-label="JSON formatter">
  <div class="tool-frame-heading">JSON formatter</div>
  <div class="tool-frame-content">
    <label class="form-field" for="json-source"><span>input JSON (max 1 MB)</span><textarea id="json-source" class="textarea" rows="9" bind:value={source} on:input={() => { output = ''; error = ''; }} spellcheck="false"></textarea></label>
    <div class="actions"><button type="button" class="button" on:click={() => transform('pretty')}>prettify →</button><button type="button" class="button secondary" on:click={() => transform('minify')}>minify</button></div>
    {#if error}<p class="status error" role="alert">{error}</p>{/if}
    {#if output}<label class="form-field" for="json-output"><span>result</span><textarea id="json-output" class="textarea" rows="9" readonly value={output}></textarea></label><button type="button" class="button secondary" on:click={copy}>copy result</button>{/if}
  </div>
</section>
<style>.actions { display:flex; flex-wrap:wrap; gap:.65rem; margin-bottom:1rem; }</style>
