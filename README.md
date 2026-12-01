# Solo per te — versione definitiva (Netlify + notifiche push)

Questa versione è quella **senza password**, per la tua ragazza. La **pagina principale contiene soltanto il calendario**: niente blocchi promozionali, anteprime, biglietti o menu tecnici. Gli indizi già sbloccati sono in **Indizi**, le supposizioni personali in **Teorie**. L'icona della busta nell'intestazione apre le notifiche e le istruzioni iPhone.

## Notifiche

- Tutti i giorni dal 1° al 24 dicembre 2026: un nuovo indizio e un messaggio extra a orari deterministici casuali nella fascia 09:00–22:55 (Europe/Rome).
- I messaggi extra **non hanno più un interruttore separato**: chi attiva le notifiche riceve entrambi i tipi di messaggio. Il calendario funziona anche senza consentire le notifiche.
- Chi riceve il regalo mantiene comunque il controllo di sistema su tutte le notifiche tramite le impostazioni del proprio iPhone. Non si può impedire il rifiuto o la revoca dei permessi di notifica iOS.
- 25 dicembre dalle 09:00: compare la casella finale che presenta gli orecchini Luca Barra e il viaggio a Disneyland Paris dell'8 gennaio 2027, per entrambi i parchi. Le notifiche del 25 dicembre segnalano la sorpresa.
- Le tre foto sono usate nei contenuti delle notifiche dove supportate; iPhone può mostrare soltanto l'icona installata della PWA.

## Come aggiornare il sito già funzionante

1. Estrai questo ZIP. In GitHub apri `truesnipx/calendario_dell_avvento` (repository **Private** per non svelare i regali).
2. In **Code → Add file → Upload files** carica **tutto il contenuto** della cartella estratta, inclusi `netlify.toml`, `package.json`, `public`, `netlify/functions` e `server`, sovrascrivendo i file omonimi.
3. Premi **Commit changes** nel ramo `main` e controlla su Netlify che il nuovo deploy sia **Published**. Questo va fatto tramite GitHub: il caricamento manuale di `public` da solo non installa le Functions né lo scheduler.
4. Apri `https://buonataleamore.netlify.app` (o il dominio assegnato) su iPhone. Da Safari usa **Condividi → Aggiungi alla schermata Home**, quindi apri l'app dall'icona. Tocca la **busta** in alto e **Attiva le notifiche**, accetta il permesso iOS. Puoi utilizzare **Mandami una prova ♡** per verificare la ricezione.
5. Se l'iPhone mostra ancora la vecchia interfaccia, chiudi e riapri la PWA: la nuova versione del service worker aggiorna la cache. Se necessario, ricarica una volta in Safari.

**Non serve configurare** `ACCESS_CODE`, `SESSION_SECRET` o le chiavi VAPID: la precedente implementazione Netlify Push le gestisce automaticamente. Non cancellare i Netlify Blobs che conservano chiavi e iscrizioni: quest'aggiornamento li riutilizza.

## Verifiche

`npm test` verifica il calendario, le date, il blocco dei regali e la struttura delle notifiche. La ricezione reale su iOS e l'effettiva esecuzione delle Netlify Scheduled Functions devono essere verificate nel sito pubblicato. Le notifiche richiedono permesso esplicito, rete e sistema push attivo; iOS può ritardarne o impedirne la consegna.

## Privacy

Le foto pubblicate nel sito sono accessibili a chi conosce i loro URL. I testi delle sorprese future rimangono nel codice server del repository: rendilo privato. Le supposizioni restano in `localStorage` sul dispositivo, non vengono inviate al server e possono andare perse se l'app viene eliminata o i suoi dati vengono cancellati.
