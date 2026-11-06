<script lang="ts">
  let input = '';
  let output = '';
  let error = '';
  function convert(mode: 'encode' | 'decode') {
    error = ''; output = '';
    try {
      if (mode === 'encode') {
        const bytes = new TextEncoder().encode(input);
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        output = btoa(binary);
      } else {
        const binary = atob(input.replace(/\s/g, ''));
        output = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
      }
    } catch { error = 'Invalid Base64 or non-UTF-8 data.'; }
  }
</script>
<section class="tool-frame"><div class="tool-frame-heading">Base64</div><div class="tool-frame-content">
  <label class="form-field" for="b64-input"><span>text or base64 input</span><textarea id="b64-input" class="textarea" bind:value={input} rows="6"></textarea></label>
  <div class="actions"><button class="button" on:click={() => convert('encode')}>encode →</button><button class="button secondary" on:click={() => convert('decode')}>decode →</button></div>
  {#if error}<p class="status error" role="alert">{error}</p>{/if}
  {#if output}<label class="form-field" for="b64-result"><span>result</span><textarea id="b64-result" readonly class="textarea" value={output} rows="6"></textarea></label><button class="button secondary" on:click={() => navigator.clipboard.writeText(output)}>copy result</button>{/if}
</div></section>
<style>.actions { display:flex; gap:.65rem; flex-wrap:wrap; margin-bottom:1rem; }</style>
