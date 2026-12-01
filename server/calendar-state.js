import { clues, finalUrl } from './content.js';
import { romeClock, scheduleForDate } from '../public/calendar-utils.js';
export function available(day, now=new Date()) {
  if(!Number.isInteger(day)||day<1||day>24)return false;
  const clock=romeClock(now), dateKey=`2026-12-${String(day).padStart(2,'0')}`;
  return clock.dateKey>dateKey||(clock.dateKey===dateKey&&clock.minuteOfDay>=scheduleForDate(dateKey).clueMinute);
}
export function calendarState(now=new Date(), solved=new Set()) {
  const clock=romeClock(now);
  const days=clues.map((clue,i)=>{const day=i+1,unlocked=available(day,now),gamePassed=day===1||solved.has(day);
    return {day,unlocked,gamePassed,...(unlocked&&gamePassed?{clue}:{})};});
  const todayDay=clock.year===2026&&clock.month===12&&clock.day>=1&&clock.day<=24?clock.day:null;
  const revealAvailable=clock.dateKey>'2026-12-25'||(clock.dateKey==='2026-12-25'&&clock.minuteOfDay>=540);
  return {dateKey:clock.dateKey,todayDay,days,unlockedCount:days.filter(d=>d.unlocked).length,revealAvailable,...(revealAvailable?{finalUrl:finalUrl()}: {})};
}
