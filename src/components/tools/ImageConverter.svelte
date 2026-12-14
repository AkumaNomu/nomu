<script lang="ts">
  import { onDestroy } from 'svelte';
  let file: File | null = null;
  let format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/webp';
  let quality = 0.85;
  let outputUrl = '';
  let outputName = '';
  let outputSize = 0;
  let error = '';
  let busy = false;
  onDestroy(() => { if (outputUrl) URL.revokeObjectURL(outputUrl); });
  function clearOutput() {
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = '';
    outputName = '';
    outputSize = 0;
  }
  function selectFile(event: Event) {
    file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
    error = '';
    clearOutput();
  }
  async function convert() {
    if (!file) return;
    busy = true; error = '';
    clearOutput();
    try {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Only PNG, JPEG, and WebP inputs are supported.');
      if (file.size > 15 * 1024 * 1024) throw new Error('Maximum input file size is 15 MB.');
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas is unavailable.');
        if (format === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.drawImage(image, 0, 0);
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format, quality));
        if (!blob || blob.type !== format) throw new Error('This browser cannot export that image format.');
        if (outputUrl) URL.revokeObjectURL(outputUrl);
        outputUrl = URL.createObjectURL(blob); outputSize = blob.size;
        outputName = `${file.name.replace(/\.[^.]+$/, '')}.${format === 'image/jpeg' ? 'jpg' : format.split('/')[1]}`;
      } finally { image.close(); }
    } catch (e) { error = e instanceof Error ? e.message : 'Conversion failed.'; }
    finally { busy = false; }
  }
</script>
<section class="tool-frame"><div class="tool-frame-heading">Image converter</div><div class="tool-frame-content">
  <label class="form-field" for="image-input"><span>choose image (PNG, JPEG, WebP / max 15 MB)</span>
    <input id="image-input" class="input" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} on:change={selectFile} />
  </label>
  <label class="form-field" for="image-format"><span>convert to</span><select id="image-format" class="select" bind:value={format} disabled={busy}><option value="image/webp">WebP</option><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select></label>
  {#if format !== 'image/png'}<label class="form-field" for="image-quality"><span>quality: {Math.round(quality * 100)}%</span><input id="image-quality" type="range" min="0.3" max="1" step="0.05" bind:value={quality} disabled={busy} /></label>{/if}
  <button class="button" disabled={!file || busy} on:click={convert}>{busy ? 'converting…' : 'convert image →'}</button>
  {#if error}<p class="status error" role="alert">{error}</p>{/if}
  {#if outputUrl}<div class="result"><p class="status success">Ready: {outputName} ({Math.ceil(outputSize / 1024)} KB)</p><a class="button secondary" href={outputUrl} download={outputName}>download converted image ↓</a></div>{/if}
  <p class="entry-meta">Transparent pixels become white when converting to JPEG. Image metadata may be removed.</p>
</div></section>
<style>.result { margin-block:1rem; }</style>
