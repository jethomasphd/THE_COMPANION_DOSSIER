/* ═══════════════════════════════════════════════════════════════
   ENDOR PROTOCOL · print edition · art

   Strikes the one piece of art the manuscript carries: the eclipsed
   sun on the title page. It is read straight out of the sprite in
   ../index.html, so the print edition and the live piece can never
   drift apart: change the plate there, run this again.

   Two changes are made for paper, and only two. The parchment fill
   becomes white, because the page is the paper now. The ink goes to
   a true near-black, because a press prints black better than brown.
   The gilt is left exactly as it was struck.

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

(async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const plates = readPlates();
  if (!plates['plate-front']) throw new Error('The frontispiece was not found in index.html');
  const jobs = [{ name: 'plate-front.png', svg: plates['plate-front'], w: PX, h: PX }];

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
})().catch(function (e) { console.error(e); process.exit(1); });
