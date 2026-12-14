/// <reference lib="webworker" />

import { ATKINSON, FLOYD_STEINBERG, orderedDither, ditherWith } from '@thi.ng/pixel-dither';
import { GRAY8, intBufferFromCanvas } from '@thi.ng/pixel';

type Algorithm = 'atkinson' | 'floyd-steinberg' | 'bayer-4';
type Request = { file: File; algorithm: Algorithm };
type Result = { ok: true; blob: Blob; width: number; height: number } | { ok: false; error: string };

self.addEventListener('message', async (event: MessageEvent<Request>) => {
  const { file, algorithm } = event.data;
  let bitmap: ImageBitmap | undefined;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function') {
      throw new Error('This browser does not support local image processing.');
    }

    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / bitmap.width, 1200 / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const sourceCanvas = new OffscreenCanvas(width, height);
    const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!sourceContext) throw new Error('Canvas is unavailable.');
    sourceContext.drawImage(bitmap, 0, 0, width, height);

    const pixels = intBufferFromCanvas(sourceCanvas, GRAY8);
    if (algorithm === 'bayer-4') orderedDither(pixels, 4, 2);
    else ditherWith(algorithm === 'atkinson' ? ATKINSON : FLOYD_STEINBERG, pixels);

    const outputCanvas = new OffscreenCanvas(width, height);
    // blitCanvas checks HTMLCanvasElement, which is undefined inside a worker.
    const outputContext = outputCanvas.getContext('2d');
    if (!outputContext) throw new Error('Canvas is unavailable.');
    outputContext.putImageData(pixels.toImageData(), 0, 0);
    const blob = await outputCanvas.convertToBlob({ type: 'image/png' });
    self.postMessage({ ok: true, blob, width, height } satisfies Result);
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : 'Image processing failed.'
    } satisfies Result);
  } finally {
    bitmap?.close();
  }
});
