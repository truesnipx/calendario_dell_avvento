import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app-simple.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../netlify/functions/api.js', import.meta.url), 'utf8');
const scheduler = readFileSync(new URL('../netlify/functions/push-scheduler.js', import.meta.url), 'utf8');

test('la pagina iniziale mostra solo il calendario', () => {
  const home = html.split('<section id="page-calendar"')[1].split('<section id="page-vault"')[0];
  assert.match(home, /id="days-grid"/);
  assert.doesNotMatch(home, /id="notification-promo"|class="hero |class="daily-section"|footer-quote/);
  assert.match(home, /id="christmas-tile"/);
});
test('le supposizioni e gli indizi restano in sezioni separate', () => {
  assert.match(html, /id="page-vault"/);
  assert.match(html, /id="page-guesses"/);
});
test('non esistono più preferenze disattivabili per i messaggi extra', () => {
  for (const content of [html,app,api]) assert.doesNotMatch(content, /teasing-toggle|toggleTeasing|push\/preferences|KEY_TEASING/);
  assert.doesNotMatch(scheduler, /!record\.teasing/);
});
test('il pulsante notifiche resta accessibile', () => {
  assert.match(html, /id="open-notifications"/);
  assert.match(app, /showTab\('settings'\)/);
});
