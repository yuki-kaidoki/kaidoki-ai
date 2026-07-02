/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RAKUTEN_APPLICATION_ID?: string;
  readonly VITE_RAKUTEN_ACCESS_KEY?: string;
  readonly VITE_YAHOO_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
