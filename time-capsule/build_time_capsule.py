#!/usr/bin/env python3
"""
MAGICKMICA - time-capsule/build_time_capsule.py

    python3 time-capsule/build_time_capsule.py

Reads the canon prompt file in time-capsule/canon/ (never edited) and writes:
  time-capsule/library.json   every prompt as data
  time-capsule/index.html     the visitor page (template.html + the data)

Only formatting is cleaned: markdown bold markers and \\[ \\] escapes are removed
and hard-wrapped lines are rejoined. Every prompt is then compared word for word
with the canon file, and the build stops if anything differs or if the number
of prompts or fields is not what the canon file contains.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CANON = os.path.join(HERE, "canon", "Magick_Mica_2026_Time_Capsule_Prompts.md")
TEMPLATE = os.path.join(HERE, "template.html")
OUT_JSON = os.path.join(HERE, "library.json")
OUT_HTML = os.path.join(HERE, "index.html")
SRC = "canon/Magick_Mica_2026_Time_Capsule_Prompts.md"

EXPECT = {"prompt": 5, "bonus": 2}
EXPECT_FIELDS = {1: 8, 2: 6, 3: 6, 4: 7, 5: 6, 6: 6, 7: 5}

# A short visual label for each card. These are Claude's reading of each prompt
# ("suggested"), not words from the canon file.
FORMAT = {
    1: ("Cosmic scrapbook", "The prompt asks for an illustrated cosmic scrapbook."),
    2: ("Adventure poster", "The prompt asks for a cosmic adventure movie poster crossed with a comic book."),
    3: ("Enchanted garden portrait", "The prompt asks for a portrait set in an enchanted garden."),
    4: ("Retro computer desktop", "The prompt asks for a fictional Y2K computer desktop."),
    5: ("Vision board", "The prompt asks for an illustrated vision board."),
    6: ("Movie poster", "The prompt asks for an illustrated movie poster."),
    7: ("Miniature museum", "The prompt asks for a whimsical miniature museum."),
}
EMOJI = {1: "🌌", 2: "🛸", 3: "🌱", 4: "💾", 5: "🚪", 6: "🎬", 7: "🏛️"}

# Edits Magick Mica approved on 2026-12-05. In four prompts the poster was
# "titled" one thing but asked for a different exact headline, so image tools
# could print both. The "titled ..." part is dropped so the exact headline is
# the only text in the image. The canon file stays untouched; these are applied
# after the word-for-word check, and each must match exactly once.
APPROVED_EDITS = {
    1: ('Create a personalized illustrated cosmic scrapbook titled "MY 2026: A YEAR IN THE UNIVERSE."',
        'Create a personalized illustrated cosmic scrapbook.'),
    2: ('Create a surreal, humorous illustrated poster titled "2026: WHAT A PLOT TWIST!"',
        'Create a surreal, humorous illustrated poster.'),
    4: ('Create a fictional Y2K computer desktop titled "MY 2026 OPERATING SYSTEM." Use my answers',
        'Create a fictional Y2K computer desktop. Use my answers'),
    5: ('Create a magical illustrated vision board titled "MY NEXT DIMENSION."',
        'Create a magical illustrated vision board.'),
}
CONTINUITY = {
    n: f'Resolved 2026-12-05: the canon line "{old}" was shortened to "{new}" so only the exact headline appears in the image.'
    for n, (old, new) in APPROVED_EDITS.items()
}


def clean(text):
    """Formatting-only cleanup: bold markers, markdown escapes, hard wraps."""
    text = text.replace("**", "").replace("\\[", "[").replace("\\]", "]")
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    return [p for p in paras if p]


def words(s):
    return re.sub(r"\s+", " ", s.replace("**", "").replace("\\[", "[").replace("\\]", "]")).strip().split(" ")


def parse(md):
    out = []
    heads = list(re.finditer(r"^# (BONUS PROMPT|PROMPT) (\d+) --- (.+)$", md, re.M))
    for i, h in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else md.index("# A LITTLE NOTE FROM MAGICK MICA")
        body = md[h.end():end]
        n = int(h.group(2))
        sub = re.search(r"^### (.+)$", body, re.M).group(1).strip()
        fill = body[body.index("**Fill in your details:**") + len("**Fill in your details:**"):body.index("**IMAGE GENERATION PROMPT**")]
        fields = []
        for item in re.split(r"\n-\s+", "\n" + fill.strip()):
            item = re.sub(r"\s+", " ", item).strip()
            if not item:
                continue
            m = re.match(r"(.+?):\s*`(\[[^`]+\])`$", item)
            if not m:
                raise SystemExit(f"Prompt {n}: can't read field {item!r}")
            fields.append({"label": m.group(1).strip(), "slot": m.group(2)})
        ptxt = body[body.index("**IMAGE GENERATION PROMPT**") + len("**IMAGE GENERATION PROMPT**"):]
        ptxt = re.split(r"^-{8,}\s*$", ptxt, flags=re.M)[0]
        paras = clean(ptxt)
        # word-for-word check against the canon text
        if words("\n".join(paras)) != words(ptxt):
            raise SystemExit(f"Prompt {n}: cleaned text differs from the canon file")
        if n in APPROVED_EDITS:
            old, new = APPROVED_EDITS[n]
            hits = [i for i, p in enumerate(paras) if old in p]
            if len(hits) != 1 or paras[hits[0]].count(old) != 1:
                raise SystemExit(f"Prompt {n}: approved edit doesn't match the canon text exactly once")
            paras[hits[0]] = paras[hits[0]].replace(old, new)
        headline = None
        for p in paras:
            m = re.match(r'Exact (?:headline|title): "(.+)"$', p)
            if m:
                headline = m.group(1)
        aspect = re.search(r"\b(\d+:\d+)\b", " ".join(paras)).group(1)
        fmt_label, why = FORMAT[n]
        out.append({
            "id": f"p{n:02d}",
            "category": "bonus" if h.group(1).startswith("BONUS") else "prompt",
            "number": n,
            "title": h.group(3).strip(),
            "subtitle": sub,
            "emoji": EMOJI[n],
            "aspect": aspect,
            "format": "Vertical 4:5 (stated in the prompt)",
            "text_in_image": headline,
            "fields": fields,
            "prompt": paras,
            "negative": None,
            "tags": [{"id": fmt_label, "kind": "format", "basis": "suggested", "why": why}],
            "continuity": CONTINUITY.get(n),
            "source": f"{SRC} · {h.group(1).title()} {h.group(2)}",
            "image": None,
        })
    return out


def section(md, start, stop):
    a = md.index(start) + len(start)
    b = md.index(stop, a) if stop else len(md)
    return md[a:b]


def main():
    md = open(CANON, encoding="utf-8").read()
    items = parse(md)
    for cat, n in EXPECT.items():
        got = sum(1 for x in items if x["category"] == cat)
        if got != n:
            raise SystemExit(f"Expected {n} '{cat}' prompts, found {got}")
    for x in items:
        if len(x["fields"]) != EXPECT_FIELDS[x["number"]]:
            raise SystemExit(f"{x['id']}: expected {EXPECT_FIELDS[x['number']]} fields, found {len(x['fields'])}")

    howto = [re.sub(r"\s+", " ", s).strip().replace("`", "") for s in re.findall(r"^\d+\.\s+(.+?)(?=^\d+\.|\Z|^\*\*Tip)", section(md, "## How to use this collection", "**Tip:**"), re.M | re.S)]
    tip = clean(section(md, "**Tip:**", "------"))[0]
    note = [re.sub(r"^--- ", "— ", p) for p in clean(re.split(r"^-{8,}\s*$", section(md, "# A LITTLE NOTE FROM MAGICK MICA", None), flags=re.M)[0])]
    intro = clean(section(md, "## A visitor prompt collection for your website and Substack", "## How to use"))
    intro = [p for p in intro if not p.startswith("---")]
    data = {
        "title": "The Universe Was Busy: 2026 Edition",
        "subtitle": "The Magick Mica 2026 Time Capsule",
        "tagline": clean(section(md, "## Suggested collection title for your website", "## Suggested Substack Note"))[1].strip("*"),
        "intro": intro,
        "howto": howto,
        "tip": tip,
        "note": note,
        "prompts": items,
    }
    if len(howto) != 4:
        raise SystemExit("Expected 4 how-to steps")

    js = json.dumps(data, ensure_ascii=False, indent=1)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        f.write(js + "\n")
    tpl = open(TEMPLATE, encoding="utf-8").read()
    if "/*__DATA__*/" not in tpl:
        raise SystemExit("template.html is missing the /*__DATA__*/ placeholder")
    page = tpl.replace("/*__DATA__*/null", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(page)
    print(f"time-capsule: {len(items)} prompts, {sum(len(x['fields']) for x in items)} fields, word-for-word with the canon file plus {len(APPROVED_EDITS)} approved edits")


if __name__ == "__main__":
    sys.exit(main())
