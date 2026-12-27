/*
 * browser-tests.node.js — OPTIONAL developer test in a real browser. The website does not need it.
 *
 * Opens index.html straight from the folder (file://, network blocked) at four screen sizes and checks that every
 * scene fits the screen, that text is readable, and that nothing spills over or breaks.
 *
 * Run (developers only):   npm install playwright   then   node tests/browser-tests.node.js
 */
'use strict';
var path = require('path'), chromium;
try { chromium = require('playwright').chromium; } catch (e) { console.log('This optional test needs playwright.'); process.exit(2); }
var URL0 = 'file://' + path.resolve(__dirname, '..', 'index.html'), pass = 0, fail = 0;
function ok(c, name, info) { if (c) { pass += 1; } else { fail += 1; console.log('FAIL  ' + name + (info ? '  → ' + info : '')); } }
var SIZES = [['smartboard', 1920, 1080, false], ['laptop', 1366, 768, false], ['phone sideways', 844, 390, true], ['phone', 390, 844, true]];

async function run(browser, s) {
  var ctx = await browser.newContext({ viewport: { width: s[1], height: s[2] }, hasTouch: s[3], isMobile: s[3] }), page = await ctx.newPage(), errors = [], out = [];
  await ctx.route(/^https?:/, function (r) { out.push(r.request().url()); return r.abort(); });
  page.on('pageerror', function (e) { errors.push(e.message); }); page.on('console', function (m) { if (m.type() === 'error') { errors.push(m.text()); } });
  await page.goto(URL0);
  var ids = await page.evaluate(function () { return window.LessonContent.sections.map(function (x) { return x.id; }); });
  for (var i = 0; i < ids.length; i++) {
    var n = await page.evaluate(function (id) { window.LightApp.go(id); window.LightApp.show(id); return window.LightApp.live.stage ? window.LightApp.live.stage.scenes.length : 0; }, ids[i]);
    ok(await page.evaluate(function () { return document.documentElement.scrollWidth <= window.innerWidth + 1; }), s[0] + ' ' + ids[i] + ': no sideways scroll');
    for (var k = 0; k < n; k++) {
      await page.evaluate(function (q) { window.LightApp.live.stage.scene(q); }, k);
      await page.waitForTimeout(90);
      var r = await page.evaluate(function () {
        function box(e) { var b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height }; }
        var S = window.LightApp.live.stage, it = S.built[S.index()], ask = it.box.querySelector('.st-ask'), res = { id: S.scenes[S.index()].block.id };
        if (ask) { var a = box(ask.querySelector('.st-ask-in')); res.ask = [a.h, ask.clientHeight]; ask.hidden = true; }
        res.stage = box(S.el); res.dock = box(it.box.querySelector('.st-dock')); res.next = box(it.box.querySelector('.btn-next')); res.H = window.innerHeight; res.W = window.innerWidth;
        var pic = it.box.querySelector('.sim-stage, .st-widget'); res.pic = box(pic);
        res.small = Array.prototype.filter.call(it.box.querySelectorAll('.st-dock button, .st-dock input[type=range], .st-dock label.ctrl-check'), function (e) { var b = e.getBoundingClientRect(); return b.width && e.type !== 'range' && (b.height < 43.5 || b.width < 43.5); }).length;
        var v = it.box.querySelector('.st-big:not([hidden]) .big-v'); res.big = v ? parseFloat(getComputedStyle(v).fontSize) : null;
        res.lbl = null; var svg = it.box.querySelector('.sim-svg');
        if (svg) { var sb = box(svg), vb = svg.viewBox.baseVal, sc = Math.min(sb.w / vb.width, sb.h / vb.height); res.lbl = Math.min.apply(null, Array.prototype.map.call(svg.querySelectorAll('text'), function (t) { return parseFloat(t.getAttribute('font-size')) * sc; }).concat([99])); }
        var html = it.box.querySelector('.sim-html'); res.over = html ? [html.scrollHeight - html.clientHeight, html.scrollWidth - html.clientWidth] : null;
        res.eye = it.box.querySelector('.st-eye canvas') ? box(it.box.querySelector('.st-eye canvas')).h : null;
        return res;
      });
      var nm = s[0] + ' ' + r.id + ': ';
      ok(r.stage.b <= r.H + 1 && r.dock.b <= r.H + 1 && r.stage.t >= 0, nm + 'the stage and its buttons fit on the screen', JSON.stringify([r.stage, r.dock]));
      ok(r.next.b <= r.H + 1 && r.next.r <= r.W + 1 && r.next.w > 40, nm + 'the Next button can be seen');
      ok(r.pic.h >= (s[2] < 500 ? 120 : r.H * (s[1] < 500 ? 0.16 : 0.45)), nm + 'the picture is large', Math.round(r.pic.h) + ' px');
      ok(r.small === 0, nm + 'buttons are at least 44 px', String(r.small));
      if (r.big && s[1] === 1920) { ok(r.big >= 40, nm + 'the key values are at least 40 px', String(r.big)); }
      if (r.lbl != null) { ok(r.lbl >= 11.5, nm + 'labels are readable', r.lbl.toFixed(1) + ' px'); }
      if (r.over) { ok(r.over[0] <= 2 && r.over[1] <= 2, nm + 'the picture does not spill over', r.over.join(',')); }
      if (r.eye != null) { ok(r.eye > 70, nm + 'the eye view is shown', String(r.eye)); }
    }
  }
  // the lesson, a reload in the middle of it, and the clicker
  await page.evaluate(function () { window.LightApp.lesson.start(); }); await page.waitForTimeout(150);
  for (i = 0; i < 6; i++) { await page.keyboard.press('PageDown'); await page.waitForTimeout(40); }
  var before = await page.evaluate(function () { var L = window.LightApp.lesson; L.update(); return [L.i, L.scene]; });
  ok(before[0] + before[1] > 0, s[0] + ': the clicker moves the lesson on', before.join());
  await page.reload(); await page.waitForTimeout(250);
  var after = await page.evaluate(function () { var L = window.LightApp.lesson; return [L.i, L.scene, L.active]; });
  ok(after[2] && after[0] === before[0] && after[1] === before[1], s[0] + ': the lesson goes on after a reload', before.join() + ' / ' + after.join());
  // gliding: a preset ends exactly at its value
  await page.evaluate(function () { window.LightApp.lesson.stop(); window.LightApp.show('curved'); var S = window.LightApp.live.stage, i = S.scenes.map(function (x) { return x.block.kind; }).indexOf('curved'); S.scene(i); if (S.built[i].ask) { S.built[i].ask.hidden = true; } S.sim().move({ d: 60 }, 200); });
  await page.waitForTimeout(700); ok(await page.evaluate(function () { return window.LightApp.live.stage.sim().state.d === 60; }), s[0] + ': a glide ends at the right place');
  ok(errors.length === 0, s[0] + ': no errors', errors.slice(0, 3).join(' | ')); ok(out.length === 0, s[0] + ': nothing is loaded from the internet', out[0]);
  await ctx.close();
}
(async function () {
  var b = await chromium.launch(); await Promise.all(SIZES.map(function (s) { return run(b, s); })); await b.close();
  console.log(pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' checks'); process.exit(fail ? 1 : 0);
}()).catch(function (e) { console.log('TEST CRASHED: ' + (e.stack || e)); process.exit(3); });
