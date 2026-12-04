/// <reference types="vite/client" />

declare const __WEBAPPX_WALKTHROUGH__: boolean

interface ImportMetaEnv {
  readonly VITE_FIREBASE_USE_EMULATORS?: string
  readonly VITE_FIREBASE_EMULATOR_HOST?: string
  readonly VITE_FIREBASE_AUTH_EMULATOR_PORT?: string
  readonly VITE_FIREBASE_FIRESTORE_EMULATOR_PORT?: string
  readonly VITE_FIREBASE_STORAGE_EMULATOR_PORT?: string
  readonly VITE_SYSTEMX_LOCAL_SESSION?: string
  readonly VITE_WEBAPPXAI_LOCAL_RESEARCH?: string
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_STORAGE_BUCKET: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string
  readonly VITE_FIREBASE_APP_ID: string
  readonly VITE_FIREBASE_MEASUREMENT_ID: string
  readonly VITE_FUNCTIONS_BASE_URL?: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_ENVIRONMENT?: 'development' | 'staging' | 'production'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
