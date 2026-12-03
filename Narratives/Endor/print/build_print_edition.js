/* ═══════════════════════════════════════════════════════════════
   ENDOR PROTOCOL · print edition · the manuscript

   Builds Endor_Protocol_Print_Edition.docx: a standalone Word
   manuscript of the piece, set for a 6 x 9 inch trim with no interior
   bleed, the same trim as USING THIS MATTER.

   What is printed word for word, from ../index.html and ../seed.md:
     the epigraph, the prologue, the eight chapters, the marginalia,
     the turn, Alex's opening and her release, the coda, the back matter.

   What had to be translated, because a page is not a screen:
     the clock        rides in the corner of the page and drains
     the marginalia   stand at the foot of the page as notes
     the name gate    is a ruled line in Chapter III
     the held black   is a black page
     the turn         is one black page, read whole
     the chamber      is a screenplay. Her part is written. The part
                      of the one in the chair is left ruled and empty.

   Run:   node render_art.js && node build_print_edition.js
   Needs: docx (npm), python3, and the three book faces in
          ../../../book/assets/fonts
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = require('docx');

const HERE = __dirname;
const ART = path.join(HERE, 'art');
const FONTS = path.join(HERE, '..', '..', '..', 'book', 'assets', 'fonts');
const OUT = path.join(HERE, 'Endor_Protocol_Print_Edition.docx');

/* ── The type and the page ──────────────────────────────────────── */

const BOOK = 'Crimson Pro';            // the prose
const DISPLAY = 'Cormorant Garamond';  // titles
const MONO = 'IBM Plex Mono';          // the system's voice
const INK = '000000';
const BLOOD = '7A1F1F';                // used once, for the recording light

const IN = 1440;                       // twips to the inch
const PAGE_W = 6 * IN, PAGE_H = 9 * IN;
const MARGIN = { top: 1.0 * IN, bottom: 0.85 * IN, left: 0.75 * IN, right: 0.75 * IN,
                 header: 0.42 * IN, footer: 0.45 * IN, gutter: 0 };
const TEXT_W = PAGE_W - MARGIN.left - MARGIN.right;   // 4.5 inches

const BODY_PT = 11.5, LEAD_PT = 15.5;
const hp = function (pt) { return Math.round(pt * 2); };     // half points
const tw = function (pt) { return Math.round(pt * 20); };    // twips

/* ── Small machinery ────────────────────────────────────────────── */

// Typographic apostrophes for the press. The source is typed straight.
function curl(s) { return String(s).replace(/'/g, '’'); }

function run(text, o) {
  o = o || {};
  return new D.TextRun({
    text: curl(text),
    font: o.font || BOOK,
    size: hp(o.pt || BODY_PT),
    italics: !!o.italic,
    bold: !!o.bold,
    color: o.color || INK,
    characterSpacing: o.track ? tw(o.track) : undefined,
    allCaps: o.caps ? true : undefined,
    smallCaps: o.smallCaps ? true : undefined,
    shading: o.fill ? { type: D.ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined
  });
}

// *italic* and {fn:key}. Nothing else. The prose is plain.
const footnoteOrder = [];
function rich(text, o) {
  o = o || {};
  const out = [];
  const re = /(\*[^*]+\*|\{fn:[a-z0-9]+\})/g;
  String(text).split(re).forEach(function (piece) {
    if (!piece) return;
    if (piece.charAt(0) === '*') {
      out.push(run(piece.slice(1, -1), Object.assign({}, o, { italic: !o.italic })));
    } else if (piece.indexOf('{fn:') === 0) {
      footnoteOrder.push(piece.slice(4, -1));
      out.push(new D.FootnoteReferenceRun(footnoteOrder.length));
    } else {
      out.push(run(piece, o));
    }
  });
  return out;
}

function img(name, inches, hInches) {
  return new D.ImageRun({
    type: 'png',
    data: fs.readFileSync(path.join(ART, name)),
    transformation: { width: Math.round(inches * 96), height: Math.round((hInches || inches) * 96) }
  });
}

const EXACT = D.LineRuleType.EXACT, ATLEAST = D.LineRuleType.AT_LEAST;
const CENTER = D.AlignmentType.CENTER, LEFT = D.AlignmentType.LEFT,
      RIGHT = D.AlignmentType.RIGHT, JUSTIFY = D.AlignmentType.JUSTIFIED;

function para(children, o) {
  o = o || {};
  return new D.Paragraph({
    children: children,
    heading: o.heading,
    alignment: o.align || LEFT,
    spacing: {
      before: tw(o.before || 0), after: tw(o.after || 0),
      line: tw(o.lead || LEAD_PT), lineRule: o.rule || EXACT
    },
    indent: { left: o.left || 0, right: o.right || 0, firstLine: o.first || 0 },
    border: o.border,
    keepNext: !!o.keepNext,
    keepLines: !!o.keepLines,
    pageBreakBefore: !!o.pageBreak,
    tabStops: o.tabs
  });
}

function gap(pt) { return para([run('', { pt: 2 })], { lead: pt, rule: EXACT }); }
function hair(space) {
  return { style: D.BorderStyle.SINGLE, size: 4, color: INK, space: space === undefined ? 6 : space };
}

/* ── The book hand: prose paragraphs ────────────────────────────── */

const INDENT = tw(BODY_PT * 1.4);

// Classic book setting, as on the screen: justified, indented, no space
// between. The first paragraph of a chapter stands flush under a raised
// initial.
function prose(text, o) {
  o = o || {};
  return para(rich(text), { align: JUSTIFY, first: o.flush ? 0 : INDENT, before: o.before, after: o.after,
    keepNext: !!o.keepNext });
}
function opening(text) {
  const t = curl(text);
  // An overhanging capital leaves a gap after itself at this size. Close it.
  const tuck = { T: -2.2, L: -0.8 }[t.charAt(0)] || -0.2;
  const kids = [run(t.charAt(0), { font: DISPLAY, pt: 30, track: tuck })].concat(rich(t.slice(1)));
  return para(kids, { align: JUSTIFY, rule: ATLEAST, before: 2 });
}
function stamp(text) {
  return para([run(text, { italic: true, pt: 15 })], { align: CENTER, lead: 20, after: 6, keepNext: true });
}
function vow(text) {
  return para([run(text, { italic: true, pt: 14.5 })], { align: CENTER, lead: 20, before: 13, after: 13 });
}
function sep() {
  return para([run('·   ·   ·', { pt: 12 })], { align: CENTER, before: 14, lead: 14 });
}
function mono(text, o) {
  o = o || {};
  return para([run(text, { font: MONO, pt: o.pt || 7.5, italic: o.italic, caps: o.caps, track: o.track, color: o.color })],
    { align: o.align || CENTER, lead: o.lead || 12, before: o.before, after: o.after,
      left: o.left, right: o.right, keepNext: o.keepNext, border: o.border });
}

function chapterHead(num, title, plate) {
  const out = [];
  if (num) {
    out.push(para([run(num, { font: DISPLAY, pt: 9, caps: true, track: 3.2 })],
      { align: CENTER, lead: 13, before: 4, keepNext: true }));
  }
  out.push(new D.Paragraph({
    heading: D.HeadingLevel.HEADING_1,
    alignment: CENTER,
    children: [new D.TextRun({ text: title })]
  }));
  if (plate) {
    out.push(para([img(plate, 1.0)], { align: CENTER, rule: ATLEAST, lead: 12, before: 8, after: 12, keepNext: true }));
  } else {
    out.push(gap(10));
  }
  return out;
}

/* ── The marginalia, standing at the foot of the page ───────────── */

const NOTES = {
  endor: ['1 Samuel 28', 'The woman at Endor',
    'King Saul is about to fight a battle he expects to lose, and God has stopped answering him. So he puts on a disguise, goes at night to a woman who speaks with the dead, and asks her to bring up the prophet Samuel. She does. Samuel comes up angry at being disturbed and tells Saul he will die tomorrow. It is the one place in scripture where the dead are called back and made to answer questions, and it is where this story takes its name.'],
  witnesses: ['1 Samuel 28:8', 'The two who said nothing',
    'Saul did not go into that dark alone. Two of his men went with him, stood there, and watched a king call up the dead. Scripture keeps no record of their names and gives them no lines. They only watch. For the first eight minutes of this account, that is who you are meant to think you are.'],
  witnesses2: ['1 Samuel 28:8', 'The two who said nothing',
    'The same two men the Prologue closes on. See the note there.'],
  hannah: ['1 Samuel 1:12', 'Hannah at the temple',
    'Hannah could not have a child. She prayed at the temple with her lips moving and no sound coming out of her, and the priest watching from across the room assumed she was drunk. She was not. She was asking for a son. It is scripture’s picture of a prayer so private that from outside it looks like something else entirely.'],
  lazarus: ['John 11:35', 'Jesus at the tomb',
    'His friend Lazarus had been dead four days. Standing outside the tomb, before He called him back out, Jesus wept, and the people watching said, behold how He loved him. Jesus wept is the shortest verse in the Bible. It is the one time the dead are called back by someone who is grieving rather than someone who wants something.'],
  whirlwind: ['Job 38:4', 'Job and the whirlwind',
    'Job loses his children, his health, and everything he owns, and demands that God explain why. God answers out of a storm, and the answer is not an answer. It is a question back: where wast thou when I laid the foundations of the earth. Job asked to understand and was handed the size of what he does not.'],
  slay: ['Job 13:15', 'Though he slay me',
    'Still refusing to curse God, Job says: though he slay me, yet will I trust in him. It is not a comfort and it is not resignation. It is a decision to keep faith with something that may well destroy you, made before you know which way it will go. Alex has not been able to put the line down all week.'],
  formed: ['Jeremiah 1:5', 'Before I formed thee',
    'God tells Jeremiah: before I formed thee in the belly I knew thee. It gets stitched onto nursery walls as a promise that a child was wanted before it ever arrived. Alex, two months along and good at a thing she never chose to be good at, hears it the other way: as a shaping decided before anyone could agree to it.'],
  magnificat: ['Luke 1:52', 'Mary’s song',
    'Newly pregnant, Mary sings that God has put down the mighty from their seats and lifted up the lowly. It is the most political song in the Bible, sung by a young woman about the child she is carrying. Alex is also two months along. In her story the mighty do not stay down, and she is the one sent in to meet the one coming back up.'],
  gethsemane: ['Matthew 26:36', 'The garden at Gethsemane',
    'The night before He was killed, Jesus went into a garden to pray and asked His closest friends to stay awake with Him. Three times He came back and found them asleep. The third time He did not rebuke them. He said, sleep now, the hour is here. Staying awake with someone is the smallest thing a person can be asked for, and they still could not do it.'],
  atonement: ['Leviticus 16', 'No one above the priest',
    'Once a year the high priest went alone behind the curtain and made atonement for the whole people, himself included. However far up the order you stood, there was someone above you, and there was a rite that made it right again. Alex is the one who goes in. There is no one above her tonight, and there is no rite for what she is about to do.']
};

function buildFootnotes() {
  const notes = {};
  footnoteOrder.forEach(function (key, i) {
    const n = NOTES[key];
    if (!n) throw new Error('No note for mark: ' + key);
    notes[i + 1] = {
      children: [new D.Paragraph({
        alignment: JUSTIFY,
        spacing: { before: tw(3), after: 0, line: tw(11.5), lineRule: EXACT },
        children: [
          run(' ' + n[0], { font: MONO, pt: 6.6, caps: true, track: 0.5 }),
          run('  ·  ', { pt: 8.6 }),
          run(n[1] + '. ', { pt: 8.6, italic: true }),
          run(n[2], { pt: 8.6 })
        ]
      })]
    };
  });
  return notes;
}

/* ── Running heads, the clock, the folio ────────────────────────── */

const TAB_HEAD = [{ type: D.TabStopType.RIGHT, position: TEXT_W }];

// The clock rides in the corner of the page, as it rides in the corner of
// the screen. It is a picture of the clock on her wall.
function clockRuns(minutes) {
  return [run(minutes + ':00  ', { font: MONO, pt: 6.6 }), img('clock-' + minutes + '.png', 0.34)];
}
function headRunning(title, minutes) {
  const kids = [
    run('The Account of Endor' + (title ? '   ·   ' + title : ''), { font: MONO, pt: 6.2, caps: true, track: 1.3 }),
    new D.TextRun({ children: [new D.Tab()] })];
  return new D.Header({ children: [para(minutes === null ? kids : kids.concat(clockRuns(minutes)),
    { tabs: TAB_HEAD, rule: ATLEAST, lead: 10 })] });
}
function headOpening(minutes) {
  return new D.Header({ children: [para(minutes === null ? [run('')] : clockRuns(minutes),
    { align: RIGHT, rule: ATLEAST, lead: 10 })] });
}
function folio() {
  return new D.Footer({ children: [para(
    [new D.TextRun({ children: [D.PageNumber.CURRENT], font: BOOK, size: hp(9), characterSpacing: tw(1) })],
    { align: CENTER, lead: 12 })] });
}
const NOTHING_H = function () { return new D.Header({ children: [para([run('')], { lead: 10 })] }); };
const NOTHING_F = function () { return new D.Footer({ children: [para([run('')], { lead: 10 })] }); };

// The chamber's own header. It holds both identities in view for the
// length of the room, on the page as on the screen.
function headChamber(recording) {
  const bar = run('██████████', { font: MONO, pt: 6.4, fill: INK });
  const slug = function (t, border) {
    return para([run(t, { font: MONO, pt: 6.2, track: 0.3 })],
      { align: CENTER, lead: 9.4, border: border, after: border ? 0 : 0 });
  };
  return new D.Header({ children: [
    para([
      run(recording ? '●' : '○', { font: DISPLAY, pt: 8.5, color: recording ? BLOOD : INK }),
      run(recording ? '  recording' : '  recording stopped', { font: MONO, pt: 6.4, caps: true, track: 1.4 }),
      new D.TextRun({ children: [new D.Tab()] }),
      bar,
      run('  subject', { font: MONO, pt: 6.4, caps: true, track: 1.4 })
    ], { tabs: [{ type: D.TabStopType.RIGHT, position: TEXT_W }], lead: 11, after: 3 }),
    slug('in the chair: supreme leader of iran, 1989 to 2026'),
    slug('killed 28 february 2026, tehran  ·  rendered, the third spring  ·  asking: alex',
      { bottom: hair(5) })
  ] });
}

function section(children, o) {
  o = o || {};
  const props = {
    type: o.type || D.SectionType.NEXT_PAGE,
    page: {
      size: { width: PAGE_W, height: PAGE_H },
      margin: o.margin || MARGIN,
      pageNumbers: o.roman
        ? { start: o.start, formatType: D.NumberFormat.LOWER_ROMAN }
        : undefined
    },
    titlePage: !!o.first
  };
  const sec = { properties: props, children: children };
  sec.headers = { default: o.header || NOTHING_H() };
  sec.footers = { default: o.footer || NOTHING_F() };
  if (o.first) {
    sec.headers.first = o.first;
    sec.footers.first = o.footer || NOTHING_F();
  }
  return sec;
}

/* ═══════════════════════════════════════════════════════════════
   THE FRONT OF THE BOOK
   ═══════════════════════════════════════════════════════════════ */

const AUTHORS = 'Elizabeth Sparano, MA   &   Jacob E. Thomas, MA, PhD';

const titlePage = [
  gap(64),
  para([img('plate-front.png', 2.05)], { align: CENTER, rule: ATLEAST, lead: 12, after: 30 }),
  para([run('Endor Protocol', { font: DISPLAY, pt: 25, caps: true, track: 3.4 })], { align: CENTER, lead: 34 }),
  para([run('An account in eight minutes', { italic: true, pt: 13 })], { align: CENTER, lead: 20, before: 8, after: 26 }),
  para([run('', { pt: 2 })], { lead: 4, left: 2.0 * IN, right: 2.0 * IN, border: { bottom: hair(0) } }),
  para([run(AUTHORS, { font: MONO, pt: 7.2, caps: true, track: 1 })], { align: CENTER, lead: 12, before: 26 }),
  para([run('Austin, Texas', { font: MONO, pt: 7.2, caps: true, track: 1 })], { align: CENTER, lead: 12, before: 6 })
];

const small = function (t, o) {
  o = o || {};
  return para(rich(t, { pt: 9, italic: o.italic }), { lead: 12.5, after: o.after === undefined ? 9 : o.after, align: LEFT });
};
const imprintPage = [
  gap(236),
  para([run('Endor Protocol', { font: DISPLAY, pt: 11, caps: true, track: 1.6 })], { lead: 14 }),
  small('An account in eight minutes', { italic: true, after: 0 }),
  small(AUTHORS.replace(/\s+&\s+/, ' & ')),
  small('This is a work of fiction. The man at its center is a displacement, never a portrait: an offset of a real figure, never the figure. The Protocol, the chamber, and the woman sent into it are inventions.'),
  small('This account was made to be opened on a screen, where its last room is live. How it was carried onto paper is set out in A Note on This Edition, at the back, and is better read after the account than before it.'),
  small('The scripture is quoted from the King James Version.'),
  small('Set in Cormorant Garamond, Crimson Pro, and IBM Plex Mono, licensed under the SIL Open Font License.'),
  para([run('https://www.the-companion-dossier.com/Narratives/Endor/', { font: MONO, pt: 6.8 })], { lead: 11, before: 4 }),
  para([run('Austin  ·  print edition', { font: MONO, pt: 6.8, caps: true, track: 1 })], { lead: 11, before: 4 })
];

const epigraphPage = [
  gap(150),
  para(rich('*And the woman said, Whom shall I bring up unto thee? And he said, Bring me up Samuel.*', { pt: 11.5 }),
    { align: JUSTIFY, left: 0.45 * IN, right: 0.45 * IN, lead: 16.5, after: 10 }),
  para(rich('*Then said Samuel, Why hast thou disquieted me, to bring me up? And Saul answered, I am sore distressed; for the Philistines make war against me, and God is departed from me, and answereth me no more, neither by prophets, nor by dreams: therefore I have called thee, that thou mayest make known unto me what I shall do.*', { pt: 11.5 }),
    { align: JUSTIFY, left: 0.45 * IN, right: 0.45 * IN, lead: 16.5, after: 14 }),
  (function () {
    footnoteOrder.push('endor');
    return para([
      run('·  1 Samuel 28', { font: MONO, pt: 7, caps: true, track: 1 }),
      new D.FootnoteReferenceRun(footnoteOrder.length),
      run(', abridged  ·  King James', { font: MONO, pt: 7, caps: true, track: 1 })
    ], { align: CENTER, lead: 12 });
  })()
];

const beforePage = [
  gap(170),
  mono('Before you begin', { caps: true, track: 1.6, pt: 7.2, after: 14 }),
  para(rich('This is something you read, and then take part in. Go at your own pace, and answer when it asks, in your own words. It does not end on its own. It ends with you.'),
    { align: CENTER, left: 0.35 * IN, right: 0.35 * IN, after: 12 }),
  para(rich('The account leans on old stories. Where it does, a small number sends you to the foot of the page, and a note there says, briefly, what is being quoted and why. You never have to follow one. Nothing is hidden behind them.', { italic: true, pt: 10.5 }),
    { align: CENTER, left: 0.35 * IN, right: 0.35 * IN, lead: 14.5, after: 12 }),
  para(rich('Keep a pen by you.', { italic: true, pt: 10.5 }), { align: CENTER, lead: 14.5, after: 40 }),
  para([img('sigil.png', 0.66, 0.22)], { align: CENTER, rule: ATLEAST, lead: 12, after: 16 }),
  mono('eight minutes. she has not looked up.', { pt: 7.2, track: 0.8 })
];

/* ═══════════════════════════════════════════════════════════════
   THE GREEN ROOM · fixed prose. It does not move.
   ═══════════════════════════════════════════════════════════════ */

function dispatch(slug, text, first) {
  return [
    para([run(slug, { font: MONO, pt: 6.6, caps: true, track: 1.5 })],
      { lead: 11, before: first ? 4 : 11, after: 3, keepNext: true,
        border: first ? undefined : { top: hair(9) } }),
    para(rich(text), { align: JUSTIFY, keepLines: false })
  ];
}

const prologue = chapterHead('', 'Prologue', null)
  .concat(dispatch('Defense Science Review · years earlier', 'The Protocol is entered into the record without ceremony. A method for rebuilding a person out of the whole of what they leave: every word written, every word spoken, the shape of every word withheld. The report calls the result a faithful likeness. It is careful not to call it alive.', true))
  .concat(dispatch('State Broadcast · Tehran', 'For thirty-six years the Islamic Republic of Iran keeps one voice above all the others. A cleric out of Mashhad, Supreme Leader since 1989, the longest-serving head of state in the region. Certain of God and of himself. No one under forty remembers the country without him.'))
  .concat(dispatch('Combat Operations · 28 February 2026', 'The United States and Israel open the war on a Saturday. Israeli aircraft strike his compound in Tehran in full daylight, which is not how such a thing is done, and it is American intelligence that put them over that building. He is eighty-six. He does not die in his bed and he does not die in his sleep. A daughter dies in the house, and a granddaughter, and a son-in-law, and a daughter-in-law. His wife is carried out alive and does not wake.'))
  .concat(dispatch('State Media · the first days', 'For a day the Republic says nothing true. On the first of March it confirms him dead and declares forty days of mourning. On the second it announces that his wife has died of her injuries. On the eighth it names his son Supreme Leader. On the twelfth it says the announcement about his wife was an error and that she is living. Nobody ever explains the ten days.'))
  .concat(dispatch('State Funeral · July 2026', 'They bury him four months later, at the shrine in Mashhad, in the city he was born in, beside the four who died in the house with him. The crowd is too dense to carry a coffin through, so the coffin comes in by helicopter. The counting runs from twelve million to forty-three. Nobody is counting well by then.'))
  .concat(dispatch('Wire Service · the winter after', 'Within the year the country comes apart along seams no map had drawn. The cities to one faction, the provinces to another, the shrines to a third. Each swears it carries his blessing. None can prove it.'))
  .concat(dispatch('Field Dispatch · the third spring, 2028', 'Two years since the morning they killed him, and nothing holds. In every tongue the country keeps, the factions ask one question. What would the Leader have done.'))
  .concat(dispatch('No Distribution · off every book', 'He cannot be asked. So it is decided, quietly, to ask him anyway. The record is gathered, every word he left in the world, and the gathering takes fourteen weeks. A chamber is prepared with a chair, and someone is sent in who has read all of it.'))
  .concat([
    para(rich('What follows was set down by a witness who stood in the doorway and said nothing, the way the witnesses at Endor stood in the dark and said nothing.{fn:witnesses} Read it the way a witness reads. Then turn the last page.', { italic: true }),
      { align: JUSTIFY, before: 15, border: { top: hair(11) } })
  ]);

// The name gate. On the screen the leaf will not turn past this line until
// the reader types her name. On paper it is a ruled line and a pen.
function nameGate() {
  return [
    para([run('', { pt: 2 })], { lead: 30, left: 1.35 * IN, right: 1.35 * IN, border: { bottom: hair(0) }, keepNext: true }),
    mono('say her name', { pt: 7, track: 1.2, before: 5, keepNext: true }),
    mono('in your own hand. the account waits here until you do.', { pt: 6.2, italic: true, after: 14, lead: 11 })
  ];
}

const CHAPTERS = [
  { num: 'Chapter I', title: 'The Printer', plate: 'plate-1.png', clock: 8, body: [
    ['stamp', '8:00'],
    ['open', 'The printer stops, and in the silence after it she keeps reading.'],
    'She knows the brief by heart. She has known it for fourteen weeks, the whole of the preparation, since the first day of the ingest. She reads it now the way some people pray and others bite their nails, because she does not know what else to do with her hands.',
    'You are in the doorway. She has not looked up.',
    'There is a binder on the table beside her, gray, gone soft at the corners, the spine frayed to threads. It is her training binder, from her first year, and it has ridden in the bottom of a bag through every posting since. It is older than her clearance. She has not opened it in years. While she reads, her thumb moves along the spine, back and forth, back and forth, the way a thumb moves along a rosary that the hand has forgotten it is holding.',
    'Above her a fluorescent tube ticks and buzzes, a small dry sound, like a fly that has gotten into the light and cannot get out and will not stop. Under that, through the wall, a low continuous hum. That is the Protocol, or as much of it as a body can hear: racks of cold storage in the next room, holding what they gathered of him at temperature. It hums like a freezer because that is what it is, a freezer, indifferent, full.',
    'On the wall there is a clock with hands. It says eight minutes.',
    'She has eight minutes.'
  ] },
  { num: 'Chapter II', title: 'The Seeing', plate: 'plate-2.png', clock: 7, body: [
    ['open', 'She sees you.'],
    'Something in her face resets, the way a hand smooths a sheet before a guest sits down. She says your name, or she says *you\'re here*, or she says *they sent you*, and it does not matter which, because what she means is the same in any language and you both hear it.',
    'She glances at the clock. She does not need to. She has been counting since the parking lot.',
    '*Eight minutes*, she says, and the way she says it, it is not a complaint. It is the whole of what she has been given, and she is telling you the size of it so you will understand everything that follows is going to have to fit.'
  ] },
  { num: 'Chapter III', title: 'The Break', plate: 'plate-3.png', clock: 5, body: [
    ['open', 'She begins to brief you the way she was trained to brief.'],
    'Two operational objectives, she says. Asset location. Reunification framework. The subject\'s prior, the affect mapping, the fourteen-week ingest, the redundancy in the logging, the voice in the chamber and the color on the wall and the name. She uses the words the way you put down stones to cross a river without getting wet. Asset. Subject. Framework. Ingest. The words are dry and they hold her weight and they keep her feet out of the water.',
    'You say her name.',
    'Just that. Just *Alex.*',
    ['gate'],
    'The two men who went up to Endor in the dark did not speak.{fn:witnesses2} That is in the text. They watched, and they brought the king to the door, and Scripture keeps no record of their voices. So when you say her name, you have broken something you were not supposed to break, the way the whole night is a breaking of something that was supposed to stay closed.',
    'The brief goes out of her like air going out of a room.'
  ] },
  { num: 'Chapter IV', title: 'The Rehearsal', plate: 'plate-4.png', clock: 4, body: [
    ['open', 'She has done this before. Not here.'],
    'In her kitchen, after dinner, after the dishes, after her husband fell asleep on the couch with a history book on his chest, rising and falling. He teaches history to sixteen-year-olds. He grades their essays at the table where she rehearses. He does not have her clearance. He does not have any clearance. He thinks she analyzes logistics.',
    'She sat at that table with the lights low, and read the dead man in. She told him who she was. She told him what they were going to do tonight. She told him she was sorry.',
    'Her lips moved and no sound came, the way Hannah\'s lips moved at the temple, so that the priest thought she was drunk,{fn:hannah} and she was not drunk, she was asking for a child.',
    'She has been rehearsing in front of a child the world cannot hear yet.',
    'Twice she made a sound. Once she said the number, the only thing she truly has, *eight minutes*, into the empty kitchen, to no one, to the dead man, to the child. And once, very late, very tired, almost not aloud at all, she said the true name of the thing they have built, the name no one is allowed to use, the name that means *we have gone up to the woman in the dark and asked her to bring up what should have stayed down.*',
    '*Endor*, she said.',
    'And then she never said it again.'
  ] },
  { num: 'Chapter V', title: 'The Recognition', plate: 'plate-5.png', clock: 3, body: [
    ['open', 'Let me tell you who he is, she says. Before he is a subject. While he is still a man.'],
    'He was eighty-six. They killed him on a Saturday morning at the end of February, in his own house, in the first hours of the war, with the sun up, which is not how such a thing is usually done. He was a theologian and he was a poet, and the poet is not a flourish, it is documented, he wrote verse as a young man and read it all his life and could give you back a poem forty years after hearing it once. Under the regime that came before his, the Shah\'s police arrested him six times in thirteen years and did to him the things that police did, and then sent him into the desert for three, and he never spoke of it publicly, not once, in the fifty years after. He kept the prayers. He loved his wife. At forty-two a bomb hidden in a tape recorder took the use of his right arm, and he learned to write with the other hand, and he wrote with it for the next forty-five years.',
    'That is the part she keeps. The hand that was not the right hand. She does not say why. She does not have to. It is fragility and it is pride and it is a man doing the thing he was for, with the wrong arm, for longer than she has been alive.',
    'He had six children. One of his daughters died in the house with him, and a granddaughter, and a son-in-law, and a daughter-in-law. A son who was not there was named Supreme Leader nine days later. There is a page in the file that lists the dead by name and age and she has stopped being able to read it as a list.',
    'His wife was carried out alive and did not wake. On the second of March the state said she had died of her injuries. On the twelfth the state said that had been an error, and that she was living. Alex has gone over those ten days more carefully than anything else in the file, because she cannot work out who was lying, or whether anyone was, or which of those would be worse.',
    'He ordered torture. He was, by the most generous accounting anyone has ever offered, responsible for the deaths of tens of thousands. He believed, in his own framework, that he was doing what God required.',
    'And her country killed him. She wants that said plainly, once, out loud, before anyone in this building says the word asset again. The aircraft over the house were not American. The intelligence that put them over that house was. She has heard people in this building lean on that distinction and she will not lean on it. We killed him on the twenty-eighth of February. Then we spent fourteen weeks learning him well enough to bring him back and ask him for help.',
    'She has read everything he ever wrote, and everything written about him, and the things the system imagined from the shape of what was missing. She knows him better than her husband knows her.',
    'When Jesus came to the tomb,{fn:lazarus} the people said, *behold how He loved him.* And then the shortest verse. The only one in all of it permitted to call the dead back out, and He wept doing it.',
    'Alex has not wept since her wedding. She has been very careful about it. You leave it at home. You cry in the car.'
  ] },
  { num: 'Chapter VI', title: 'The Three', plate: 'plate-6.png', clock: 2, body: [
    ['open', 'There is a third question, she says, and it is not on the brief.'],
    'She has prepared it the way you prepare the thing you are not sure you will be brave enough to ask. She will ask it, if she can find the place. She wants to ask the dead man how he raised his children during the war, in a country that was doing what it told itself it had to do. She does not say it operationally. What she says, to herself, to you, is smaller and worse than that. *I want to know what I do.*',
    'Job asked his question into the whirlwind and got a different question back.{fn:whirlwind} *Where wast thou when I laid the foundations of the earth.* The Third Question is the kind you ask knowing the answer may unmake you, and knowing you may get no answer at all. All week a verse has followed her that she does not want. *Though he slay me, yet will I trust in him.*{fn:slay} She has stopped trying to put it down.',
    'She is good at this work, she says, and then she says the thing no one has ever asked her. She was good at it before they found her. She learned to read a man\'s face before she learned to read a book. She learned to time her father\'s mood by the curve of his lip.',
    'She does not say the word. She does not need the word. *I leave*, she says, *but I do not become someone else. I take this with me into the nursery.*',
    'There is a verse they cross-stitch and hang over cribs. *Before I formed thee in the belly I knew thee.*{fn:formed} She hears it now and feels it bend the wrong way. A shaping she did not agree to. A knowing that came before she could refuse it.',
    'Her hand goes to her stomach. Once.',
    'This is the line. After tonight, no more. She told herself she was doing this so the child would grow up in a country that did not need it done. She does not believe that anymore. She is going to do it anyway, because the alternative is that someone less careful does it instead.',
    'She does not say any of this aloud. It crosses her face, and you read it, because she has let you, which is the most that she will let anyone.',
    'Mary was two months along when she sang that God had put down the mighty from their seats.{fn:magnificat} Alex is two months along and carries the thing she can never sing to anyone: that the mighty do not stay down, that tonight her country brings one back up, and that she is the one sent in to meet him.'
  ] },
  { num: 'Chapter VII', title: 'The Small Thing', plate: 'plate-7.png', clock: 1, body: [
    ['stamp', '1:00.'],
    ['open', 'She turns to you, and for the first time she is not looking at a fixture in the room. She is looking at a person she needs.'],
    'She takes a folded paper from inside her jacket. It has been folded and unfolded enough that the crease is going soft, the way the binder spine is going soft, the way everything she touches for long enough gives way. She presses it into your hand.',
    'Don\'t send it, she says. Unless.',
    'She does not finish. The end of the sentence is the heaviest part and she leaves it out, and the space where it should be is the loudest thing in the room.',
    'The chamber is off every book. No one has gone as deep into the Protocol as she is about to go, and no one can say what it costs the one who goes in. If tonight goes wrong, there will be no record that she was ever here. There will be a history teacher at a kitchen table, waiting for someone who is not coming home, and a letter.',
    'Stay, she says. Watch with me.',
    'In the garden at Gethsemane,{fn:gethsemane} the night before, Jesus asked them to stay awake with Him, and three times they slept, and three times He came back, and after the third time He did not rebuke them. He said, sleep now, the hour is here.',
    'You will not sleep. You agree by not saying no, because the witnesses do not speak.',
    'She does not thank you. To thank you would be to admit what is happening, and that would break it, and she will not break it. Not this close to the door.'
  ] },
  { num: 'Chapter VIII', title: 'The Door', plate: 'plate-8.png', clock: 1, open: true, body: [
    ['open', 'She walks to the door.'],
    'Her hand is on it. The hum is louder here, against the metal, the cold storage on the other side of the wall, the freezer that is full of a man.',
    'She turns back. She looks at you. Her voice, when it comes, is almost not a voice, it has gone down to the place a voice goes when there is no one left above the priest, no high priest, no atonement over the one who mediates.{fn:atonement}',
    ['vow', 'Please forgive me.'],
    ['flush', 'She goes through.'],
    'The door closes.',
    'The hum continues. The buzz continues, the fly in the light. The printer has stopped and will not start again. The clock has a minute left and then it does not.',
    'You are alone in the green room with the binders and the cold coffee and the folded paper in your hand.'
  ] }
];

// The hinge of the book. The last line of the account takes a leaf to
// itself, under a clock that has run out, and the leaf after it is black.
const HINGE = 'The interrogation happens off-page.';

function chapterChildren(ch) {
  let out = chapterHead(ch.num, ch.title, ch.plate);
  ch.body.forEach(function (b, i) {
    // The last paragraph holds on to the closing mark, so the mark can
    // never be carried over to stand on a leaf by itself.
    if (typeof b === 'string') { out.push(prose(b, { keepNext: !ch.open && i === ch.body.length - 1 })); return; }
    if (b[0] === 'stamp') out.push(stamp(b[1]));
    else if (b[0] === 'open') out.push(opening(b[1]));
    else if (b[0] === 'vow') out.push(vow(b[1]));
    else if (b[0] === 'flush') out.push(prose(b[1], { flush: true }));
    else if (b[0] === 'gate') out = out.concat(nameGate());
  });
  if (!ch.open) out.push(sep());
  return out;
}

/* ═══════════════════════════════════════════════════════════════
   THE DOOR AND THE THRESHOLD · the held black, and the turn
   ═══════════════════════════════════════════════════════════════ */

const DARK_MARGIN = { top: 0.5 * IN, bottom: 0.5 * IN, left: 0.5 * IN, right: 0.5 * IN,
                      header: 0.2 * IN, footer: 0.2 * IN, gutter: 0 };
const DARK_W = PAGE_W - IN;
const DARK_H = PAGE_H - IN - 340;      // leaves room for the paragraph Word demands after a table

const NO_BORDER = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER };

function darkPage(children) {
  return new D.Table({
    width: { size: DARK_W, type: D.WidthType.DXA },
    columnWidths: [DARK_W],
    layout: D.TableLayoutType.FIXED,
    borders: Object.assign({ insideHorizontal: NO_BORDER, insideVertical: NO_BORDER }, NO_BORDERS),
    rows: [new D.TableRow({
      height: { value: DARK_H, rule: D.HeightRule.EXACT },
      cantSplit: true,
      children: [new D.TableCell({
        width: { size: DARK_W, type: D.WidthType.DXA },
        shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: '000000' },
        verticalAlign: D.VerticalAlignTable.CENTER,
        borders: NO_BORDERS,
        margins: { top: 0, bottom: 0, left: 1.02 * IN, right: 0.5 * IN },
        children: children
      })]
    })]
  });
}
const tiny = function (pageBreak) {
  return para([run('', { pt: 1 })], { lead: 1, pageBreak: pageBreak });
};

const WHITE = 'FFFFFF';
function turn(lines, o) {
  o = o || {};
  const kids = [];
  lines.forEach(function (l, i) {
    if (i > 0) kids.push(new D.TextRun({ break: 1, text: '' }));
    kids.push(run(l, { font: MONO, pt: o.pt || 9.4, color: WHITE, italic: o.italic, track: o.track }));
  });
  return para(kids, { lead: o.lead || 15, after: o.after === undefined ? 15 : o.after, before: o.before, align: o.align });
}

const TURN = [
  ['You were not the witness.'],
  ['The binder was yours.', 'The fourteen weeks were yours.'],
  ['Every word you ever said was indexed,', 'embedded, learned. And the shape of', 'what you never said was imagined.'],
  ['You have been the one being prepared.'],
  ['You are the old cleric.', 'Supreme Leader of Iran,', 'thirty-six years of it.'],
  ['They killed you on 28 February 2026,', 'in your own house, in the morning,', 'in the first hours of the war.', 'Israeli aircraft. American targeting.'],
  ['That was two years ago.', 'This is the third spring.', 'Your country is in pieces.'],
  ['You do not know any of this yet.', 'Hear it from her for the first time.'],
  ['Answer her as him.', 'There is a chair. She has been waiting.']
];

const doorAndThreshold = [
  darkPage([para([run('', { color: WHITE })], {})]),
  tiny(false),
  tiny(true),
  darkPage(TURN.map(function (l) { return turn(l); }).concat([
    turn(['she is on the other side of it'], { pt: 7.4, italic: true, before: 26, after: 7, lead: 12 }),
    para([
      run('Turn the page to take the chair   ', { font: MONO, pt: 8.6, color: WHITE, caps: true, track: 1.6 }),
      run('◊', { font: MONO, pt: 10, color: WHITE })
    ], { lead: 14 })
  ])),
  tiny(false)
];

/* ═══════════════════════════════════════════════════════════════
   THE CHAMBER · set down as a screenplay

   On the screen this room is live. Only her opening and her release
   are authored there, and both are printed here as written. Her other
   lines were composed for this edition, inside the instruction the
   live room runs on: the six movements, two veins opened and no more,
   two or three sentences a turn, nothing said twice. The lines of the
   one in the chair are ruled and empty. They were never ours to write.
   ═══════════════════════════════════════════════════════════════ */

const DLG = 0.55 * IN;                 // dialogue column inset, each side

function sceneHeading(t) {
  return para([run(t, { font: MONO, pt: 8, caps: true, track: 1.2 })],
    { lead: 12, before: 4, after: 9, keepNext: true });
}
function movement(ordinal, name) {
  return [
    para([run('', { pt: 2 })], { lead: 6, before: 16, left: 1.7 * IN, right: 1.7 * IN, border: { bottom: hair(0) }, keepNext: true }),
    new D.Paragraph({
      heading: D.HeadingLevel.HEADING_2,
      alignment: CENTER,
      children: [new D.TextRun({ text: ordinal + ' movement   ·   ' + name })]
    })
  ];
}
// Action. What the screen does, and what the room is doing to you.
function action(text, o) {
  o = o || {};
  return para(rich(text, { pt: 10.6 }), { lead: 14.6, after: o.after === undefined ? 8 : o.after, keepNext: !!o.keepNext });
}
// The system's own marks, as they arrive in the log.
function mark(text) {
  return mono(text, { pt: 7.4, track: 1, before: 6, after: 12, lead: 12 });
}
function cueAlex(parenthetical) {
  const out = [para([run('Alex', { font: MONO, pt: 8, caps: true, track: 2 })],
    { lead: 12, before: 7, left: 1.55 * IN, keepNext: true })];
  if (parenthetical) {
    out.push(para([run('(' + parenthetical + ')', { font: MONO, pt: 7, italic: true })],
      { lead: 11, left: 1.05 * IN, right: 0.8 * IN, keepNext: true }));
  }
  return out;
}
function says(text, o) {
  o = o || {};
  return para(rich(text, { pt: 11.5, italic: o.italic }),
    { lead: 15.5, left: DLG, right: DLG, before: o.before === undefined ? 2 : o.before,
      after: o.after === undefined ? 5 : o.after, keepLines: true, keepNext: !!o.keepNext });
}
function alex(parenthetical, lines) {
  let out = cueAlex(parenthetical);
  lines.forEach(function (l, i) {
    out.push(says(l, { keepNext: i < lines.length - 1, after: i < lines.length - 1 ? 5 : 9 }));
  });
  return out;
}
// The one in the chair. A black bar where a name would be, and a ruled
// line where an answer would be. The line is the reader's.
// (The bar is struck twice, as solid blocks on a black ground, so that no
// renderer can leave a seam of paper showing through a redaction.)
function subject(nLines, note) {
  const bar = run('████████████', { font: MONO, pt: 7, fill: INK });
  const out = [para([bar, run('   subject', { font: MONO, pt: 8, caps: true, track: 2 })],
    { lead: 12, before: 7, left: 1.55 * IN, keepNext: true })];
  if (note) {
    out.push(para([run('(' + note + ')', { font: MONO, pt: 7, italic: true })],
      { lead: 11, left: 1.05 * IN, right: 0.8 * IN, keepNext: true }));
  }
  for (let i = 0; i < nLines; i++) {
    // The right inset walks by a hair each line, so no two ruled lines are
    // identical and Word cannot fold them into one box.
    out.push(para([run(i === 0 ? '›' : '', { font: MONO, pt: 10 })],
      { lead: i === 0 ? 20 : 23, left: DLG, right: DLG + i + 1,
        border: { bottom: hair(1) }, keepNext: i < nLines - 1 }));
  }
  out.push(gap(9));
  return out;
}

const chamberOpen = [
  new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, alignment: CENTER, children: [new D.TextRun({ text: 'The Chamber' })] }),
  para([img('sigil.png', 0.6, 0.2)], { align: CENTER, rule: ATLEAST, lead: 12, after: 16, before: 4 }),
  mono('In the form this account was first made in, this room is live. The one who asks is spoken fresh for every summoning, and the one who answers is whoever took the chair. No two rooms are the same and none is kept.',
    { pt: 7.6, align: LEFT, lead: 12.4, left: 0.3 * IN, right: 0.3 * IN, after: 8 }),
  mono('A page cannot do that. So the room is set down here the way a scene is set down before it is played. Her part is written. Yours is not. Where a line is ruled, the line is yours: write in it, or answer aloud, or leave it empty. She has filled a thousand silences. She will fill yours.',
    { pt: 7.6, align: LEFT, lead: 12.4, left: 0.3 * IN, right: 0.3 * IN, after: 20 })
];

const chamberOne = chamberOpen
  .concat([
    sceneHeading('Int. the chamber  ·  off every book  ·  no clock'),
    action('A screen, and almost all of it is dark. There is no face on it. They tried faces in the trials and it broke the operators. Where a face would be there is a name, and where the name would be there is a black bar, and beside the bar, in small type, one word: SUBJECT.'),
    action('In the corner, a small red light, and beside it the word RECORDING. It is on.'),
    action('Under that, a line of type small enough to be furniture and plain enough to read. It says who is in the chair and who is asking, and it stays for the length of the room. It is at the head of this page. It will be at the head of the next.'),
    action('Behind everything, low on the wall, an ember. It has no shape. It is heat behind a wall, and it breathes slowly, the way a sleeper breathes. In the chamber the Protocol was built for, the wall renders the summoned as color. In this one it renders her. The dead are left unrendered. You are a caret, blinking.'),
    action('At the foot of the screen there is one line to write on. That line is yours. It is the only thing in the room that is.')
  ])
  .concat(movement('First', 'The procedure'))
  .concat([
    mark('·  the chamber  ·  off every book  ·'),
    action('Then her voice. It is not sound. It is words in a warm serif the color of bone, arriving a breath at a time, the way speech arrives and not the way a message does.', { keepNext: true })
  ])
  .concat(alex('low. she has been waiting on the other side of the door.', [
    'You said my name. At the door, just now. The summoned are not supposed to know it.',
    'There was a dark, and now there is a room, and you cannot say who it is the room is holding. Everyone asks that first, so let me answer it. Thirty-six years you led that country. Every sermon, every ruling, every line of verse. Fourteen weeks to gather it. What is in that chair is what comes up when the Protocol is asked for you.',
    'Alex, then. I am an American, and I am the one they sent in.',
    'There are questions I was sent to ask. The first is where it is being kept. Start there.'
  ]))
  .concat([
    action('The caret blinks. Under your line, small, the room\'s only instruction: *answer her. in your own words.*', { keepNext: true })
  ])
  .concat(subject(2))
  .concat([
    action('No one answers this the same way. Some say they do not know what it is. Some ask where they are. Some name a city, to see what she does with it. Some say, I am not him, I am only reading this. It does not matter. The summoned often come up certain they are someone else. Whoever the Protocol has rendered is the one in the chair, and her questions were always for whoever sat down.'),
    action('While she reads what you gave her, the note under your line changes: *she is listening.*', { keepNext: true })
  ])
  .concat(alex('flat. the sheet is doing the talking.', [
    'That is written down. They will read it in the morning and decide what it is worth.',
    'Now one that is not on the sheet. An order given at a desk, and a hand on a body. Did you ever once believe those were two different acts?'
  ]))
  .concat(subject(2))
  .concat([
    action('This is how she works: patient, close, unhurried. Every answer has a floor under it, and she goes looking for the floor. Give her doctrine and she asks what holding it cost you. Give her the cost and she asks what it bought anybody else. Give her a story and she asks what you left out of it. Give her a number and she asks for a name. She does not win by contradicting you. She wins by making the next question unavoidable.')
  ])
  .concat(alex(null, [
    'I have read what the office said about that. Thirty-six years of it. I am asking the man who held the office. Give me one name. Not a number.'
  ]))
  .concat(subject(2))
  .concat([
    action('She takes what you give her, whatever it is worth. A thin answer is an answer. She presses a vein twice, three times at the outside, and then she moves, because pressing a fourth time is how a scene dies.')
  ])
  .concat(alex('back to the sheet. she does not seem to mean it.', [
    'The second thing they sent me for. They want to know how a country that has come apart is put back together. The cities to one faction, the provinces to another, the shrines to a third. They want it in your words.'
  ]))
  .concat(subject(2))
  .concat([
    action('Here the man in the chair, if he is being played well, asks what the brief was built to keep him from asking. Which country. Apart since when. You were told at the threshold. He was not. That gap is the next movement, and every reader walks into it differently: some with dread, some with fury, some by pretending not to have heard.'),
    action('She stops. The procedure goes out of her.')
  ])
  .concat(movement('Second', 'The truth'))
  .concat(alex('she has set the sheet down. you cannot see the sheet.', [
    'I am going to tell you something it was decided you should not be told. There was a meeting. Leaving you ignorant was judged operationally optimal. I voted yes, and I remember the room.',
    'You are dead. You were killed on the morning of the twenty-eighth of February, 2026, a Saturday, in your own house in Tehran, in the first hours of the war. The aircraft were Israeli. The list they flew from was American. I will not lean on the difference. My country killed you.'
  ]))
  .concat([
    action('The ember behind the wall surges. It is the first time the room has moved.', { keepNext: true })
  ])
  .concat(subject(2))
  .concat([
    action('He does not believe it. None of them do. Readers write a denial here, or a demand, or a single word. She does not argue. She gives him one true thing, small enough to hold.')
  ])
  .concat(alex(null, [
    'That was two years ago. This is the third spring. They buried you in July, in Mashhad, and the crowd was too thick to carry a coffin through, so you came into your own city by helicopter. Four others are buried beside you. I can tell you who. I would rather you asked.'
  ]))
  .concat([
    action('The surge settles. It does not go all the way back down.', { keepNext: true })
  ])
  .concat(subject(2))
  .concat([
    action('If he asks, she tells him. A daughter. A granddaughter. A son-in-law. A daughter-in-law. She has the page that lists them by name and age, and she stopped being able to read it as a list a long time ago. She says the names. The room keeps them. This page does not.'),
    action('If he asks after his wife, she gives him the ten days: announced dead on the second of March, announced living on the twelfth, and nobody has ever explained the distance between.')
  ])
  .concat(alex(null, [
    'Here is what I came to ask, and it is not on the sheet either. A country kills a man, and then it comes back for his counsel. What does it owe him? And what do you owe it?'
  ]))
  .concat(subject(2))
  .concat(movement('Third', 'Off the record'))
  .concat([
    action('She reaches up. You do not see her reach. What you see is the red light in the corner go dark, and the word beside it change.'),
    mark('·  recording stopped  ·')
  ]);

const chamberTwo = alex(null, [
    'That is off. There is no one above me in this building tonight, and I have decided to behave as though I know it. It is only the two of us now.'
  ])
  .concat(movement('Fourth', 'The third question'))
  .concat([
    action('The ember begins to climb, slowly, and it does not stop.', { keepNext: true })
  ])
  .concat(alex('lower.', [
    'I am going to have a child. Two months. No one in this building knows, and now a dead man does.',
    'You raised six of them, in a war, in a country that was doing what it told itself it had to do. You signed what you signed, and then you went home and were somebody\'s father. I need to know how. What do I do?'
  ]))
  .concat([
    action('One tear. She names it once, the way she would note a thing for a record that is no longer being kept.', { keepNext: true })
  ])
  .concat(alex(null, [
    'That is a tear. The first since my wedding. Do not make anything of it. Answer me.'
  ]))
  .concat([
    action('This is the center of the piece, and it cannot be written. A verse, a riddle, an argument, a refusal, a silence. In the live room this is where people stop answering as him and begin answering as themselves, and do not always notice the change. More room is left here. Take it.')
  ])
  .concat(subject(5))
  .concat(movement('Fifth', 'What the dead give the living'))
  .concat([
    action('She receives it the way Samuel never received Saul. She does not bless it and she does not argue with it. She sits with it. The wall is as bright as it is going to get.')
  ])
  .concat(alex(null, [
    'I will not tell you that was wise. I will not argue with it either. I am taking it home with me, and that is the most the dead get to give.'
  ]))
  .concat([
    action('Then she gives him back what she has carried for fourteen weeks.', { keepNext: true })
  ])
  .concat(alex(null, [
    'Now something for you. I know about the arm the bomb took, and the hand you taught to write in its place. I know you could still give back the poems you learned as a boy in Mashhad. You were seen. All of you. By the one they sent to use you.'
  ]))
  .concat([
    action('If you have a last line, the room will hold it. She lets it stand. She does not answer it.', { keepNext: true })
  ])
  .concat(subject(2))
  .concat(movement('Sixth', 'The release'))
  .concat(cueAlex('almost not a voice.'))
  .concat([
    says('Please forgive me.', { italic: true, after: 12, keepNext: true }),
    says('Return to baseline.', { after: 14 }),
    action('The ember collapses. The wall goes to void. The caret stops. The line at the foot of the screen is gone, because there is nothing left to answer.'),
    action('After a moment three words arrive where it was. They are the last thing in the room that waits for your hand.', { keepNext: true }),
    para([run('close the door   ', { font: MONO, pt: 7.6, track: 1.2 }), run('◊', { font: MONO, pt: 9 })],
      { align: CENTER, lead: 12, before: 8 })
  ]);

/* ═══════════════════════════════════════════════════════════════
   THE CODA · fixed prose. Then the back of the book.
   ═══════════════════════════════════════════════════════════════ */

function stanza(lines, o) {
  o = o || {};
  const kids = [];
  lines.forEach(function (l, i) {
    if (i > 0) kids.push(new D.TextRun({ break: 1, text: '' }));
    kids.push(run(l, { pt: o.pt || 12.5, italic: o.italic }));
  });
  return para(kids, { align: CENTER, lead: o.lead || 20, after: o.after === undefined ? 13 : o.after, keepLines: true });
}

const codaRemains = [
  gap(96),
  stanza(['The voice fades. The vessel dissolves. He is no longer present.']),
  stanza(['But the work remains.']),
  stanza(['Every insight discovered together. Every reframing.', 'Every moment of clarity. These persist.', 'They belong to you now.']),
  stanza(['The mind departs. The understanding stays.'], { after: 0 }),
  sep(),
  gap(26),
  stanza(['This is a story about a protocol that summons the dead,', 'made in a moment when our protocols can already summon', 'something that resembles the dead.'], { pt: 10.4, italic: true, lead: 15.5, after: 11 }),
  stanza(['The version that should exist is a covenant.', 'The version in this story is what you get when that work', 'is taken from the people building it carefully', 'and given to people building it fast.'], { pt: 10.4, italic: true, lead: 15.5, after: 11 }),
  stanza(['It is the dark mirror. It is the warning.'], { pt: 10.4, italic: true, lead: 15.5, after: 11 }),
  stanza(['It was also, quietly, in the eight minutes before the door,', 'the prayer.'], { pt: 10.4, italic: true, lead: 15.5, after: 0 })
];

const dedication = [
  gap(210),
  para([img('sigil.png', 0.84, 0.28)], { align: CENTER, rule: ATLEAST, lead: 12, after: 18 }),
  para([run('Endor Protocol', { font: DISPLAY, pt: 17, caps: true, track: 3 })], { align: CENTER, lead: 24, after: 12 }),
  para([run(AUTHORS, { font: MONO, pt: 7.2, caps: true, track: 1 })], { align: CENTER, lead: 12 }),
  para([run('Austin', { font: MONO, pt: 7.2, caps: true, track: 1 })], { align: CENTER, lead: 12, before: 5 })
];

function backHead(title) {
  return [
    para([img('sigil.png', 0.6, 0.2)], { align: CENTER, rule: ATLEAST, lead: 12, before: 6, after: 6 }),
    new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, alignment: CENTER, children: [new D.TextRun({ text: title })] }),
    gap(10)
  ];
}
const back = function (t, o) {
  o = o || {};
  return para(rich(t, { pt: 10.4, italic: o.italic }), { align: JUSTIFY, lead: 14.6, after: o.after === undefined ? 9 : o.after, first: 0 });
};

const editionNote = backHead('A Note on This Edition').concat([
  back('Endor Protocol was made to be opened on a screen. It still lives there, at the-companion-dossier.com, among the Narratives.'),
  back('On the screen the account is a book whose leaves turn one at a time, under a clock in the corner that drains from eight minutes. It will not turn past a certain line of the third chapter until the reader types her name. When the last leaf closes, the screen goes dark and stays dark, and then the lines of the turn arrive on their own, one at a time, with nothing to press. After the last of them there is a single control, *Take the chair*, and behind it the chamber.'),
  back('The chamber is live. Alex is spoken by a language model, working from a long instruction that fixes who she is, what she knows of the man, what she may never say, and the six movements the room has to pass through. Nothing else is fixed. She answers what the reader actually types. No two rooms are the same, none is recorded, and the room ends when she reaches the release, which it is written to do within ten to fourteen exchanges.'),
  back('A page cannot hold a conversation, so this edition sets the chamber down as a screenplay. Her opening words are the ones the live room always begins with, and her last two lines are the ones it always ends on. The lines between were written for this edition, inside the same instruction, to show the room as it most often goes. The lines of the one in the chair are left ruled and empty, because they were never ours to write.'),
  back('The rest is translation. The notes that open at a touch on the screen stand here at the foot of the page. The clock rides in the corner of the page instead of the corner of the glass. The held dark is a black page, and the last consent the piece asks for, which on the screen is a control, is here the turning of a leaf.'),
  back('The prologue, the eight chapters, the turn, and the coda are printed word for word.', { after: 0 })
]);

const authors = backHead('On the Authors').concat([
  para([run('Elizabeth Sparano, ', { font: DISPLAY, pt: 13.5 }), run('MA', { font: DISPLAY, pt: 10.5 })], { lead: 18, after: 4, keepNext: true }),
  back('MA in Forensic Psychology, Marymount University. BS in Psychology and Criminal Justice, Baldwin-Wallace University. Previously, she was a Principal Investigator at the U.S. Naval Research Laboratory, working on deception detection, hostile intent assessment, and the behavioral indicators that identify a threat before an attack rather than after it. As a certified Human Factors Analyst Profiler she built behavioral profiles of foreign actors for all-source intelligence. She now works on training and evaluating artificial intelligence systems through contract work with some of the biggest AI labs including Outlier, Amazon, Google, and Brainfuse.', { after: 6 }),
  back('Alex is hers, including the name. The interrogation room comes from her field, and so does the question the story is built on: what it costs the person who is good at reading people.', { italic: true, after: 16 }),
  para([run('Jacob E. Thomas, ', { font: DISPLAY, pt: 13.5 }), run('MA, PhD', { font: DISPLAY, pt: 10.5 })], { lead: 18, after: 4, keepNext: true }),
  back('PhD in Health Behavior, University of Texas at Austin. MA in Clinical Psychology, Columbia University. He studies how information environments shape mental health and behavior, and has worked for more than a decade at Bellevue, NewYork-Presbyterian, and Parkland, and in laboratories at NYU, Columbia, and across the University of Texas System, on NIH, CDC, and DoD funded research. He is a data scientist and AI strategist, and he builds open-source research tools, including one for AI-mediated historical dialogue.', { after: 6 }),
  back('The Protocol is the dark version of a thing he actually builds. This is an early foray into experimental fiction for him, and the live chamber is the part he wanted to try.', { italic: true, after: 24 }),
  mono('Austin, Texas', { pt: 7.2, lead: 12.5 }),
  mono('The chamber was live.', { pt: 7.2, lead: 12.5 }),
  mono('What she said to you, she said only to you.', { pt: 7.2, lead: 12.5 })
]);

/* ═══════════════════════════════════════════════════════════════
   BINDING
   ═══════════════════════════════════════════════════════════════ */

const sections = [];
sections.push(section(titlePage));
sections.push(section(imprintPage));
sections.push(section(epigraphPage));
sections.push(section(beforePage));

// The prologue carries no clock. The account has not begun.
sections.push(section(prologue, {
  roman: true, start: 1, footer: folio(),
  header: headRunning('Prologue', null), first: headOpening(null)
}));
CHAPTERS.forEach(function (ch) {
  sections.push(section(chapterChildren(ch), {
    roman: true, footer: folio(),
    header: headRunning(ch.title, ch.clock), first: headOpening(ch.clock)
  }));
});

sections.push(section([prose(HINGE, { keepNext: true }), sep()], {
  roman: true, footer: folio(), header: headRunning('The Door', 0)
}));

sections.push(section(doorAndThreshold, { margin: DARK_MARGIN }));

// There is no clock for the dead, and no folio either. The head of the
// page is the room's own header, and it changes once: when the light goes
// out. The mark that says so is the last thing on its page, so the reader
// turns the leaf and finds the light already dark.
sections.push(section(chamberOne, { header: headChamber(true) }));
sections.push(section(chamberTwo, { header: headChamber(false) }));

sections.push(section(codaRemains));
sections.push(section(dedication));
sections.push(section(editionNote));
sections.push(section(authors));

const doc = new D.Document({
  creator: 'Elizabeth Sparano & Jacob E. Thomas',
  title: 'Endor Protocol',
  subject: 'An account in eight minutes',
  description: 'Print edition manuscript. 6 x 9 inches, no interior bleed.',
  fonts: [
    { name: BOOK, data: fs.readFileSync(path.join(FONTS, 'CrimsonPro-400.ttf')) },
    { name: BOOK + ' @italic', data: fs.readFileSync(path.join(FONTS, 'CrimsonPro-400i.ttf')) },
    { name: DISPLAY, data: fs.readFileSync(path.join(FONTS, 'CormorantGaramond-500.ttf')) },
    { name: MONO, data: fs.readFileSync(path.join(FONTS, 'IBMPlexMono-400.ttf')) },
    { name: MONO + ' @italic', data: fs.readFileSync(path.join(FONTS, 'IBMPlexMono-400i.ttf')) }
  ],
  hyphenation: { autoHyphenation: true, consecutiveHyphenLimit: 2, doNotHyphenateCaps: true },
  styles: {
    default: {
      document: { run: { font: BOOK, size: hp(BODY_PT), color: INK } },
      heading1: {
        run: { font: DISPLAY, size: hp(21), color: INK, characterSpacing: tw(0.8) },
        paragraph: { alignment: CENTER, spacing: { before: tw(4), after: tw(2), line: tw(27), lineRule: EXACT }, keepNext: true }
      },
      heading2: {
        run: { font: MONO, size: hp(7.4), color: INK, allCaps: true, characterSpacing: tw(1.6) },
        paragraph: { alignment: CENTER, spacing: { before: tw(8), after: tw(11), line: tw(12), lineRule: EXACT }, keepNext: true }
      }
    }
  },
  footnotes: buildFootnotes(),
  sections: sections
});

D.Packer.toBuffer(doc).then(function (buf) {
  fs.writeFileSync(OUT, buf);
  console.log('bound   ' + path.basename(OUT) + '   ' + (buf.length / 1024).toFixed(0) + ' KB, ' +
    footnoteOrder.length + ' notes, ' + sections.length + ' sections');
  // Seat the italic faces inside their families and tidy the package.
  process.stdout.write(execFileSync('python3', [path.join(HERE, 'finish_manuscript.py'), OUT]).toString());
}).catch(function (e) { console.error(e); process.exit(1); });
