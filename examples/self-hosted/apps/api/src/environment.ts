export interface AppEnv {
  Bindings: {
    DATABASE_URL: string;
    PUBLIC_APP_URL: string;
    BETTER_AUTH_SECRET: string;
    AUTH_TRUSTED_ORIGINS?: string;
    FILES: {
      get(key: string): Promise<Response | null>;
      put(key: string, bytes: ArrayBuffer, options?: unknown): Promise<void>;
      delete(key: string): Promise<void>;
    };
  };
  Variables: { userId: string; fileKey: string };
}
