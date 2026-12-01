import { clues, reveal } from './content.js';
import { romeClock, scheduleForDate } from '../public/calendar-utils.js';

// Gli indizi futuri non compaiono nella risposta API.
export function calendarState(now = new Date()) {
  const clock = romeClock(now);
  const days = clues.map((clue, index) => {
    const day = index + 1;
    const dateKey = `2026-12-${String(day).padStart(2,'0')}`;
    const unlocked = clock.dateKey > dateKey ||
      (clock.dateKey === dateKey && clock.minuteOfDay >= scheduleForDate(dateKey).clueMinute);
    return { day, unlocked, ...(unlocked ? { clue } : {}) };
  });
  const todayDay = clock.year === 2026 && clock.month === 12 && clock.day >= 1 && clock.day <= 24 ? clock.day : null;
  const revealAvailable = clock.dateKey > '2026-12-25' ||
    (clock.dateKey === '2026-12-25' && clock.minuteOfDay >= 540);
  return {
    dateKey: clock.dateKey, todayDay, days,
    unlockedCount: days.filter(d => d.unlocked).length,
    revealAvailable,
    ...(revealAvailable ? { reveal } : {})
  };
}
