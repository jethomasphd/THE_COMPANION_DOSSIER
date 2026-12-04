#!/usr/bin/env python3
"""
ENDOR PROTOCOL · print edition · finishing

The docx library embeds each font file as a face of its own. Word wants
the italic of a family seated inside that family, as its italic, or it
slants the roman by machine and the page goes wrong. This script does the
seating, and two smaller pieces of housekeeping:

  1. Folds every "<Family> @italic" entry in the font table into its
     parent family as <w:embedItalic>, and removes the stray entry.
  2. Writes the font keys in capitals and puts the hyphenation settings
     where the schema wants them, so the package validates clean.
  3. Tells Word to keep the embedded faces when the file is saved again.
  4. Rewrites the package without folder entries, which some cloud
     co-editing services refuse.

Standard library only. Called by build_print_edition.js; safe to run twice.

    python3 finish_manuscript.py Endor_Protocol_Print_Edition.docx
"""

import re
import sys
import zipfile
from pathlib import Path


def seat_italics(font_table: str) -> tuple[str, int]:
    """Move each '@italic' face into its parent family as embedItalic."""
    seated = 0
    pattern = re.compile(
        r'<w:font w:name="([^"]+) @italic">.*?'
        r'<w:embedRegular (r:id="[^"]+" w:fontKey="[^"]+")/></w:font>',
        re.S,
    )
    for match in list(pattern.finditer(font_table)):
        family, attrs = match.group(1), match.group(2)
        parent = re.search(
            r'(<w:font w:name="' + re.escape(family) + r'">.*?<w:embedRegular [^>]*/>)',
            font_table,
            re.S,
        )
        if not parent:
            print(f"  ! no parent family for {family} italic, left as it was")
            continue
        font_table = font_table.replace(match.group(0), "")
        font_table = font_table.replace(
            parent.group(1), parent.group(1) + f"<w:embedItalic {attrs}/>"
        )
        seated += 1
    # The schema wants the key in capitals. The key itself is unchanged.
    font_table = re.sub(
        r'w:fontKey="(\{[0-9a-fA-F-]+\})"',
        lambda m: 'w:fontKey="' + m.group(1).upper() + '"',
        font_table,
    )
    return font_table, seated


def order_hyphenation(settings: str) -> str:
    """The hyphenation settings belong before evenAndOddHeaders."""
    found = re.findall(
        r"<w:(?:autoHyphenation|consecutiveHyphenLimit|hyphenationZone|doNotHyphenateCaps)[^>]*/>",
        settings,
    )
    if not found or "<w:evenAndOddHeaders" not in settings:
        return settings
    for element in found:
        settings = settings.replace(element, "", 1)
    return settings.replace(
        "<w:evenAndOddHeaders", "".join(found) + "<w:evenAndOddHeaders", 1
    )


def keep_fonts_on_save(settings: str) -> str:
    """Add <w:embedTrueTypeFonts/> where the schema expects it."""
    if "<w:embedTrueTypeFonts" in settings:
        return settings
    if "<w:displayBackgroundShape/>" in settings:
        return settings.replace(
            "<w:displayBackgroundShape/>",
            "<w:displayBackgroundShape/><w:embedTrueTypeFonts/>",
            1,
        )
    return re.sub(r"(<w:settings[^>]*>)", r"\1<w:embedTrueTypeFonts/>", settings, count=1)


def finish(path: Path) -> None:
    with zipfile.ZipFile(path) as src:
        entries = [(info, src.read(info.filename)) for info in src.infolist()]

    out = []
    seated = 0
    for info, data in entries:
        if info.filename.endswith("/"):
            continue  # folder entry, dropped
        if info.filename == "word/fontTable.xml":
            text, seated = seat_italics(data.decode("utf-8"))
            data = text.encode("utf-8")
        elif info.filename == "word/settings.xml":
            text = order_hyphenation(keep_fonts_on_save(data.decode("utf-8")))
            data = text.encode("utf-8")
        out.append((info.filename, data))

    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as dst:
        # The content types part leads the package, as Word writes it.
        out.sort(key=lambda item: (item[0] != "[Content_Types].xml", item[0]))
        for name, data in out:
            dst.writestr(name, data)

    print(f"finished {path.name}   {seated} italic faces seated, "
          f"{path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else (
        Path(__file__).parent / "Endor_Protocol_Print_Edition.docx"
    )
    finish(target)
