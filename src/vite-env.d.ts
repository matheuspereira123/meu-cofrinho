/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_PIN?: string;
  readonly DATABASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
