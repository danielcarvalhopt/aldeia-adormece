"""Rebuild the chapter index and the optional, portable screening copy."""

import json
import os
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[3]
data = Path(os.environ.get("CARD_TEST_DIR") or root / "tmp/cards-show")
videos = Path(os.environ.get("CARD_VIDEO_DIR") or root / "output/video/cartas")
# Keep actions that interact with one another close together in the playlist.
order = [
    "raposa",
    "medium",
    "javali",
    "menina",
    "ratazana",
    "menino-selvagem",
    "ladrao",
    "careto",
    "herdeira",
    "lobeco",
    "lobo-alfa",
    "lobo-judas",
    "lobo-vermelho",
    "policia",
    "inquisidor",
    "cacador",
    "aldeao",
    "bebado",
    "insignia",
]
cards = []
for key in order:
    item = json.loads((data / key / "timing.json").read_text())
    if not (videos / (key + ".mp4")).is_file():
        raise FileNotFoundError(key)
    events = item["events"]
    chapters = [
        [round(events[step] - events["start"], 2), name, detail]
        for step, name, detail in item["shots"]
    ]
    cards.append(
        [key, item["role"], round(events["end"] - events["start"], 2), chapters]
    )
html = (Path(__file__).with_name("gallery.html")).read_text()
html = html.replace(
    "/* catalogue */ []",
    json.dumps(cards, ensure_ascii=False, indent=1).replace("</", "<\\/"),
)
(videos / "index.html").write_text(html)
if len(sys.argv) > 1:
    with zipfile.ZipFile(sys.argv[1], "w") as archive:
        archive.writestr(
            "index.html",
            html.replace("../../../public/assets/", "capas/").replace(
                "../../../CREDITOS.md", "CREDITOS.md"
            ),
        )
        archive.write(root / "CREDITOS.md", "CREDITOS.md")
        for key in order:
            archive.write(videos / (key + ".mp4"), key + ".mp4")
            archive.write(
                root / "public/assets" / (key + ".webp"), "capas/" + key + ".webp"
            )
