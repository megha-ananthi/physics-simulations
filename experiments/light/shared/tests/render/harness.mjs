// Headless test harness for the 3D light experiments: jsdom + headless-gl (WebGL1) + Three.js r162.
// Development tool only; the site does not load it. See README.md in this folder.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const MODS = (process.env.LIGHT_TEST_MODULES || '').replace(/\/+$/, '');
if (!MODS) { console.error('Set LIGHT_TEST_MODULES to a node_modules folder outside the repository. See README.md.'); process.exit(2); }
const require = createRequire(MODS + '/');
const { JSDOM } = require('jsdom');
const createGL = require('gl');
const { PNG } = require('pngjs');

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
export const OUT = process.env.LIGHT_TEST_OUT || path.join(os.tmpdir(), 'light-shots');
mkdirSync(OUT, { recursive: true });
export async function openPage(rel, opts = {}) {
  const W = opts.w || 1100, H = opts.h || 680;
  const file = path.join(REPO, rel);
  const html = readFileSync(file, 'utf8').replace(/<script[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g, '').replace(/<script type="importmap">[\s\S]*?<\/script>/g, '');
  const dom = new JSDOM(html, { url: pathToFileURL(file).href, pretendToBeVisual: false });
  const win = dom.window;
  win.__LIGHT_TEST__ = true;
  const errors = [];
  win.addEventListener('error', e => errors.push(String(e.error || e.message)));
  // sizes
  Object.defineProperty(win.HTMLElement.prototype, 'clientWidth', { get() { return this.classList && this.classList.contains('stage') ? W : 0; }, configurable: true });
  Object.defineProperty(win.HTMLElement.prototype, 'clientHeight', { get() { return this.classList && this.classList.contains('stage') ? H : 0; }, configurable: true });
  win.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0 }; };
  let gl = null;
  const orig = win.HTMLCanvasElement.prototype.getContext;
  win.HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    if (type === 'webgl2' || (opts.noGL && /webgl/.test(type))) return null;
    if (type === 'webgl' || type === 'experimental-webgl') {
      if (!this.__gl) {
        const g = createGL(W, H, Object.assign({}, attrs, { stencil: true, preserveDrawingBuffer: true }));
        const tex = g.texImage2D.bind(g);
        let flip = false;
        const ps = g.pixelStorei.bind(g);
        g.pixelStorei = (p, v) => { if (p === g.UNPACK_FLIP_Y_WEBGL) flip = !!v; return ps(p, v); };
        g.texImage2D = (...a) => {
          if (a.length === 6 && a[5] && typeof a[5].getContext === 'function') {
            const c = a[5]; const ctx = c.getContext('2d'); const id = ctx.getImageData(0, 0, c.width, c.height);
            let data = new Uint8Array(id.data.buffer.slice(0));
            if (flip && !opts.noManualFlip) { const row = c.width * 4; const out = new Uint8Array(data.length); for (let y = 0; y < c.height; y++) out.set(data.subarray(y * row, (y + 1) * row), (c.height - 1 - y) * row); data = out; }
            ps(g.UNPACK_FLIP_Y_WEBGL, 0);
            const r = tex(a[0], a[1], a[2], c.width, c.height, 0, a[3], a[4], data);
            ps(g.UNPACK_FLIP_Y_WEBGL, flip ? 1 : 0);
            return r;
          }
          return tex(...a);
        };
        this.__gl = g; gl = g;
      }
      return this.__gl;
    }
    return orig.call(this, type, attrs);
  };
  for (const k of ['window', 'document', 'HTMLElement', 'HTMLCanvasElement', 'HTMLImageElement', 'Element', 'Node', 'Event', 'CustomEvent', 'getComputedStyle', 'DOMParser', 'localStorage']) {
    try { Object.defineProperty(globalThis, k, { value: k === 'window' ? win : win[k], configurable: true, writable: true }); } catch (e) { }
  }
  Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true });
  globalThis.self = win;
  win.requestAnimationFrame = () => 0;
  const mainJs = pathToFileURL(path.join(path.dirname(file), opts.main || 'main.js')).href + '?t=' + Date.now() + Math.random();
  const mod = await import(mainJs);
  const lab = win.LIGHT3D;
  const api = {
    win, dom, lab, mod, errors, W, H,
    frames(n = 30, dt = 1 / 30) { for (let i = 0; i < n; i++) lab.step(dt); },
    shot(name) {
      if (!gl) return null;
      lab.render();
      const buf = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      const png = new PNG({ width: W, height: H });
      for (let y = 0; y < H; y++) png.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      const out = path.join(OUT, name + '.png');
      writeFileSync(out, PNG.sync.write(png));
      return out;
    },
    glError() { return gl ? gl.getError() : 0; },
    drag(obj, dx, dy) {
      // drag a 3D object by (dx, dy) pixels, through the real pointer handlers
      const v = new lab.three.Vector3(); obj.getWorldPosition(v); v.y += 1.5; v.project(lab.camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      const c = lab.renderer.domElement, ev = (t, cx, cy) => c.dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
      ev('pointerdown', x, y); for (let i = 1; i <= 6; i++) ev('pointermove', x + dx * i / 6, y + dy * i / 6); ev('pointerup', x + dx, y + dy);
    },
    text(sel) { const e = win.document.querySelector(sel); return e ? e.textContent : null; },
    click(elOrSel) { const e = typeof elOrSel === 'string' ? win.document.querySelector(elOrSel) : elOrSel; e.dispatchEvent(new win.MouseEvent('click', { bubbles: true })); },
    button(label) { return [...win.document.querySelectorAll('button')].find(b => b.textContent.trim() === label); },
    slide(input, v) { input.value = v; input.dispatchEvent(new win.Event('input', { bubbles: true })); },
  };
  return api;
}
