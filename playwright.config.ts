import {defineConfig} from '@playwright/test';
// Oyunlar ekran kartı olmadan çizilir; aynı anda iki oyun test edilirse süreler dolar. CI'da sırayla çalışır.
// CI'da düşen test bir kez daha denenir: GitHub'daki tarayıcı ara sıra kendisi çöküyor. İkincide geçen test raporda "flaky" görünür; aynı ad tekrar ederse testi düzeltin.
// Oyun testleri kendi onaylı ünitelerini kurar; öğretmenin toplu onayı (bank/approved.json) kapalı başlar. home.spec.ts açar.
process.env.WORD_BANK_SEED_APPROVED??='0';
export default defineConfig({testDir:'./tests/browser',workers:process.env.CI?1:undefined,retries:process.env.CI?1:0,use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']}},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},timeout:30000,expect:{timeout:process.env.CI?15000:5000}});
