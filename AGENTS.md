# AGENTS.md — istruzioni per chi (umano o AI) lavora su questo repo

Nope Tools è una raccolta di strumenti per lezioni e workshop di design,
pubblicata su **https://nope.design/tools** con GitHub Pages.
Autore: Damiano Gui (nope.design). Lingua dei testi: italiano, con inglese dove serve.

## Principi (non negoziabili)

1. **Nessun backend, nessun dato raccolto.** Tutto gira nel browser.
   - Niente analytics, cookie, CDN, font o script esterni, chiamate `fetch` verso altri domini.
   - File caricati dall'utente (immagini, CSV) si leggono con `FileReader` / `URL.createObjectURL` e restano in memoria.
   - `localStorage` solo per preferenze, sempre tramite `nope.load()` / `nope.save()`.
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
- Usa i componenti esistenti (`.btn`, `.card`, `.switch`, `.stepper`, `.segmented`, `.input`, `.dropzone`, `.display`, `.drawer`).
  Prima di crearne uno nuovo, controlla `shared/index.html`.
- Se un componente serve a più tool, aggiungilo in `nope.css` **e** nella vetrina `shared/index.html`.
- La fonte di verità visiva è la libreria Figma **nope.design – UI Kit**
  (colori e testi corrispondono alla collezione di variabili "Nope"). Se cambi un token, va cambiato anche lì.
- Colori principali: blu `#001bff`, ink `#282828`, giallo `#eaff00`, sfondo grey-blue `#d5e1e1`.
- Forme: bottoni a pillola, card con bordo blu 2px e ombra offset piena (`-4px 4px 0`).

## Icone

- Solo **Font Awesome Free** (stile Solid). **Mai icone Pro** in questo repo: la licenza Pro non permette di ridistribuirle.
- Uso: `<i data-icon="play"></i>` oppure `nopeIcon("play")` in JS.
- Per aggiungerne una: prendi il file SVG Free, copia `viewBox` e il `d` del path in `shared/icons.js`.

## Aggiungere un tool

1. Crea la cartella `<tool>/` con `index.html` e `app.js` (parti da un tool esistente).
2. Aggiungi la voce in `NOPE_TOOLS` dentro `shared/nope.js` (senza `soon: true` quando è pronto).
3. Nell'HTML: header con `drawer-toggle` e `.brand-title`, poi `nope.initDrawer("<id>")` in `app.js`.
4. Verifica: funziona online, da `file://`, a schermo intero, con tastiera, su telefono.

## Accessibilità

- Bottoni veri (`<button>`), etichette (`aria-label`) sui bottoni con sola icona.
- Focus visibile (già in `nope.css`), contrasto alto, rispetto di `prefers-reduced-motion`.
- Scorciatoie da tastiera per le azioni principali (es. spazio = start/pausa) indicate nell'interfaccia.

## Workflow

- Si lavora su un branch e si apre una pull request verso `main`. Il merge su `main` pubblica il sito.
- Idee, bug e nuovi tool: GitHub Issues.
- Commit e testi in italiano.

## Licenze

- Codice: MIT (`LICENSE`).
- Font: SIL Open Font License (`shared/fonts/`).
- Icone: Font Awesome Free, CC BY 4.0 (attribuzione in `shared/icons.js` e nel README).
