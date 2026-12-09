/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
  readonly PUBLIC_WEB_URL?: string;
  readonly OPEN_IA?: string;
  readonly OPEN_IA_MODEL?: string;
  readonly OPEN_IA_TRANSCRIBE_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
