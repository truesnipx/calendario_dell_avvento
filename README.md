# Calendario dell'Avvento — Netlify + notifiche push, senza password

Versione pensata per il progetto Netlify **buonataleamore** e il repository GitHub **truesnipx/calendario_dell_avvento**.

## Funziona così

- **Nessuna password, nessun accesso.** Il calendario si apre subito.
- 24 indizi (1–24 dicembre **2026**). Lo sblocco di ogni giorno avviene a un orario determinato per quella data, tra **09:00 e 22:55** in Italia.
- Archivio degli indizi; teorie private salvate solo sul dispositivo tramite `localStorage`.
- **Notifiche push vere** per ogni nuovo indizio e **un messaggio scherzoso al giorno** tra le 09:00 e le 22:55, anche con app chiusa o telefono bloccato, nei limiti del servizio push di iOS.
- Pulsante **«Invia una notifica di prova»** nelle impostazioni. Test limitato a uno per minuto per dispositivo.
- Le tre fotografie sono usate nelle notifiche dove supportato e negli avvisi interni. **Su iPhone** la notifica normalmente mostra l'**icona della web app installata**, non una foto diversa per ogni messaggio.
- Finale il 25 dicembre dalle **09:00 italiane**, con i regali. I testi di regali/indizi futuri sono inviati dal server soltanto quando disponibili.
- HTML, CSS, JS, Bootstrap, Motion.

## Installazione sull'hosting già creato — importante

**NON usare il caricamento manuale Drag & Drop di Netlify:** distribuisce la parte statica, non le Netlify Functions e le notifiche programmate. Il tuo progetto è già collegato a GitHub e lo useremo.

1. Estrai lo ZIP sul computer. Apri la cartella `calendario-avvento-netlify-push-facile`.
2. Apri **GitHub → truesnipx/calendario_dell_avvento**. Poiché il codice contiene i regali, imposta prima il repository su **Private**: **Settings → General → Danger Zone → Change repository visibility**.
3. Torna nella scheda **Code → Add file → Upload files**. Trascina **il contenuto** della cartella estratta, non il file ZIP e non la cartella `public` da sola. Devono esserci alla radice `package.json`, `netlify.toml`, `public/`, `server/`, `netlify/functions/`.
4. Conferma con **Commit changes** sul ramo **main**. I file con lo stesso nome possono essere sostituiti; i vecchi file non usati possono restare, ma non devono avere precedenza rispetto a quelli nuovi.
5. Netlify deve avviare un nuovo deploy automaticamente. Apri **Netlify → buonataleamore → Deploys** e verifica **Published**. In caso di errore, apri i **Deploy logs**: la dipendenza `@netlify/blobs` e `web-push` devono essere installate durante la build.
6. Verifica gli indirizzi:
   - `https://buonataleamore.netlify.app/health` → `{"ok":true,"service":"push-v3"}`
   - `https://buonataleamore.netlify.app/api/state` → JSON con giorni e indizi già disponibili.
   - `https://buonataleamore.netlify.app/api/push/config` → `{"pushReady":true,"publicKey":"..."}`. La chiave privata **non** è mostrata.
7. Apri il sito dalla Home: non deve più comparire il codice di accesso. Se vedi ancora la schermata precedente, ricarica una volta e verifica che il deploy Git abbia sostituito quello manuale.

**Non serve più configurare `ACCESS_CODE`, `SESSION_SECRET` o le chiavi VAPID nelle Environment variables.** Questa versione non le utilizza. Le chiavi VAPID vengono generate alla prima richiesta a `/api/push/config` e salvate in **Netlify Blobs**; devono rimanere persistenti per mantenere valide le sottoscrizioni. Non cancellare lo store `solo-per-te-vapid-keys-v1` durante dicembre.

## Attivazione su iPhone

1. Serve **iOS 16.4+**, rete Internet e l'app pubblicata in HTTPS.
2. Apri `https://buonataleamore.netlify.app` in **Safari**.
3. Tocca **Condividi → Aggiungi alla schermata Home**.
4. Apri l'app **dalla nuova icona** (non dalla scheda Safari).
5. Vai su **Altro → Attiva notifiche push** e concedi il permesso di iOS.
6. Tocca **Invia una notifica di prova**. Il server tenterà l'invio; verifica che la notifica venga realmente mostrata dal telefono.
7. Se vuoi, disattiva **Messaggi extra**: gli indizi continueranno ad arrivare.

Le notifiche possono essere ritardate o soppresse da iOS, dalla rete, dalle impostazioni di Focus e dal servizio push: **non è possibile garantirne la consegna esattamente all'orario previsto**. Le notifiche non sono retroattive: se installi la PWA dopo lo sblocco di oggi, riceverai gli invii dei giorni successivi. Il pulsante di prova funziona anche fuori dalle 09:00–23:00.

## Perché funziona senza password o chiavi da copiare

- `public/`: interfaccia, foto, Motion, service worker, archivio locale.
- `server/content.js`: indizi e regali non esposti nel sito pubblico.
- `server/calendar-state.js`: controlla gli sblocchi secondo l'ora di Roma.
- `netlify/functions/api.js`: accesso agli indizi sbloccati, registrazione push, chiavi pubbliche, preferenze e test.
- `netlify/functions/push-scheduler.js`: funzione **Scheduled**, cron `*/5 8-21 * 12 *` (UTC), attiva a dicembre; il codice invia soltanto nel **2026**.
- `server/store.js`: Netlify Blobs conserva le chiavi VAPID, le iscrizioni dei telefoni e il registro delle notifiche già mandate.

La creazione automatica delle chiavi è pensata per **un singolo sito Netlify**. Se cancelli gli store Blobs, cambi sito o resetti le chiavi, potrebbe essere necessario disattivare e riattivare le notifiche su iPhone.

## Sicurezza e privacy

- **Repository privato consigliato/necessario per mantenere la sorpresa**: il file `server/content.js` contiene le risposte prima del 25 dicembre. In `public/` non ci sono testi dei regali futuri, ma i file del repository restano leggibili a chi può accedere a GitHub.
- **Sito senza password:** chiunque conosca l'URL può aprirlo e registrare il proprio dispositivo per i messaggi. Se questo non è desiderabile, serve un accesso dedicato.
- Le foto in `public/icons` sono accessibili tramite URL pubblici: non caricare immagini che non vuoi rendere pubbliche.
- Le ipotesi vengono salvate in `localStorage` **solo sul dispositivo**. La cancellazione dei dati o la reinstallazione possono eliminarle.
- Le iscrizioni push vengono conservate in Netlify Blobs; le notifiche si possono disattivare dalla PWA o dalle impostazioni iPhone.

## Test e costi

`npm test` testa le date, il blocco degli indizi, la segretezza dei contenuti pubblici e la presenza dei componenti push. **Non simula Netlify Blobs o la consegna push reale:** quella deve essere confermata sul sito pubblicato e su un iPhone.

Il progetto usa Netlify Functions, Scheduled Functions e Blobs: verifica disponibilità e limiti del piano Netlify. Nel dicembre 2026 lo scheduler esegue circa **168 controlli al giorno**; non invia notifiche fuori dal periodo indicato.
