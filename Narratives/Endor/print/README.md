# Endor Protocol · print edition

`Endor_Protocol_Print_Edition.docx` is the standalone Word manuscript of the piece,
set for a 6 × 9 inch trim with no interior bleed (the same trim as *Using This Matter*).
36 pages. The three book faces are embedded in the file.

## What is printed word for word

The epigraph, the prologue, the eight chapters, the ten marginal notes, the turn,
Alex's opening and her release, the coda, and the back matter. The build is checked
against `../index.html`, `../js/gloss.js` and `../js/chamber.js`.

## What had to be translated for paper

| On the screen | On the page |
| --- | --- |
| the clock draining in the corner | a clock in the corner of every leaf of the account, 8:00 down to 0:00 |
| notes that open at a touch | footnotes |
| the name gate in Chapter III | a ruled line to write her name on |
| the long held black | a black page |
| the turn, one line at a time | one black page, read whole |
| *Take the chair* | turning the leaf |
| the live chamber | a screenplay in six movements |
| the header that stays for the length of the room | the running head of the chamber's pages |
| the recording light going dark | the running head changes on the next leaf |

In the screenplay, Alex's opening and her last two lines are the authored ones.
Her lines in between were written for this edition, inside the chamber's own
instruction. The lines of the one in the chair are ruled and left empty.

## Rebuilding

```
node render_art.js            # plates, clocks and sigil, struck from ../index.html
node build_print_edition.js   # binds the manuscript, then runs finish_manuscript.py
```

Needs `docx` (npm), `playwright`, `python3`, and the fonts in `book/assets/fonts`.
Every word of the edition lives in `build_print_edition.js`. Edit it there and rebuild.
