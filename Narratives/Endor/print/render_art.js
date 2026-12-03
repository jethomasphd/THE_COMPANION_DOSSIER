/* ═══════════════════════════════════════════════════════════════
   ENDOR PROTOCOL · print edition · art

   Strikes the engraved plates, the clock faces and the sigil as PNGs
   for the Word manuscript. The plates are read straight out of the
   sprite in ../index.html, so the print edition and the live piece
   can never drift apart: change a plate there, run this again.

   Two changes are made for paper, and only two. The parchment fill
   becomes white, because the page is the paper now. The ink goes to
   a true near-black, because a press prints black better than brown.
   Gilt and rubric are left exactly as they were struck.

   Run:   node render_art.js
   Needs: playwright (already present wherever the site is built)
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SRC = path.join(__dirname, '..', 'index.html');
const OUT = path.join(__dirname, 'art');
const PX = 900;                       // 3 inches at 300 dpi, far more than a plate needs

const INK = '#17120c';
function forPaper(svg) {
  return svg
    .replace(/#f0e6cd/gi, '#ffffff')   // parchment fill: the page is the paper
    .replace(/#322517/gi, INK)         // body ink
    .replace(/#6a5639/gi, '#5b5348');  // soft ink, the hatching
}

function readPlates() {
  const html = fs.readFileSync(SRC, 'utf8');
  const frame = /<g id="frame">([\s\S]*?)<\/g>/.exec(html);
  if (!frame) throw new Error('The roundel frame was not found in index.html');
  const plates = {};
  const re = /<symbol id="(plate-[a-z0-9]+)" viewBox="0 0 240 240">([\s\S]*?)<\/symbol>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const inner = m[2].replace(/<use href="#frame"\/>/, '<g>' + frame[1] + '</g>');
    plates[m[1]] = forPaper(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">' + inner + '</svg>'
    );
  }
  return plates;
}

// The clock on the wall. Eight minutes points the hand straight up and it
// sweeps as the time drains, the same arithmetic the live piece uses.
function clockSvg(minutes) {
  const deg = (8 - minutes) / 8 * 360;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    '<circle cx="50" cy="50" r="38" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
    '<line x1="50" y1="14" x2="50" y2="19" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<line x1="86" y1="50" x2="81" y2="50" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<line x1="50" y1="86" x2="50" y2="81" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<line x1="14" y1="50" x2="19" y2="50" stroke="' + INK + '" stroke-width="1.4"/>' +
    '<line x1="50" y1="50" x2="50" y2="17" stroke="#7a1f1f" stroke-width="3" stroke-linecap="round"' +
    ' transform="rotate(' + deg.toFixed(2) + ' 50 50)"/>' +
    '<circle cx="50" cy="50" r="2.4" fill="#7a1f1f"/>' +
    '</svg>'
  );
}

// The sigil of the piece. Drawn rather than typed, because the middle
// device is in none of the three book faces and a press should never be
// left to choose a substitute.
function sigilSvg(color) {
  function loz(cx, r) {
    return 'M' + cx + ' ' + (30 - r) + ' L' + (cx + r * 0.72) + ' 30 L' + cx + ' ' + (30 + r) +
           ' L' + (cx - r * 0.72) + ' 30 Z';
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 60">' +
    '<g fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linejoin="round">' +
    '<path d="' + loz(40, 15) + '"/><path d="' + loz(140, 15) + '"/>' +
    '<path d="' + loz(90, 21) + '"/></g>' +
    '<path d="' + loz(90, 9) + '" fill="' + color + '"/>' +
    '</svg>'
  );
}

(async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [];
  const plates = readPlates();
  Object.keys(plates).forEach(function (id) {
    jobs.push({ name: id + '.png', svg: plates[id], w: PX, h: PX });
  });
  [8, 7, 5, 4, 3, 2, 1, 0].forEach(function (min) {
    jobs.push({ name: 'clock-' + min + '.png', svg: clockSvg(min), w: 400, h: 400 });
  });
  jobs.push({ name: 'sigil.png', svg: sigilSvg(INK), w: 720, h: 240 });
  jobs.push({ name: 'sigil-light.png', svg: sigilSvg('#ffffff'), w: 720, h: 240 });

  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const job of jobs) {
    await page.setViewportSize({ width: job.w, height: job.h });
    await page.setContent(
      '<html><body style="margin:0;background:transparent">' +
      job.svg.replace('<svg ', '<svg width="' + job.w + '" height="' + job.h + '" style="display:block" ') +
      '</body></html>'
    );
    await page.screenshot({ path: path.join(OUT, job.name), omitBackground: true });
    console.log('struck  ' + job.name);
  }
  await browser.close();
  console.log(jobs.length + ' pieces of art in ' + OUT);
})().catch(function (e) { console.error(e); process.exit(1); });
