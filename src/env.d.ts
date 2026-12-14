/// <reference types="astro/client" />
/// <reference path="../node_modules/@sweetcorn/astro/image-props.d.ts" />
declare namespace App {
  interface Locals {
    user: import('better-auth').User | null;
    session: import('better-auth').Session | null;
  }
}
interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
declare module '*.svg?raw' {
  const svg: string;
  export default svg;
}
