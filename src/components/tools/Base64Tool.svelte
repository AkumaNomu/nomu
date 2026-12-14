<script lang="ts">
  const MAX_BYTES = 1_000_000;
  let input = '';
  let output = '';
  let hasOutput = false;
  let error = '';
  function clearOutput() { output = ''; hasOutput = false; error = ''; }
  async function copyOutput() {
    if (!hasOutput) return;
    try { await navigator.clipboard.writeText(output); }
    catch { error = 'Clipboard access is unavailable.'; }
  }
  function convert(mode: 'encode' | 'decode') {
    error = ''; output = ''; hasOutput = false;
    try {
      if (mode === 'encode') {
        if (input.length > MAX_BYTES) throw new Error('Input is limited to 1 MB.');
        const bytes = new TextEncoder().encode(input);
        if (bytes.length > MAX_BYTES) throw new Error('Input is limited to 1 MB.');
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        output = btoa(binary);
      } else {
        if (input.length > Math.ceil(MAX_BYTES * 4 / 3) + 4) throw new Error('Decoded output is limited to 1 MB.');
        const compact = input.replace(/\s/g, '');
        if (compact.length > Math.ceil(MAX_BYTES * 4 / 3) + 4) throw new Error('Decoded output is limited to 1 MB.');
        const binary = atob(compact);
        const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
        if (bytes.length > MAX_BYTES) throw new Error('Decoded output is limited to 1 MB.');
        output = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      }
      hasOutput = true;
    } catch (e) { error = e instanceof Error && e.message.includes('limited') ? e.message : 'Invalid Base64 or non-UTF-8 data.'; }
  }
</script>
<section class="tool-frame"><div class="tool-frame-heading">Base64</div><div class="tool-frame-content">
  <label class="form-field" for="b64-input"><span>text or base64 input (text and decoded output max 1 MB)</span><textarea id="b64-input" class="textarea" bind:value={input} on:input={clearOutput} rows="6"></textarea></label>
  <div class="actions"><button class="button" on:click={() => convert('encode')}>encode →</button><button class="button secondary" on:click={() => convert('decode')}>decode →</button></div>
  {#if error}<p class="status error" role="alert">{error}</p>{/if}
  {#if hasOutput}<label class="form-field" for="b64-result"><span>result</span><textarea id="b64-result" readonly class="textarea" value={output} rows="6"></textarea></label><button class="button secondary" on:click={copyOutput}>copy result</button>{/if}
</div></section>
<style>.actions { display:flex; gap:.65rem; flex-wrap:wrap; margin-bottom:1rem; }</style>
