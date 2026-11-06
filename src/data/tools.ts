export type ToolDefinition = {
  slug: string; title: string; category: 'files & media' | 'cryptography' | 'developer';
  description: string; status: 'working' | 'planned'; privacy: string;
};
export const tools: ToolDefinition[] = [
  { slug: 'image-converter', title: 'image converter', category: 'files & media', description: 'Convert PNG, JPEG, and WebP locally in your browser.', status: 'working', privacy: 'Files stay on your device.' },
  { slug: 'image-dither', title: 'image dither', category: 'files & media', description: 'Apply Atkinson, Floyd–Steinberg, or Bayer dithering in your browser.', status: 'working', privacy: 'Images stay on your device.' },
  { slug: 'video-downloader', title: 'video downloader', category: 'files & media', description: 'A future backend-powered utility for permitted media downloads.', status: 'planned', privacy: 'Not yet implemented.' },
  { slug: 'sha256', title: 'SHA-256 / file hash', category: 'cryptography', description: 'Hash text or a local file using Web Crypto.', status: 'working', privacy: 'No uploads.' },
  { slug: 'aes-gcm', title: 'AES-GCM text vault', category: 'cryptography', description: 'Encrypt or decrypt text with a passphrase.', status: 'working', privacy: 'All operations happen locally.' },
  { slug: 'json-formatter', title: 'JSON formatter', category: 'developer', description: 'Validate, prettify, or minify JSON.', status: 'working', privacy: 'Runs locally.' },
  { slug: 'base64', title: 'Base64 encoder / decoder', category: 'developer', description: 'Encode and decode UTF-8 text.', status: 'working', privacy: 'Runs locally.' }
];
export const toolCategories = ['files & media', 'cryptography', 'developer'] as const;
