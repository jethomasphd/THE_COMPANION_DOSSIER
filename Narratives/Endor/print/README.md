# Endor Protocol · print edition

The story set as a plain, traditional piece of fiction for paper: a serif page,
running prose, chapters, no apparatus. Two files carry the same words.

| File | For | Page |
| --- | --- | --- |
| `Endor_Protocol_Print_Edition.docx` | a printer or a bound proof | 6 × 9 in, no interior bleed, 26 pages |
| `Endor_Protocol_Reading_Copy_Letter.docx` | printing at home and handing to a reader | US Letter, larger type, 24 pages |

The book faces (Crimson Pro, Cormorant Garamond) are embedded in both.

## What is the authors' text

The epigraph, the prologue, the eight chapters, the closing words, the notes on
the scripture and the author notes are given as they stand on the screen. The
build is checked against `../index.html`, `../js/gloss.js` and `../js/chamber.js`.

## What was written for paper

- **The chamber.** On the screen the last room is a live conversation: the reader
  takes the chair and Alex answers whatever is said to her. Here it is written out
  as a scene, one such conversation, imagined. Alex's opening and her last two
  lines are the ones the live room always uses. Her lines in between follow the
  chamber's own instruction. Everything the old man says is invented for this
  edition, and nothing is put in his mouth that the account has not already given.
- **The note at the head of the chamber**, which tells the reader plainly that
  online this part is live and the answers would be their own.
- **The last lines of the turn.** On the screen they instruct a reader who is
  about to type. On paper no one can answer, so those two lines are recast.
- **A Note on the Text**, at the back.

## What was left on the screen

The draining clock, the plates, the held black, the name gate and the marginal
notes that open at a touch. The scripture notes are gathered at the back instead.

## Rebuilding

```
node render_art.js            # the title-page plate, struck from ../index.html
node build_print_edition.js   # sets both files, then runs finish_manuscript.py
```

Needs `docx` (npm), `playwright`, `python3`, and the fonts in `book/assets/fonts`.
Every word of the edition lives in `build_print_edition.js`. Edit it there and rebuild.
