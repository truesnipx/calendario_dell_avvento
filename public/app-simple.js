import { getTodayReminders } from './calendar-utils.js';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const KEY_GUESSES = 'solo-per-te-guesses-v1';
const KEY_SEEN = 'solo-per-te-seen-v1';
const KEY_CLUES = 'solo-per-te-clues-v1';
const KEY_ALERTS = 'solo-per-te-open-alerts-v1';
const KEY_TEASING = 'solo-per-te-open-teasing-v1';
const KEY_ALERTS_SHOWN = 'solo-per-te-alerts-shown-v1';
const fmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
let serverState = null;
let activeTab = new URLSearchParams(location.search).get('tab') || 'calendar';
let editingGuessId = null;
let activeDialogDay = null;
let previousFocus = null;
let cachedClues = readLocal(KEY_CLUES, []);
let guesses = readLocal(KEY_GUESSES, []);
let seen = readLocal(KEY_SEEN, []);
let alertsEnabled = localStorage.getItem(KEY_ALERTS) === 'yes';
let teasingEnabled = localStorage.getItem(KEY_TEASING) !== 'no';
let shownAlerts = readLocal(KEY_ALERTS_SHOWN, []);
let reminderTimer = null;
let motionApi = null;
let toastTimer;
let refreshing = false;
let pushActive = false;
let pushBusy = false;
let pushSubscription = null;

function readLocal(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : fallback; }
  catch { return fallback; }
}
function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { toast('Impossibile salvare: verifica lo spazio sul dispositivo.'); }
}
function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 4000);
}
function showApp() { $('#app-view').classList.remove('d-none'); }
function clockDay() {
  try { return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', day: 'numeric' }).format(new Date())); }
  catch { return new Date().getDate(); }
}
function cacheNewClues(data) {
  const map = new Map(cachedClues.map(x => [x.day, x]));
  for (const day of data.days || []) {
    if (day.unlocked && typeof day.clue === 'string') map.set(day.day, { day: day.day, unlocked: true, clue: day.clue });
  }
  cachedClues = [...map.values()].sort((a, b) => a.day - b.day);
  saveLocal(KEY_CLUES, cachedClues);
}
function days() { return serverState?.days || cachedClues; }
function getDay(day) { return days().find(d => d.day === day); }
function currentUnlocked() { return days().filter(d => d.unlocked).length; }

async function refreshState(initial = false) {
  if (refreshing) return;
  refreshing = true;
  try {
    const response = await fetch('/api/state', {cache:'no-store'});
    if (!response.ok) throw new Error(`Stato calendario: HTTP ${response.status}`);
    serverState = await response.json();
    cacheNewClues(serverState);
    showApp();
    renderAll();
    if (initial) {
      showTab(['calendar','vault','guesses','settings','reveal'].includes(activeTab) ? activeTab : 'calendar', false);
      animateInitial();
    }
    checkTimedMessages();
  } catch (error) {
    console.error('Errore nella lettura del calendario', error);
    showApp();
    renderAll();
    if (initial) showTab(['calendar','vault','guesses','settings'].includes(activeTab) ? activeTab : 'calendar', false);
    toast('Servizio calendario non raggiungibile. Verifica che Netlify abbia pubblicato anche le Functions.');
  } finally { refreshing = false; }
}

function renderAll() {
  renderCalendar();
  renderDaily();
  renderVault();
  renderGuesses();
  renderReveal();
}
function renderCalendar() {
  const count = currentUnlocked();
  const percent = Math.round(count / 24 * 100);
  $('#progress-text').textContent = `${count} di 24 indizi sbloccati`;
  $('#progress-percent').textContent = `${percent}%`;
  $('#progress-fill').style.width = `${percent}%`;
  $('#progress-track').setAttribute('aria-valuenow', String(count));
  const grid = $('#days-grid');
  grid.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (let i = 1; i <= 24; i++) {
    const item = getDay(i);
    const isUnlocked = !!item?.unlocked;
    const isRead = seen.includes(i);
    const button = document.createElement('button');
    button.className = `day-card ${!isUnlocked ? 'is-locked' : isRead ? 'is-read' : 'is-openable'} ${serverState?.todayDay === i ? 'is-today' : ''}`;
    button.type = 'button';
    button.dataset.day = String(i);
    button.setAttribute('aria-label', `Giorno ${i}: ${!isUnlocked ? 'indizio bloccato' : isRead ? 'indizio letto, rileggilo' : 'indizio da leggere'}`);
    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = String(i).padStart(2, '0');
    const bottom = document.createElement('span'); bottom.className = 'day-bottom';
    const status = document.createElement('span'); status.className = 'day-status';
    status.textContent = !isUnlocked ? 'SEGRETO' : isRead ? 'LETTO' : 'APRIMI';
    const symbol = document.createElement('span'); symbol.className = 'day-mark'; symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = !isUnlocked ? '⌑' : isRead ? '♡' : '✦';
    bottom.append(status, symbol); button.append(number, bottom);
    button.addEventListener('click', () => isUnlocked ? openClue(i) : toast('Non ancora. Il momento giusto arriva a sorpresa.'));
    fragment.append(button);
  }
  grid.append(fragment);
}
function renderDaily() {
  const day = serverState?.todayDay;
  const item = day ? getDay(day) : null;
  const revealAvailable = serverState?.revealAvailable;
  const btn = $('#daily-open-btn');
  btn.disabled = true;
  btn.onclick = null;
  if (revealAvailable) {
    $('#daily-overline').textContent = 'IL GRAN FINALE';
    $('#daily-headline').textContent = 'Buon Natale, amore mio.';
    $('#daily-desc').textContent = 'È arrivato il momento di scoprire ogni cosa.';
    btn.disabled = false;
    btn.onclick = () => showTab('reveal');
  } else if (item?.unlocked) {
    $('#daily-overline').textContent = `GIORNO ${String(day).padStart(2,'0')} · SBLOCCATO`;
    $('#daily-headline').textContent = seen.includes(day) ? 'Vuoi rileggere il segreto di oggi?' : 'C’è un segreto che ti aspetta.';
    $('#daily-desc').textContent = 'Una piccola tessera del nostro mistero è pronta.';
    btn.disabled = false;
    btn.onclick = () => openClue(day);
  } else if (day) {
    $('#daily-overline').textContent = `GIORNO ${String(day).padStart(2,'0')} · IN ATTESA`;
    $('#daily-headline').textContent = 'Ti farò una sorpresa oggi.';
    $('#daily-desc').textContent = 'L’ora è un segreto. Potrebbe essere in qualsiasi momento tra le 09:00 e le 23:00.';
  } else if (serverState?.dateKey >= '2026-12-25') {
    $('#daily-overline').textContent = 'IL NOSTRO NATALE';
    $('#daily-headline').textContent = 'La sorpresa è quasi tua.';
    $('#daily-desc').textContent = 'Il 25 dicembre dalle 09:00 troverai la risposta.';
  } else {
    $('#daily-overline').textContent = 'PICCOLI MISTERI';
    $('#daily-headline').textContent = 'Tutti i segreti hanno il loro tempo.';
    $('#daily-desc').textContent = 'Torna a scoprire il calendario quando vuoi.';
  }
  $('#notification-promo').classList.toggle('d-none', alertsEnabled);
}
function renderVault() {
  const list = $('#vault-list'); list.replaceChildren();
  const unlocked = days().filter(d => d.unlocked && d.clue).sort((a,b) => b.day-a.day);
  if (!unlocked.length) { list.append(emptyState('✧', 'Lo scrigno è ancora vuoto', 'I tuoi primi indizi compariranno qui appena sbloccati.')); return; }
  for (const item of unlocked) {
    const box = document.createElement('article');box.className = 'vault-item';
    const date = document.createElement('span');date.className = 'vault-date';date.textContent = `${String(item.day).padStart(2, '0')} DICEMBRE`;
    const p = document.createElement('p');p.textContent = item.clue;
    box.append(date,p);list.append(box);
  }
}
function emptyState(icon, headline, description) {
  const div = document.createElement('div'); div.className = 'empty-state';
  const a = document.createElement('span'); a.className = 'empty-symbol'; a.textContent = icon;
  const b = document.createElement('strong'); b.textContent = headline;
  const p = document.createElement('p'); p.textContent = description;
  div.append(a,b,p);return div;
}
function openClue(day) {
  const item = getDay(day);
  if (!item?.unlocked || !item.clue) return;
  activeDialogDay = day;
  previousFocus = document.activeElement;
  $('#clue-number').textContent = `INDIZIO N. ${String(day).padStart(2,'0')}`;
  $('#clue-title').textContent = 'Un piccolo segreto';
  $('#clue-text').textContent = item.clue;
  $('#clue-overlay').classList.remove('d-none');
  document.body.classList.add('modal-open');
  $('#clue-dialog').focus();
  if (!seen.includes(day)) { seen.push(day); saveLocal(KEY_SEEN, seen); renderCalendar(); renderDaily(); }
  if (motionApi) motionApi.animate('#clue-dialog', {opacity:[0,1],scale:[.85,1],y:[20,0]}, {duration:.48,ease:[.16,1,.3,1]});
}
function closeClue() {
  $('#clue-overlay').classList.add('d-none');
  document.body.classList.remove('modal-open');
  activeDialogDay = null;
  previousFocus?.focus?.();
}
function showTab(tab, scroll = true) {
  if (tab === 'reveal' && !serverState?.revealAvailable) {
    tab = 'calendar';
    toast('La sorpresa finale si sblocca il 25 dicembre alle 09:00.');
  }
  activeTab = tab;
  $$('.page-section').forEach(section => section.classList.toggle('d-none', section.id !== `page-${tab}`));
  $$('.nav-item').forEach(node => node.classList.toggle('active', node.dataset.tab === tab));
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  if (tab === 'reveal') animateReveal();
  if (tab === 'vault') animateNodes('.vault-item');
  if (tab === 'guesses') animateNodes('.guess-item');
  const url = new URL(location.href);
  if (tab === 'calendar') url.searchParams.delete('tab');
  else url.searchParams.set('tab', tab);
  history.replaceState(null, '', url.pathname + url.search);
}
function renderGuesses() {
  const list = $('#guess-list'); list.replaceChildren();
  $('#guess-count').textContent = `${guesses.length} ${guesses.length === 1 ? 'pensiero' : 'pensieri'}`;
  if (!guesses.length) { list.append(emptyState('♡', 'Nessuna teoria… per ora', 'Puoi scriverne quante vuoi. Non verranno inviate a nessuno.')); return; }
  for (const guess of guesses) {
    const box = document.createElement('article'); box.className = 'guess-item';
    const top = document.createElement('div'); top.className = 'guess-item-top';
    const date = document.createElement('span');
    date.textContent = `PENSIERO DEL ${fmt.format(new Date(guess.created))}`;
    const actions = document.createElement('div');actions.className = 'guess-actions';
    const edit = document.createElement('button');edit.type = 'button';edit.textContent = 'Modifica';edit.setAttribute('aria-label','Modifica teoria');
    edit.addEventListener('click', () => { editingGuessId = guess.id; $('#guess-input').value = guess.text; $('#guess-submit').innerHTML = 'Salva modifica <span aria-hidden="true">↗</span>'; updateCounter(); $('#guess-input').focus(); $('#guess-input').scrollIntoView({behavior:'smooth',block:'center'}); });
    const del = document.createElement('button');del.type = 'button';del.textContent = 'Elimina';del.setAttribute('aria-label','Elimina teoria');
    del.addEventListener('click', () => { if (!confirm('Eliminare questa ipotesi?')) return; guesses = guesses.filter(g => g.id !== guess.id); saveLocal(KEY_GUESSES, guesses); renderGuesses(); toast('Ipotesi eliminata.'); });
    actions.append(edit, del); top.append(date, actions);
    const paragraph = document.createElement('p');paragraph.className = 'guess-item-text';paragraph.textContent = guess.text;
    box.append(top,paragraph);list.append(box);
  }
}
function updateCounter() { $('#guess-counter').textContent = `${$('#guess-input').value.length} / 700`; }
function saveGuess(event) {
  event.preventDefault();
  const text = $('#guess-input').value.trim();
  if (!text) return;
  if (editingGuessId) {
    const item = guesses.find(g => g.id === editingGuessId);
    if (item) item.text = text;
    editingGuessId = null;
    toast('Ipotesi aggiornata.');
  } else {
    guesses.unshift({ id: globalThis.crypto?.randomUUID?.() || String(Date.now()), text, created: new Date().toISOString() });
    toast('Ipotesi custodita. Solo tu puoi leggerla.');
  }
  saveLocal(KEY_GUESSES, guesses);
  $('#guess-form').reset();$('#guess-submit').innerHTML = 'Custodisci l’idea <span aria-hidden="true">↗</span>';updateCounter();renderGuesses();
}
function renderReveal() {
  if (!serverState?.revealAvailable || !serverState?.reveal) return;
  const data = serverState.reveal;
  $('#reveal-intro').textContent = data.intro;
  const gifts = $('#reveal-gifts'); gifts.replaceChildren();
  for (const gift of data.gifts) {
    const card = document.createElement('article');card.className = 'reveal-gift';
    const icon = document.createElement('span');icon.className = 'gift-icon';icon.textContent = gift.icon;
    const eyebrow = document.createElement('span');eyebrow.className = 'gift-eyebrow';eyebrow.textContent = gift.eyebrow;
    const h2 = document.createElement('h2');h2.textContent = gift.title;
    const desc = document.createElement('p');desc.textContent = gift.description;
    card.append(icon,eyebrow,h2,desc);gifts.append(card);
  }
  $('#reveal-outro').textContent = data.outro;
  if (!$('[data-tab="reveal"]')) {
    const btn = document.createElement('button');btn.type='button';btn.className='nav-item';btn.dataset.tab='reveal';
    btn.innerHTML = '<span class="nav-symbol" aria-hidden="true">✦</span><span>Regali</span>';
    btn.addEventListener('click', () => showTab('reveal'));
    $('.bottom-nav-inner').append(btn);
  }
}
// Le notifiche di sistema usano Push API + Service Worker + Netlify Functions.
// Quando il browser non consente i push, rimangono gli avvisi nell'app aperta.
function showReminder(item) {
  const panel = $('#in-app-reminder');
  $('#reminder-title').textContent = item.title;
  $('#reminder-message').textContent = item.message;
  $('#reminder-photo').src = `/icons/notifica-${item.photo}.png`;
  panel.classList.remove('d-none');
  panel.classList.add('visible');
  clearTimeout(reminderTimer);
  reminderTimer = setTimeout(closeReminder, 12000);
}
function closeReminder() {
  const panel = $('#in-app-reminder');
  panel.classList.remove('visible');
  panel.classList.add('d-none');
}
function checkTimedMessages() {
  if (!alertsEnabled || pushActive || document.hidden) return;
  const due = getTodayReminders();
  const next = due.find(item => !shownAlerts.includes(item.key) && (!item.teaser || teasingEnabled));
  if (!next) return;
  shownAlerts = [...shownAlerts.filter(key=>key.startsWith('2026-12-')).slice(-60), next.key];
  saveLocal(KEY_ALERTS_SHOWN, shownAlerts);
  showReminder(next);
}
function supportsPush() {
  return isSecureContext && 'Notification' in window &&
    'serviceWorker' in navigator && 'PushManager' in window;
}
function requiresHomeInstall() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) &&
    !(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
}
function keyBytes(base64url) {
  const padding = '='.repeat((4 - base64url.length % 4) % 4);
  const raw = atob((base64url + padding).replace(/-/g,'+').replace(/_/g,'/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function sameKey(subscription, publicKey) {
  const serverKey = keyBytes(publicKey);
  const existing = subscription?.options?.applicationServerKey;
  if (!existing) return false;
  const clientKey = new Uint8Array(existing);
  return clientKey.length === serverKey.length && clientKey.every((v,i)=>v === serverKey[i]);
}
async function pushApi(path, body) {
  const response = await fetch(`/api/push/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : {'Content-Type':'application/json'},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}),
    cache:'no-store'
  });
  let data;
  try { data = await response.json(); } catch { data = {}; }
  if (!response.ok) throw new Error(data.error || `Server notifiche: errore ${response.status}`);
  return data;
}
async function enablePush() {
  if (pushBusy) return;
  if (!supportsPush()) {
    toast('Il tuo browser non supporta le notifiche push. Usa l’app installata su iPhone.');
    return;
  }
  if (requiresHomeInstall()) {
    toast('Su iPhone: apri Safari, Condividi → Aggiungi alla schermata Home, poi apri l’app dall’icona.');
    return;
  }
  if (pushActive) { await disablePush(); return; }
  pushBusy = true;
  const button = $('#enable-push-settings');
  button.disabled = true;
  try {
    // La richiesta del permesso avviene subito dopo il tap, come richiesto su iPhone.
    if (Notification.permission === 'denied') throw new Error('Permesso negato: abilita le notifiche nelle Impostazioni di iPhone.');
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Notifiche non autorizzate.');
    const registration = await navigator.serviceWorker.ready;
    const {publicKey} = await pushApi('config');
    let subscription = await registration.pushManager.getSubscription();
    if (subscription && !sameKey(subscription,publicKey)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(publicKey)});
    }
    await pushApi('subscribe',{subscription:subscription.toJSON(),teasing:teasingEnabled});
    pushSubscription = subscription;
    pushActive = true;
    alertsEnabled = true;
    localStorage.setItem(KEY_ALERTS,'yes');
    toast('Notifiche push attive. Riceverai gli indizi anche a telefono bloccato.');
    renderDaily();
  } catch (error) {
    console.error('Attivazione push fallita',error);
    toast(error.message || 'Impossibile attivare le notifiche.');
  } finally {
    pushBusy=false;
    await updatePushStatus();
  }
}
async function disablePush() {
  pushBusy=true;
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = pushSubscription || await registration.pushManager.getSubscription();
    if (subscription) {
      await pushApi('unsubscribe',{endpoint:subscription.endpoint});
      await subscription.unsubscribe();
    }
    pushActive=false;
    pushSubscription=null;
    alertsEnabled=false;
    localStorage.setItem(KEY_ALERTS,'no');
    closeReminder();
    toast('Notifiche disattivate.');
    renderDaily();
  } catch(error) {
    console.error(error);
    toast('Impossibile disattivare le notifiche: '+error.message);
  } finally {
    pushBusy=false;
    await updatePushStatus();
  }
}
async function updatePushStatus() {
  const status = $('#push-status');
  const button = $('#enable-push-settings');
  const test = $('#test-push-settings');
  $('#teasing-toggle').disabled = false;
  $('#teasing-toggle').checked = teasingEnabled;
  if (!supportsPush()) {
    status.textContent='Questo browser non supporta le notifiche push. Su iPhone serve iOS 16.4+.';
    button.disabled=true;test.disabled=true;
    return;
  }
  if (requiresHomeInstall()) {
    status.textContent='Per ricevere notifiche su iPhone devi prima aggiungere l’app alla schermata Home e riaprirla da lì.';
    button.textContent='Installa prima l’app';button.disabled=true;test.disabled=true;
    return;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    const result = sub ? await pushApi(`status?endpoint=${encodeURIComponent(sub.endpoint)}`) : {registered:false};
    pushSubscription = sub;
    pushActive = Boolean(sub && result.registered && Notification.permission === 'granted');
    if (pushActive) {
      alertsEnabled=true;
      localStorage.setItem(KEY_ALERTS,'yes');
    }
    status.textContent=pushActive
      ? 'Notifiche push attive: riceverai gli avvisi anche con app chiusa e schermo bloccato.'
      : 'Notifiche disattivate. Tocca Attiva e autorizza iOS.';
    button.textContent=pushActive?'Disattiva notifiche':'Attiva notifiche push';
    test.disabled=!pushActive;
    button.disabled=pushBusy;
    renderDaily();
  } catch(error) {
    console.error('Servizio push non raggiungibile',error);
    pushActive=false;
    status.textContent='Il servizio push non risponde. Carica su Netlify il progetto completo da GitHub (non solo la cartella public).';
    button.textContent='Riprova attivazione';
    button.disabled=pushBusy; test.disabled=true;
  }
}
async function testPush() {
  if (!pushActive || !pushSubscription) return;
  const button=$('#test-push-settings');
  button.disabled=true;
  try {
    const data=await pushApi('test',{endpoint:pushSubscription.endpoint});
    toast(data.message || 'Notifica di prova inviata.');
  } catch(error) {toast(error.message || 'Invio del test non riuscito.');}
  finally {button.disabled=false;}
}
async function toggleTeasing(value) {
  teasingEnabled = Boolean(value);
  localStorage.setItem(KEY_TEASING, teasingEnabled ? 'yes' : 'no');
  if (pushActive && pushSubscription) {
    try { await pushApi('preferences',{endpoint:pushSubscription.endpoint,teasing:teasingEnabled}); }
    catch(error) { toast('Preferenza salvata sul telefono, ma non sincronizzata: '+error.message); return; }
  }
  toast(teasingEnabled ? 'Messaggi extra attivati.' : 'Messaggi extra disattivati.');
}
function animateNodes(selector) {
  if (!motionApi || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nodes = $$(selector);
  if (nodes.length) motionApi.animate(nodes,{opacity:[0,1],y:[15,0]},{duration:.52,delay:motionApi.stagger(.055),ease:'easeOut'});
}
function animateInitial() {
  animateNodes('.day-card');
  animateNodes('.hero-copy > *');
  if (motionApi) motionApi.animate('.envelope',{rotate:[-7,1,-7],y:[0,-8,0]},{duration:5,repeat:Infinity,ease:'easeInOut'});
}
function animateReveal() {
  if (!motionApi) return;
  animateNodes('.reveal-gift');
  motionApi.animate('.big-reveal-star',{rotate:[-10,15,-10],scale:[1,1.15,1]},{duration:4,repeat:Infinity});
}
async function registerSW() {
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('/sw.js'); }
    catch (error) { console.warn('Registrazione service worker fallita:', error); }
  }
}
function wireEvents() {
  $$('.nav-item').forEach(button => button.addEventListener('click', () => showTab(button.dataset.tab)));
  $('#close-clue').addEventListener('click',closeClue);
  $('#clue-done').addEventListener('click',closeClue);
  $('#clue-overlay').addEventListener('click',e => { if(e.target === $('#clue-overlay')) closeClue(); });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && activeDialogDay !== null) closeClue();
    if (e.key === 'Tab' && activeDialogDay !== null) {
      const focusables = [$('#close-clue'),$('#clue-done')];
      if (e.shiftKey && document.activeElement === focusables[0]) {e.preventDefault();focusables[1].focus();}
      if (!e.shiftKey && document.activeElement === focusables[1]) {e.preventDefault();focusables[0].focus();}
    }
  });
  $('#guess-form').addEventListener('submit',saveGuess);
  $('#guess-input').addEventListener('input',updateCounter);
  $('#enable-push-promo').addEventListener('click',enablePush);
  $('#enable-push-settings').addEventListener('click',enablePush);
  $('#test-push-settings').addEventListener('click',testPush);
  $('#teasing-toggle').addEventListener('change',e => toggleTeasing(e.target.checked));
  $('#reminder-close').addEventListener('click', closeReminder);
  document.addEventListener('visibilitychange',() => {if (!document.hidden) refreshState();});
  setInterval(() => {if (!document.hidden) refreshState();},60_000);
}
async function start() {
  wireEvents();
  await registerSW();
  import('https://cdn.jsdelivr.net/npm/motion@12/+esm').then(mod => {motionApi = mod;if(!$('#app-view').classList.contains('d-none')) animateInitial();}).catch(error=>console.info('Motion non disponibile, animazioni CSS attive.',error));
  await refreshState(true);
  await updatePushStatus();
}
start();
