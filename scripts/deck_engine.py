"""Deck engine for CA-exec-coding.pptx.

The source deck (docs/TCA-slides.pptx) is a hand-built design system: every slide
is absolutely-positioned shapes, no placeholders. That geometry is the valuable
part, so we keep it and change three things:

  1. which slides exist, and in what order  (build_deck)
  2. the words in them                      (set_text)
  3. the palette and the typeface           (recolour, retype)

Plus the branding: the Tech Council logo and corner mark come out, the Culture
Amp wordmark and "C" mark go in.

Nothing here invents layout. If a new slide is needed, it is a clone of an
existing archetype with different words.
"""

from __future__ import annotations

import copy
import os
import re
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches

EMU = 914400

# Measured from the official logo files after cropping to their own ink.
WORDMARK_ASPECT = 6.708
MARK_ASPECT = 1.006

# At and above this point size, text is display rather than information, so a
# deliberately faint treatment on a light ground is left alone.
DISPLAY_TYPE_PT = 26.0
# At and above this, it is pure decoration — the watermark numeral on a divider.
DECORATIVE_TYPE_PT = 100.0
# Below this contrast an element has effectively disappeared, and no size
# exemption applies — a quiet watermark is a choice, an invisible one is a bug.
INVISIBLE_BELOW = 1.3
# Two fills this close are the same colour, and the front one has vanished.
SAME_FILL_BELOW = 1.05
# A background at or below this luminance counts as an emphasis surface, and
# emphasis always means "this one matters", so type on it has to stay legible
# whatever its size. Bright purple sits at 0.13, comfortably inside.
EMPHASIS_MAX_LUM = 0.20
NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


# --------------------------------------------------------------------------
# Palette
# --------------------------------------------------------------------------
# Culture Amp's official colour palette. Every value below is sampled from the
# brand palette sheet — nothing here is invented or approximated.
#
#          ultra-light   light     mid       bright    organic   organic dark
# purple   F4EDF8        DFC9EA    C9A5DD    9A36B2    7C316A    5E1944
# yellow   FFF9E4        FFEEB3    FFE36E    FFB600    C68600    876400
# blue     E2F7F7        A6E5E7    64D2D7    00B3B7    065C63    004952
#
# This deck uses the purple ramp only. The source design leaned on a single
# accent, and running one hue keeps the branding subtle, which is the brief.
PURPLE_UL = "F4EDF8"
PURPLE_LIGHT = "DFC9EA"
PURPLE_MID = "C9A5DD"
PURPLE_BRIGHT = "9A36B2"  # the core brand purple, and the logo's own colour
PURPLE_ORGANIC = "7C316A"
PURPLE_DARK = "5E1944"

BLUE_UL = "E2F7F7"
BLUE_LIGHT = "A6E5E7"
BLUE_MID = "64D2D7"
BLUE_BRIGHT = "00B3B7"
BLUE_ORGANIC = "065C63"
BLUE_DARK = "004952"

GREEN_ORGANIC = "556E26"
GREEN_DARK = "324A00"

# Neutrals, from the brand's type and surface spec rather than the colour sheet.
PALE = "FEFBF9"  # default background
TAN = "F6EFEA"
WHITE = "FFFFFF"
INK = "171A1B"  # default text
GREY_LINE = "B9BABB"

# The emphasis ground. Taken from the official Internal Meetings template, whose
# theme is unambiguous about this: the cover, the section headers and the label
# cards are all full-bleed `accent6` — Bright purple — and its slide master
# ground is Pale. **Ink appears there as type, essentially never as a surface.**
# That is why a dark ground of any hue looked wrong: Culture Amp does not use
# one. Where the source deck reached for near-black, this deck reaches for purple.
EMPHASIS = PURPLE_BRIGHT
EMPHASIS_DEEP = PURPLE_ORGANIC  # divider side panels, and the terminal blocks

# Two greys derived from Ink for secondary text, one per background family. The
# colour sheet has no neutral at a readable body-text lightness, so these are
# the one place the deck steps outside it.
GREY_ON_LIGHT = "5F6567"  # 5.9:1 on Pale

# The source deck's roles, and where each lands. Two axes, because the source
# used one colour for two jobs and a flat table cannot serve both:
#
#   * TEXT vs FILL — `2D1155` is the heading colour (200 uses) and the surface
#     behind white type (53 uses). Headings stay Ink; surfaces become purple.
#   * light slide vs emphasis slide — the same accent has to darken on cream and
#     lighten on purple.
#
# Anything that still lands unreadable is moved along its ramp afterwards by
# `harmonise_text_contrast`.

# ---- type ----------------------------------------------------------------
TEXT_ON_LIGHT = {
    "2D1155": INK,  # headings
    "1E0B3D": INK,
    "6E6389": GREY_ON_LIGHT,  # secondary
    "5B21B6": EMPHASIS,
    "7C3AED": EMPHASIS,  # accents, times, inline code
    "6D36C9": EMPHASIS,
    "F59E0B": EMPHASIS,  # the highlight label
    "DDD6FE": PURPLE_LIGHT,
    "C4B5E8": PURPLE_MID,
    "F5F3FF": PURPLE_UL,
    "9B1C1C": GREY_ON_LIGHT,
    "FFFFFF": WHITE,
}

# On a purple ground everything light-facing goes white or near-white.
TEXT_ON_EMPHASIS = dict(TEXT_ON_LIGHT)
TEXT_ON_EMPHASIS.update(
    {
        "2D1155": WHITE,
        "1E0B3D": WHITE,
        "6E6389": PURPLE_UL,
        "5B21B6": PURPLE_UL,
        "7C3AED": PURPLE_UL,
        "6D36C9": EMPHASIS_DEEP,  # the watermark numeral, deliberately quiet
        "F59E0B": WHITE,
        "DDD6FE": PURPLE_UL,
        "C4B5E8": PURPLE_UL,
    }
)

# ---- surfaces ------------------------------------------------------------
FILL_ON_LIGHT = {
    "2D1155": EMPHASIS,  # label cards, callout bands, badges
    "1E0B3D": EMPHASIS_DEEP,
    "6E6389": GREY_ON_LIGHT,  # the ✕ badge
    "5B21B6": EMPHASIS,  # number badges
    "7C3AED": EMPHASIS,
    "6D36C9": EMPHASIS,
    "F59E0B": EMPHASIS,  # the ✓ badge and border
    "DDD6FE": PURPLE_LIGHT,  # hairlines
    "C4B5E8": PURPLE_LIGHT,
    "F5F3FF": PURPLE_UL,  # inner panels
    "9B1C1C": GREY_ON_LIGHT,
    "FFFFFF": WHITE,
}

# On a purple ground the panels have to separate from it, not match it.
FILL_ON_EMPHASIS = dict(FILL_ON_LIGHT)
FILL_ON_EMPHASIS.update(
    {
        "2D1155": EMPHASIS,
        "1E0B3D": EMPHASIS_DEEP,
        "5B21B6": EMPHASIS_DEEP,  # the big side panel on a divider
        "7C3AED": PURPLE_UL,  # the thin rule beside a title
        "F59E0B": WHITE,
        "DDD6FE": PURPLE_UL,
    }
)

MAPS = {
    "light": (TEXT_ON_LIGHT, FILL_ON_LIGHT),
    "emphasis": (TEXT_ON_EMPHASIS, FILL_ON_EMPHASIS),
}

# The ramps `harmonise_text_contrast` may move a run along. Purple text stays
# purple; neutral text stays neutral.
RAMP_PURPLE = [PURPLE_UL, PURPLE_LIGHT, PURPLE_MID, EMPHASIS, PURPLE_ORGANIC, PURPLE_DARK]
RAMP_NEUTRAL = [WHITE, PURPLE_UL, PURPLE_LIGHT, GREY_ON_LIGHT, INK]

# Slide background, set explicitly on every output slide so nothing depends on
# layout inheritance.
BG = {"light": PALE, "emphasis": EMPHASIS}


# --------------------------------------------------------------------------
# Slide cloning and ordering
# --------------------------------------------------------------------------
def _copy_rels(src_part, dst_part, element) -> None:
    """Re-point every r:embed / r:link in `element` at dst_part's own rels."""
    attrs = (f"{{{NS_R}}}embed", f"{{{NS_R}}}link", f"{{{NS_R}}}id")
    remap: dict[str, str] = {}
    for node in element.iter():
        for attr in attrs:
            rid = node.get(attr)
            if not rid or rid not in src_part.rels:
                continue
            if rid not in remap:
                rel = src_part.rels[rid]
                if rel.is_external:
                    remap[rid] = dst_part.relate_to(
                        rel.target_ref, rel.reltype, is_external=True
                    )
                else:
                    remap[rid] = dst_part.relate_to(rel.target_part, rel.reltype)
            node.set(attr, remap[rid])


def clone_slide(prs, src_index: int):
    """Append a copy of slide `src_index` (0-based) and return it."""
    src = prs.slides[src_index]
    new = prs.slides.add_slide(src.slide_layout)

    # add_slide inherits the layout's placeholders; this deck does not use them.
    for shape in list(new.shapes):
        shape._element.getparent().remove(shape._element)

    src_bg = src._element.find(f"{{{NS_P}}}cSld/{{{NS_P}}}bg")
    if src_bg is not None:
        new._element.find(f"{{{NS_P}}}cSld").insert(0, copy.deepcopy(src_bg))

    tree = new.shapes._spTree
    for shape in src.shapes:
        el = copy.deepcopy(shape._element)
        _copy_rels(src.part, new.part, el)
        tree.append(el)
    return new


def build_deck(source: Path, order: list[int]):
    """Return a Presentation whose slides are `order` (1-based source numbers).

    Source slides may repeat; each occurrence becomes an independent clone.
    """
    prs = Presentation(str(source))
    original = len(prs.slides)
    built = [clone_slide(prs, n - 1) for n in order]

    ids = prs.slides._sldIdLst
    entries = list(ids)
    for entry in entries:
        ids.remove(entry)
    for entry in entries[original:]:
        ids.append(entry)

    # Drop the now-orphaned source slides from the package.
    for entry in entries[:original]:
        rid = entry.get(f"{{{NS_R}}}id")
        prs.part.drop_rel(rid)
    return prs, built


# --------------------------------------------------------------------------
# Text
# --------------------------------------------------------------------------
def _set_run_text(run_el, text: str) -> None:
    t = run_el.find(f"{{{NS_A}}}t")
    if t is None:
        t = run_el.makeelement(f"{{{NS_A}}}t", {})
        run_el.append(t)
    t.text = text
    # Keep leading/trailing spaces, which this deck uses for run-level spacing.
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")


def _fit_children(parent, tag: str, count: int, anchor_index: int = 0):
    """Make `parent` hold exactly `count` children of `tag`, cloning to grow."""
    kids = parent.findall(tag)
    if not kids:
        raise ValueError(f"no {tag} to clone in {parent.tag}")
    while len(kids) > count:
        parent.remove(kids.pop())
    while len(kids) < count:
        clone = copy.deepcopy(kids[min(anchor_index, len(kids) - 1)])
        kids[-1].addnext(clone)
        kids.append(clone)
    return kids


def set_text(shape, value) -> None:
    """Replace a shape's text, keeping the template's own formatting.

    value forms:
      "one line"                     -> a single paragraph
      ["line", "line"]               -> one paragraph per item
      ("bold lead", " and the rest") -> runs inside the first paragraph
      [("a", "b"), "c"]              -> mixed: tuples are multi-run paragraphs

    Paragraph N reuses paragraph N's formatting where it exists, otherwise the
    last paragraph's. Same rule for runs. Line breaks (<a:br/>) in the source
    are preserved only when the replacement keeps the same paragraph count.
    """
    if not shape.has_text_frame:
        raise ValueError(f"{shape.shape_name if hasattr(shape, 'shape_name') else shape.name} has no text frame")

    paras = value if isinstance(value, list) else [value]
    body = shape.text_frame._txBody
    p_els = _fit_children(body, f"{{{NS_A}}}p", len(paras))

    for p_el, para in zip(p_els, paras):
        runs = para if isinstance(para, tuple) else (para,)
        # Drop breaks and fields; we are rebuilding the run sequence.
        for tag in (f"{{{NS_A}}}br", f"{{{NS_A}}}fld"):
            for node in p_el.findall(tag):
                p_el.remove(node)
        r_els = _fit_children(p_el, f"{{{NS_A}}}r", len(runs))
        for r_el, text in zip(r_els, runs):
            _set_run_text(r_el, text)


def set_slide_text(slide, mapping: dict[int, object]) -> None:
    """Apply `set_text` by shape index, so shape names never matter."""
    shapes = list(slide.shapes)
    for idx, value in mapping.items():
        if idx >= len(shapes):
            raise IndexError(f"shape index {idx} out of range ({len(shapes)} shapes)")
        set_text(shapes[idx], value)


def delete_shapes(slide, indexes: list[int]) -> None:
    shapes = list(slide.shapes)
    for idx in sorted(indexes, reverse=True):
        el = shapes[idx]._element
        el.getparent().remove(el)


# --------------------------------------------------------------------------
# Palette and typeface
# --------------------------------------------------------------------------
def set_background(slide, hex_colour: str) -> None:
    cSld = slide._element.find(f"{{{NS_P}}}cSld")
    for old in cSld.findall(f"{{{NS_P}}}bg"):
        cSld.remove(old)
    xml = (
        f'<p:bg xmlns:p="{NS_P}" xmlns:a="{NS_A}"><p:bgPr>'
        f'<a:solidFill><a:srgbClr val="{hex_colour}"/></a:solidFill>'
        f"<a:effectLst/></p:bgPr></p:bg>"
    )
    from pptx.oxml import parse_xml

    cSld.insert(0, parse_xml(xml))


def _colour_role(node) -> str:
    """Is this srgbClr painting text, a line, or a surface?"""
    anc = node
    while anc is not None:
        tag = anc.tag.split("}")[-1]
        if tag in ("rPr", "defRPr"):
            return "text"
        if tag == "ln":
            return "line"
        anc = anc.getparent()
    return "fill"


def recolour(slide, text_map: dict[str, str], fill_map: dict[str, str]) -> None:
    """Rewrite every srgbClr on the slide, by what it paints.

    `2D1155` is the heading colour on a light slide and the surface behind white
    type on an emphasis card. Splitting by role is what lets headings stay Ink
    while surfaces become purple.
    """
    for node in slide._element.iter(f"{{{NS_A}}}srgbClr"):
        val = (node.get("val") or "").upper()
        table = text_map if _colour_role(node) == "text" else fill_map
        if val in table:
            node.set("val", table[val])


def soften_large_fills(slide, threshold_sq_in: float = 3.0) -> None:
    """Demote big Light-purple panels to Ultra-light purple.

    The source deck used one mid-tone (DDD6FE) for both hairlines and full-width
    callout bands. At Culture Amp's Purple 200 a band that size stops being an
    accent and starts being a colour block. Hairlines keep 200; anything large
    drops to 100.
    """
    for shape in slide.shapes:
        if not shape.width or not shape.height:
            continue
        if (shape.width / EMU) * (shape.height / EMU) < threshold_sq_in:
            continue
        try:
            if shape.fill.type != 1 or str(shape.fill.fore_color.rgb).upper() != PURPLE_LIGHT:
                continue
        except (TypeError, AttributeError):
            continue
        shape.fill.fore_color.rgb = RGBColor.from_string(PURPLE_UL)


def _luminance(hex_colour: str) -> float:
    """WCAG relative luminance."""
    out = []
    for i in (0, 2, 4):
        c = int(hex_colour[i : i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    r, g, b = out
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _contrast(a: str, b: str) -> float:
    la, lb = _luminance(a), _luminance(b)
    lo, hi = sorted((la, lb))
    return (hi + 0.05) / (lo + 0.05)


def _rect(shape):
    return (
        shape.left or 0,
        shape.top or 0,
        (shape.left or 0) + (shape.width or 0),
        (shape.top or 0) + (shape.height or 0),
    )


def _solid_fill(shape) -> str | None:
    try:
        if shape.fill.type != 1:
            return None
        return str(shape.fill.fore_color.rgb).upper()
    except (TypeError, AttributeError, ValueError):
        return None


def harmonise_text_contrast(slide, slide_bg: str) -> list[str]:
    """Move any unreadable run along its own ramp until it is readable.

    The source deck used one colour for two jobs: `F59E0B` is a highlight on the
    dark cards *and* a small label on the white ones. A single substitution
    cannot serve both, so after recolouring we work out what is actually behind
    each text box — the topmost filled shape beneath it in z-order that covers
    its centre, or the slide background — and check the contrast. Anything that
    fails WCAG AA (4.5:1, or 3:1 at 18pt and above) moves to the nearest member
    of its own ramp that passes, so purple text stays purple.

    Returns what it changed, so the build can report it.
    """
    shapes = list(slide.shapes)
    backdrops = [(i, _rect(s), _solid_fill(s)) for i, s in enumerate(shapes)]
    backdrops = [b for b in backdrops if b[2]]

    changes: list[str] = []
    for idx, shape in enumerate(shapes):
        if not shape.has_text_frame or not shape.text_frame.text.strip():
            continue
        x0, y0, x1, y1 = _rect(shape)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        behind = slide_bg
        for i, (bx0, by0, bx1, by1), fill in backdrops:
            if i >= idx:
                break
            if bx0 <= cx <= bx1 and by0 <= cy <= by1:
                behind = fill

        for para in shape.text_frame.paragraphs:
            for run in para.runs:
                try:
                    if run.font.color is None or run.font.color.type != 1:
                        continue
                    current = str(run.font.color.rgb).upper()
                except (TypeError, AttributeError, ValueError):
                    continue

                size = run.font.size.pt if run.font.size else 12.0
                # Display type gets latitude: the dimmed ladder rungs that mean
                # "not this one" are deliberately faint, and raising them to AA
                # would erase the signal. But in this design de-emphasis is
                # always pale type on a *white* card — a dark card always means
                # "this is the one that matters". So a dark ground still has to
                # clear 3:1, however big the type, until it is large enough to be
                # unambiguously decorative, like the watermark numeral on a
                # divider.
                # No exemption covers being invisible. A watermark can be quiet,
                # but if it has vanished into its own panel that is a collision,
                # not a decision.
                if _contrast(current, behind) >= INVISIBLE_BELOW:
                    if size >= DECORATIVE_TYPE_PT:
                        continue
                    if size >= DISPLAY_TYPE_PT and _luminance(behind) > EMPHASIS_MAX_LUM:
                        continue

                bold = bool(run.font.bold)
                if size >= DECORATIVE_TYPE_PT:
                    # Pure decoration: rescuing it only has to make it visible
                    # again, never make it shout.
                    need = 1.8
                elif size >= DISPLAY_TYPE_PT:
                    need = 3.0
                else:
                    need = 3.0 if (size >= 18 or (size >= 14 and bold)) else 4.5
                if _contrast(current, behind) >= need:
                    continue

                ramp = RAMP_PURPLE if current in RAMP_PURPLE else RAMP_NEUTRAL
                if current not in ramp:
                    ramp = RAMP_NEUTRAL
                passing = [c for c in ramp if _contrast(c, behind) >= need]
                if not passing:
                    continue

                # Which way was the designer going? If the run was already on the
                # readable side of its background and merely too timid, move it
                # further the same way, as little as possible, so an accent stays
                # an accent. If it was on the wrong side entirely — Ink on a
                # bright purple badge — cross over and take the clearest option,
                # because a minimal crossing lands on something washed out.
                target = _luminance(current)
                bg_lum = _luminance(behind)

                if size >= DECORATIVE_TYPE_PT:
                    # Decoration wants the quietest treatment that still shows.
                    pick = min(passing, key=lambda c: _contrast(c, behind))
                elif _contrast(current, behind) < INVISIBLE_BELOW:
                    # The run was indistinguishable from its ground, so there is
                    # no "direction the designer was going" to preserve. Go for
                    # the clearest option — this is the active ladder rung, which
                    # is the loudest thing on its card, not the quietest.
                    pick = max(passing, key=lambda c: _contrast(c, behind))
                else:
                    lighter = target > bg_lum
                    same_side = [
                        c for c in passing if (_luminance(c) > bg_lum) == lighter
                    ]
                    if same_side:
                        pick = min(same_side, key=lambda c: abs(_luminance(c) - target))
                    else:
                        pick = max(passing, key=lambda c: _contrast(c, behind))
                run.font.color.rgb = RGBColor.from_string(pick)
                changes.append(
                    f"{shape.name}: {current}->{pick} on {behind} "
                    f"({run.text[:28]!r})"
                )
    return changes


def separate_touching_fills(slide) -> None:
    """Stop a shape disappearing into the shape behind it.

    Making purple the emphasis surface creates collisions the source never had:
    a badge that was amber on a near-black card is now purple on a purple card.
    For every filled shape sitting inside another, if the two fills are
    effectively the same colour, the front one steps to the other end of the
    ramp — white on an emphasis surface, emphasis on a light one. The threshold
    is deliberately tight: a pale inset on a white card is a quiet panel doing
    its job, not a collision, and forcing those to purple shouts over the card.
    """
    shapes = list(slide.shapes)
    filled = [(i, _rect(s), _solid_fill(s), s) for i, s in enumerate(shapes)]
    filled = [f for f in filled if f[2]]

    for idx, (i, (x0, y0, x1, y1), fill, shape) in enumerate(filled):
        behind = None
        for j, (bx0, by0, bx1, by1), bfill, _ in filled[:idx]:
            # strictly containing, and not the same shape
            if bx0 <= x0 and by0 <= y0 and bx1 >= x1 and by1 >= y1:
                if (bx1 - bx0) * (by1 - by0) > (x1 - x0) * (y1 - y0):
                    behind = bfill
        if behind is None or _contrast(fill, behind) >= SAME_FILL_BELOW:
            continue
        replacement = WHITE if _luminance(behind) <= EMPHASIS_MAX_LUM else EMPHASIS
        shape.fill.fore_color.rgb = RGBColor.from_string(replacement)


def fix_panel_accents(slide) -> None:
    """Keep the divider panel's edge stripe visible.

    The source panels were two purples: a body and a lighter edge stripe. Both
    map to Bright purple, which erases the stripe. Anything tall and thin becomes
    Mid purple so the edge reads again.
    """
    for shape in slide.shapes:
        if not shape.width or not shape.height:
            continue
        if shape.width / EMU > 0.25 or shape.height / EMU < 3.5:
            continue
        try:
            if shape.fill.type != 1 or str(shape.fill.fore_color.rgb).upper() != EMPHASIS:
                continue
        except (TypeError, AttributeError):
            continue
        shape.fill.fore_color.rgb = RGBColor.from_string(PURPLE_MID)


def retype(slide) -> None:
    """Arial Black and Calibri become Inter. Courier New stays (it means code)."""
    swap = {"Arial Black": "Inter", "Calibri": "Inter", "Aptos": "Inter"}
    for tag in ("latin", "ea", "cs"):
        for node in slide._element.iter(f"{{{NS_A}}}{tag}"):
            name = node.get("typeface")
            if name in swap:
                node.set("typeface", swap[name])


# --------------------------------------------------------------------------
# Branding
# --------------------------------------------------------------------------
def restyle_branding(
    slide,
    kind: str,
    wordmark: dict[str, Path],
    corner: dict[str, Path],
    corner_variant: str | None = None,
) -> None:
    """Swap the Tech Council wordmark and corner mark for Culture Amp's.

    Recognises them by geometry: the wordmark is the ~2.35in x 0.53in picture at
    the top left, the corner mark the 0.45in square at the bottom right.

    `corner_variant` overrides the corner mark's colour, for the one light slide
    whose bottom-right corner sits on top of a purple panel.
    """
    variant = "white" if kind == "emphasis" else "colour"
    corner_v = corner_variant or variant
    to_remove, add_wordmark, add_corner = [], False, False

    for shape in slide.shapes:
        if shape.shape_type != 13:  # PICTURE
            continue
        w, h = shape.width / EMU, shape.height / EMU
        if 2.0 < w < 2.7 and 0.4 < h < 0.7:
            to_remove.append(shape)
            add_wordmark = True
        elif 0.3 < w < 0.6 and 0.3 < h < 0.6:
            to_remove.append(shape)
            add_corner = True

    for shape in to_remove:
        shape._element.getparent().remove(shape._element)

    if add_wordmark:
        # The official horizontal lockup is 6.708:1, cropped to its own ink.
        width = 2.30
        slide.shapes.add_picture(
            str(wordmark[variant]),
            Inches(0.50),
            Inches(0.50),
            width=Inches(width),
            height=Inches(width / WORDMARK_ASPECT),
        )
    if add_corner:
        # The enso mark, 1.006:1.
        height = 0.36
        slide.shapes.add_picture(
            str(corner[corner_v]),
            Inches(9.20),
            Inches(5.00),
            width=Inches(height * MARK_ASPECT),
            height=Inches(height),
        )


# --------------------------------------------------------------------------
# QA
# --------------------------------------------------------------------------
# Inter is about 8% wider than the Calibri the source deck was set in, so copy
# that fitted before can overflow now. These are Inter's own advance widths at
# 1pt, averaged over the character classes that matter, measured from the
# published metrics — good to a few percent, which is all a warning needs.
_WIDE = set("MWmw@%&")
_NARROW = set("ijltfIr.,;:'\"|!()[]-")


def _text_width_pt(text: str, size_pt: float, bold: bool, mono: bool) -> float:
    if mono:
        return len(text) * size_pt * 0.600  # Courier New advance is fixed
    total = 0.0
    for ch in text:
        if ch == " ":
            total += 0.260
        elif ch in _NARROW:
            total += 0.300
        elif ch in _WIDE:
            total += 0.860
        elif ch.isupper() or ch.isdigit():
            total += 0.620
        else:
            total += 0.530
    return total * size_pt * (1.035 if bold else 1.0)


def overflow_report(prs, slack: float = 1.06) -> list[str]:
    """Flag every text box whose copy will not fit its frame.

    Estimates wrapped line count from Inter's advance widths and compares the
    stack height against the frame, allowing `slack` for the source deck's own
    tolerance. Warnings, not errors: a box with autofit or a deliberate overhang
    is fine. Anything listed here is worth looking at in the render.
    """
    problems: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        for shape in slide.shapes:
            if not shape.has_text_frame or not shape.width or not shape.height:
                continue
            # A sliver of a box holds a single glyph — a chevron between cards,
            # a tick. Wrapping maths on those is meaningless and always "fails".
            if shape.width / EMU < 0.45:
                continue
            frame = shape.text_frame
            if not frame.text.strip():
                continue
            inset = (frame.margin_left or 0) + (frame.margin_right or 0)
            avail_pt = max((shape.width - inset) / EMU * 72.0, 1.0)
            stack_pt, wrapped = 0.0, False
            for para in frame.paragraphs:
                runs = para.runs
                if not runs:
                    continue
                size = max(
                    (r.font.size.pt for r in runs if r.font.size),
                    default=(para.font.size.pt if para.font.size else 12.0),
                )
                bold = any(r.font.bold for r in runs)
                mono = any((r.font.name or "") == "Courier New" for r in runs)
                text = "".join(r.text for r in runs)
                width = _text_width_pt(text, size, bold, mono)
                lines = max(1, -(-int(width) // int(avail_pt)) if avail_pt else 1)
                if lines > 1:
                    wrapped = True
                stack_pt += lines * size * 1.22  # Inter's default line height
            limit = shape.height / EMU * 72.0 * slack
            if stack_pt > limit and wrapped:
                problems.append(
                    f"slide {i}: {shape.name} needs ~{stack_pt:.0f}pt in "
                    f"{limit:.0f}pt — {frame.text[:64]!r}"
                )
    return problems


BANNED = re.compile(
    r"tech council|techcouncil|\bTCA\b|tca[- ]habit|Gadigal|Eora|"
    r"habit tracker|streak|Codex|Jade Loyzaga|Canva|carers|parental leave",
    re.I,
)


def audit(prs) -> list[str]:
    """Every reason this deck is not finished."""
    problems: list[str] = []
    for i, slide in enumerate(prs.slides, 1):
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue
            text = shape.text_frame.text
            for hit in BANNED.findall(text):
                problems.append(f"slide {i}: banned term {hit!r} in {text[:70]!r}")
            for para in shape.text_frame.paragraphs:
                for run in para.runs:
                    name = run.font.name
                    if name and name not in ("Inter", "Courier New"):
                        problems.append(f"slide {i}: font {name!r} in {run.text[:40]!r}")
        for node in slide._element.iter(f"{{{NS_A}}}srgbClr"):
            val = (node.get("val") or "").upper()
            if val in TEXT_ON_LIGHT and val != WHITE:
                problems.append(f"slide {i}: un-mapped source colour {val}")
    return problems
