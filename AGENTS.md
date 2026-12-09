# AGENTS.md — istruzioni per chi (umano o AI) lavora su questo repo

Nope Tools è una raccolta di strumenti per lezioni e workshop di design,
pubblicata su **https://nope.design/tools** con GitHub Pages.
Autore: Damiano Gui (nope.design). Lingua dei testi: italiano, con inglese dove serve.

## Principi (non negoziabili)

1. **Nessun backend, nessun dato raccolto.** Tutto gira nel browser.
   - Niente analytics, cookie, CDN, font o script esterni, chiamate `fetch` verso altri domini.
   - File caricati dall'utente (immagini, CSV) si leggono con `FileReader` / `URL.createObjectURL` e restano in memoria.
   - `localStorage` solo per preferenze e per i contenuti che l'utente scrive nel tool (es. le categorie del Mixer),
     sempre tramite `nope.load()` / `nope.save()`. Restano nel browser, mai inviati. Prevedi sempre un "Ripristina".
2. **Funziona anche offline e da file.** Aprendo `index.html` con doppio clic (`file://`) tutto deve funzionare.
   - Quindi **niente `type="module"`**, niente `import`, niente `fetch` di file locali.
   - Script classici caricati in ordine: `shared/icons.js` → `shared/nope.js` → `app.js` del tool.
3. **Codice semplice, leggibile a mano.** HTML + CSS + JavaScript vanilla.
   - Niente framework, niente build, niente npm nel risultato finale.
   - Commenti in italiano dove la logica non è ovvia. Nomi chiari, funzioni corte.
4. **Minimale.** Ogni tool fa una cosa sola. Nel dubbio, togli.
   Pensati per essere proiettati in aula: testi grandi, contrasto alto, pochi comandi.

## Struttura

```
index.html          catalogo dei tool
shared/
  nope.css          design system: token + componenti (documentati nel file)
  nope.js           helper comuni + elenco dei tool (NOPE_TOOLS)
  icons.js          icone SVG (Font Awesome Free, CC BY 4.0)
  fonts/            Space Grotesk, Space Mono (SIL OFL)
  index.html        vetrina di tutti i componenti
<tool>/
  index.html        pagina del tool
  app.js            logica del tool
  style.css         solo stili specifici del tool (facoltativo)
```

## Design system

- Usa **sempre** i token di `shared/nope.css` (`var(--accent)`, `var(--space-4)`, …), mai valori fissi.
- Usa i componenti esistenti (`.btn`, `.card`, `.tag`, `.switch`, `.stepper`, `.segmented`, `.input`, `.dropzone`, `.display`, `.drawer`,
  `.frame-dashed`, `.accordion`, `.checklist`, `.status`) e la sezione `.theme-blue`.
  Gli elementi di brand (logo, intestazioni numerate, stella) stanno solo nella libreria Figma, non qui.
  Prima di crearne uno nuovo, controlla `shared/index.html`.
- Se un componente serve a più tool, aggiungilo in `nope.css` **e** nella vetrina `shared/index.html`.
- La fonte di verità visiva è la libreria Figma **nope.design – UI Kit**
  (colori e testi corrispondono alla collezione di variabili "Nope"). Se cambi un token, va cambiato anche lì.
- Colori principali: blu `#001bff`, ink `#282828`, giallo `#eaff00`, sfondo grey-blue `#d5e1e1`.
- Forme: bottoni a pillola, card con bordo blu 2px e ombra offset piena (`-4px 4px 0`), contenitori grandi con angoli da 32 px, linee tratteggiate.
- Pulsanti: l'ombra offset è visibile da fermi; premendo il pulsante si sposta sull'ombra, che sparisce (effetto "tasto premuto").
- Testi di esempio nei componenti: "The quick brown fox jumps over the lazy dog", non testi del corso.

## Figma e web sempre allineati

File Figma: **Nope Design System** — https://www.figma.com/design/RpBZS1Sjb4sMYjg2A1VgIi/Nope-Design-System

- Pagina **Web UI Kit**: libreria dei componenti, nello stesso ordine di `shared/index.html`.
  Variabili nella collezione **Nope Web** (code syntax = nome CSS, es. `var(--color-blue)`), stili `Web/…`.
- Pagina **Tools**: componenti dei singoli tool (Timer dial, Mini dial, Tool card, Result card, Category column/add)
  e le schermate di catalogo, timer e mixer, desktop e telefono, costruite solo con istanze della libreria.
- Ogni modifica all'interfaccia va fatta **in entrambi**: se cambi il codice aggiorna Figma, e viceversa.
  Quando le modifiche partono da Figma: leggi variabili, componenti e schermate coinvolte, riportale nel codice
  e nella stessa PR scrivi cosa è cambiato. Se Figma e codice non coincidono, chiedi quale vale.
- In Figma le icone usano Font Awesome 6 **Pro** (uso interno); nel repo vanno le stesse icone in versione **Free**.

## Icone

- Solo **Font Awesome Free** (stile Solid). **Mai icone Pro** in questo repo: la licenza Pro non permette di ridistribuirle.
- Uso: `<i data-icon="play"></i>` oppure `nopeIcon("play")` in JS.
- Per aggiungerne una: prendi il file SVG Free, copia `viewBox` e il `d` del path in `shared/icons.js`.

## Aggiungere un tool

1. Crea la cartella `<tool>/` con `index.html` e `app.js` (parti da un tool esistente).
2. Aggiungi la voce in `NOPE_TOOLS` dentro `shared/nope.js` (senza `soon: true` quando è pronto).
3. Nell'HTML: header con `drawer-toggle` e `.brand-title`, poi `nope.initDrawer("<id>")` in `app.js`.
4. Verifica: funziona online, da `file://`, a schermo intero, con tastiera, su telefono.

## Accessibilità (requisito, non opzione)

Obiettivo: **WCAG 2.2 livello AA come minimo, AAA dove possibile.** Un tool che non passa questi controlli non va pubblicato.

- **Contrasto**: testo normale almeno 7:1 (AAA), elementi grafici e bordi dei controlli almeno 3:1.
  Usa solo le coppie della tabella "Combinazioni accessibili" in `shared/index.html`.
  Mai testo bianco su verde/rosso, mai `--color-blue-soft` come unico segnale.
- **Colore mai da solo**: ogni stato (attivo, completato, errore) ha anche testo, icona o forma.
- **Tastiera**: tutto si usa senza mouse, nell'ordine logico. Focus sempre visibile (`--focus`, giallo su blu).
  Scorciatoie per le azioni principali (es. spazio = start/pausa), scritte nell'interfaccia.
- **Aree cliccabili** di almeno 44×44 px (`--target-min`).
- **HTML semantico**: `<button>` per le azioni, `<a>` per i link, `<label>` per ogni campo,
  `<details>` per i contenuti espandibili, `lang="it"` sulla pagina, titoli in ordine (h1 → h2 → h3).
- **Bottoni con sola icona**: sempre `aria-label`. Le icone sono decorative (`aria-hidden`).
- **Interruttori**: `<input type="checkbox" role="switch">`.
- **Contenuti che cambiano** (tempo, risultati): `aria-live="polite"`, senza annunciare ogni secondo
  (es. il timer annuncia ai minuti e agli ultimi 10 secondi).
- **Movimento**: rispetta `prefers-reduced-motion`. Niente lampeggi oltre 3 volte al secondo.
- **Zoom e testo**: unità `rem`, layout che regge zoom al 200% e schermi da 320 px.
- **Alto contrasto**: verifica in modalità colori forzati (`forced-colors`).
- **Suoni**: mai come unico avviso; sempre accompagnati da un segnale visivo.
- **Lingua**: testi chiari e brevi. Ogni tool ha lo switch ITA/EN: testi in un oggetto `TEXT = { it: {…}, en: {…} }`,
  `data-i18n` / `data-i18n-aria` nell'HTML, poi `nope.applyTexts(TEXT)`. La lingua scelta (`nope.lang`)
  vale per tutti i tool e aggiorna `lang` sulla pagina.

**Verifica prima di ogni PR**: audit automatico con axe-core (0 violazioni, regole WCAG 2.2 AA + AAA),
prova da sola tastiera, zoom 200%, schermo stretto, screen reader (VoiceOver o NVDA) sulle azioni principali.

## Workflow

- **Versione dei file**: i link a CSS e JS hanno `?v=AAAAMMGG` (es. `nope.css?v=20261207`).
  Quando modifichi un file in `shared/` o di un tool, aggiorna la data in tutte le pagine che lo usano,
  così i browser non tengono la versione vecchia in cache.

- Si lavora su un branch e si apre una pull request verso `main`. Il merge su `main` pubblica il sito.
- Idee, bug e nuovi tool: GitHub Issues.
- Commit e testi in italiano.

## Licenze

- Codice: MIT (`LICENSE`).
- Font: SIL Open Font License (`shared/fonts/`).
- Icone: Font Awesome Free, CC BY 4.0 (attribuzione in `shared/icons.js` e nel README).
