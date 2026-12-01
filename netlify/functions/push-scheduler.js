import webpush from 'web-push';
import { romeClock,scheduleForDate,photoFor } from '../../public/calendar-utils.js';
import { teasingMessages } from '../../public/calendar-data.js';
import { prepareWebPush,listSubscriptions,deleteSubscription,wasSent,markSent } from '../../server/store.js';
// UTC: tutte le ore, incluso il passaggio al giorno successivo in Italia.
export const config={schedule:'*/5 * * 12 *'};
function eventTimeToday(dateKey,minute){return new Date(`${dateKey}T${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}:00+01:00`).getTime();}
async function deliver(type,dateKey,minute,message,subscriptions){const dueAt=eventTimeToday(dateKey,minute);for(const record of subscriptions){const endpoint=record.subscription.endpoint;if(new Date(record.createdAt).getTime()>dueAt)continue;try{if(await wasSent(dateKey,type,endpoint))continue;await webpush.sendNotification(record.subscription,JSON.stringify({...message,image:message.icon}),{TTL:1800,urgency:'normal'});await markSent(dateKey,type,endpoint);}catch(error){console.error('Push non inviato',type,error.statusCode||error.message);if([404,410].includes(error.statusCode))await deleteSubscription(endpoint);}}}
export default async function scheduler(){try{const clock=romeClock();if(clock.year!==2026||clock.month!==12||clock.day<1||clock.day>25||clock.minuteOfDay<10||clock.minuteOfDay>1380)return;const subscriptions=await listSubscriptions();if(!subscriptions.length)return;await prepareWebPush();const day=clock.day;
if(day===25){if(clock.minuteOfDay>=540)await deliver('reveal',clock.dateKey,540,{title:'Buon Natale, amore mio ♡',body:'Scopri',url:'/?tab=calendar',tag:'natale-finale',icon:'/icons/notifica-3.png'},subscriptions);return;}
const schedule=scheduleForDate(clock.dateKey);
if(clock.minuteOfDay>=schedule.clueMinute)await deliver('clue',clock.dateKey,schedule.clueMinute,{title:'Un nuovo indizio ti aspetta ✦',body:day===1?'Un piccolo segreto è pronto.':`La sfida del giorno ${day} ti aspetta.`,url:'/?tab=calendar',tag:`indizio-${day}`,icon:`/icons/notifica-${photoFor(day)}.png`},subscriptions);
if(clock.minuteOfDay>=schedule.teaseMinute)await deliver('tease',clock.dateKey,schedule.teaseMinute,{title:'Un messaggino per te ♡',body:teasingMessages[schedule.teaserIndex],url:'/?tab=calendar',tag:`messaggino-${day}`,icon:`/icons/notifica-${photoFor(day,true)}.png`},subscriptions);
}catch(error){console.error('Errore funzione programmata:',error);}}
