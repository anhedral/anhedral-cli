// Exact catalog baselines for generation, registry compatibility ranges and reproducible fixtures.
export interface DependencyGroup {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

export const WEB_DEPENDENCIES: DependencyGroup = {
  dependencies: {
    // renovate: datasource=npm depName=react
    react: '19.2.3',
    // renovate: datasource=npm depName=react-dom
    'react-dom': '19.2.3',
    // renovate: datasource=npm depName=@base-ui/react
    '@base-ui/react': '1.9.0',
    // renovate: datasource=npm depName=class-variance-authority
    'class-variance-authority': '0.7.1',
    // renovate: datasource=npm depName=clsx
    clsx: '2.1.1',
    // renovate: datasource=npm depName=tailwind-merge
    'tailwind-merge': '3.5.0',
  },
  devDependencies: {
    // renovate: datasource=npm depName=tailwindcss
    tailwindcss: '4.3.3',
    // renovate: datasource=npm depName=@tailwindcss/postcss
    '@tailwindcss/postcss': '4.3.3',
    // renovate: datasource=npm depName=eslint
    eslint: '9.39.5',
    // renovate: datasource=npm depName=typescript
    typescript: '5.9.3',
    // renovate: datasource=npm depName=@types/node
    '@types/node': '22.20.5',
    // renovate: datasource=npm depName=@types/react
    '@types/react': '19.2.10',
    // renovate: datasource=npm depName=@types/react-dom
    '@types/react-dom': '19.2.3',
    // renovate: datasource=npm depName=wrangler
    wrangler: '4.151.0',
  },
};

// Anhedral Stack framework/build tooling.
export const ANHEDRAL_STACK_DEPENDENCIES = {
  // renovate: datasource=npm depName=@tanstack/react-start
  '@tanstack/react-start': '1.169.4',
  // renovate: datasource=npm depName=@tanstack/react-router
  '@tanstack/react-router': '1.170.46',
  // renovate: datasource=npm depName=@cloudflare/vite-plugin
  '@cloudflare/vite-plugin': '1.67.0',
  // renovate: datasource=npm depName=@tanstack/router-cli
  '@tanstack/router-cli': '1.167.46',
  // renovate: datasource=npm depName=@vitejs/plugin-react
  '@vitejs/plugin-react': '6.2.1',
  // renovate: datasource=npm depName=vite
  vite: '8.3.8',
  // renovate: datasource=npm depName=wrangler
  wrangler: '4.156.1',
} as const;

export const WORKSPACE_NODE_ENGINE = '^22.13.0 || >=24.0.0';

export const PACKAGE_MANAGER = 'pnpm@10.34.5';

export const SELF_HOSTED_DEPENDENCIES = {
  // renovate: datasource=npm depName=@hono/node-server
  '@hono/node-server': '2.1.11',
  // renovate: datasource=npm depName=nitro
  nitro: '3.0.261103-rc',
} as const;

export const STACK_DEPENDENCIES = {
  // renovate: datasource=npm depName=postgres
  postgres: '4.1.1',
  // renovate: datasource=npm depName=@electric-sql/pglite
  '@electric-sql/pglite': '0.5.17',
  // renovate: datasource=npm depName=@electric-sql/pglite-socket
  '@electric-sql/pglite-socket': '0.2.20',
  // renovate: datasource=npm depName=zod
  zod: '4.6.6',
  // renovate: datasource=npm depName=@typescript-eslint/parser
  '@typescript-eslint/parser': '8.71.2',
  // renovate: datasource=npm depName=@typescript-eslint/eslint-plugin
  '@typescript-eslint/eslint-plugin': '8.71.2',
  // renovate: datasource=npm depName=turbo
  turbo: '2.11.7',
  // renovate: datasource=npm depName=tsx
  tsx: '4.23.15',
  // renovate: datasource=npm depName=drizzle-orm
  'drizzle-orm': '0.45.4',
  // renovate: datasource=npm depName=wrangler
  wrangler: '4.151.0',
  // renovate: datasource=npm depName=typescript
  typescript: '5.9.3',
  // renovate: datasource=npm depName=@types/node
  '@types/node': '22.20.5',
  // renovate: datasource=npm depName=eslint
  eslint: '9.39.5',
  // renovate: datasource=npm depName=drizzle-kit
  'drizzle-kit': '0.31.11',
  // renovate: datasource=npm depName=hono
  hono: '4.13.28',
  // renovate: datasource=npm depName=@hono/zod-openapi
  '@hono/zod-openapi': '1.6.3',
  // renovate: datasource=npm depName=fallow
  fallow: '3.34.0',
  // renovate: datasource=npm depName=undici
  undici: '7.30.1',
  // renovate: datasource=npm depName=stripe
  stripe: '23.0.0',
} as const;

// Backend, storage and payments extend the same Anhedral Stack foundation.
export const CAPABILITY_DEPENDENCIES = {
  // renovate: datasource=npm depName=@anhedral/bucket
  '@anhedral/bucket': '0.1.0',
  tsx: '4.23.15',
  // renovate: datasource=npm depName=better-auth
  'better-auth': '1.7.32',
  // renovate: datasource=npm depName=@better-auth/drizzle-adapter
  '@better-auth/drizzle-adapter': '1.7.32',
  stripe: '23.0.0',
} as const;

// renovate: datasource=npm depName=esbuild
const DRIZZLE_ESBUILD_VERSION = '0.28.2';
// renovate: datasource=npm depName=minimatch
const ESLINT_MINIMATCH_VERSION = '11.0.10';
// renovate: datasource=npm depName=ws
const PATCHED_WS_VERSION = '8.23.0';
export const SECURITY_OVERRIDES = {
  'ws@8.21.0': PATCHED_WS_VERSION,
  'ws@8.22.0': PATCHED_WS_VERSION,
  'undici@7.29.1': STACK_DEPENDENCIES.undici,
  'esbuild@0.18.20': DRIZZLE_ESBUILD_VERSION,
  'minimatch@10.2.6': ESLINT_MINIMATCH_VERSION,
} as const;

// renovate: datasource=npm depName=@types/node
export const ELECTRON_NODE_TYPES = '24.19.2';

// Published client versions. Expo and React Native follow the stable Expo template.
export const CLIENT_DEPENDENCIES = {
  // renovate: datasource=npm depName=esbuild
  esbuild: '0.28.2',
  // renovate: datasource=npm depName=commander
  commander: '15.1.0',
  // renovate: datasource=npm depName=@types/node
  '@types/node': '22.20.5',
  // renovate: datasource=npm depName=expo
  expo: '58.0.26',
  // renovate: datasource=npm depName=react
  react: '19.3.0',
  // renovate: datasource=npm depName=react-native
  'react-native': '0.88.1',
  // renovate: datasource=npm depName=@types/react
  '@types/react': '19.3.0',
  // renovate: datasource=npm depName=electron
  electron: '45.4.1',
  // renovate: datasource=npm depName=electron-vite
  'electron-vite': '6.0.0',
  // renovate: datasource=npm depName=@electron/packager
  '@electron/packager': '20.3.0',
  // Existing Tauri workspaces still resolve their installed CLI and crates.
  // renovate: datasource=npm depName=@tauri-apps/cli
  '@tauri-apps/cli': '2.12.6',
  // renovate: datasource=npm depName=wxt
  wxt: '0.21.5',
  // renovate: datasource=npm depName=react-native-purchases
  'react-native-purchases': '11.0.4',
  // renovate: datasource=npm depName=expo-secure-store
  'expo-secure-store': '58.0.3',
  // renovate: datasource=npm depName=@cloudflare/realtimekit-react
  '@cloudflare/realtimekit-react': '2.0.0',
  // renovate: datasource=npm depName=@cloudflare/realtimekit-react-ui
  '@cloudflare/realtimekit-react-ui': '2.1.0',
  // renovate: datasource=npm depName=@cloudflare/realtimekit-react-native
  '@cloudflare/realtimekit-react-native': '2.0.0',
  // renovate: datasource=npm depName=@cloudflare/react-native-webrtc
  '@cloudflare/react-native-webrtc': '137.0.1',
  // renovate: datasource=npm depName=@expo/config-plugins
  '@expo/config-plugins': '58.0.13',
} as const;

/** Version ranges supported by the generated source. The resolved manifest always uses exact pins. */
export function templateDependencyRange(name: string, baseline: string): string {
  // Our flat config supports the maintained successor to the deprecated ESLint 9 line.
  if (name === 'eslint') return '^' + baseline + ' || 10.x';
  return '^' + baseline;
}

// Published web UI releases missing their RealtimeKit core peer declaration.
// The native and web build verifies the public meeting type of each reviewed pair.
export const RTC_UI_CORE: Record<string, string> = { '2.1.0': '2.0.0' };
