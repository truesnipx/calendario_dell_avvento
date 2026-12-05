// Calcolo degli orari di dicembre in Europe/Rome.
// Il contenuto dei regali risiede esclusivamente nella funzione Netlify.
import { teasingMessages } from './calendar-data.js';

export const YEAR = 2026;
export const TIME_ZONE = 'Europe/Rome';
export const DAY_COUNT = 24;
export const pad2 = n => String(n).padStart(2, '0');

export function romeClock(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE, year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  }).formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return { ...parts, dateKey: `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`, minuteOfDay: parts.hour * 60 + parts.minute };
}

// Numero pseudocasuale ripetibile: lo stesso giorno mantiene lo stesso orario.
// Non si rigenera a ogni ricaricamento dell'app.
export function slotFor(dateKey, type) {
  const input = `un-posto-solo-nostro-2026:${dateKey}:${type}`;
  let value = 2166136261;
  for (let i=0; i<input.length; i++) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  value ^= value >>> 16;
  value = Math.imul(value, 2246822507);
  value ^= value >>> 13;
  const legacy = dateKey < "2026-12-02"; // Mantiene gli orari già pubblicati del 1 dicembre.
  return legacy ? 540 + (value >>> 0) % 168 * 5 : 10 + (value >>> 0) % 275 * 5; // 00:10 - 23:00 inclusi
}

export function scheduleForDate(dateKey) {
  const clueMinute = slotFor(dateKey, 'indizio');
  let teaseMinute = slotFor(dateKey, 'messaggino');
  if (Math.abs(teaseMinute - clueMinute) < 70) {
    const start = dateKey < "2026-12-02" ? 540 : 10;
    const span = dateKey < "2026-12-02" ? 840 : 1375;
    teaseMinute = start + ((teaseMinute - start + 180) % span);
  }
  if (dateKey === '2026-12-05') {
  teaseMinute = 19 * 60;
}
  return { clueMinute, teaseMinute, teaserIndex: (slotFor(dateKey, 'frase') / 5) % teasingMessages.length };
}

export const photoFor = (day, teaser = false) => ((day - 1 + (teaser ? 4 : 0)) % 9) + 1;

export function getTodayReminders(date = new Date()) {
  const clock = romeClock(date);
  if (clock.year !== YEAR || clock.month !== 12 || clock.day < 1 || clock.day > 24) return [];
  const timings = scheduleForDate(clock.dateKey);
  return [
    { key:`${clock.dateKey}:clue`, minute:timings.clueMinute, title:'Il tuo indizio è pronto ✦', message:'Un piccolo segreto è appena stato sbloccato.', photo: photoFor(clock.day) },
    { key:`${clock.dateKey}:tease`, minute:timings.teaseMinute, title:'Ti stavo pensando ♡', message:teasingMessages[timings.teaserIndex], photo: photoFor(clock.day, true), teaser:true }
  ].filter(item => clock.minuteOfDay >= item.minute && clock.minuteOfDay <= 23 * 60);
}
