/* Overlap QC: seeks a built chapter page and reports every moment a label / card / chip / stamp / info card sits on
 * a subject (.zsubj: people, anything passed to Z.subject) or on Zeroday's face (#dmFace).
 *   node qc_overlap.js <puppeteer-core dir> <chrome exe> <index.html> [step=0.25]
 * Prints JSON lines {from, to, callout, subject, overlap}; exit 1 if any. Called by qc_overlap.py. */
const [, , PUP, CHROME, PAGE, STEP] = process.argv;
const p = require(PUP);
(async () => {
  const b = await p.launch({ executablePath: CHROME, args: ['--allow-file-access-from-files'], defaultViewport: { width: 1920, height: 1080 } });
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file:///' + PAGE.split(String.fromCharCode(92)).join('/'), { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 1500));
  if (errs.length) { console.log(JSON.stringify({ pageerror: errs })); await b.close(); process.exit(2); }
  const hits = await pg.evaluate(step => {
    const tl = Object.values(window.__timelines || {})[0]; if (!tl) return [{ error: 'no timeline' }];
    const vis = el => { let o = 1; for (let q = el; q && q !== document.documentElement; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
    const name = el => (el.id || '') + ' "' + (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '"';
    const callouts = () => { const set = new Set(); document.querySelectorAll('.zchip, .zc, .zinfo, .zcallout, .ftag, .zstamp').forEach(e => set.add(e.closest('.za') || e)); return [...set]; };
    const out = []; const dur = tl.duration();
    for (let t = 0; t < dur; t += step) {
      tl.seek(t, false);
      const subs = [...document.querySelectorAll('.zsubj')].filter(e => vis(e) > 0.5);
      const face = document.getElementById('dmFace'); if (face && vis(document.getElementById('doom')) > 0.5) subs.push(face);
      for (const c of callouts()) { if (vis(c) < 0.5) continue; const A = c.getBoundingClientRect(); if (A.width < 2) continue;
        for (const s of subs) { if (c.contains(s) || s.contains(c)) continue; const B = s.getBoundingClientRect();
          const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
          if (w <= 0 || h <= 0) continue; const ov = (w * h) / Math.min(A.width * A.height, B.width * B.height);
          if (ov > 0.08) out.push({ t: +t.toFixed(2), callout: name(c), subject: s.id === 'dmFace' ? "Zeroday's face" : name(s), overlap: +ov.toFixed(2) }); } }
    }
    return out;
  }, +(STEP || 0.25));
  await b.close();
  const runs = []; for (const h of hits) { if (h.error) { console.log(JSON.stringify(h)); process.exit(2); }
    const r = runs.find(x => x.callout === h.callout && x.subject === h.subject && h.t - x.to <= 0.3);
    if (r) { r.to = h.t; r.overlap = Math.max(r.overlap, h.overlap); } else runs.push({ from: h.t, to: h.t, callout: h.callout, subject: h.subject, overlap: h.overlap }); }
  runs.forEach(r => console.log(JSON.stringify(r)));
  process.exit(runs.length ? 1 : 0);
})();
