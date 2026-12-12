// Vercel entry point: Vercel detects Hono from `src/index.ts` and serves its default export.
import { createApp } from './app';

const app = createApp();

export default app;
