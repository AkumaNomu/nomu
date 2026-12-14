<script lang="ts">
  import { onDestroy } from 'svelte';

  type CpuAlgorithm = 'atkinson' | 'floyd-steinberg' | 'bayer-4';
  type Algorithm = CpuAlgorithm | 'paper-2x2' | 'paper-4x4' | 'paper-8x8';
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

  async function paperDither(imageFile: File, selectedAlgorithm: Algorithm) {
    const shaders = await import('@paper-design/shaders');
    const imageUrl = URL.createObjectURL(imageFile);
    const image = new Image();
    const host = document.createElement('div');
    let mount: InstanceType<typeof shaders.ShaderMount> | undefined;
    try {
      image.src = imageUrl;
      await image.decode();
      const scale = Math.min(1, 1200 / image.naturalWidth, 1200 / image.naturalHeight);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      host.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:${height}px;overflow:hidden`;
      document.body.append(host);
      const type = selectedAlgorithm.slice('paper-'.length) as '2x2' | '4x4' | '8x8';
      mount = new shaders.ShaderMount(host, shaders.imageDitheringFragmentShader, {
        u_fit: shaders.ShaderFitOptions.contain,
        u_scale: 1,
        u_rotation: 0,
        u_originX: 0.5,
        u_originY: 0.5,
        u_offsetX: 0,
        u_offsetY: 0,
        u_worldWidth: width,
        u_worldHeight: height,
        u_image: image,
        u_imageAspectRatio: image.naturalWidth / image.naturalHeight,
        u_colorFront: [0.09, 0.08, 0.15, 1],
        u_colorBack: [0.97, 0.96, 0.91, 1],
        u_colorHighlight: [0.49, 0.17, 0.65, 1],
        u_type: shaders.DitheringTypes[type],
        u_pxSize: 4,
        u_colorSteps: 3,
        u_originalColors: false,
        u_inverted: false
      }, { antialias: false, alpha: false, preserveDrawingBuffer: true }, 0, 0, 1, width * height, ['u_image']);
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const blob = await new Promise<Blob>((resolve, reject) => {
        mount?.canvasElement.toBlob((result) => result ? resolve(result) : reject(new Error('The shader image could not be exported.')), 'image/png');
      });
      return { blob, width, height };
    } finally {
      mount?.dispose();
      host.remove();
      URL.revokeObjectURL(imageUrl);
    }
  }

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

  async function processImage() {
    if (!file || busy) return;
    busy = true;
    error = '';
    clearOutput();

    if (algorithm.startsWith('paper-')) {
      try {
        const result = await paperDither(file, algorithm);
        outputUrl = URL.createObjectURL(result.blob);
        outputName = `${file.name.replace(/\.[^.]+$/, '')}-${algorithm}.png`;
        dimensions = `${result.width} × ${result.height}`;
      } catch {
        error = 'Paper shader rendering is unavailable in this browser. Try a CPU algorithm.';
      } finally {
        busy = false;
      }
      return;
    }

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
      worker.postMessage({ file, algorithm: algorithm as CpuAlgorithm });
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
        <optgroup label="CPU methods">
          <option value="atkinson">Atkinson</option>
          <option value="floyd-steinberg">Floyd–Steinberg</option>
          <option value="bayer-4">Bayer 4×4</option>
        </optgroup>
        <optgroup label="GPU methods">
          <option value="paper-2x2">Paper Bayer 2×2</option>
          <option value="paper-4x4">Paper Bayer 4×4</option>
          <option value="paper-8x8">Paper Bayer 8×8</option>
        </optgroup>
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
    <p class="entry-meta">Images stay on this device. CPU methods output monochrome; GPU methods use a three-color palette. Output is scaled to a maximum 1200px edge.</p>
  </div>
</section>

<style>
  .result { display:grid; justify-items:start; gap:.75rem; margin-top:1rem; }
  .preview { display:block; max-width:100%; max-height:70vh; width:auto; height:auto; image-rendering:pixelated; border:1px dotted var(--color-line); background:var(--color-surface-raised); }
</style>
