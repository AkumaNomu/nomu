<script lang="ts">
  import { onDestroy } from 'svelte';

  type Algorithm = 'atkinson' | 'floyd-steinberg' | 'bayer-4';
  type WorkerResult =
    | { ok: true; blob: Blob; width: number; height: number }
    | { ok: false; error: string };

  let file: File | null = null;
  let algorithm: Algorithm = 'atkinson';
  let outputUrl = '';
  let outputName = '';
  let dimensions = '';
  let error = '';
  let busy = false;
  let worker: Worker | undefined;

  function clearOutput() {
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = '';
    outputName = '';
    dimensions = '';
  }

  function selectFile(event: Event) {
    file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
    error = '';
    clearOutput();
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      file = null;
      error = 'Choose a PNG, JPEG, or WebP image.';
    } else if (file.size > 15 * 1024 * 1024) {
      file = null;
      error = 'Maximum image size is 15 MB.';
    }
  }

  function processImage() {
    if (!file || busy) return;
    busy = true;
    error = '';
    clearOutput();

    try {
      worker = new Worker(new URL('./dither.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<WorkerResult>) => {
        const result = event.data;
        if (result.ok) {
          outputUrl = URL.createObjectURL(result.blob);
          outputName = `${file?.name.replace(/\.[^.]+$/, '') || 'image'}-${algorithm}.png`;
          dimensions = `${result.width} × ${result.height}`;
        } else {
          error = result.error;
        }
        worker?.terminate();
        worker = undefined;
        busy = false;
      };
      worker.onerror = () => {
        error = 'Image processing failed. Try a smaller file or another browser.';
        worker?.terminate();
        worker = undefined;
        busy = false;
      };
      worker.postMessage({ file, algorithm });
    } catch {
      error = 'A local image worker could not start in this browser.';
      worker?.terminate();
      worker = undefined;
      busy = false;
    }
  }

  onDestroy(() => {
    worker?.terminate();
    if (outputUrl) URL.revokeObjectURL(outputUrl);
  });
</script>

<section class="tool-frame" aria-label="Image dithering">
  <div class="tool-frame-heading">Image dither</div>
  <div class="tool-frame-content">
    <label class="form-field" for="dither-file">
      <span>image (PNG, JPEG, or WebP · max 15 MB)</span>
      <input id="dither-file" class="input" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} on:change={selectFile} />
    </label>
    <label class="form-field" for="dither-algorithm">
      <span>algorithm</span>
      <select id="dither-algorithm" class="select" bind:value={algorithm} disabled={busy}>
        <option value="atkinson">Atkinson</option>
        <option value="floyd-steinberg">Floyd–Steinberg</option>
        <option value="bayer-4">Bayer 4×4</option>
      </select>
    </label>
    <button class="button" type="button" disabled={!file || busy} on:click={processImage}>
      {busy ? 'processing…' : 'dither image →'}
    </button>
    {#if error}<p class="status error" role="alert">{error}</p>{/if}
    {#if outputUrl}
      <div class="result" aria-live="polite">
        <img class="preview" src={outputUrl} alt="Dithered image preview" />
        <p class="status success">{dimensions} · PNG</p>
        <a class="button secondary" href={outputUrl} download={outputName}>download image ↓</a>
      </div>
    {/if}
    <p class="entry-meta">Images stay on this device. Output is monochrome PNG, scaled to a maximum 1200px edge.</p>
  </div>
</section>

<style>
  .result { display:grid; justify-items:start; gap:.75rem; margin-top:1rem; }
  .preview { display:block; max-width:100%; max-height:70vh; width:auto; height:auto; image-rendering:pixelated; border:1px dotted var(--color-line); background:var(--color-surface-raised); }
</style>
