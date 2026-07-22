#!/usr/bin/env python3
"""
update-games.py
Scan subdirectories for HTML interactives and regenerate the GAMES
array inside index.html.

Usage:
    python3 update-games.py

What it does:
  - Finds every subdirectory that contains at least one HTML file
  - Extracts the <title> from each game's entry HTML (prefers index.html)
  - Preserves manually-set icon values from the existing index.html
  - Assigns default icons to any newly-discovered games
  - Rewrites the const GAMES block between // BEGIN:GAMES and // END:GAMES
"""

import re
import html as html_module
from pathlib import Path

ROOT        = Path(__file__).parent.resolve()
MAIN_JS     = ROOT / "assets" / "main.js"
GAMES_DIR   = ROOT / "interactives"

SKIP = {".git", ".claude", "node_modules", "__pycache__"}

# Cycled for new games only; existing icons are preserved from index.html
DEFAULT_ICONS = [
    "🎮", "🧩", "🎯", "📚", "💡", "🔧", "🎨", "📊", "🗺️", "🚀",
    "📞", "💬", "🏷️", "📋", "📰", "📅", "🃏", "⚡", "🔍", "🌐",
]


def find_entry_html(folder: Path):
    if (folder / "index.html").exists():
        return folder / "index.html"
    candidates = sorted(folder.glob("*.html"))
    return candidates[0] if candidates else None


def extract_title(html_path: Path) -> str:
    try:
        text = html_path.read_text(encoding="utf-8", errors="replace")
        m = re.search(r"<title[^>]*>(.*?)</title>", text, re.IGNORECASE | re.DOTALL)
        if m:
            return html_module.unescape(m.group(1).strip())
    except OSError:
        pass
    return html_path.parent.name


def load_existing_icons(main_js: Path) -> dict:
    """Return {slug: icon} for entries already saved in main.js."""
    icons = {}
    try:
        content = main_js.read_text(encoding="utf-8")
        for entry in re.finditer(r"\{[^}]+\}", content):
            s = entry.group(0)
            slug_m = re.search(r'\bslug\s*:\s*"([^"]+)"', s)
            icon_m = re.search(r'\bicon\s*:\s*"([^"]+)"', s)
            if slug_m and icon_m:
                icons[slug_m.group(1)] = icon_m.group(1)
    except OSError:
        pass
    return icons


def load_info_md(folder: Path) -> dict:
    """Parse an optional info.md for description text and frontmatter fields (icon)."""
    path = folder / "info.md"
    if not path.exists():
        return {}

    text = path.read_text(encoding="utf-8").strip()
    front, body = {}, text

    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            for line in parts[1].strip().splitlines():
                if ":" in line:
                    key, _, val = line.partition(":")
                    front[key.strip()] = val.strip().strip('"').strip("'")
            body = parts[2].strip()

    result = {}
    if "icon" in front:
        result["icon"] = front["icon"]
    if body:
        result["description"] = " ".join(body.split())  # collapse whitespace
    return result


def build_games_block(games: list) -> str:
    lines = ["const GAMES = ["]
    for g in games:
        title = g["title"].replace("\\", "\\\\").replace('"', '\\"')
        desc  = g.get("description", "").replace("\\", "\\\\").replace('"', '\\"')
        lines.append(
            f'  {{ slug: "{g["slug"]}", title: "{title}", url: "{g["url"]}", icon: "{g["icon"]}", description: "{desc}" }},'
        )
    lines.append("];")
    return "\n".join(lines)


def main():
    existing_icons = load_existing_icons(MAIN_JS)

    # Collect (folder, entry_html) pairs for all valid game directories
    game_dirs = []
    for folder in sorted(GAMES_DIR.iterdir()):
        if not folder.is_dir():
            continue
        if folder.name in SKIP or folder.name.startswith("."):
            continue
        entry = find_entry_html(folder)
        if entry is not None:
            game_dirs.append((folder, entry))

    games = []
    for i, (folder, entry) in enumerate(game_dirs):
        slug = folder.name
        title = extract_title(entry)
        rel = entry.relative_to(ROOT)
        url = (str(rel.parent).replace("\\", "/") + "/") if entry.name == "index.html" else str(rel).replace("\\", "/")
        info = load_info_md(folder)
        icon = info.get("icon") or existing_icons.get(slug) or DEFAULT_ICONS[i % len(DEFAULT_ICONS)]
        description = info.get("description", "")
        games.append({"slug": slug, "title": title, "url": url, "icon": icon, "description": description})

    # Splice new GAMES block into index.html between the markers
    MARKER_START = "// BEGIN:GAMES"
    MARKER_END = "// END:GAMES"

    content = MAIN_JS.read_text(encoding="utf-8")
    if MARKER_START not in content or MARKER_END not in content:
        print("⚠️  Markers not found in index.html — nothing changed.")
        print(f"   Add '// BEGIN:GAMES' and '// END:GAMES' around the GAMES array.")
        return

    before, rest = content.split(MARKER_START, 1)
    _, after = rest.split(MARKER_END, 1)

    new_block = build_games_block(games)
    new_content = f"{before}{MARKER_START}\n{new_block}\n{MARKER_END}{after}"

    MAIN_JS.write_text(new_content, encoding="utf-8")

    print(f"✅  Updated index.html with {len(games)} interactive(s):")
    for g in games:
        tag = "  ← new" if g["slug"] not in existing_icons else ""
        print(f"   {g['icon']}  {g['slug']}{tag}")


if __name__ == "__main__":
    main()
