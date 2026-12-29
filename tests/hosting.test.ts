import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import {FOREVER, rules} from '../scripts/host.mjs';

// Sunucudaki güncelleyici (hosting/update.php) bu metinleri okur; host.mjs ya da site.json değişince: node scripts/host.mjs --texts
it('the server rules in hosting/ are up to date', () => {
  const site = JSON.parse(readFileSync('site.json', 'utf8'));
  expect(readFileSync('hosting/htaccess.txt', 'utf8')).toBe(rules(site));
  expect(readFileSync('hosting/htaccess-forever.txt', 'utf8')).toBe(FOREVER);
});
