import webpush from 'web-push';
import { romeClock, scheduleForDate } from '../../public/calendar-utils.js';
import { teasingMessages } from '../../public/calendar-data.js';
import { prepareWebPush, listSubscriptions, deleteSubscription, wasSent, markSent } from '../../server/store.js';

// Netlify usa UTC: dicembre in Italia è UTC+1. 09:00-22:55 locali.
export const config = { schedule: '*/5 8-21 * 12 *' };

function eventTimeToday(dateKey, minute) {
  const hh = String(Math.floor(minute / 60)).padStart(2, '0');
  const mm = String(minute % 60).padStart(2, '0');
  return new Date(`${dateKey}T${hh}:${mm}:00+01:00`).getTime();
}

async function deliver(type, dateKey, minute, message, subscriptions) {
  const dueAt = eventTimeToday(dateKey, minute);
  for (const record of subscriptions) {
    const endpoint = record.subscription.endpoint;
    if (new Date(record.createdAt).getTime() > dueAt) continue;
    if (type === 'tease' && (!record.teasing || new Date(record.teasingSince || record.createdAt).getTime() > dueAt)) continue;
    try {
      if (await wasSent(dateKey, type, endpoint)) continue;
      await webpush.sendNotification(record.subscription, JSON.stringify(message), {TTL: 1800, urgency:'normal'});
      await markSent(dateKey, type, endpoint);
    } catch (error) {
      console.error('Push non inviato', type, error.statusCode || error.message);
      if (error.statusCode === 404 || error.statusCode === 410) await deleteSubscription(endpoint);
    }
  }
}

export default async function scheduler() {
  try {
    const clock = romeClock();
    if (clock.year !== 2026 || clock.month !== 12 || clock.day < 1 || clock.day > 25) return;
    if (clock.minuteOfDay < 540 || clock.minuteOfDay >= 1380) return;
    const subscriptions = await listSubscriptions();
    if (subscriptions.length === 0) return;
    await prepareWebPush();
    if (clock.day === 25) {
      await deliver('reveal', clock.dateKey, 540, {
        title:'Buon Natale, amore mio ♡',
        body:'È il momento di scoprire tutto. La sorpresa finale è pronta!',
        url:'/?tab=reveal', tag:'natale-finale', icon:'/icons/notifica-3.png'
      }, subscriptions);
      return;
    }
    const schedule = scheduleForDate(clock.dateKey);
    const day = clock.day;
    if (clock.minuteOfDay >= schedule.clueMinute) {
      await deliver('clue', clock.dateKey, schedule.clueMinute, {
        title:'Un nuovo indizio ti aspetta ✦',
        body:`Il giorno ${day} ha appena sbloccato un piccolo segreto.`,
        url:'/?tab=calendar',tag:`indizio-${day}`,icon:`/icons/notifica-${(day-1)%3+1}.png`
      }, subscriptions);
    }
    if (clock.minuteOfDay >= schedule.teaseMinute) {
      await deliver('tease', clock.dateKey, schedule.teaseMinute, {
        title:'Un messaggino per te ♡',
        body:teasingMessages[schedule.teaserIndex],
        url:'/?tab=calendar',tag:`messaggino-${day}`,icon:`/icons/notifica-${(day+1)%3+1}.png`
      }, subscriptions);
    }
  } catch (error) { console.error('Errore nella funzione programmata:', error); }
}
