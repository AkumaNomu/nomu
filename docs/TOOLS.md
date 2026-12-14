# Tools: conventions, privacy, planned work

All tool metadata belongs in `src/data/tools.ts`. The directory component reads that registry. Each dedicated tool page is generated from that registry by `src/pages/tools/[slug].astro` and uses one Svelte island.

## Implemented

- **Image converter:** PNG, JPEG, WebP to PNG/JPEG/WebP through Canvas; 15 MB input cap; JPEG alpha flattened on white; metadata usually stripped. Large dimensions may fail on low-memory devices. No upload.
- **Image dither:** PNG, JPEG, and WebP input up to 15 MB; Atkinson, Floyd–Steinberg, and Bayer 4×4 run in a local worker; Paper Shaders Bayer 2×2/4×4/8×8 uses WebGL only when selected. Three-color PNG output is capped at 1200px per edge. No upload. Very large image dimensions may still exceed a device's decoder memory before resizing.
- **SHA-256 / file hash:** Text (including empty text) or local file using Web Crypto; 25 MB file cap to bound memory. Editing an input clears the previous digest. Not an encryption tool.
- **Base64:** UTF-8 text encoder/decoder; text input and decoded output are capped at 1 MB, while encoded Base64 output can reach about 1.34 MB; empty text correctly encodes to an empty result. Not encryption.
- **Pixel icon set:** Pixelarticons SVGs are inlined in the compact navigation; no runtime icon package is loaded in the browser.
- **JSON formatter:** parse, pretty-print, minify; input capped at 1 MB; invalid JSON displays an error. No uploads.
- **AES-GCM text vault:** local AES-GCM 256; PBKDF2 SHA-256 310k iterations, random 16-byte salt, fresh 12-byte IV, versioned `nomu1.` envelope. Input capped at 30,000 characters; passphrases minimum 12 characters. Not an audited key manager or secure file vault. Back up your ciphertext and passphrase separately.

## Planned / explicitly NOT implemented

- **Video downloader:** Backend work, platform policies, user rights, rate limiting, file size limits and potentially a durable queue are needed. Vercel serverless alone may not support long media jobs. Do not fake downloads or promote it to `working` prematurely.
- PDF conversions, audio/video conversions, large uploads, persistent processing jobs, history, conversion presets.

## Image libraries

- **Sweetcorn:** `@sweetcorn/astro` generates build-time Bayer-dithered work thumbnails from local project images. Outputs are static image assets; no client runtime is added.
- **Paper Shaders:** `@paper-design/shaders` powers optional GPU Bayer dithering in the local image tool. The package is dynamically imported only after the visitor selects a Paper algorithm and runs the tool.
- **`@thi.ng/pixel-dither`:** Atkinson, Floyd–Steinberg, and ordered Bayer algorithms run in a Web Worker.
- **Pixelarticons:** SVGs are inlined from the package in the site navigation.

The website does not display a dependency or library list.

## Music

`src/data/music.ts` contains the favorite-song list rendered at `/music/`. To add a song, add its title, artist, album, and stable slug to that array. Music metadata is static and public; no audio files are shipped or streamed by this page.

## Adding a new utility

1. Add registry object (slug/category/status/privacy/description) in `src/data/tools.ts`.
2. Add `src/components/tools/SomeTool.svelte` and wire the slug in `src/pages/tools/[slug].astro`.
3. Support keyboard navigation, errors, focus, progress/busy state, and a real downloadable/copied result.
4. Cap input size; handle bad MIME types, malformed content, empty inputs, unsupported browser APIs, and mobile.
5. Keep processing in-browser unless a server is essential. If a server is needed, document cost, auth or public endpoint policy, size limits, and abuse controls.
6. Keep the visual UI small and shared (`.tool-frame`, `.form-field`, `.input`, `.button`, `.status`).
7. Only change registry `status` from `planned` to `working` after an end-to-end test.
