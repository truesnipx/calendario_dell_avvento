import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import webpush from 'web-push';
const KEY_NAME = 'vapid-pair-v1';
const KEY_STORE = 'solo-per-te-vapid-keys-v1';
const SUB_STORE = 'solo-per-te-push-subscriptions-v2';
const SENT_STORE = 'solo-per-te-push-sent-v2';
const TEST_STORE = 'solo-per-te-push-test-v1';
const GAME_STORE = 'solo-per-te-games-v1';
const store = name => getStore({ name, consistency: 'strong' });
export const hash = value => createHash('sha256').update(value).digest('hex');
export async function vapidPair() {
  const keys=store(KEY_STORE);let pair=await keys.get(KEY_NAME,{type:'json'});
  if(pair?.publicKey&&pair?.privateKey)return pair;
  await keys.set(KEY_NAME,JSON.stringify(webpush.generateVAPIDKeys()));
  pair=await keys.get(KEY_NAME,{type:'json'});
  if(!pair?.publicKey||!pair?.privateKey)throw new Error('Impossibile inizializzare le chiavi push.');return pair;
}
export async function prepareWebPush() {
  const keys=await vapidPair();webpush.setVapidDetails(process.env.URL||'https://buonataleamore.netlify.app',keys.publicKey,keys.privateKey);return keys;
}
export function validSubscription(sub) {
  if(!sub||typeof sub.endpoint!=='string'||sub.endpoint.length>2000||typeof sub.keys?.p256dh!=='string'||typeof sub.keys?.auth!=='string'||sub.keys.p256dh.length>300||sub.keys.auth.length>300)return false;
  try {const u=new URL(sub.endpoint);if(u.protocol!=='https:'||u.username||u.password||u.port)return false;const h=u.hostname.toLowerCase();return h.endsWith('.push.apple.com')||h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h.endsWith('.notify.windows.com')||h.endsWith('.wns.windows.com');}catch{return false;}
}
export const getSubscription=endpoint=>store(SUB_STORE).get(`sub-${hash(endpoint)}`,{type:'json'});
export const putSubscription=record=>store(SUB_STORE).set(`sub-${hash(record.subscription.endpoint)}`,JSON.stringify(record));
export const deleteSubscription=endpoint=>store(SUB_STORE).delete(`sub-${hash(endpoint)}`);
export async function listSubscriptions(){const s=store(SUB_STORE),all=[];let cursor;do{const result=await s.list({prefix:'sub-',...(cursor?{cursor}:{})});const list=await Promise.all(result.blobs.map(({key})=>s.get(key,{type:'json'})));all.push(...list.filter(item=>item?.subscription?.endpoint));cursor=result.cursor;}while(cursor);return all;}
export const wasSent=(date,type,endpoint)=>store(SENT_STORE).get(`${date}-${type}-${hash(endpoint)}`,{type:'text'});
export const markSent=(date,type,endpoint)=>store(SENT_STORE).set(`${date}-${type}-${hash(endpoint)}`,new Date().toISOString());
export const lastTestAt=endpoint=>store(TEST_STORE).get(`test-${hash(endpoint)}`,{type:'text'});
export const markTestAt=endpoint=>store(TEST_STORE).set(`test-${hash(endpoint)}`,String(Date.now()));
export const validDevice=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
const progressPrefix=token=>`solved-${hash(token)}-`;
export async function solvedDays(token){const days=new Set();if(!validDevice(token))return days;const s=store(GAME_STORE);let cursor;do{const result=await s.list({prefix:progressPrefix(token),...(cursor?{cursor}:{})});for(const {key} of result.blobs){const day=Number(key.slice(progressPrefix(token).length));if(day>=2&&day<=24)days.add(day);}cursor=result.cursor;}while(cursor);return days;}
export const markSolved=(token,day)=>store(GAME_STORE).set(`${progressPrefix(token)}${day}`,'1');
const challengeKey=(token,day)=>`challenge-${hash(token)}-${day}`;
export const getChallenge=(token,day)=>store(GAME_STORE).get(challengeKey(token,day),{type:'json'});
export const putChallenge=(token,day,challenge)=>store(GAME_STORE).set(challengeKey(token,day),JSON.stringify(challenge));
