// Maps the bare import 'three' used by the pages to a copy of Three.js installed outside the repository.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
// LIGHT_TEST_MODULES = a node_modules folder OUTSIDE the repository (see README.md in this folder)
const MODS = (process.env.LIGHT_TEST_MODULES || '').replace(/\/+$/, '');
const T = pathToFileURL(MODS + (process.env.THREE_VER === '164' ? '/three/' : '/three162/')).href;
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return { url: T + 'build/three.module.js', shortCircuit: true };
  if (spec.startsWith('three/addons/')) return { url: T + 'examples/jsm/' + spec.slice(13), shortCircuit: true };
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  if (url.startsWith('file:') && url.includes('/experiments/light/') && url.endsWith('.js')) {
    return { format: 'module', source: await readFile(fileURLToPath(url)), shortCircuit: true };
  }
  return next(url, ctx);
}
