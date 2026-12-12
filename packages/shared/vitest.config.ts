import { defineConfig } from 'vitest/config';

// Resolve workspace packages to their TypeScript source, so tests never need a build.
const conditions = ['@isorail/source'];

export default defineConfig({
  resolve: { conditions },
  ssr: { resolve: { conditions, externalConditions: conditions } },
});
