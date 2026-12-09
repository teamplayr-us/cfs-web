"""Print-shop files for the coach credentials (run after render-coach-credentials.mjs).

Makes the print PDFs in collateral/coach-credentials/ (the fold-over pair
at the bottom is the current choice: single-sided, fold at the top):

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


# ---- Fold-over badges (single-sided) --------------------------------------
# credentials-foldover-11x17.pdf: 2 badges per 11x17 sheet (portrait), crop
# marks at the trim and dashed fold marks at the middle. Print ONE side on
# heavy cover stock, cut, fold on the fold marks (agenda folds to the back),
# punch the slot through both layers just below the fold.

FW, FH = 4.25 * PT, 12.25 * PT  # badge incl. bleed (4 x 12 trim)


def fold_marks_pdf(path, x0, y0, cols):
    trims_x = sorted({x0 + c * FW + d for c in range(cols) for d in (BLEED, FW - BLEED)})
    trims_y = [y0 + BLEED, y0 + FH - BLEED]
    fold_y = y0 + FH / 2
    L, G = 0.3 * PT, 0.06 * PT
    bx0, bx1, by0, by1 = x0, x0 + cols * FW, y0, y0 + FH
    to_svg = lambda y: SHEET_H - y  # SVG y runs down
    lines = []
    for x in trims_x:
        lines.append((x, to_svg(by0 - G - L), x, to_svg(by0 - G), ""))
        lines.append((x, to_svg(by1 + G), x, to_svg(by1 + G + L), ""))
    for y in trims_y:
        lines.append((bx0 - G - L, to_svg(y), bx0 - G, to_svg(y), ""))
        lines.append((bx1 + G, to_svg(y), bx1 + G + L, to_svg(y), ""))
    for x0_, x1_ in ((bx0 - G - 0.5 * PT, bx0 - G), (bx1 + G, bx1 + G + 0.5 * PT)):
        lines.append((x0_, to_svg(fold_y), x1_, to_svg(fold_y), ' stroke-dasharray="3 2"'))
    svg = "".join(
        f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="#000" stroke-width="0.5"{extra}/>'
        for a, b, c, d, extra in lines
    )
    label = f'<text x="{bx1 + G}" y="{to_svg(fold_y) - 4}" font-family="Arial" font-size="7">FOLD</text>'
    html = f"""<!doctype html><html><head><style>@page{{size:11in 17in;margin:0}}html,body{{margin:0}}</style></head>
<body><svg xmlns="http://www.w3.org/2000/svg" width="{SHEET_W}pt" height="{SHEET_H}pt" viewBox="0 0 {SHEET_W} {SHEET_H}">{svg}{label}</svg></body></html>"""
    tmp = Path(tempfile.mkdtemp()) / "foldmarks.html"
    tmp.write_text(html)
    js = f"""
const pw = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const b = await pw.chromium.launch(); const p = await b.newPage();
await p.goto('file://{tmp}'); await p.pdf({{path: '{path}', width: '11in', height: '17in', printBackground: true}});
await b.close();"""
    subprocess.run(["node", "--input-type=module", "-e", js], check=True)


def foldover():
    badges = PdfReader(HERE / "credentials-foldover.pdf").pages
    cols = 2
    x0 = (SHEET_W - cols * FW) / 2
    y0 = (SHEET_H - FH) / 2
    mpath = Path(tempfile.mkdtemp()) / "fold.pdf"
    fold_marks_pdf(mpath, x0, y0, cols)
    w = PdfWriter()
    for s in range(0, len(badges), cols):
        sheet = w.add_blank_page(SHEET_W, SHEET_H)
        sheet.merge_page(PdfReader(mpath).pages[0])
        for i, b in enumerate(badges[s : s + cols]):
            sheet.merge_transformed_page(b, Transformation().translate(x0 + i * FW, y0))
    w.write(HERE / "credentials-foldover-11x17.pdf")
    print(f"fold-over: {len(badges)} badges, {-(-len(badges) // cols)} sheets 11x17 (single-sided)")


if __name__ == "__main__":
    foldover()


# ---- Print-ready single badges (crop marks + bleed) -----------------------
# credentials-print-ready.pdf: one fold-over badge per page. Each page is the
# 4 x 12 in trim + 0.125 in bleed on every edge + a 0.25 in slug that carries
# the crop marks (at the trim) and dashed fold marks (middle). TrimBox and
# BleedBox are set for the shop's RIP. Vector art; the only image (logo) is
# 1200 ppi at print size.
# credentials-print-ready-300dpi.pdf: the same pages flattened to 300 dpi,
# for shops that ask for raster files.

SLUG = 0.25 * PT
PW, PH = FW + 2 * SLUG, FH + 2 * SLUG


def single_marks_pdf(path):
    tx0, tx1 = SLUG + BLEED, SLUG + FW - BLEED
    ty0, ty1 = SLUG + BLEED, SLUG + FH - BLEED
    fold_y = SLUG + FH / 2
    G = 2  # pt gap between the bleed edge and a mark
    sv = lambda y: PH - y
    lines = []
    for x in (tx0, tx1):
        lines += [(x, sv(1), x, sv(SLUG - G), ""), (x, sv(PH - SLUG + G), x, sv(PH - 1), "")]
    for y in (ty0, ty1):
        lines += [(1, sv(y), SLUG - G, sv(y), ""), (PW - SLUG + G, sv(y), PW - 1, sv(y), "")]
    for a, c in ((1, SLUG - G), (PW - SLUG + G, PW - 1)):
        lines.append((a, sv(fold_y), c, sv(fold_y), ' stroke-dasharray="3 2"'))
    svg = "".join(
        f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="#000" stroke-width="0.5"{e}/>'
        for a, b, c, d, e in lines
    )
    win, hin = PW / PT, PH / PT
    html = f"""<!doctype html><html><head><style>@page{{size:{win}in {hin}in;margin:0}}html,body{{margin:0}}</style></head>
<body><svg xmlns="http://www.w3.org/2000/svg" width="{PW}pt" height="{PH}pt" viewBox="0 0 {PW} {PH}">{svg}</svg></body></html>"""
    tmp = Path(tempfile.mkdtemp()) / "single.html"
    tmp.write_text(html)
    js = f"""
const pw = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const b = await pw.chromium.launch(); const p = await b.newPage();
await p.goto('file://{tmp}'); await p.pdf({{path: '{path}', width: '{win}in', height: '{hin}in', printBackground: true}});
await b.close();"""
    subprocess.run(["node", "--input-type=module", "-e", js], check=True)


def print_ready():
    from pypdf.generic import RectangleObject

    badges = PdfReader(HERE / "credentials-foldover.pdf").pages
    mpath = Path(tempfile.mkdtemp()) / "single-marks.pdf"
    single_marks_pdf(mpath)
    w = PdfWriter()
    for b in badges:
        page = w.add_blank_page(PW, PH)
        page.merge_page(PdfReader(mpath).pages[0])
        page.merge_transformed_page(b, Transformation().translate(SLUG, SLUG))
        page.bleedbox = RectangleObject([SLUG, SLUG, SLUG + FW, SLUG + FH])
        page.trimbox = RectangleObject([SLUG + BLEED, SLUG + BLEED, SLUG + FW - BLEED, SLUG + FH - BLEED])
    out = HERE / "credentials-print-ready.pdf"
    w.write(out)

    # 300 dpi flattened copy
    import img2pdf

    tmpd = Path(tempfile.mkdtemp())
    subprocess.run(["pdftoppm", "-r", "300", "-png", str(out), str(tmpd / "p")], check=True)
    pngs = sorted(tmpd.glob("p-*.png"))
    layout = img2pdf.get_layout_fun((PW, PH))
    flat = HERE / "credentials-print-ready-300dpi.pdf"
    flat.write_bytes(img2pdf.convert([str(p) for p in pngs], layout_fun=layout))
    fw = PdfWriter(clone_from=flat)
    for page in fw.pages:
        page.bleedbox = RectangleObject([SLUG, SLUG, SLUG + FW, SLUG + FH])
        page.trimbox = RectangleObject([SLUG + BLEED, SLUG + BLEED, SLUG + FW - BLEED, SLUG + FH - BLEED])
    fw.write(flat)
    print(f"print-ready: {len(badges)} badges, {PW / PT:.2f} x {PH / PT:.2f} in pages (vector + 300 dpi)")


if __name__ == "__main__":
    print_ready()
