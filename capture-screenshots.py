#!/usr/bin/env python3
"""
capture-screenshots.py
Spins up a local HTTP server, then uses shot-scraper to capture a thumbnail
of each game and save it to thumbnails/{slug}.jpg.

Usage:
    python3 capture-screenshots.py              # capture all missing thumbnails
    python3 capture-screenshots.py --force      # re-capture everything
    python3 capture-screenshots.py --slug call-simulation  # single game

Requires:
    pip install shot-scraper
    shot-scraper install
"""

import re
import sys
import time
import socket
import argparse
import subprocess
import threading
import http.server
import socketserver
from pathlib import Path

ROOT       = Path(__file__).parent.resolve()
MAIN_JS    = ROOT / "assets" / "main.js"
THUMBS_DIR = ROOT / "thumbnails"

CAPTURE_WIDTH   = 1280
CAPTURE_HEIGHT  = 800
WAIT_MS         = 1500   # ms to wait after page load for JS to settle


# ── Helpers ─────────────────────────────────────────────────────────────────

def check_shot_scraper():
    result = subprocess.run(["shot-scraper", "--version"], capture_output=True, text=True)
    if result.returncode != 0:
        sys.exit(
            "❌  shot-scraper not found.\n"
            "    pip install shot-scraper\n"
            "    shot-scraper install"
        )


def find_free_port() -> int:
    with socket.socket() as s:
        s.bind(("", 0))
        return s.getsockname()[1]


def start_server(port: int):
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    class Server(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = Server(("", port), QuietHandler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


def load_games() -> list:
    content = MAIN_JS.read_text(encoding="utf-8")
    games = []
    for entry in re.finditer(r"\{[^}]+\}", content):
        s = entry.group(0)
        slug_m = re.search(r'\bslug\s*:\s*"([^"]+)"', s)
        url_m  = re.search(r'\burl\s*:\s*"([^"]+)"', s)
        if slug_m and url_m:
            games.append({"slug": slug_m.group(1), "url": url_m.group(1)})
    return games


# ── Capture ──────────────────────────────────────────────────────────────────

def capture_one(game: dict, port: int, force: bool) -> bool:
    slug = game["slug"]
    out  = THUMBS_DIR / f"{slug}.png"

    if out.exists() and not force:
        print(f"   ⏭️   {slug}  (exists — use --force to recapture)")
        return True

    page_url = f"http://localhost:{port}/{game['url']}"
    result = subprocess.run(
        [
            "shot-scraper", page_url,
            "-o", str(out),
            "--width",   str(CAPTURE_WIDTH),
            "--height",  str(CAPTURE_HEIGHT),
            "--wait",    str(WAIT_MS),
        ],
        capture_output=True,
        text=True,
        cwd=str(ROOT),
    )

    if result.returncode == 0 and out.exists():
        size_kb = out.stat().st_size // 1024
        print(f"   ✅  {slug}  ({size_kb} KB → thumbnails/{out.name})")
        return True

    print(f"   ❌  {slug}")
    if result.stderr.strip():
        for line in result.stderr.strip().splitlines():
            print(f"       {line}")
    return False


# ── Main ─────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Capture game thumbnails with shot-scraper.")
    parser.add_argument("--force", action="store_true", help="Re-capture even if thumbnail already exists")
    parser.add_argument("--slug",  help="Capture only this one game slug")
    args = parser.parse_args()

    check_shot_scraper()

    games = load_games()
    if not games:
        sys.exit("⚠️  No games found in index.html. Run update-games.py first.")

    if args.slug:
        games = [g for g in games if g["slug"] == args.slug]
        if not games:
            sys.exit(f"⚠️  No game with slug '{args.slug}'")

    THUMBS_DIR.mkdir(exist_ok=True)

    port   = find_free_port()
    server = start_server(port)
    time.sleep(0.3)   # let the server socket settle

    print(f"📸  Capturing {len(games)} game(s) at {CAPTURE_WIDTH}×{CAPTURE_HEIGHT} "
          f"(server on :{port})…\n")

    ok = sum(capture_one(g, port, args.force) for g in games)

    server.shutdown()
    print(f"\n{'✅' if ok == len(games) else '⚠️ '} {ok}/{len(games)} captured → thumbnails/")


if __name__ == "__main__":
    main()
