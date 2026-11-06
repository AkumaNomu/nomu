/// <reference types="astro/client" />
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
