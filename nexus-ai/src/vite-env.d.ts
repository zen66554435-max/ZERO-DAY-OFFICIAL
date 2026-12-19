/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FREE_MODE_ENDPOINT?: string
  readonly VITE_FREE_MODE_API_KEY?: string
  readonly VITE_FREE_MODE_MODEL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
