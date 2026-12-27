import {defineConfig} from 'vite';import {resolve} from 'node:path';
// Bir oyunu öğretmenin telefonda deneyeceği tek sayfaya çevirir: GAME=echo OUT=/klasor npx vite build --config scripts/one-page.config.ts && python3 scripts/one-page.py /klasor
export default defineConfig({root:resolve('games',process.env.GAME??''),base:'./',publicDir:false,build:{target:'es2020',assetsInlineLimit:1e9,cssCodeSplit:false,outDir:process.env.OUT,emptyOutDir:true,rollupOptions:{output:{inlineDynamicImports:true}}}});
