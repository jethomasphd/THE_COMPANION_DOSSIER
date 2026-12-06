/* ═══════════════════════════════════════════════════════════════
   ENDOR PROTOCOL · The Book

   Orchestration for the whole piece. The first half is a book: an aged,
   illuminated account turned one leaf at a time, with dramatic page
   turns. The last leaf goes dark, the floor opens, and the second half
   is the live chamber (Claude is Alex; the reader is the summoned),
   which keeps the established dark register. The book closes again on
   the coda.

   No browser storage. All state in memory. A reload opens the book at
   the cover, and the reader is summoned again.
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var body = document.body;
  function setStage(name) { body.setAttribute('data-stage', name); }

  function show(stage) { var el = document.getElementById(stage); if (el) el.classList.add('is-active'); }
  function hide(stage) { var el = document.getElementById(stage); if (el) el.classList.remove('is-active'); }

  // Anchor focus on the room the reader has just entered, so keyboard
  // and screen reader users are never stranded on document body.
  function focusEl(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  /* ── The clock ──────────────────────────────────────────────
     An engraved countdown in the margin. Eight minutes points the hand
     straight up; it sweeps as the time drains. Not real time.
     Compression is the point. */
  var clockHand = document.getElementById('clockHand');
  var clockNum = document.getElementById('clockNum');
  var clockBox = document.getElementById('clock');
  var clockTween = null;

  function handAngle(minutes) { return (8 - minutes) / 8 * 360; }
  function fmt(minutes) { return minutes + ':00'; }
  function paintHand(deg) { if (clockHand) clockHand.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ' 50 50)'); }

  function setClock(minutes, animate) {
    var toDeg = handAngle(minutes);
    if (clockNum) clockNum.textContent = fmt(Math.max(0, Math.round(minutes)));
    if (clockBox) clockBox.setAttribute('aria-label', Math.max(0, Math.round(minutes)) + ' minutes remaining');
    if (clockTween) { cancelAnimationFrame(clockTween); clockTween = null; }
    if (!animate || REDUCED) { paintHand(toDeg); if (clockBox) clockBox.dataset.min = String(minutes); return; }
    var fromDeg = handAngle(parseFloat(clockBox.dataset.min || '8'));
    var start = null, dur = 700;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - t, 3);
      paintHand(fromDeg + (toDeg - fromDeg) * e);
      if (t < 1) clockTween = requestAnimationFrame(step);
    }
    clockTween = requestAnimationFrame(step);
    clockBox.dataset.min = String(minutes);
  }
  if (clockBox) clockBox.dataset.min = '8';
  setClock(8, false);

  function drainClock(done) {
    if (clockNum) clockNum.textContent = '0:00';
    if (clockBox) clockBox.setAttribute('aria-label', 'no minutes remaining');
    if (REDUCED) { paintHand(360); if (done) done(); return; }
    var fromDeg = handAngle(parseFloat(clockBox.dataset.min || '1'));
    var toDeg = 360, start = null, dur = 2600;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - t, 2);
      paintHand(fromDeg + (toDeg - fromDeg) * e);
      if (t < 1) requestAnimationFrame(step); else if (done) done();
    }
    requestAnimationFrame(step);
  }

  /* ── The book: pagination and page turns ────────────────────────
     Each chapter is fitted into one or more leaves that always fit the
     leaf box, so a leaf never scrolls. Every advance is a real, smooth
     page turn. Long chapters simply run onto a second leaf. */
  var bookEl = document.querySelector('.book');
  var pageEl = document.getElementById('page');
  var flipper = document.getElementById('flipper');
  var flipperFront = document.getElementById('flipperFront');
  var advanceBtn = document.getElementById('advanceBtn');
  var backBtn = document.getElementById('backBtn');
  var advanceLock = false;
  var turning = false;
  var cueTimer = null;

  // The name gate. The reader must say her name with their own hand before
  // the book will turn past it. saidName is read by the chamber, so Alex can
  // open already knowing the summoned broke silence at the threshold.
  var gateDone = false, gateOpen = false;
  var saidName = false;
  var nameGate = document.getElementById('nameGate');
  var gateInput = document.getElementById('gateInput');
  var gateGo = document.getElementById('gateGo');
  var gateCue = document.getElementById('gateCue');

  var chapters = [];
  var pages = [];
  var currentPage = 0;
  var measure = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function roman(n) {
    var t = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'];
    return t[n] || ('' + n);
  }

  function readChapters() {
    chapters = Array.prototype.slice.call(document.querySelectorAll('#source .beat')).map(function (b) {
      function txt(sel) { var el = b.querySelector(sel); return el ? el.textContent : ''; }
      function html(sel) { var el = b.querySelector(sel); return el ? el.outerHTML : ''; }
      return {
        clock: parseInt(b.getAttribute('data-clock'), 10),
        num: txt('.chapter-num'),
        title: txt('.chapter-title'),
        plate: html('.plate'),
        paras: Array.prototype.slice.call(b.querySelectorAll('.prose > p')).map(function (p) { return p.outerHTML; })
      };
    });
  }

  var FOLIO_PLACEHOLDER = '<div class="folio" aria-hidden="true">x</div>';

  function runningHead(ch, first) {
    return '<div class="running-head" aria-hidden="true">The Account of Endor' +
      (first ? '' : ' &#183; ' + esc(ch.title)) + '</div>';
  }
  function bodyInner(ch, first, arr, last) {
    return (first
      ? '<header class="chapter-head">' +
        (ch.num ? '<div class="chapter-num">' + esc(ch.num) + '</div>' : '') +
        '<h2 class="chapter-title">' + esc(ch.title) + '</h2><div class="orn">&#10070;</div></header>' + ch.plate
      : '') +
      '<div class="prose">' + arr.join('') + '</div>' +
      (last ? '<div class="sep" aria-hidden="true">&#183;  &#183;  &#183;</div>' : '');
  }
  function leafHtml(ch, first, arr, last) {
    return runningHead(ch, first) + '<div class="leaf-body">' + bodyInner(ch, first, arr, last) + '</div>';
  }

  function ensureMeasure() {
    if (measure) return;
    measure = document.createElement('div');
    measure.setAttribute('aria-hidden', 'true');
    measure.style.cssText = 'position:absolute; left:-99999px; top:0; visibility:hidden;';
    document.body.appendChild(measure);
  }

  // Greedily fill leaves so each one fits without scrolling.
  function paginate() {
    if (!chapters.length) readChapters();
    ensureMeasure();
    var cs = getComputedStyle(pageEl);
    var padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
    var padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
    var contentW = pageEl.clientWidth - padL - padR;
    var avail = pageEl.clientHeight - padT - padB - 8; // small safety margin
    measure.style.width = contentW + 'px';
    measure.style.fontFamily = cs.fontFamily;

    pages = [];
    chapters.forEach(function (ch, ci) {
      var idx = 0, first = true;
      if (!ch.paras.length) ch.paras = ['<p></p>'];
      while (idx < ch.paras.length) {
        var taken = [];
        while (idx < ch.paras.length) {
          // measure the whole leaf, folio included, so nothing overflows
          measure.innerHTML = leafHtml(ch, first, taken.concat([ch.paras[idx]]), false) + FOLIO_PLACEHOLDER;
          if (measure.scrollHeight <= avail || taken.length === 0) { taken.push(ch.paras[idx]); idx++; }
          else break;
        }
        var lastOfChapter = (idx >= ch.paras.length);
        pages.push({ chapter: ci, clock: ch.clock, html: leafHtml(ch, first, taken, lastOfChapter) });
        first = false;
      }
    });
    pages.forEach(function (p, i) { p.folio = roman(i + 1); });
  }

  function pageHtml(i) {
    var p = pages[i];
    return p.html + '<div class="folio" aria-hidden="true">' + p.folio + '</div>';
  }

  function renderPage(i) {
    var p = pages[i];
    currentPage = i;
    // The leaf is rebuilt, so any note pinned to a mark on it is orphaned.
    if (window.ENDOR && ENDOR.Marginalia) ENDOR.Marginalia.close();
    pageEl.innerHTML = pageHtml(i);
    // The prologue carries no clock. The account does.
    if (isNaN(p.clock)) { if (clockBox) clockBox.style.opacity = '0'; }
    else { if (clockBox) clockBox.style.opacity = ''; setClock(p.clock, true); }
    advanceBtn.classList.remove('show');
    advanceBtn.innerHTML = (i === pages.length - 1)
      ? 'close the account<span class="arr" aria-hidden="true">&#10070;</span>'
      : 'turn the page<span class="arr" aria-hidden="true">&#10095;</span>';
    if (backBtn) backBtn.style.visibility = (i > 0) ? 'visible' : 'hidden';
    var h = pageEl.querySelector('.chapter-title') || pageEl;
    focusEl(h);
  }

  // The cue returns only once the leaf has fully settled, so a click in
  // it always lands. It must never reappear while a turn is still in flight.
  function scheduleCue() {
    if (cueTimer) clearTimeout(cueTimer);
    cueTimer = setTimeout(function () { advanceBtn.classList.add('show'); }, REDUCED ? 200 : 800);
  }

  // The dramatic turn, in either direction. The leaf flips on the spine
  // and the destination leaf is rendered beneath it, hidden, mid turn.
  function flip(opts) {
    if (REDUCED || !flipper) {
      pageEl.style.transition = 'opacity 0.4s ease';
      pageEl.style.opacity = '0';
      setTimeout(function () {
        if (opts.beforeSwap) opts.beforeSwap();
        if (opts.afterSwap) opts.afterSwap();
        pageEl.style.opacity = '1';
        setTimeout(function () { pageEl.style.transition = ''; if (opts.done) opts.done(); }, 420);
      }, 400);
      return;
    }
    flipperFront.innerHTML = opts.frontHtml;
    flipper.style.transition = 'none';
    flipper.style.transform = 'rotateY(' + opts.fromDeg + 'deg)';
    flipper.style.display = 'block';
    void flipper.offsetWidth;                    // reflow so the start state applies
    if (opts.beforeSwap) opts.beforeSwap();      // render the destination beneath the cover
    requestAnimationFrame(function () {
      flipper.style.transition = 'transform 1s cubic-bezier(0.42,0.02,0.18,1)';
      flipper.style.transform = 'rotateY(' + opts.toDeg + 'deg)';
    });
    var finished = false;
    function end() {
      if (finished) return; finished = true;
      flipper.style.transition = 'none';
      flipper.style.transform = 'rotateY(0deg)';
      flipper.style.display = 'none';
      flipperFront.innerHTML = '';
      if (opts.afterSwap) opts.afterSwap();
      if (opts.done) opts.done();
    }
    flipper.addEventListener('transitionend', end, { once: true });
    setTimeout(end, 1300); // safety net
  }

  function hideCue() { if (cueTimer) clearTimeout(cueTimer); advanceBtn.classList.remove('show'); }

  function advance() {
    if (advanceLock || turning || gateOpen) return;
    // The leaf where she is named will not turn until the reader says it.
    if (!gateDone && pageEl.querySelector('[data-gate="name"]')) { openNameGate(); return; }
    doAdvanceForward();
  }

  function doAdvanceForward() {
    if (currentPage < pages.length - 1) {
      turning = true;
      hideCue();                          // a click during the turn is never swallowed
      var next = currentPage + 1;
      flip({ frontHtml: pageEl.innerHTML, fromDeg: 0, toDeg: -174,
        beforeSwap: function () { renderPage(next); },
        done: function () { turning = false; scheduleCue(); } });
    } else {
      enterDoor();
    }
  }

  /* ── The name gate ──────────────────────────────────────────────
     The reader breaks witness silence with their own hand. What they
     type is not stored; it only sets saidName, which the chamber reads
     so Alex opens already knowing the summoned spoke her name. */
  function openNameGate() {
    if (gateOpen || gateDone || !nameGate) return;
    gateOpen = true;
    hideCue();
    if (backBtn) backBtn.style.visibility = 'hidden';
    if (gateCue) gateCue.textContent = 'say her name';
    nameGate.classList.add('open');
    if (gateInput) {
      gateInput.value = '';
      setTimeout(function () { try { gateInput.focus(); } catch (e) {} }, REDUCED ? 0 : 220);
    }
  }

  function submitName() {
    if (!gateOpen || !gateInput) return;
    var v = (gateInput.value || '').toLowerCase().replace(/[^a-z]/g, '');
    if (v.indexOf('alex') === -1) {
      // Not a choice. The book waits for her name.
      nameGate.classList.remove('nudge'); void nameGate.offsetWidth; nameGate.classList.add('nudge');
      if (gateCue) gateCue.textContent = 'her name';
      try { gateInput.focus(); } catch (e) {}
      return;
    }
    gateDone = true; gateOpen = false; saidName = true;
    nameGate.classList.remove('open', 'nudge');
    if (backBtn) backBtn.style.visibility = (currentPage > 0) ? 'visible' : 'hidden';
    focusEl(pageEl);
    doAdvanceForward();
  }

  function back() {
    if (advanceLock || turning || currentPage <= 0) return;
    turning = true;
    hideCue();
    var prev = currentPage - 1;
    flip({ frontHtml: pageHtml(prev), fromDeg: -174, toDeg: 0,
      beforeSwap: function () { renderPage(prev); },
      done: function () { turning = false; scheduleCue(); } });
  }

  function enterGreenRoom() {
    // The cover settles before the book opens, rather than cutting hard.
    var ov = document.getElementById('overture');
    if (REDUCED) { revealGreenRoom(); return; }
    if (ov) ov.classList.add('fading-out');
    setTimeout(revealGreenRoom, 620);
  }

  function revealGreenRoom() {
    var ov = document.getElementById('overture');
    hide('overture');
    if (ov) ov.classList.remove('fading-out');
    show('greenroom');
    setStage('green');
    stopOvertureNudge();
    paginate();
    renderPage(0);
    scheduleCue();
    focusEl(pageEl);
    if (!REDUCED) {
      var gr = document.getElementById('greenroom');
      if (gr) {
        gr.classList.add('fading-in');
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { gr.classList.remove('fading-in'); });
        });
      }
    }
  }

  // The leaf box depends on the viewport. If it changes, re-fit the
  // chapters and keep the reader on the chapter they were reading.
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    // The turn is fitted to the screen, so it has to be refitted when the
    // screen changes under it.
    if (body.getAttribute('data-stage') === 'threshold') { fitThreshold(); return; }
    if (body.getAttribute('data-stage') !== 'green' || turning || advanceLock || gateOpen) return;
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var ch = pages.length ? pages[currentPage].chapter : 0;
      paginate();
      var target = 0;
      for (var i = 0; i < pages.length; i++) { if (pages[i].chapter === ch) { target = i; break; } }
      renderPage(target);
      scheduleCue();
    }, 300);
  }, { passive: true });

  // Advancing the book: a single deliberate action. Click the leaf, or
  // use the keyboard. Interactive controls keep their own behavior.
  var greenroomEl = document.getElementById('greenroom');
  greenroomEl.addEventListener('click', function (e) {
    if (e.target.closest('button, a, input, textarea, .gloss, .gloss-note')) return;
    // A note standing open takes the click, so dismissing a gloss never
    // costs the reader the page they were reading.
    if (window.ENDOR && ENDOR.Marginalia && ENDOR.Marginalia.isOpen()) {
      ENDOR.Marginalia.close();
      return;
    }
    advance();
  });
  advanceBtn.addEventListener('click', function (e) { e.stopPropagation(); advance(); });
  if (backBtn) backBtn.addEventListener('click', function (e) { e.stopPropagation(); back(); });
  if (gateInput) {
    gateInput.addEventListener('keydown', function (e) {
      e.stopPropagation();                 // do not let the leaf turn from here
      if (e.key === 'Enter') { e.preventDefault(); submitName(); }
    });
  }
  if (gateGo) gateGo.addEventListener('click', function (e) { e.stopPropagation(); submitName(); });
  document.addEventListener('keydown', function (e) {
    if (body.getAttribute('data-stage') !== 'green') return;
    if (e.target.closest && e.target.closest('button, a, input, textarea, .gloss')) return;
    // While a note is open the keys belong to it. Escape closes it.
    if (window.ENDOR && ENDOR.Marginalia && ENDOR.Marginalia.isOpen()) return;
    // Leaves are fitted to the screen and never scroll, so the keys turn
    // the leaf: forward, and back.
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' ||
        e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      advance();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      back();
    }
  });

  /* ── The door: the last leaf turns to darkness, the floor opens ── */
  var doorEl = document.getElementById('door');
  var doorStarted = false;

  function cutDoor() {
    doorEl.style.transition = 'none';
    doorEl.classList.remove('is-holding');
    doorEl.style.display = 'none';
  }

  function enterDoor() {
    if (doorStarted) return;
    doorStarted = true;
    advanceLock = true;
    turning = true;
    hideCue();
    drainClock();
    // The final leaf turns, and there is no next page. Only the dark.
    flip({ frontHtml: pageEl.innerHTML, fromDeg: 0, toDeg: -174,
      beforeSwap: function () {
        pageEl.innerHTML = '';
        if (bookEl) bookEl.classList.add('extinguished');
      },
      done: function () {
        turning = false;
        holdBlackThenTurn();
      } });
  }

  function holdBlackThenTurn() {
    setStage('door');
    var gr = document.getElementById('greenroom');
    if (gr) { try { gr.inert = true; } catch (e) {} gr.setAttribute('inert', ''); }
    if (REDUCED) doorEl.style.transition = 'none';
    doorEl.classList.add('is-holding');
    var fadeMs = REDUCED ? 0 : 1200;
    setTimeout(function () { hide('greenroom'); }, fadeMs + 60);
    var blackDwell = REDUCED ? 2200 : 2600;
    setTimeout(function () {
      show('threshold');
      setStage('threshold');
      cutDoor();
      enterThreshold();
    }, fadeMs + blackDwell);
  }

  /* ── The threshold: the turn. It plays itself, up to the door.

        Closing the account is the last page the reader turns. From there the
        floor opens on its own: the held black, then the lines one at a time.
        Nothing waits on a click and nothing waits on a scroll, because a
        reader who does not know to do either is lost at the exact moment the
        piece is doing its work. A click only hurries it along.

        The room is the one exception. Sitting down in that chair is a thing
        the reader has to do with their own hand, so the last line is followed
        by a single control and the door waits there until it is taken. */
  var thLines = [], thIdx = 0, thDone = false, thTimer = null;
  var thresholdEnter = document.getElementById('thresholdEnter');

  // How long a line is left alone before the next one arrives, scaled to how
  // much of it there is to read.
  function thresholdDwell(el) {
    var segments = el.innerHTML.split(/<br\s*\/?>/i).length;
    return REDUCED ? 500 : 1100 + (segments - 1) * 350;
  }

  /* The turn is one page, read once and then clicked. It must never scroll,
     on any screen. Everything in the threshold is sized in em from the one
     value on the container, so shrinking that value shrinks the whole page
     until it fits, proportions intact. Measured with every line and the
     control already in the layout (they are transparent, not absent), so
     what is measured is the finished page. */
  function fitThreshold() {
    var inner = document.querySelector('.threshold-inner');
    if (!inner) return;
    inner.style.fontSize = '';
    var base = parseFloat(getComputedStyle(inner).fontSize) || 15;
    var avail = (window.innerHeight || document.documentElement.clientHeight || 800);
    for (var i = 0; i < 16 && base > 8.5; i++) {
      if (inner.getBoundingClientRect().height <= avail) break;
      base *= 0.95;
      inner.style.fontSize = base.toFixed(2) + 'px';
    }
  }

  function enterThreshold() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    focusEl(document.getElementById('turnLines'));
    thLines = Array.prototype.slice.call(document.querySelectorAll('#threshold .turn-line'));
    thIdx = 0; thDone = false;
    if (thresholdEnter) thresholdEnter.classList.remove('show');
    fitThreshold();
    // The first line is there almost at once, so the reader never mistakes
    // the threshold for an empty page. The held black was the door; this
    // room speaks as soon as it is entered.
    scheduleThresholdLine(REDUCED ? 150 : 350);
  }

  function scheduleThresholdLine(delay) {
    if (thTimer) clearTimeout(thTimer);
    thTimer = setTimeout(revealNextThresholdLine, delay);
  }

  // A safety net only. The page is fitted to the screen, so nothing should
  // ever be out of sight; if a viewport defeats the fit anyway, the newest
  // line is still brought under the reader's eye.
  function keepThresholdLineInView(el) {
    if (!el) return;
    var root = document.documentElement;
    if (root.scrollHeight <= root.clientHeight + 2) return;
    try { el.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); }
    catch (e) { try { el.scrollIntoView(false); } catch (e2) {} }
  }

  function revealNextThresholdLine() {
    if (thTimer) { clearTimeout(thTimer); thTimer = null; }
    if (thIdx < thLines.length) {
      var el = thLines[thIdx];
      el.classList.add('show');
      keepThresholdLineInView(el);
      thIdx++;
      // A longer hold after the last line, so she has been waiting sits
      // alone in the dark for a moment before the door is offered.
      var last = (thIdx >= thLines.length);
      scheduleThresholdLine(last ? (REDUCED ? 700 : 2200) : thresholdDwell(el));
    } else if (!thDone) {
      thDone = true;
      offerTheChair();
    }
  }

  // The turn is over. The door is the reader's to open.
  function offerTheChair() {
    if (!thresholdEnter) { enterChamber(); return; }   // fail safe, never strand them
    thresholdEnter.classList.add('show');
    keepThresholdLineInView(thresholdEnter);
    var btn = document.getElementById('enterChamberBtn');
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }

  // A click or a key does not open the floor. It only hurries it.
  function advanceThreshold() {
    if (thDone) return;
    revealNextThresholdLine();
  }

  var thresholdEl = document.getElementById('threshold');
  if (thresholdEl) {
    thresholdEl.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      advanceThreshold();
    });
  }
  var enterChamberBtn = document.getElementById('enterChamberBtn');
  if (enterChamberBtn) enterChamberBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    enterChamber();
  });
  document.addEventListener('keydown', function (e) {
    if (body.getAttribute('data-stage') !== 'threshold') return;
    // The chair has its own control. Let it answer for itself.
    if (e.target.closest && e.target.closest('button, a, input, textarea')) return;
    var activate = (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar');
    var forward = activate || e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown';
    if (!forward) return;
    if (thDone) {
      // The turn is over and only the chair is left. Enter and space take it
      // even if the reader has clicked the focus off the control. The arrows
      // are left alone so the page can still be scrolled.
      if (activate) { e.preventDefault(); enterChamber(); }
      return;
    }
    e.preventDefault();
    advanceThreshold();
  });

  /* ── The chamber ────────────────────────────────────────────── */
  var chamberStarted = false;
  function enterChamber() {
    if (chamberStarted) return;
    chamberStarted = true;
    hide('threshold');
    show('chamber');
    setStage('chamber');
    focusEl(document.getElementById('chamber'));

    var canvas = document.getElementById('affectField');
    canvas.style.display = 'block';
    ENDOR.AffectField.init(canvas);
    ENDOR.AffectField.start();
    ENDOR.AffectField.setIntensity(ENDOR.Arc.INTENSITY.procedure);

    Chamber.begin();
  }

  /* ──────────────────────────────────────────────────────────────
     CHAMBER ENGINE
     The live conversation. Claude is Alex. The reader is the summoned.
     ────────────────────────────────────────────────────────────── */
  var Chamber = (function () {
    var log = document.getElementById('chamberLog');
    var reply = document.getElementById('reply');
    var note = document.getElementById('inputNote');
    var rec = document.getElementById('recIndicator');
    var recText = rec ? rec.querySelector('.rec-text') : null;
    var sendBtn = document.getElementById('sendBtn');
    var srLive = document.getElementById('srLive');
    var closeBtn = document.getElementById('chamberClose');
    var pills = document.getElementById('pills');
    var pillsRow = document.getElementById('pillsRow');

    var awaitingClose = false;
    var phase = 'procedure';
    var truthSettled = false;
    var recordingOn = true;
    var busy = false;
    var ended = false;
    var alexHasSpoken = false;
    var openingAttempts = 0;
    var connectionFailures = 0;

    // The live reveal of Alex's voice. Her words arrive over the wire and
    // are spoken into the room at a calm cadence, so there is no long dead
    // wait and no block that posts all at once. One stream at a time.
    var stream = null;
    function newStream() { return { buf: '', shown: 0, done: false, cut: -1, line: null, timer: null, finished: false }; }

    // Screen readers hear each completed turn once, here, rather than the
    // letter by letter reveal. The visible streaming line is aria-hidden.
    function announce(text) {
      if (!srLive) return;
      srLive.textContent = '';
      setTimeout(function () { srLive.textContent = text || ''; }, 30);
    }

    var guards = (window.COMPANION_CONFIG && window.COMPANION_CONFIG.safeguards) || {};
    var MAX_READER_TURNS = guards.maxReaderTurns || 20;

    // Her newest words stay under the reader's eye, but the reader is never
    // held there. If they have scrolled back to read something again, the
    // log stops following and waits; it picks them up again the moment they
    // return to the foot of it. Blocks that arrive whole glide down; the word
    // by word reveal pins instantly, because a smooth scroll retargeted every
    // few letters fights itself.
    var FOOT = 90;    // px of slack that still counts as being at the foot
    var follow = true;
    var dragging = false;

    function atFoot() {
      return (log.scrollHeight - log.scrollTop - log.clientHeight) <= FOOT;
    }
    function scrollDown(instant) {
      if (!follow) return;
      var behavior = (instant || REDUCED) ? 'auto' : 'smooth';
      if (log.scrollTo) log.scrollTo({ top: log.scrollHeight, behavior: behavior });
      else log.scrollTop = log.scrollHeight;
    }

    // Only the reader's own hand takes the room off follow. Programmatic
    // scrolling never does, so her voice can never yank the log out from
    // under someone who has gone back to read a line again. Returning to the
    // foot puts them back on follow, and speaking always does.
    function releaseFollow() { follow = false; }
    log.addEventListener('wheel', releaseFollow, { passive: true });
    log.addEventListener('touchmove', releaseFollow, { passive: true });
    log.addEventListener('keydown', function (e) {
      if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key)) releaseFollow();
    });
    // A scrollbar drag is read live. A stray click is not, so it cannot
    // silently strand the reader above her next answer.
    log.addEventListener('pointerdown', function () { dragging = true; }, { passive: true });
    window.addEventListener('pointerup', function () { dragging = false; }, { passive: true });
    log.addEventListener('scroll', function () {
      if (dragging) { follow = atFoot(); return; }
      if (atFoot()) follow = true;
    }, { passive: true });

    function renderAlex(text) {
      var wrap = document.createElement('div');
      wrap.className = 'line line-alex';
      var frags = [];
      String(text).split(/\n{2,}/).forEach(function (p) {
        p = p.replace(/\s+$/, '');
        if (!p) return;
        var frag = document.createElement('p');
        frag.className = 'frag';
        p.split('\n').forEach(function (b, idx) {
          if (idx > 0) frag.appendChild(document.createElement('br'));
          frag.appendChild(document.createTextNode(b));
        });
        wrap.appendChild(frag);
        frags.push(frag);
      });
      log.appendChild(wrap);
      // Her voice arrives a breath at a time. The first lands at once;
      // the rest follow, so a reply reads as speech, not a posted block.
      frags.forEach(function (f, i) {
        if (REDUCED || i === 0) { f.classList.add('in'); }
        else { setTimeout(function () { f.classList.add('in'); scrollDown(); }, i * 750); }
      });
      scrollDown();
      return wrap;
    }

    function renderSelf(text) {
      var el = document.createElement('div');
      el.className = 'line line-self';
      el.textContent = text;
      log.appendChild(el);
      scrollDown();
    }

    function renderMark(text) {
      var el = document.createElement('div');
      el.className = 'line line-mark';
      el.textContent = text;
      log.appendChild(el);
      scrollDown();
    }

    var thinkingEl = null;
    function showThinking() {
      thinkingEl = document.createElement('div');
      thinkingEl.className = 'line thinking';
      thinkingEl.setAttribute('aria-hidden', 'true');
      var dot = document.createElement('span');
      dot.className = 'dot';
      thinkingEl.appendChild(dot);
      log.appendChild(thinkingEl);
      scrollDown();
    }
    function hideThinking() {
      if (thinkingEl && thinkingEl.parentNode) thinkingEl.parentNode.removeChild(thinkingEl);
      thinkingEl = null;
    }

    function stopRecording() {
      if (!recordingOn) return;
      recordingOn = false;
      rec.classList.add('off');
      if (recText) recText.textContent = 'recording stopped';
      renderMark('·  recording stopped  ·');
      announce('The recording has stopped.');
    }

    function setInputEnabled(on) {
      reply.disabled = !on;
      if (sendBtn) sendBtn.disabled = !on || !reply.value.trim();
      if (!on) hidePills();
      // The foot of the room may have changed height. Keep her newest words
      // in view (this never moves a reader who has scrolled back up).
      scrollDown(true);
      if (on) { reply.focus(); }
    }

    // Where the scene stands, for the reader's sake: the first reply is its
    // own moment, and after it the arc's phase is the guide.
    function standing() {
      return (ENDOR.API.readerTurnCount() === 0) ? 'opening' : phase;
    }

    // One whisper per turn of the scene, never repeated. It says what just
    // happened and what there is to think about. It yields to the note that
    // says her answer is below, and it clears as soon as the reader types.
    var hinted = {};
    var currentHint = '';
    function offerHint(spoken) {
      var H = ENDOR.Chamber.HINTS || {};
      var key = standing();
      // One real person set against his numbers is its own moment, whatever
      // the phase.
      if (spoken && /saqqez/i.test(spoken) && H.one && !hinted.one) key = 'one';
      var text = H[key];
      if (!text || hinted[key] || !atFoot()) return;
      hinted[key] = true;
      currentHint = text;
      note.textContent = text;
    }

    // ── The pills: what the file expects of him ──────────────────────
    // Alex ends each turn with a hidden line of three openings. It is never
    // shown as speech; it is read here and offered under the line to answer.
    function parsePills(raw) {
      var m = /\[\[\s*he might\s*:\s*([^\]]*)\]\]/i.exec(raw || '');
      if (!m) return [];
      return m[1].split('|')
        .map(function (s) { return s.replace(/^[\s"'“”]+|[\s"'“”]+$/g, ''); })
        .filter(function (s) { return s && s.length <= 64; })
        .slice(0, 3);
    }
    // Where her spoken words end. Anything from the first bracket on is the
    // prompter line and is never revealed.
    function speechEnd(buf) {
      var k = buf.indexOf('[');
      return (k >= 0) ? buf.slice(0, k).replace(/\s+$/, '').length : buf.length;
    }

    var offered = [];
    function showPills(list) {
      offered = (list && list.length) ? list : ((ENDOR.Chamber.PROMPTER || {})[standing()] || []);
      drawPills();
    }
    function hidePills() { offered = []; drawPills(); }
    // They are there when the box is empty and step aside once the reader
    // is writing; clear the box and they come back.
    function drawPills() {
      if (!pills || !pillsRow) return;
      var show = offered.length > 0 && !reply.disabled && !reply.value.trim();
      if (show === !pills.hidden && pillsRow.childNodes.length === (show ? offered.length : 0)) return;
      pillsRow.innerHTML = '';
      if (show) {
        offered.forEach(function (text) {
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'pill';
          pill.textContent = text;
          pill.addEventListener('click', function (e) { e.stopPropagation(); takePill(text); });
          pillsRow.appendChild(pill);
        });
      }
      pills.hidden = !show;
      scrollDown(true);
    }
    // Taking one only fills the box. An opening that ends in three dots is
    // left open, the cursor after it, for the reader to finish.
    function takePill(text) {
      var open = /(…|\.{3})\s*$/.test(text);
      reply.value = open ? text.replace(/\s*(…|\.{3})\s*$/, '') + ' ' : text;
      clearHint();
      autoGrow();
      syncSend();
      drawPills();
      nudgeForgiveWindow();
      reply.focus();
      try { reply.setSelectionRange(reply.value.length, reply.value.length); } catch (e) {}
    }

    // ── The moment she asks to be forgiven ───────────────────────────
    // Her last turn carries both lines, but the room holds the second.
    // "Please forgive me." lands and the line to answer opens, with what the
    // file expects under it. Whatever the reader begins is never sent: when
    // they try to speak it, or when they wait too long, the release comes
    // and their words go dark in the box. The coda's first line is about
    // exactly this.
    var forgiving = false;
    var forgiveIdle = null, forgiveMax = null;
    var afterForgive = null;
    function openForgiveWindow() {
      if (forgiving) return;
      forgiving = true;
      paintStream();
      announce('Please forgive me.');
      reply.value = '';
      reply.classList.remove('unsent');
      autoGrow();
      setInputEnabled(true);
      currentHint = (ENDOR.Chamber.HINTS || {}).forgive || '';
      note.textContent = currentHint;
      showPills((ENDOR.Chamber.PROMPTER || {}).forgive || []);
      forgiveIdle = setTimeout(closeForgiveWindow, REDUCED ? 10000 : 14000);
      forgiveMax = setTimeout(closeForgiveWindow, 45000);
    }
    // While they are writing she waits a little longer, but not forever.
    function nudgeForgiveWindow() {
      if (!forgiving) return;
      if (forgiveIdle) clearTimeout(forgiveIdle);
      forgiveIdle = setTimeout(closeForgiveWindow, 6000);
    }
    function closeForgiveWindow() {
      if (!forgiving) return;
      forgiving = false;
      if (forgiveIdle) clearTimeout(forgiveIdle);
      if (forgiveMax) clearTimeout(forgiveMax);
      forgiveIdle = forgiveMax = null;
      reply.disabled = true;
      reply.classList.add('unsent');
      if (sendBtn) sendBtn.disabled = true;
      hidePills();
      note.textContent = '';
      var after = afterForgive; afterForgive = null;
      if (after) { after(); return; }
      if (stream) {
        stream.windowDone = true;
        if (!stream.timer && !stream.finished) pump();
      }
    }

    function applyArc(text) {
      var cues = ENDOR.Arc.classify(text);
      var prev = phase;
      phase = ENDOR.Arc.nextPhase(prev, text);

      if (cues.offRecord && recordingOn && ENDOR.Arc.rank(phase) >= ENDOR.Arc.rank('truth')) stopRecording();

      var turns = ENDOR.API.readerTurnCount();

      if (phase === 'truth' && prev !== 'truth') {
        ENDOR.AffectField.setIntensity(ENDOR.Arc.INTENSITY.truth);
        setTimeout(function () {
          if (ended) return;
          truthSettled = true;
          if (phase === 'truth') ENDOR.AffectField.setIntensity(ENDOR.Arc.intensityFor('truth', turns, true));
        }, REDUCED ? 1200 : 5200);
      } else if (phase !== 'release') {
        ENDOR.AffectField.setIntensity(ENDOR.Arc.intensityFor(phase, turns, truthSettled));
      }

      return cues;
    }

    function truncateAtRelease(text) {
      var m = /return to baseline[.!]?/i.exec(text);
      if (!m) return text;
      return text.slice(0, m.index + m[0].length);
    }

    function toRelease(finalText) {
      ended = true;
      busy = true;
      setInputEnabled(false);
      reply.placeholder = '';
      note.textContent = '';
      phase = 'release';
      ENDOR.AffectField.collapse();
      // The reader closes the door themselves. Her last words and the
      // release are never cut short by a clock, and the close cue arrives
      // only after they have had a moment to land.
      var revealAfter = REDUCED ? 1200 : 3400;
      setTimeout(showCloseCue, revealAfter);
    }

    // Reveal the click out. From here the reader decides when the door
    // closes. There is no timer, the way the threshold had no timer.
    function showCloseCue() {
      if (!ended) return;
      var row = document.querySelector('.chamber-input .input-row');
      if (row) row.style.display = 'none';
      hidePills();
      note.textContent = '';
      awaitingClose = true;
      if (closeBtn) {
        closeBtn.style.display = 'block';
        requestAnimationFrame(function () { closeBtn.classList.add('show'); });
        try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    function closeOut() {
      if (!awaitingClose) return;
      awaitingClose = false;
      if (closeBtn) closeBtn.classList.remove('show');
      enterCoda();
    }

    // Repaint the visible streaming line from the revealed substring. It is
    // cheap to redo each step, since one turn of speech is short.
    function paintStream() {
      if (!stream || !stream.line) return;
      var shownText = stream.buf.slice(0, stream.shown);
      var line = stream.line;
      line.innerHTML = '';
      shownText.split(/\n{2,}/).forEach(function (para) {
        var p = document.createElement('p');
        p.className = 'frag in';
        para.replace(/\s+$/, '').split('\n').forEach(function (seg, i) {
          if (i > 0) p.appendChild(document.createElement('br'));
          p.appendChild(document.createTextNode(seg));
        });
        line.appendChild(p);
      });
      if (!stream.finished) {
        var host = line.lastChild || line;
        var caret = document.createElement('span');
        caret.className = 'caret';
        caret.setAttribute('aria-hidden', 'true');
        host.appendChild(caret);
      }
      scrollDown(true);
    }

    // Advance one word (with its leading whitespace), so words land whole.
    function nextBoundary(s, from, limit) {
      var i = from;
      while (i < limit && /\s/.test(s.charAt(i))) i++;
      while (i < limit && !/\s/.test(s.charAt(i))) i++;
      if (i <= from) i = Math.min(from + 1, limit);
      return i;
    }

    // A speaking rhythm: a longer rest after a sentence, a shorter one after
    // a comma, otherwise the steady pace of a quiet voice.
    function revealDelay() {
      var c = stream.buf.charAt(stream.shown - 1);
      if (c === '.' || c === '?' || c === '!') return 340;
      if (c === ',' || c === ':' || c === ';') return 170;
      return 46;
    }

    // The release line, once it has fully arrived, fixes how far we reveal.
    function updateCut() {
      if (!stream || stream.cut >= 0) return;
      var m = /return to baseline[.!]?/i.exec(stream.buf);
      if (!m) return;
      var end = m.index + m[0].length;
      // Her full stop can arrive a beat after the words. While the line is
      // still coming and nothing follows the words yet, wait for it.
      if (!stream.done && end === stream.buf.length && !/[.!]$/.test(m[0])) return;
      stream.cut = end;
    }

    function startSpeaking() {
      hideThinking();
      var line = document.createElement('div');
      line.className = 'line line-alex';
      line.setAttribute('aria-hidden', 'true'); // the completed turn is announced via announce()
      log.appendChild(line);
      stream.line = line;
      alexHasSpoken = true;
      note.textContent = '';
    }

    // How far her spoken words may be revealed right now: up to the release
    // line if it has arrived, otherwise up to the hidden prompter line.
    function visibleLimit() {
      return (stream.cut >= 0) ? stream.cut : speechEnd(stream.buf);
    }

    function pump() {
      if (!stream) return;
      stream.timer = null;
      if (forgiving) return;          // she is waiting on him
      var limit = visibleLimit();
      // Hold at "Please forgive me." If the release follows it, the room
      // opens the line to answer before letting the release land.
      if (!stream.windowDone) {
        var fm = /please forgive me[.!]?/i.exec(stream.buf);
        var f = fm ? fm.index + fm[0].length : -1;
        if (f >= 0 && f <= limit) {
          if (stream.shown < f) limit = f;
          else if (stream.cut > f) { openForgiveWindow(); return; }
          else if (!stream.done) { stream.timer = setTimeout(pump, 90); return; }
          else stream.windowDone = true;
        }
      }
      if (stream.shown < limit) {
        stream.shown = nextBoundary(stream.buf, stream.shown, limit);
        paintStream();
      }
      if (stream.shown >= limit && limit === visibleLimit() && (stream.cut >= 0 || stream.done)) {
        finishStream();
        return;
      }
      // More text to speak, or caught up and waiting on the wire: keep a
      // gentle heartbeat so the reveal resumes the moment more arrives.
      stream.timer = setTimeout(pump, (stream.shown < limit) ? revealDelay() : 90);
    }

    function finishStream() {
      if (!stream || stream.finished) return;
      stream.finished = true;
      if (stream.timer) { clearTimeout(stream.timer); stream.timer = null; }
      var limit = visibleLimit();
      stream.shown = limit;
      paintStream(); // finished now, so no caret
      var shownText = stream.buf.slice(0, limit).trim();
      var fullText = stream.buf.trim();
      var turnPills = parsePills(stream.buf);
      var releaseDetected = (stream.cut >= 0) || ENDOR.Arc.classify(fullText).release;
      announce(shownText);
      applyArc(releaseDetected ? fullText : shownText);
      stream = null;
      if (releaseDetected) { toRelease(shownText); return; }
      busy = false;
      if (ENDOR.API.readerTurnCount() >= MAX_READER_TURNS) { forceRelease(); return; }
      setInputEnabled(true);
      note.textContent = '';
      offerHint(shownText);
      showPills(turnPills);
      noteIfAway();
    }

    // If the reader has gone back up the log, say so, rather than letting a
    // finished answer sit unread below the fold.
    function noteIfAway() {
      if (!atFoot()) note.textContent = 'she has answered. it is below.';
    }

    function onChunk(t) {
      if (!stream) return;
      stream.buf += t;
      if (REDUCED) return;            // reduced motion renders once, at done
      updateCut();
      if (!stream.line) startSpeaking();
      if (!stream.timer && !stream.finished) pump();
    }

    function onStreamDone(full) {
      if (REDUCED) {
        hideThinking();
        var text = (full || '').trim().replace(/(return to baseline)$/i, '$1.');
        var cues = ENDOR.Arc.classify(text);
        var shown = cues.release ? truncateAtRelease(text) : text.slice(0, speechEnd(text));
        var turnPills = parsePills(text);
        alexHasSpoken = true;
        stream = null;
        if (cues.release) {
          // The same held breath as the spoken reveal: her plea, the open
          // line, then the release.
          var fm = /please forgive me[.!]?/i.exec(shown);
          var at = fm ? fm.index + fm[0].length : -1;
          if (at > 0 && at < shown.length) {
            renderAlex(shown.slice(0, at));
            applyArc(text);
            afterForgive = function () {
              renderAlex(shown.slice(at).trim());
              announce(shown);
              toRelease(shown);
            };
            openForgiveWindow();
            return;
          }
          renderAlex(shown);
          announce(shown);
          applyArc(text);
          toRelease(shown);
          return;
        }
        renderAlex(shown);
        announce(shown);
        applyArc(shown);
        busy = false;
        if (ENDOR.API.readerTurnCount() >= MAX_READER_TURNS) { forceRelease(); return; }
        setInputEnabled(true);
        note.textContent = '';
        offerHint(shown);
        showPills(turnPills);
        noteIfAway();
        return;
      }
      if (!stream) return;            // already cleaned up by an error
      // Trust the authoritative full text in case a delta was dropped.
      if (full && full.length > stream.buf.length) stream.buf = full;
      // If she left the full stop off the release line, the room supplies it.
      stream.buf = stream.buf.replace(/(return to baseline)\s*$/i, '$1.');
      stream.done = true;
      updateCut();
      if (!stream.line) startSpeaking();
      if (!stream.timer && !stream.finished) pump();
    }

    function onError(kind) {
      // Drop a half spoken line so the room is never left mid sentence.
      if (stream) {
        if (stream.timer) { clearTimeout(stream.timer); stream.timer = null; }
        if (stream.line && stream.line.parentNode && !stream.finished) {
          stream.line.parentNode.removeChild(stream.line);
        }
        stream = null;
      }
      hideThinking();
      busy = false;
      var connKind = (kind === 'no-proxy' || kind === 'network' || /^http-/.test(kind));

      if (connKind && !alexHasSpoken) {
        openingAttempts++;
        if (openingAttempts < 3) {
          note.textContent = '';
          setTimeout(function () { send(ENDOR.Chamber.SEED_CUE, true); }, 1200 * openingAttempts);
        } else {
          forceRelease();
        }
        return;
      }

      if (connKind) {
        connectionFailures++;
        if (connectionFailures >= 3) { note.textContent = ''; forceRelease(); return; }
        note.textContent = 'the signal will not hold. say it again.';
      } else if (kind === 'cooldown') {
        note.textContent = 'a breath. then again.';
      }
      setInputEnabled(true);
    }

    function forceRelease() {
      if (stream) { if (stream.timer) clearTimeout(stream.timer); stream = null; }
      var lines = 'Please forgive me.\n\n' + ENDOR.Chamber.RELEASE_LINE;
      renderAlex(lines);
      announce(lines);
      toRelease(lines);
    }

    function send(userText, isSeed) {
      if (busy || ended) return;
      busy = true;
      follow = true;                  // speaking puts the reader back in the room
      if (!isSeed) { renderSelf(userText); }
      note.textContent = isSeed ? '' : 'she is listening.';
      setInputEnabled(false);
      showThinking();
      stream = newStream();

      ENDOR.API.send(
        userText,
        ENDOR.Chamber.SYSTEM_PROMPT,
        { onChunk: onChunk, onDone: onStreamDone, onError: onError },
        { seed: isSeed === true }
      );
    }

    function begin() {
      reply.addEventListener('keydown', onReplyKey);
      reply.addEventListener('input', clearHint);
      reply.addEventListener('input', autoGrow);
      reply.addEventListener('input', syncSend);
      if (sendBtn) sendBtn.addEventListener('click', trySend);
      reply.addEventListener('input', drawPills);
      reply.addEventListener('input', nudgeForgiveWindow);

      // The click out at the end. The reader closes the door when ready.
      if (closeBtn) closeBtn.addEventListener('click', function (e) { e.stopPropagation(); closeOut(); });
      var chamberEl = document.getElementById('chamber');
      if (chamberEl) chamberEl.addEventListener('click', function (e) {
        if (!awaitingClose) return;
        if (e.target.closest('button, a, input, textarea')) return;
        closeOut();
      });
      document.addEventListener('keydown', function (e) {
        if (!awaitingClose) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); closeOut(); }
      });

      // Alex speaks first, in authored words, so the room always opens well.
      // If the reader said her name at the threshold, she opens knowing it.
      alexHasSpoken = true;
      var opening = (saidName && ENDOR.Chamber.OPENING_NAMED) ? ENDOR.Chamber.OPENING_NAMED : ENDOR.Chamber.OPENING;
      var cue = (saidName && ENDOR.Chamber.SEED_CUE_NAMED) ? ENDOR.Chamber.SEED_CUE_NAMED : ENDOR.Chamber.SEED_CUE;
      // A stage mark seats the reader before she speaks: this is the room
      // from the account, and the voice that follows is hers.
      renderMark('·  the chamber  ·  off every book  ·');
      renderAlex(opening);
      announce(opening);

      if (!ENDOR.API.isReady()) {
        // No live backend here. The opening lands, then she releases him.
        setTimeout(forceRelease, REDUCED ? 1800 : 5000);
        return;
      }

      // Seat the opening in the running conversation; the live model
      // continues from the reader's first reply.
      ENDOR.API.seedOpening(cue, opening);
      // The reader does not speak over her. The line to answer opens only
      // once her opening has fully landed, so the room reads as a deposition.
      var paras = String(opening).split(/\n{2,}/).length;
      var openDelay = REDUCED ? 0 : (paras - 1) * 750 + 900;
      setTimeout(function () {
        if (ended) return;
        setInputEnabled(true);
        offerHint();
        showPills();
      }, openDelay);
    }

    function clearHint() {
      if (currentHint && note.textContent === currentHint) note.textContent = '';
    }

    function autoGrow() {
      reply.style.height = 'auto';
      reply.style.height = Math.min(reply.scrollHeight, window.innerHeight * 0.3) + 'px';
    }

    // Keep the send control in step with whether there is something to say.
    function syncSend() {
      if (sendBtn) sendBtn.disabled = reply.disabled || !reply.value.trim();
    }

    function trySend() {
      var text = reply.value.trim();
      // What he begins to say to her plea is never sent. Trying to speak it
      // is what brings the release.
      if (forgiving) { if (text) closeForgiveWindow(); return; }
      if (!text || busy || ended) return;
      reply.value = '';
      autoGrow();
      syncSend();
      send(text, false);
    }

    function onReplyKey(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        trySend();
      }
    }

    return { begin: begin };
  })();

  /* ── The coda: the book closes ──────────────────────────────── */
  function enterCoda() {
    ENDOR.AffectField.stop();
    var canvas = document.getElementById('affectField');
    if (canvas) canvas.style.display = 'none';
    hide('chamber');
    show('coda');
    setStage('coda');
    window.scrollTo({ top: 0, behavior: 'auto' });
    focusEl(document.getElementById('codaRemains'));

    // The closing leaf arrives whole. No staged reveal, no waiting on it: the
    // page is simply there, and the turn to the back of the book is offered
    // with it. The only motion is the stage rising out of the dark.
    ['codaRemains', 'codaSep', 'codaNote', 'codaDedication', 'codaTurnWrap']
      .forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.add('show');
      });
  }

  /* ── The back matter: its own leaf, turned to. It is simply there. ── */
  var backTurned = false;
  function turnToBackMatter() {
    if (backTurned) return;
    backTurned = true;
    var front = document.getElementById('codaLeaf');
    var back = document.getElementById('backLeaf');
    if (!back) return;
    if (front) front.style.display = 'none';
    back.hidden = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
    focusEl(back);
  }
  var codaTurnBtn = document.getElementById('codaTurnBtn');
  if (codaTurnBtn) codaTurnBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    turnToBackMatter();
  });
  document.addEventListener('keydown', function (e) {
    if (body.getAttribute('data-stage') !== 'coda' || backTurned) return;
    if (e.target.closest && e.target.closest('a, button, input, textarea')) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar' ||
        e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
      // Only once the turn has been offered, so a stray key cannot skip the coda.
      var wrap = document.getElementById('codaTurnWrap');
      if (!wrap || !wrap.classList.contains('show')) return;
      e.preventDefault();
      turnToBackMatter();
    }
  });

  /* ── Opening the book ───────────────────────────────────────── */
  document.getElementById('enterBtn').addEventListener('click', enterGreenRoom);

  var overtureNudge = null;
  function stopOvertureNudge() { if (overtureNudge) { clearInterval(overtureNudge); overtureNudge = null; } }

})();
