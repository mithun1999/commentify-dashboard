import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  ignore: [
    'src/components/ui/**',
    'src/routeTree.gen.ts',
    // Test-only page and server for the Playwright layout tests.
    'e2e/layout-harness/**',
    'e2e/vite.config.ts',
  ],
  ignoreDependencies: ["tailwindcss", "tw-animate-css"]
};

export default config;