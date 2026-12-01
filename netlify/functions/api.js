import { calendarState } from '../../server/calendar-state.js';
import webpush from 'web-push';
import {
  vapidPair, prepareWebPush, validSubscription, getSubscription,
  putSubscription, deleteSubscription, lastTestAt, markTestAt
} from '../../server/store.js';

const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options':'nosniff' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });

function pathOf(url) {
  const path = new URL(url).pathname;
  const match = path.match(/^(?:\/api\/|\/\.netlify\/functions\/api\/)(.*)$/);
  return match ? `/${match[1]}` : path;
}
async function bodyOf(request) {
  if (Number(request.headers.get('content-length') || 0) > 16000) throw Object.assign(new Error('Richiesta troppo grande'),{ status:413 });
  const raw = await request.text();
  if (raw.length > 16000) throw Object.assign(new Error('Richiesta troppo grande'),{ status:413 });
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(request) {
  const path = pathOf(request.url);
  if (request.method === 'GET' && path === '/health') return json({ ok: true, service: 'push-v3' });
  if (request.method === 'GET' && path === '/state') return json(calendarState());
  // Ogni modifica arriva dall'app sullo stesso dominio.
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return json({ error:'Origine non consentita' },403);
  }
  try {
    if (request.method === 'GET' && path === '/push/config') {
      const { publicKey } = await vapidPair();
      return json({ pushReady:true, publicKey });
    }
    if (request.method === 'POST' && path === '/push/subscribe') {
      const { subscription, teasing } = await bodyOf(request);
      if (!validSubscription(subscription)) return json({error:'Sottoscrizione push non valida'},400);
      await vapidPair();
      const existing = await getSubscription(subscription.endpoint);
      const now = new Date().toISOString();
      await putSubscription({
        subscription,
        createdAt: existing?.createdAt || now,
        teasing: typeof teasing === 'boolean' ? teasing : existing?.teasing ?? true,
        teasingSince: typeof teasing === 'boolean' && teasing ? now : existing?.teasingSince || now
      });
      return json({ok:true});
    }
    if (request.method === 'GET' && path === '/push/status') {
      const endpoint = new URL(request.url).searchParams.get('endpoint') || '';
      if (!endpoint || endpoint.length > 2000) return json({registered:false});
      const record = await getSubscription(endpoint);
      return json({ registered: Boolean(record), teasing: record?.teasing ?? true });
    }
    if (request.method === 'POST' && path === '/push/preferences') {
      const { endpoint, teasing } = await bodyOf(request);
      if (typeof endpoint !== 'string' || endpoint.length > 2000 || typeof teasing !== 'boolean') return json({error:'Dati non validi'},400);
      const record = await getSubscription(endpoint);
      if (!record) return json({error:'Dispositivo non registrato'},404);
      record.teasing = teasing;
      if (teasing) record.teasingSince = new Date().toISOString();
      await putSubscription(record);
      return json({ok:true});
    }
    if (request.method === 'POST' && path === '/push/unsubscribe') {
      const { endpoint } = await bodyOf(request);
      if (typeof endpoint !== 'string' || endpoint.length > 2000) return json({error:'Dati non validi'},400);
      await deleteSubscription(endpoint);
      return json({ok:true});
    }
    if (request.method === 'POST' && path === '/push/test') {
      const { endpoint } = await bodyOf(request);
      if (typeof endpoint !== 'string' || endpoint.length > 2000) return json({error:'Dati non validi'},400);
      const record = await getSubscription(endpoint);
      if (!record) return json({error:'Attiva prima le notifiche'},404);
      const last = Number(await lastTestAt(endpoint) || 0);
      if (Date.now() - last < 60_000) return json({error:'Puoi riprovare il test tra un minuto.'},429);
      await prepareWebPush();
      try {
        await webpush.sendNotification(record.subscription, JSON.stringify({
          title:'Funziona, strunz! ♡',
          body:'Questo è un messaggio di prova. Ora iniziano le sorprese.',
          url:'/?tab=calendar',tag:'prova-notifiche',icon:'/icons/notifica-3.png'
        }), { TTL: 120, urgency:'high' });
        await markTestAt(endpoint);
        return json({ok:true, message:'Notifica di prova inviata.'});
      } catch (error) {
        if ([404,410].includes(error.statusCode)) await deleteSubscription(endpoint);
        console.error('Invio push di prova fallito', error);
        return json({ error:'Il servizio push non ha accettato la notifica di prova.' },502);
      }
    }
    return json({error:'Percorso non trovato'},404);
  } catch (error) {
    console.error('Errore API notifiche:', error);
    if (error instanceof SyntaxError) return json({error:'JSON non valido'},400);
    return json({error:'Servizio notifiche temporaneamente non disponibile. Controlla Functions e Blobs su Netlify.'},error.status || 500);
  }
}
