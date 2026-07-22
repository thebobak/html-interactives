# HTML Interactives

A collection of standalone HTML learning modules, served via GitHub Pages through a central app-launcher index page.

## Structure

```
html-interactives/
├── index.html               # App launcher (GitHub Pages entry point)
├── assets/
│   ├── style.css            # Launcher styles
│   └── main.js              # Game data (GAMES array) + render logic
├── interactives/            # One subfolder per interactive
│   ├── call-simulation/
│   ├── story-sort-game/
│   └── …
├── thumbnails/              # Auto-generated PNG screenshots (one per interactive)
├── update-games.py          # Scans interactives/ and regenerates the GAMES list
└── capture-screenshots.py   # Captures thumbnail screenshots via shot-scraper
```

Each interactive lives in its own subfolder under `interactives/`. If the entry file is named `index.html`, the URL will be a clean directory path (e.g. `interactives/my-game/`). Any other filename is included explicitly.

An optional `info.md` file in the interactive's folder adds a description to its launcher card and can override its icon:

```markdown
---
icon: 🃏
---
A short description of what this interactive does.
```

Both fields are optional — omit the frontmatter block if you only want a description, or leave out `info.md` entirely for no description.

---

## Scripts

### `update-games.py`

Scans every subfolder in `interactives/`, extracts the `<title>` from each game's HTML, and rewrites the `GAMES` array in `assets/main.js`. Manually-set `icon` values are preserved across runs.

```bash
python3 update-games.py
```

Run this whenever you **add, remove, or rename** an interactive.

---

### `capture-screenshots.py`

Starts a local HTTP server, then uses [shot-scraper](https://shot-scraper.datasette.io) to capture a `1280×800` PNG thumbnail of each game, saved to `thumbnails/{slug}.png`.

```bash
# Capture only missing thumbnails
python3 capture-screenshots.py

# Re-capture everything
python3 capture-screenshots.py --force

# Re-capture one game
python3 capture-screenshots.py --slug story-sort-game --force
```

Run this whenever you **add a new interactive** or want to **refresh a thumbnail** after making visual changes.

#### Prerequisites

```bash
pip3 install shot-scraper
shot-scraper install
```

---

## Adding a new interactive

1. Create a subfolder under `interactives/` and add your HTML (name the entry file `index.html` for a clean URL).
2. Run the updater to register it in the launcher:
   ```bash
   python3 update-games.py
   ```
3. Capture its thumbnail:
   ```bash
   python3 capture-screenshots.py
   ```
4. *(Optional)* Open `assets/main.js` and set a custom `icon` emoji for the new entry — it will be preserved by future updater runs.
5. Commit and push. GitHub Pages will pick up the changes automatically.
