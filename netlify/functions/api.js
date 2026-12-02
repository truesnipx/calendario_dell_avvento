import { calendarState, available } from '../../server/calendar-state.js';
import { createChallenge, publicChallenge, verifyAnswer, QUESTION_VERSION } from '../../server/game-rules.js';
import webpush from 'web-push';
import { vapidPair,prepareWebPush,validSubscription,getSubscription,putSubscription,deleteSubscription,lastTestAt,markTestAt,validDevice,solvedDays,markSolved,getChallenge,putChallenge } from '../../server/store.js';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
function pathOf(url){const path=new URL(url).pathname,match=path.match(/^(?:\/api\/|\/\.netlify\/functions\/api\/)(.*)$/);return match?`/${match[1]}`:path;}
async function bodyOf(request){if(Number(request.headers.get('content-length')||0)>16000)throw Object.assign(new Error('Richiesta troppo grande'),{status:413});const raw=await request.text();if(raw.length>16000)throw Object.assign(new Error('Richiesta troppo grande'),{status:413});return raw?JSON.parse(raw):{};}
export default async function handler(request){
  const path=pathOf(request.url),method=request.method,token=request.headers.get('x-game-device');
  if(method==='GET'&&path==='/health')return json({ok:true,service:'push-v3',games:'v1'});
  if(method!=='GET'){const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Origine non consentita'},403);}
  try{
    if(method==='GET'&&path==='/state')return json(calendarState(new Date(),await solvedDays(token)));
    if(method==='POST'&&(path==='/game/challenge'||path==='/game/verify')){
      if(!validDevice(token))return json({error:'Dispositivo non valido'},400);
      const {day,challengeId,answer}=await bodyOf(request);if(!Number.isInteger(day)||day<2||day>24)return json({error:'Giorno non valido'},400);
      if(!available(day))return json({error:'Indizio non ancora disponibile'},403);
      const solved=await solvedDays(token);if(solved.has(day))return json({ok:true,state:calendarState(new Date(),solved)});
      if(path==='/game/challenge'){let c=await getChallenge(token,day);if(!c||(c.type!=='memory'&&c.type!=='visual'&&c.questionVersion!==QUESTION_VERSION)){c=createChallenge(day);await putChallenge(token,day,c);}return json({ok:true,challenge:publicChallenge(c)});}
      const c=await getChallenge(token,day);if(!c||challengeId!==c.id)return json({ok:false,message:'Riapri la sfida per aggiornarla.'},409);
      if(!verifyAnswer(c,answer))return json({ok:false,message:'Non ancora. Riprova!'});
      await markSolved(token,day);solved.add(day);return json({ok:true,state:calendarState(new Date(),solved)});
    }
    if(method==='GET'&&path==='/push/config'){const {publicKey}=await vapidPair();return json({pushReady:true,publicKey});}
    if(method==='POST'&&path==='/push/subscribe'){const {subscription}=await bodyOf(request);if(!validSubscription(subscription))return json({error:'Sottoscrizione push non valida'},400);await vapidPair();const existing=await getSubscription(subscription.endpoint);await putSubscription({subscription,createdAt:existing?.createdAt||new Date().toISOString()});return json({ok:true});}
    if(method==='GET'&&path==='/push/status'){const endpoint=new URL(request.url).searchParams.get('endpoint')||'';if(!endpoint||endpoint.length>2000)return json({registered:false});return json({registered:Boolean(await getSubscription(endpoint))});}
    if(method==='POST'&&path==='/push/unsubscribe'){const {endpoint}=await bodyOf(request);if(typeof endpoint!=='string'||endpoint.length>2000)return json({error:'Dati non validi'},400);await deleteSubscription(endpoint);return json({ok:true});}
    if(method==='POST'&&path==='/push/test'){const {endpoint}=await bodyOf(request);if(typeof endpoint!=='string'||endpoint.length>2000)return json({error:'Dati non validi'},400);const record=await getSubscription(endpoint);if(!record)return json({error:'Attiva prima le notifiche'},404);if(Date.now()-Number(await lastTestAt(endpoint)||0)<60000)return json({error:'Puoi riprovare il test tra un minuto.'},429);await prepareWebPush();try{await webpush.sendNotification(record.subscription,JSON.stringify({title:'Funziona, strunz! ♡',body:'Questo è un messaggio di prova. Ora iniziano le sorprese.',url:'/?tab=calendar',tag:'prova-notifiche',icon:'/icons/notifica-3.png'}),{TTL:120,urgency:'high'});await markTestAt(endpoint);return json({ok:true,message:'Notifica di prova inviata.'});}catch(error){if([404,410].includes(error.statusCode))await deleteSubscription(endpoint);return json({error:'Il servizio push non ha accettato la notifica di prova.'},502);}}
    return json({error:'Percorso non trovato'},404);
  }catch(error){console.error('Errore API:',error);if(error instanceof SyntaxError)return json({error:'JSON non valido'},400);return json({error:'Servizio temporaneamente non disponibile. Riprova.'},error.status||500);}
}
