// Runs every 3D page of the light module: builds it, presses every control, checks for errors and
// saves pictures of every camera view (in LIGHT_TEST_OUT, default: the temp folder).
import { openPage } from './harness.mjs';
const noGL = process.env.NOGL === '1';
const PAGES = ['spoon', 'side-view', 'mirror-images', 'laws-of-reflection', 'same-plane', 'beams-mirrors', 'sun-mirror', 'water-drop', 'lens-images', 'beams-lenses', 'sun-lens', 'image-on-screen', 'numericals'];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL  ' + m); } };
const only = process.argv[2];
for (const name of PAGES) {
  if (only && only !== name) continue;
  const errs = [];
  const origErr = console.error; console.error = (...a) => { const t = a.join(' '); if (!/Not implemented|sRGBToLinear/.test(t) && !(noGL && /Error creating WebGL context/.test(t))) errs.push(t); };
  const origWarn = console.warn; console.warn = (...a) => { const t = a.join(' '); if (!/resized|sRGBToLinear|Multiple instances/.test(t)) errs.push('warn: ' + t); };
  let p;
  try { p = await openPage('experiments/light/' + name + '/index.html', { noGL }); }
  catch (e) { fail++; console.log('FAIL  ' + name + ' did not load: ' + (e.stack || e)); console.error = origErr; console.warn = origWarn; continue; }
  const d = p.win.document, lab = p.lab;
  ok(!!lab, name + ': lab exists');
  ok(lab.ok === !noGL, name + ': WebGL state as expected');
  if (noGL) ok(!!d.querySelector('.nogl'), name + ': shows the "needs 3D graphics" message');
  ok(d.querySelector('.top h1').textContent.length > 5 && d.querySelector('.back').getAttribute('href') === '../index.html', name + ': title and back link');
  ok(d.querySelectorAll('.below .card').length >= 2, name + ': cards below the stage');
  ok(d.querySelectorAll('.side .card').length >= 1, name + ': control cards');
  try {
    p.frames(20);
    if (!noGL) p.shot('all-' + name + '-0');
    // every camera view
    const views = [...d.querySelectorAll('.views button')];
    ok(views.length >= 2, name + ': has camera views');
    let vi = 0;
    for (const b of views) { p.click(b); p.frames(40); if (!noGL) { ok(b.getAttribute('aria-pressed') === 'true', name + ': view "' + b.textContent + '" is selected'); p.shot('all-' + name + '-view' + (vi++)); } }
    if (views[0]) { p.click(views[0]); p.frames(40); }
    // every segmented button
    for (const b of [...d.querySelectorAll('.side .seg button')]) { p.click(b); p.frames(6); ok(b.getAttribute('aria-pressed') === 'true', name + ': option "' + b.textContent + '" can be chosen'); }
    // every slider: minimum, maximum, middle
    for (const s of [...d.querySelectorAll('.side input[type=range]')]) {
      const lo = parseFloat(s.min), hi = parseFloat(s.max);
      for (const v of [lo, hi, (lo + hi) / 2, lo + (hi - lo) * 0.31]) { p.slide(s, v); p.frames(4); }
      ok(/\S/.test(s.parentNode.querySelector('output').textContent), name + ': slider "' + s.parentNode.querySelector('label span').textContent + '" shows its value');
    }
    // every switch, on and off
    for (const c of [...d.querySelectorAll('.side .switch input')]) { for (let k = 0; k < 2; k++) { c.checked = !c.checked; c.dispatchEvent(new p.win.Event('change', { bubbles: true })); p.frames(6); } }
    // every button in the side panel and in the cards below
    for (const b of [...d.querySelectorAll('.side .btn, .below .btn, .below .q .opts button')]) { p.click(b); p.frames(8); }
    // top chips
    for (const b of [...d.querySelectorAll('.top-actions .chip')]) { if (/Full/.test(b.textContent)) continue; p.click(b); p.frames(2); p.click(b); }
    p.frames(60);
    if (!noGL) p.shot('all-' + name + '-end');
    const hud = d.querySelector('.hud').textContent;
    ok(!/NaN|undefined|Infinity|null/.test(hud), name + ': readouts are clean (' + hud.slice(0, 90) + ')');
    ok(!/NaN|undefined/.test(d.querySelector('.below').textContent), name + ': text below is clean');
    const labels = [...d.querySelectorAll('.lbl')].map(l => l.textContent);
    ok(labels.every(t => !/NaN|undefined/.test(t)), name + ': labels are clean');
    ok(p.glError() === 0, name + ': no WebGL error');
  } catch (e) { fail++; console.log('FAIL  ' + name + ' threw: ' + (e.stack || e)); }
  console.error = origErr; console.warn = origWarn;
  ok(p.errors.length === 0 && errs.length === 0, name + ': no errors or warnings ' + JSON.stringify(p.errors.concat(errs)).slice(0, 400));
}
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
