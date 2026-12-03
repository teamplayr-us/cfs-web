"""Print-shop files for the coach credentials (run after render-coach-credentials.mjs).

Makes two PDFs in collateral/coach-credentials/:

  credentials-print-11x17.pdf  4 cards per 11x17 sheet with crop marks, front
                               sheet then back sheet (duplex, flip on long
                               edge). Print on heavy cover stock, laminate,
                               cut on the marks, punch the slot.
  credentials-duplex-4x6.pdf   one card per page at card size (4.25x6.25 with
                               bleed): front, back, front, back... for shops
                               or online printers that print each card
                               double-sided individually.

Usage (repo root): python collateral/coach-credentials/impose-print.py
Needs pypdf and Playwright (for the crop-mark layer).
"""

import subprocess
import tempfile
from pathlib import Path

from pypdf import PdfReader, PdfWriter, Transformation

HERE = Path(__file__).resolve().parent
PT = 72
CARD_W, CARD_H = 4.25 * PT, 6.25 * PT  # page incl. 0.125in bleed
BLEED = 0.125 * PT
SHEET_W, SHEET_H = 11 * PT, 17 * PT
COLS, ROWS = 2, 2
X0 = (SHEET_W - COLS * CARD_W) / 2
Y0 = (SHEET_H - ROWS * CARD_H) / 2


def slot(col, row):
    """Bottom-left of the card's bleed box on the sheet (PDF coords)."""
    return X0 + col * CARD_W, SHEET_H - Y0 - (row + 1) * CARD_H


def marks_pdf(path):
    """11x17 page with crop marks at every trim line, outside the card block."""
    trims_x = sorted({X0 + c * CARD_W + d for c in range(COLS) for d in (BLEED, CARD_W - BLEED)})
    trims_y = sorted({Y0 + r * CARD_H + d for r in range(ROWS) for d in (BLEED, CARD_H - BLEED)})
    L, G = 0.3 * PT, 0.06 * PT  # mark length, gap from the block
    lines = []
    bx0, bx1 = X0, X0 + COLS * CARD_W
    by0, by1 = Y0, Y0 + ROWS * CARD_H
    for x in trims_x:
        lines.append((x, by0 - G - L, x, by0 - G))
        lines.append((x, by1 + G, x, by1 + G + L))
    for y in trims_y:
        lines.append((bx0 - G - L, y, bx0 - G, y))
        lines.append((bx1 + G, y, bx1 + G + L, y))
    svg = "".join(
        f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="#000" stroke-width="0.5"/>'
        for a, b, c, d in lines
    )
    html = f"""<!doctype html><html><head><style>@page{{size:11in 17in;margin:0}}html,body{{margin:0}}</style></head>
<body><svg xmlns="http://www.w3.org/2000/svg" width="{SHEET_W}pt" height="{SHEET_H}pt" viewBox="0 0 {SHEET_W} {SHEET_H}">{svg}</svg></body></html>"""
    tmp = Path(tempfile.mkdtemp()) / "marks.html"
    tmp.write_text(html)
    js = f"""
const pw = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const b = await pw.chromium.launch(); const p = await b.newPage();
await p.goto('file://{tmp}'); await p.pdf({{path: '{path}', width: '11in', height: '17in', printBackground: true}});
await b.close();"""
    subprocess.run(["node", "--input-type=module", "-e", js], check=True)


def main():
    fronts = PdfReader(HERE / "coach-credentials-fronts.pdf").pages
    back = PdfReader(HERE / "coach-credentials-back.pdf").pages[0]

    # 1. One card per page, duplex order.
    w = PdfWriter()
    for f in fronts:
        w.add_page(f)
        w.add_page(back)
    w.write(HERE / "credentials-duplex-4x6.pdf")

    # 2. 4-up 11x17 sheets with crop marks.
    mpath = Path(tempfile.mkdtemp()) / "marks.pdf"
    marks_pdf(mpath)
    per = COLS * ROWS
    w = PdfWriter()
    for s in range(0, len(fronts), per):
        group = fronts[s : s + per]
        fsheet = w.add_blank_page(SHEET_W, SHEET_H)
        bsheet = w.add_blank_page(SHEET_W, SHEET_H)
        mark = PdfReader(mpath).pages[0]
        fsheet.merge_page(mark)
        bsheet.merge_page(PdfReader(mpath).pages[0])
        for i, card in enumerate(group):
            col, row = i % COLS, i // COLS
            x, y = slot(col, row)
            fsheet.merge_transformed_page(card, Transformation().translate(x, y))
            # Long-edge flip mirrors columns on the back side.
            bx, by = slot(COLS - 1 - col, row)
            bsheet.merge_transformed_page(back, Transformation().translate(bx, by))
    w.write(HERE / "credentials-print-11x17.pdf")
    print(f"{len(fronts)} cards -> {len(fronts) * 2} card pages, {-(-len(fronts) // per)} sheets 11x17")


if __name__ == "__main__":
    main()
