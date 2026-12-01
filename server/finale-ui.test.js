import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app-simple.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../netlify/functions/api.js', import.meta.url), 'utf8');
const scheduler = readFileSync(new URL('../netlify/functions/push-scheduler.js', import.meta.url), 'utf8');

test('la home contiene esclusivamente la griglia del calendario', () => {
  const home = html.split('<section id="page-calendar"')[1].split('<section id="page-vault"')[0];
  assert.match(home, /id="days-grid"/);
  assert.doesNotMatch(home, /<h[1-6]|<p|<button|progress|welcome|notification|promo|legend|christmas-tile/);
  assert.doesNotMatch(html, /<header class="topbar/);
});
test('le supposizioni e gli indizi restano in sezioni separate', () => {
  assert.match(html, /id="page-vault"/);
  assert.match(html, /id="page-guesses"/);
});
test('non esistono più preferenze disattivabili per i messaggi extra', () => {
  for (const content of [html,app,api]) assert.doesNotMatch(content, /teasing-toggle|toggleTeasing|push\/preferences|KEY_TEASING|KEY_ALERTS(?!_SHOWN)|alertsEnabled|teasingSince|teasing: true/);
  assert.doesNotMatch(scheduler, /!record\.teasing/);
});
test('il pulsante notifiche resta accessibile', () => {
  assert.match(html, /id="open-notifications"/);
  assert.match(app, /showTab\('settings'\)/);
});

test('il 25 dicembre compare soltanto il link scopri quando autorizzato dal server', () => {
  assert.match(app, /if\s*\(serverState\?\.revealAvailable\s*&&\s*serverState\.finalUrl\)\s*\{\s*const finale\s*=\s*document\.createElement\('a'\);\s*finale\.className\s*=\s*'day-card is-openable is-christmas final-link';\s*finale\.textContent\s*=\s*'scopri';\s*finale\.href\s*=\s*serverState\.finalUrl;\s*fragment\.append\(finale\);\s*\}/);
  assert.doesNotMatch(app, /showTab\('reveal'\)|getElementById\('christmas-tile'\)|\$\('#christmas-tile'\)/);
  assert.doesNotMatch(html, /id="page-reveal"/);
});
