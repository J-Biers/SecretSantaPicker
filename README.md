# 🎅 Secret Santa Picker

A snowy, light-blue web app for drawing Secret Santa matches. No server and no build step: plain HTML/CSS/JS, deployable on GitHub Pages, with optional email through a small Google Apps Script.

## Features
- Individuals **and groups** (a household counts as one participant: one gift out, one gift in).
- **Who-knows-whom grid** (symmetric) plus a *quick-fill circle* helper and "everyone knows everyone".
- Rules: must know each other, no reciprocal pairs, custom exclusions, avoid last year's matches, single gift chain.
- Random matching with clear errors when the rules can't be satisfied. **Regenerate** any time.
- Results hidden by default (so the organizer isn't spoiled); reveal on demand.
- Optional emails with the giftee's name and wish-list link (see `apps-script/README.md`).
- Auto-saves in your browser; export/import the setup; download results to use as next year's "avoid last year" input.

## Run locally
```
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # matcher unit tests (node:test, no dependencies)
```

## Deploy on GitHub Pages
Repo **Settings → Pages → Deploy from a branch → `main` / root**. The site is then served at `https://<user>.github.io/<repo>/`.

## Privacy
All data stays in your browser's localStorage. The Apps Script URL and secret are stored locally and are never included in exported files.
