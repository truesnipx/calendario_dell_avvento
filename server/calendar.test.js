import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { calendarState } from './calendar-state.js';
import { romeClock, scheduleForDate } from '../public/calendar-utils.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('la data viene interpretata in Europe/Rome', () => {
  assert.deepEqual(romeClock(new Date('2026-12-01T08:00:00Z')).dateKey, '2026-12-01');
  assert.equal(romeClock(new Date('2026-12-01T08:00:00Z')).minuteOfDay, 540);
});
test('ogni giorno ha una finestra casuale stabile 09:00-22:55', () => {
  for(let day=1;day<=24;day++) {
    const date=`2026-12-${String(day).padStart(2,'0')}`;
    const a=scheduleForDate(date);
    assert.deepEqual(a,scheduleForDate(date));
    for (const n of [a.clueMinute, a.teaseMinute]) {
      assert.ok(n>=540&&n<=1375,`${date} ${n}`);
      assert.equal(n%5,0);
    }
    assert.ok(a.teaserIndex>=0&&a.teaserIndex<14);
  }
});
test('indizi futuri esclusi dal JSON dello stato', () => {
  const first=calendarState(new Date('2026-12-01T07:00:00Z'));
  assert.equal(first.unlockedCount,0);
  assert.equal(first.days.length,24);
  assert.equal(first.days[0].clue,undefined);
  const end=calendarState(new Date('2026-12-25T08:00:00Z'));
  assert.equal(end.unlockedCount,24);
  assert.equal(end.revealAvailable,true);
  assert.match(end.reveal.gifts[1].title,/Disneyland Paris/);
});
test('regalo finale non svelato prima delle 09:00 del 25 dicembre', () => {
  const before=calendarState(new Date('2026-12-25T07:59:00Z'));
  const after=calendarState(new Date('2026-12-25T08:00:00Z'));
  assert.equal(before.revealAvailable,false);
  assert.equal(before.reveal,undefined);
  assert.equal(after.revealAvailable,true);
});
test('i testi dei regali non sono distribuiti nella cartella pubblica', () => {
  const dir=join(ROOT,'public');
  for(const file of readdirSync(dir).filter(name=>/\.(?:html|css|js|json|webmanifest)$/.test(name))) {
    const content=readFileSync(join(dir,file),'utf8');
    assert.doesNotMatch(content,/Disneyland Paris|Luca Barra|orecchini in oro/i,file);
  }
});
test('il service worker gestisce notifiche push reali', () => {
  const sw=readFileSync(join(ROOT,'public/sw.js'),'utf8');
  assert.match(sw,/addEventListener\('push'/);
  assert.match(sw,/showNotification/);
  const scheduler=readFileSync(join(ROOT,'netlify/functions/push-scheduler.js'),'utf8');
  assert.match(scheduler,/schedule: '\*\/5 8-21 \* 12 \*'/);
});
