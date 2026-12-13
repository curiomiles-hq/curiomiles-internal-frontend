/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_PROXY_TARGET?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_ENABLE_PASSWORD_LOGIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
