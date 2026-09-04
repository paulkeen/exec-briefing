#!/usr/bin/env python3
"""Render the course markdown in docs/ as Culture Amp branded .docx files.

The markdown is the source of truth: edit docs/*.md, then run `make docs`.

Layout: full-bleed cover, running header and footer, purple heading scale,
shaded TERMINAL/PROMPT panels with an accent bar, and tables with a solid
header row, all in Culture Amp's palette.

Colours: the purples and greys are Kaizen primitives (purple-700 #4A234D,
purple-600 #5F3361, purple-500 #844587, purple-100 #F4EDF8, gray-100 #F9F9F9,
gray-300 #EAEAEC, gray-500 #878792, yellow-600 #C68600). The three faint tints
used for borders and panel fills are derived from those, since Kaizen has no
token at that lightness.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor, Twips

# --------------------------------------------------------------------------
# Palette
# --------------------------------------------------------------------------
# Culture Amp's official palette, the same values the slide deck uses. The
# reference handout was set in Tech Council's violet `#5E02D1` with an amber
# accent; the equivalents here are Bright purple and, in place of the amber,
# Purple light — so the document stays one hue, like the deck.
PURPLE_UL = 'F4EDF8'     # purple ultra-light
PURPLE_LIGHT = 'DFC9EA'  # purple light
PURPLE_BRIGHT = '9A36B2' # purple bright — the brand purple, and the logo's own
PURPLE_ORGANIC = '7C316A'
PALE = 'FEFBF9'
TAN = 'F6EFEA'
INK = '171A1B'

COVER_BG = PURPLE_BRIGHT       # full-bleed, as the deck's cover and dividers are
COVER_RULE = PURPLE_LIGHT      # the hairline the reference set in amber
H1 = PURPLE_BRIGHT
H2 = PURPLE_BRIGHT             # one purple for both, as the reference does
H3 = '595959'                  # neutral grey, as the reference does
MUTED = '5F6567'               # body grey, 5.9:1 on white
LABEL = '5F6567'
TABLE_HEAD = PURPLE_BRIGHT
TABLE_ROW = PURPLE_UL
TABLE_BORDER = PURPLE_LIGHT
PANEL_FILL = TAN               # TERMINAL blocks
PROMPT_FILL = PURPLE_UL        # PROMPT blocks, so the two read apart
PANEL_BORDER = PURPLE_LIGHT
RULE = PURPLE_LIGHT
CODE_INK = INK

BODY_FONT = 'Inter'            # Culture Amp's brand typeface, as in the deck
DISPLAY_FONT = 'Inter'
MONO_FONT = 'Consolas'

ROOT = Path(__file__).resolve().parent.parent

PAGE_W = Twips(12240)    # US Letter, as the source documents use
PAGE_H = Twips(15840)


# --------------------------------------------------------------------------
# Low-level OOXML helpers (python-docx has no API for these)
# --------------------------------------------------------------------------
def _el(tag: str, **attrs) -> OxmlElement:
    e = OxmlElement(tag)
    for k, v in attrs.items():
        e.set(qn('w:' + k), str(v))
    return e


def shade(element, fill: str) -> None:
    """Solid fill on a table cell or a paragraph."""
    pr = element.get_or_add_tcPr() if element.tag.endswith('}tc') else element.get_or_add_pPr()
    pr.append(_el('w:shd', val='clear', color='auto', fill=fill))


def cell_shade(cell, fill: str) -> None:
    cell._tc.get_or_add_tcPr().append(_el('w:shd', val='clear', color='auto', fill=fill))


def cell_margins(cell, top=80, start=140, bottom=80, end=140) -> None:
    tcMar = _el('w:tcMar')
    for name, val in (('top', top), ('start', start), ('bottom', bottom), ('end', end)):
        tcMar.append(_el('w:' + name, w=val, type='dxa'))
    cell._tc.get_or_add_tcPr().append(tcMar)


def table_borders(table, color=TABLE_BORDER, sz=4, inside=True) -> None:
    borders = _el('w:tblBorders')
    edges = ['top', 'left', 'bottom', 'right'] + (['insideH', 'insideV'] if inside else [])
    for edge in edges:
        borders.append(_el('w:' + edge, val='single', sz=sz, space=0, color=color))
    table._tbl.tblPr.append(borders)


def panel_borders(table) -> None:
    """Thin box with a thick accent bar down the left — the TERMINAL/PROMPT panel."""
    borders = _el('w:tblBorders')
    borders.append(_el('w:top', val='single', sz=4, space=0, color=PANEL_BORDER))
    borders.append(_el('w:left', val='single', sz=24, space=0, color=H2))
    borders.append(_el('w:bottom', val='single', sz=4, space=0, color=PANEL_BORDER))
    borders.append(_el('w:right', val='single', sz=4, space=0, color=PANEL_BORDER))
    table._tbl.tblPr.append(borders)


def table_width(table, width) -> None:
    """Pin a table to an exact width: tblW, the layout algorithm, and the grid."""
    tblPr = table._tbl.tblPr
    for tag in ('w:tblW', 'w:tblLayout'):
        for old in tblPr.findall(qn(tag)):
            tblPr.remove(old)
    tblPr.append(_el('w:tblW', type='dxa', w=int(width.twips)))
    tblPr.append(_el('w:tblLayout', type='fixed'))
    grid = table._tbl.find(qn('w:tblGrid'))
    if grid is not None:
        for col in grid.findall(qn('w:gridCol')):
            col.set(qn('w:w'), str(int(width.twips)))


def dont_split(table) -> None:
    """Keep every row of a table whole. A prompt panel sliced across a page
    break is unreadable — better that the whole box moves to the next page."""
    for row in table.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(_el('w:cantSplit'))


def row_height(row, twips: int, rule='exact') -> None:
    row._tr.get_or_add_trPr().append(_el('w:trHeight', val=twips, hRule=rule))


def paragraph_border(paragraph, edge='bottom', color=RULE, sz=4, space=6) -> None:
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = pPr.find(qn('w:pBdr'))
    if pBdr is None:
        pBdr = _el('w:pBdr')
        pPr.append(pBdr)
    pBdr.append(_el('w:' + edge, val='single', sz=sz, space=space, color=color))


def keep_with_next(paragraph) -> None:
    paragraph._p.get_or_add_pPr().append(_el('w:keepNext', val='1'))


def page_field(paragraph):
    """A live PAGE number field."""
    fld = _el('w:fldSimple', instr=' PAGE ')
    run = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')
    rPr.append(_el('w:rFonts', ascii=BODY_FONT, hAnsi=BODY_FONT))
    rPr.append(_el('w:color', val=H3))
    rPr.append(_el('w:sz', val=16))
    run.append(rPr)
    t = OxmlElement('w:t')
    t.text = '1'
    run.append(t)
    fld.append(run)
    paragraph._p.append(fld)


def no_space(paragraph, before=0, after=0, line=None) -> None:
    pf = paragraph.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    if line is not None:
        pf.line_spacing = line


# --------------------------------------------------------------------------
# Inline markdown → runs
# --------------------------------------------------------------------------
INLINE = re.compile(
    r'(`[^`]+`)'                 # code
    r'|(\*\*\*[^*]+\*\*\*)'      # bold italic
    r'|(\*\*[^*]+?\*\*)'         # bold
    r'|(\*[^*\n]+?\*)'           # italic
    r'|(\[[^\]]+\]\([^)]+\))'    # link
)


def heal_emphasis(lines: list[str]) -> list[str]:
    """Re-join lines that a soft wrap split through the middle of **bold**.

    The source markdown wraps at 80 columns, so a span can open on one line and
    close on the next. Rendering line by line would then print the asterisks
    literally. An odd count of `**` means the span is still open, so the next
    line belongs to it.
    """
    out: list[str] = []
    for line in lines:
        if out and out[-1].count('**') % 2:
            out[-1] = out[-1].rstrip() + ' ' + line.lstrip()
        else:
            out.append(line)
    return out


def add_inline(paragraph, text: str, *, base_font=BODY_FONT, base_size=None,
               base_color=None, base_bold=False, base_italic=False,
               mono_size=None) -> None:
    """Append `text` to a paragraph, honouring **bold**, *italic*, `code`, links.

    Emphasis nests: `code` inside **bold** is common in these documents, so the
    bold and italic branches recurse rather than emitting their contents raw.
    """
    def style(run, mono=False, bold=False, italic=False):
        run.font.name = MONO_FONT if mono else base_font
        if mono:
            run.font.size = mono_size or (base_size or Pt(10))
            run.font.color.rgb = RGBColor.from_string(
                CODE_INK if base_color is None else base_color)
        else:
            if base_size:
                run.font.size = base_size
            if base_color:
                run.font.color.rgb = RGBColor.from_string(base_color)
        run.bold = bold or base_bold
        run.italic = italic or base_italic

    def recurse(inner, *, bold=False, italic=False):
        add_inline(paragraph, inner, base_font=base_font, base_size=base_size,
                   base_color=base_color, base_bold=base_bold or bold,
                   base_italic=base_italic or italic, mono_size=mono_size)

    pos = 0
    for m in INLINE.finditer(text):
        if m.start() > pos:
            style(paragraph.add_run(text[pos:m.start()]))
        code, bolditalic, bold, italic, link = m.groups()
        if code:
            style(paragraph.add_run(code[1:-1]), mono=True)
        elif bolditalic:
            recurse(bolditalic[3:-3], bold=True, italic=True)
        elif bold:
            recurse(bold[2:-2], bold=True)
        elif italic:
            recurse(italic[1:-1], italic=True)
        elif link:
            label, url = re.match(r'\[([^\]]+)\]\(([^)]+)\)', link).groups()
            recurse(label)
            # Only spell the target out for a real web address the reader might
            # type, and only when the label does not already carry it. A relative
            # path like ../CLAUDE.md is a repo link, not something to print.
            bare = re.sub(r'^https?://(www\.)?', '', url).rstrip('/')
            if (url.startswith(('http://', 'https://'))
                    and bare not in label and label not in url):
                r = paragraph.add_run(f' ({bare})')
                style(r)
                r.font.color.rgb = RGBColor.from_string(H2)
        pos = m.end()
    if pos < len(text):
        style(paragraph.add_run(text[pos:]))


# --------------------------------------------------------------------------
# Markdown block parser — only what these two documents use
# --------------------------------------------------------------------------
def parse_blocks(md: str) -> list[tuple]:
    lines = md.split('\n')
    blocks: list[tuple] = []
    i = 0
    while i < len(lines):
        line = lines[i]

        if not line.strip():
            i += 1
            continue

        if line.startswith('```'):
            lang = line[3:].strip()
            body: list[str] = []
            i += 1
            while i < len(lines) and not lines[i].startswith('```'):
                body.append(lines[i])
                i += 1
            i += 1
            blocks.append(('code', lang, '\n'.join(body)))
            continue

        if re.match(r'^(---|___|\*\*\*)\s*$', line):
            blocks.append(('hr',))
            i += 1
            continue

        m = re.match(r'^(#{1,4})\s+(.*)$', line)
        if m:
            blocks.append(('heading', len(m.group(1)), m.group(2).strip()))
            i += 1
            continue

        if line.startswith('>'):
            # A bare blank line ends the quote: two prompts separated by one
            # blank line are two prompts, not one long panel. Blank lines *inside*
            # a prompt carry their own '>' marker.
            body = []
            while i < len(lines) and lines[i].startswith('>'):
                body.append(re.sub(r'^>\s?', '', lines[i]))
                i += 1
            blocks.append(('quote', '\n'.join(body).strip('\n')))
            continue

        if line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append(lines[i])
                i += 1
            cells = []
            for row in rows:
                if re.match(r'^\|[\s:|-]+\|?\s*$', row):
                    continue
                cells.append([c.strip() for c in row.strip().strip('|').split('|')])
            blocks.append(('table', cells))
            continue

        m = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', line)
        if m:
            items = []
            ordered = bool(re.match(r'^\d+\.$', m.group(2)))
            while i < len(lines):
                mm = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', lines[i])
                if mm:
                    items.append((len(mm.group(1)) // 2, mm.group(3).strip()))
                    i += 1
                elif lines[i].startswith('  ') and lines[i].strip() and items:
                    # a wrapped continuation of the previous item
                    items[-1] = (items[-1][0], items[-1][1] + ' ' + lines[i].strip())
                    i += 1
                else:
                    break
            blocks.append(('list', ordered, items))
            continue

        para = [line.strip()]
        i += 1
        while i < len(lines) and lines[i].strip() and not re.match(
            r'^(#{1,4}\s|```|\||>|\s*([-*]|\d+\.)\s|---\s*$)', lines[i]
        ):
            para.append(lines[i].strip())
            i += 1
        blocks.append(('para', ' '.join(para)))
    return blocks


# --------------------------------------------------------------------------
# Document construction
# --------------------------------------------------------------------------
def build_styles(doc: Document) -> None:
    normal = doc.styles['Normal']
    normal.font.name = BODY_FONT
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = RGBColor.from_string(INK)
    normal.paragraph_format.space_after = Pt(7)
    normal.paragraph_format.line_spacing = 1.18

    for name, size, color, before, after in (
        ('Heading 1', 16, H1, 22, 8),
        ('Heading 2', 13, H2, 16, 6),
        ('Heading 3', 11, H3, 12, 4),
        ('Heading 4', 10.5, MUTED, 10, 4),
    ):
        st = doc.styles[name]
        st.font.name = BODY_FONT
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.italic = False
        st.font.color.rgb = RGBColor.from_string(color)
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.keep_with_next = True

    for name in ('List Bullet', 'List Number'):
        st = doc.styles[name]
        st.font.name = BODY_FONT
        st.font.size = Pt(10.5)
        st.font.color.rgb = RGBColor.from_string(INK)
        st.paragraph_format.space_after = Pt(4)
        st.paragraph_format.line_spacing = 1.15


def add_cover(doc: Document, title_lines: list[str], subtitle: str,
              strap: list[str], sections: list[str]) -> None:
    """Full-bleed purple cover: a page-sized shaded table, so the text stays editable."""
    section = doc.sections[0]
    section.page_width, section.page_height = PAGE_W, PAGE_H
    for attr in ('top_margin', 'bottom_margin', 'left_margin', 'right_margin'):
        setattr(section, attr, Inches(0))

    table = doc.add_table(rows=1, cols=1)
    table.autofit = False
    # A page-sized table only bleeds to the edges if the table width, the grid
    # column and the cell all say so. Setting the cell alone leaves a white
    # margin down the right in Word and in LibreOffice.
    table_width(table, PAGE_W)
    cell = table.cell(0, 0)
    cell.width = PAGE_W
    cell_shade(cell, COVER_BG)
    cell_margins(cell, top=1400, start=1500, bottom=700, end=1200)
    row_height(table.rows[0], 15700)

    body = cell.paragraphs[0]
    no_space(body, after=0)
    rule = body
    paragraph_border(rule, 'bottom', COVER_RULE, sz=24, space=0)
    rule.paragraph_format.space_after = Pt(26)

    for text in title_lines:
        p = cell.add_paragraph()
        no_space(p, after=0, line=1.0)
        r = p.add_run(text)
        r.font.name = BODY_FONT
        r.font.size = Pt(54)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string('FFFFFF')

    p = cell.add_paragraph()
    no_space(p, before=14, after=30)
    r = p.add_run(subtitle)
    r.font.name = DISPLAY_FONT
    r.font.size = Pt(26)
    r.font.color.rgb = RGBColor.from_string(TABLE_ROW)

    for text in strap:
        p = cell.add_paragraph()
        no_space(p, after=3)
        r = p.add_run(text)
        r.font.name = BODY_FONT
        r.font.size = Pt(11.5)
        r.font.color.rgb = RGBColor.from_string('FFFFFF')

    spacer = cell.add_paragraph()
    no_space(spacer, before=26, after=0)
    paragraph_border(spacer, 'bottom', 'FFFFFF', sz=6, space=0)

    for text in sections:
        p = cell.add_paragraph()
        no_space(p, before=10, after=0)
        num, _, rest = text.partition(' ')
        r = p.add_run(num + '  ')
        r.font.name = BODY_FONT
        r.font.size = Pt(13)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string(COVER_RULE)
        r = p.add_run(rest)
        r.font.name = BODY_FONT
        r.font.size = Pt(13)
        r.font.color.rgb = RGBColor.from_string('FFFFFF')

    # Footer strip inside the cover: the real reversed wordmark, plus the url.
    foot = cell.add_paragraph()
    no_space(foot, before=54, after=0)
    wordmark = ROOT / 'assets' / 'brand' / 'wordmark-white.png'
    if wordmark.exists():
        foot.add_run().add_picture(str(wordmark), width=Inches(1.85))
    else:
        r = foot.add_run('CULTURE AMP')
        r.font.name = BODY_FONT
        r.font.size = Pt(12)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string('FFFFFF')
        r._element.get_or_add_rPr().append(_el('w:spacing', val=90))
    r = foot.add_run('        cultureamp.com')
    r.font.name = BODY_FONT
    r.font.size = Pt(11)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(COVER_RULE)


def add_body_section(doc: Document, header_left: str, header_right: str,
                     footer_right: str):
    section = doc.add_section(WD_SECTION.NEW_PAGE)
    section.page_width, section.page_height = PAGE_W, PAGE_H
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(0.9)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)

    section.header.is_linked_to_previous = False
    hp = section.header.paragraphs[0]
    no_space(hp, after=2)
    r = hp.add_run(header_left)
    r.font.name = BODY_FONT
    r.font.size = Pt(7.5)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(H2)
    r._element.get_or_add_rPr().append(_el('w:spacing', val=40))
    r = hp.add_run('  ·  ' + header_right)
    r.font.name = BODY_FONT
    r.font.size = Pt(7.5)
    r.font.color.rgb = RGBColor.from_string(H3)
    paragraph_border(hp, 'bottom', RULE, sz=4, space=4)

    section.footer.is_linked_to_previous = False
    fp = section.footer.paragraphs[0]
    no_space(fp, before=2, after=0)
    r = fp.add_run('Culture Amp')
    r.font.name = BODY_FONT
    r.font.size = Pt(8)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(H2)
    r = fp.add_run(f'   ·   {footer_right}   ·   Page ')
    r.font.name = BODY_FONT
    r.font.size = Pt(8)
    r.font.color.rgb = RGBColor.from_string(H3)
    page_field(fp)
    paragraph_border(fp, 'top', RULE, sz=4, space=6)
    return section


def add_panel(doc: Document, label: str | None, text: str, mono=True) -> None:
    """The TERMINAL / PROMPT box: a small grey label over a shaded, bar-marked panel."""
    if label:
        p = doc.add_paragraph()
        no_space(p, before=8, after=2)
        keep_with_next(p)
        r = p.add_run(label.upper())
        r.font.name = BODY_FONT
        r.font.size = Pt(8)
        r.font.bold = True
        r.font.color.rgb = RGBColor.from_string(LABEL)
        r._element.get_or_add_rPr().append(_el('w:spacing', val=30))

    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    cell = table.cell(0, 0)
    cell_shade(cell, PANEL_FILL)
    cell_margins(cell, top=120, start=160, bottom=120, end=160)
    panel_borders(table)
    dont_split(table)

    lines = text.split('\n') if mono else heal_emphasis(text.split('\n'))
    first = cell.paragraphs[0]
    for idx, line in enumerate(lines):
        p = first if idx == 0 else cell.add_paragraph()
        no_space(p, after=0, line=1.16)
        if mono:
            r = p.add_run(line)
            r.font.name = MONO_FONT
            r.font.size = Pt(9)
            r.font.color.rgb = RGBColor.from_string(CODE_INK)
        else:
            add_inline(p, line, base_size=Pt(9.5), base_color=INK,
                       mono_size=Pt(9))
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def add_prompt_panel(doc: Document, label: str, body: str) -> None:
    """A prompt the participant types. Monospaced, with inline emphasis kept."""
    p = doc.add_paragraph()
    no_space(p, before=8, after=2)
    keep_with_next(p)
    r = p.add_run(label.upper())
    r.font.name = BODY_FONT
    r.font.size = Pt(8)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string(H2)
    r._element.get_or_add_rPr().append(_el('w:spacing', val=30))

    table = doc.add_table(rows=1, cols=1)
    cell = table.cell(0, 0)
    cell_shade(cell, PROMPT_FILL)
    cell_margins(cell, top=140, start=160, bottom=140, end=160)
    dont_split(table)
    panel_borders(table)

    paras = [blk for blk in body.split('\n\n')]
    first = cell.paragraphs[0]
    for idx, chunk in enumerate(paras):
        p = first if idx == 0 else cell.add_paragraph()
        no_space(p, before=0 if idx == 0 else 6, after=0, line=1.2)
        for j, line in enumerate(heal_emphasis(chunk.split('\n'))):
            if j:
                p.add_run().add_break()
            add_inline(p, line, base_font=MONO_FONT, base_size=Pt(9),
                       base_color=CODE_INK, mono_size=Pt(9))
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def add_pull_quote(doc: Document, body: str) -> None:
    for chunk in body.split('\n\n'):
        p = doc.add_paragraph()
        no_space(p, before=6, after=6, line=1.2)
        p.paragraph_format.left_indent = Inches(0.22)
        paragraph_border(p, 'left', H2, sz=18, space=10)
        add_inline(p, chunk.replace('\n', ' '), base_size=Pt(10.5),
                   base_color=MUTED, mono_size=Pt(9.5))
        for run in p.runs:
            run.italic = True


def add_md_table(doc: Document, rows: list[list[str]]) -> None:
    if not rows:
        return
    cols = max(len(r) for r in rows)
    table = doc.add_table(rows=len(rows), cols=cols)
    table.style = 'Table Grid'
    table_borders(table)
    header_blank = all(not c.strip() for c in rows[0])

    for ri, row in enumerate(rows):
        for ci in range(cols):
            cell = table.cell(ri, ci)
            cell_margins(cell, top=70, start=110, bottom=70, end=110)
            text = row[ci] if ci < len(row) else ''
            p = cell.paragraphs[0]
            no_space(p, after=0, line=1.12)
            is_head = ri == 0 and not header_blank
            cell_shade(cell, TABLE_HEAD if is_head else TABLE_ROW)
            add_inline(
                p, text,
                base_size=Pt(9),
                base_color='FFFFFF' if is_head else INK,
                base_bold=is_head,
                mono_size=Pt(8.5),
            )
            if is_head:
                for run in p.runs:
                    run.font.color.rgb = RGBColor.from_string('FFFFFF')
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_hr(doc: Document) -> None:
    p = doc.add_paragraph()
    no_space(p, before=6, after=10)
    paragraph_border(p, 'bottom', TABLE_BORDER, sz=8, space=1)


PROMPT_LABEL = re.compile(r'^\*\*(PROMPT[^*]*)\*\*\s*$', re.I)


def render(doc: Document, blocks: list[tuple]) -> None:
    seen_h1 = False
    for block in blocks:
        kind = block[0]

        if kind == 'heading':
            level, text = block[1], block[2]
            # Level 1 is a part title — "The prompts", "Golden rules". Each gets
            # its own page so the handout can be flicked through by part, and so
            # one never strands at the foot of a page.
            if level == 1 and seen_h1:
                doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
            if level == 1:
                seen_h1 = True
            p = doc.add_paragraph(style=f'Heading {min(level, 4)}')
            add_inline(p, text, base_size=None, base_color=None)
            style_color = {1: H1, 2: H2, 3: H3, 4: MUTED}[min(level, 4)]
            for run in p.runs:
                run.bold = True
                run.font.color.rgb = RGBColor.from_string(style_color)
                run.font.size = Pt({1: 16, 2: 13, 3: 11, 4: 10.5}[min(level, 4)])
            keep_with_next(p)

        elif kind == 'para':
            p = doc.add_paragraph()
            add_inline(p, block[1], mono_size=Pt(9.5))

        elif kind == 'list':
            ordered, items = block[1], block[2]
            for depth, text in items:
                checkbox = re.match(r'^\[( |x)\]\s*(.*)$', text)
                style = 'List Number' if ordered else 'List Bullet'
                p = doc.add_paragraph(style=style)
                if depth:
                    p.paragraph_format.left_indent = Inches(0.25 + 0.25 * depth)
                if checkbox:
                    p.style = doc.styles['Normal']
                    p.paragraph_format.left_indent = Inches(0.25)
                    p.paragraph_format.space_after = Pt(4)
                    box = p.add_run('☐  ')
                    box.font.name = BODY_FONT
                    box.font.size = Pt(11)
                    box.font.color.rgb = RGBColor.from_string(H2)
                    add_inline(p, checkbox.group(2), mono_size=Pt(9.5))
                else:
                    add_inline(p, text, mono_size=Pt(9.5))

        elif kind == 'code':
            lang, text = block[1], block[2]
            label = 'Terminal' if lang in ('bash', 'sh', 'shell', 'console') else (
                lang.upper() if lang else None)
            add_panel(doc, label, text)

        elif kind == 'table':
            add_md_table(doc, block[1])

        elif kind == 'quote':
            body = block[1]
            lines = body.split('\n')
            m = PROMPT_LABEL.match(lines[0].strip())
            if m:
                rest = '\n'.join(lines[1:]).strip('\n')
                add_prompt_panel(doc, m.group(1), rest)
            else:
                add_pull_quote(doc, body)

        elif kind == 'hr':
            add_hr(doc)


COVERS = {
    'student-handout.md': dict(
        out='CultureAmp-Executive-Briefing-Student-Handout.docx',
        title=['Agentic', 'Engineering'],
        subtitle='Student Handout',
        strap=['For Culture Amp’s executive team',
               'One app  ·  three rungs  ·  every prompt you need'],
        sections=['01 Vibe Coding', '02 Vibe Engineering', '03 Agentic Engineering'],
        header_right='Student Handout',
        docprops='Executive Briefing — Student Handout',
    ),
    'facilitator-guide.md': dict(
        out='CultureAmp-Executive-Briefing-Facilitator-Guide.docx',
        title=['Agentic', 'Engineering'],
        subtitle='Facilitator Guide',
        strap=['For Culture Amp’s executive team',
               'Run of session  ·  what to say  ·  what to watch for'],
        sections=['01 Vibe Coding', '02 Vibe Engineering', '03 Agentic Engineering'],
        header_right='Facilitator Guide',
        docprops='Executive Briefing — Facilitator Guide',
    ),
}


def strip_template_thumbnail(path: Path) -> None:
    """Drop the blank-document thumbnail python-docx inherits from its template,
    so Finder and Word's recent list preview the real cover instead of a blank page."""
    import zipfile

    src = zipfile.ZipFile(path)
    keep = [i for i in src.infolist() if i.filename != 'docProps/thumbnail.jpeg']
    if len(keep) == len(src.infolist()):
        src.close()
        return
    payload = []
    for info in keep:
        data = src.read(info.filename)
        if info.filename == '_rels/.rels':
            data = re.sub(
                rb'<Relationship[^>]*metadata/thumbnail[^>]*/>', b'', data)
        payload.append((info, data))
    src.close()
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as dst:
        for info, data in payload:
            dst.writestr(info, data)


def build(md_path: Path, out_dir: Path) -> Path:
    spec = COVERS[md_path.name]
    md = md_path.read_text()

    doc = Document()
    build_styles(doc)
    add_cover(doc, spec['title'], spec['subtitle'], spec['strap'], spec['sections'])
    add_body_section(doc, 'AGENTIC ENGINEERING', spec['header_right'],
                     'Executive Briefing')
    render(doc, parse_blocks(md))

    doc.core_properties.title = spec['docprops']
    doc.core_properties.author = 'Culture Amp'
    doc.core_properties.category = 'Agentic Engineering'
    doc.core_properties.comments = f'Generated from docs/{md_path.name}. Edit the markdown, then run make docs.'

    out = out_dir / spec['out']
    doc.save(out)
    strip_template_thumbnail(out)
    return out


def main() -> int:
    docs = Path(__file__).resolve().parent.parent / 'docs'
    targets = sys.argv[1:] or list(COVERS)
    for name in targets:
        path = docs / Path(name).name
        if not path.exists():
            print(f'missing: {path}', file=sys.stderr)
            return 1
        out = build(path, docs)
        print(f'{path.name}  →  {out.name}  ({out.stat().st_size // 1024} KB)')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
