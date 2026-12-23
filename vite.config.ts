import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({base:'./',build:{target:'es2020',chunkSizeWarningLimit:1100,rollupOptions:{input:{maze:resolve('games/maze/index.html'),school:resolve('games/school-life/index.html'),match:resolve('games/match/index.html')}}}});

