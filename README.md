# Solo per te — v9 (frontend + backend)

Aggiornamento completo per il sito Netlify esistente. NON è stato effettuato alcun deploy. Il codice sorgente backend è stato ricostruito a partire dai file verificati nel branch `main` di `truesnipx/calendario_dell_avvento`; il frontend deriva dallo ZIP v8 approvato.

## Installazione / aggiornamento

1. Conservare un backup della repository e del deploy precedente. La repository verificata è pubblica: renderla privata prima di caricare questo codice se non si desidera esporre indizi, risposte, numero WhatsApp o fotografie. La cronologia precedente può comunque contenere la vecchia sorpresa.
2. Estrarre questo archivio e utilizzare i file alla radice del progetto Git esistente, mantenendo `.git`. Il sito pubblica `public/`; le funzioni Netlify si trovano in `netlify/functions/` e i moduli privati in `server/`. Non caricare la sola cartella `public/` tramite drag-and-drop: in tal modo non si compila il backend. Evitare di mantenere vecchie copie duplicate nella radice (in particolare il precedente `content.js`, che contiene la vecchia sorpresa).
3. Verificare `npm install` e `npm test` con Node >=20. La configurazione Netlify esegue `npm run build`, che lancia i test, pubblica `public/` e compila le funzioni.
4. Quando si intende pubblicare, aggiornare il progetto Git collegato allo STESSO sito Netlify. Non creare un sito nuovo e non cancellare gli store Netlify Blobs. Le chiavi VAPID, le sottoscrizioni push, il registro degli invii e quello dei test mantengono gli identificatori originali; la nuova persistenza delle sfide usa uno store separato. Attenzione: il push al branch di produzione può attivare automaticamente un deploy.
5. Dopo il deploy, controllare `/health`, un aggiornamento dell'app, lo stato delle notifiche e il passaggio da sfida a indizio su iPhone. Non disinstallare la PWA o cancellare i dati del browser se si vogliono mantenere teorie e progressi locali.

## Comportamento

- 1 dicembre: orario storico invariato, nessun gioco obbligatorio. Dal 2 al 24 dicembre: orari pseudocasuali deterministici tra 00:10 e 23:00 inclusi, a intervalli di 5 minuti, Europe/Rome. Funzione schedulata ogni 5 minuti in UTC, sincronizzata con lo stesso algoritmo. La consegna effettiva dipende da Netlify, rete e sistema operativo.
- 23 sfide obbligatorie dal 2 al 24, 24 configurazioni totali, sei tipologie, quattro livelli; il giorno 1 è di riserva. La risposta API non contiene il testo dell'indizio finché il server non verifica la soluzione e salva il risultato. Il dispositivo usa un identificatore casuale persistente, non un account. La verifica richiede connessione. I giochi non sono progettati per impedire qualsiasi manomissione di un utente tecnico; memory e sequenza visiva richiedono dati della sfida sul client.
- Le ipotesi e lo stato di lettura locale utilizzano le chiavi precedenti. Il primo indizio già memorizzato viene migrato. Se altri indizi erano già letti con una versione priva della verifica server, per ottenerli dalla nuova API è necessario completare la relativa sfida: il server non può attestare retroattivamente un progresso locale. Gli archivi locali precedenti non vengono cancellati.
- Le nove foto vengono alternate negli avvisi e nei payload push; iOS può non visualizzare immagini personalizzate nelle notifiche di sistema.
- Dal 25 dicembre alle 09:00 compare soltanto il pulsante `scopri` al termine del calendario. La precedente rivelazione è rimossa dal sorgente attivo. Il link apre la chat WhatsApp con il messaggio già scritto; l'utente deve premere Invia. Nessuna trasmissione automatica del messaggio.

## Verifiche svolte

- `npm test`: 5 gruppi di test, con controllo dei 24 giochi e degli orari di tutti i giorni. Controllo sintattico dei JavaScript.
- Integrazione API e scheduler testati con mock di Netlify Blobs e web-push (verifica temporale, risposta errata/corretta, isolamento dispositivi, persistenza simulata, deduplicazione delle notifiche e finale).
- Non verificati: build Netlify con dipendenze reali, consegna push reale, browser su iPhone. Il browser Chromium di questo ambiente ha bloccato l'accesso locale; nessun test UI end-to-end riuscito in questa sessione.
