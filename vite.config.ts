import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({base:'./',build:{target:'es2020',chunkSizeWarningLimit:1100,rollupOptions:{input:{school:resolve('games/school-life/index.html'),demo:resolve('index.html'),diagnostics:resolve('diagnostics/index.html'),ski:resolve('games/ski/index.html')}}}});

