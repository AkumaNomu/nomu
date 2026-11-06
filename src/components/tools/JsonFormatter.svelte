<script lang="ts">
  let source = '{"message":"hello, old web","ok":true}';
  let output = '';
  let error = '';
  function transform(mode: 'pretty' | 'minify') {
    try { const parsed: unknown = JSON.parse(source); output = JSON.stringify(parsed, null, mode === 'pretty' ? 2 : 0); error = ''; }
    catch (e) { output = ''; error = e instanceof Error ? e.message : 'Invalid JSON'; }
  }
  async function copy() { if (output) await navigator.clipboard.writeText(output); }
</script>
<section class="tool-frame" aria-label="JSON formatter">
  <div class="tool-frame-heading">JSON formatter</div>
  <div class="tool-frame-content">
    <label class="form-field" for="json-source"><span>input JSON</span><textarea id="json-source" class="textarea" rows="9" bind:value={source} spellcheck="false"></textarea></label>
    <div class="actions"><button type="button" class="button" on:click={() => transform('pretty')}>prettify →</button><button type="button" class="button secondary" on:click={() => transform('minify')}>minify</button></div>
    {#if error}<p class="status error" role="alert">{error}</p>{/if}
    {#if output}<label class="form-field" for="json-output"><span>result</span><textarea id="json-output" class="textarea" rows="9" readonly value={output}></textarea></label><button type="button" class="button secondary" on:click={copy}>copy result</button>{/if}
  </div>
</section>
<style>.actions { display:flex; flex-wrap:wrap; gap:.65rem; margin-bottom:1rem; }</style>
