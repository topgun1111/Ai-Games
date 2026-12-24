import {defineConfig} from 'vitest/config';
// Bütün üniteleri gezen testler yavaş makinede 5 saniyeyi aşabiliyor (varsayılan sınır); yayın bu yüzden durmasın.
export default defineConfig({test:{include:['tests/*.test.ts'],testTimeout:30000}});
