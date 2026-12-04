# Endor Protocol · print edition

The story set as a plain, traditional piece of fiction for paper: a serif page,
running prose, chapters, no apparatus. Two files carry the same words.

| File | For | Page |
| --- | --- | --- |
| `Endor_Protocol_Print_Edition.docx` | a printer or a bound proof | 6 × 9 in, no interior bleed, 29 pages |
| `Endor_Protocol_Reading_Copy_Letter.docx` | printing at home and handing to a reader | US Letter, larger type, 27 pages |

The book faces (Crimson Pro, Cormorant Garamond) are embedded in both.

## What is the authors' text

The epigraph, the prologue, the eight chapters, the notes on the scripture and
the author notes come from the screen (`../index.html`, `../js/gloss.js`).
For print only, the prologue and chapters were given an editorial pass. The
live piece is untouched. The changes:

- **Continuity.** She has not wept since her wedding, so "you cry in the car" is
  now the trade's rule and hers is the harder one. The witness "said nothing" in
  the prologue but speaks her name in Chapter III; the prologue now says he spoke
  once. The turn said "the binder was yours", but the binder is her training
  binder; it is the file that was his. Chapter VI said she spoke "none of this
  aloud" after a page of her speaking. One binder, not "binders"; the cold coffee
  is on the table from Chapter I.
- **Arithmetic and record.** The son is named eight days after the strike, not
  nine. The hand wrote for forty-four years, not forty-five. The fourteen weeks
  come two years after the killing, not straight after it. A clock with hands
  reads eight minutes to the hour. Jesus weeps before the crowd speaks, as in
  John 11. Mary is "newly with child", which is what Luke gives. The claim that
  he never spoke publicly of the Shah's prisons is dropped.
- **Repetition.** Chapter V no longer retells the prologue's dates line for line,
  and a few repeated turns of phrase are varied.

## What was written for paper

- **The chamber.** On the screen the last room is a live conversation: the reader
  takes the chair and Alex answers whatever is said to her. Here it is written out
  as a scene, one such conversation, imagined. Alex's opening and her last two
  lines are the ones the live room always uses. Her lines in between follow the
  chamber's own instruction. Everything the old man says is invented for this
  edition. The facts he stands on are the account's (the Shah's prisons, the arm,
  the hand, the poems, the house, the wife of sixty-two years). What he remembers
  of the prison corridor is imagined. The verse he recites is Saadi, from the
  Golestan, in a plain rendering made here; the prayer and the passage on the
  barrier behind the dead are the Quran (2:156 and 23:99-100), paraphrased.
- **The second leaf of the turn**, which tells the reader that online they would
  answer her themselves, and that on paper their answers have been made the way
  the Protocol makes anything. It replaces an explanatory note, so the story does
  not have to stop to explain itself.
- **The closing words**, shortened.
- **A Note on the Text**, at the back, which says the same thing plainly.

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
