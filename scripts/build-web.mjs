#!/usr/bin/env node
/**
 * MyMediary — Zero-dependency web bundle builder for Capacitor.
 * Copies only static runtime assets into ./www while keeping the repo root
 * 100% compatible with zero-build GitHub Pages deployment.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const OUT_DIR = path.join(ROOT, 'www');

const FILES = [
  'index.html',
  'sw.js',
  'manifest.json',
  'manifest-dark.json',
  'favicon.ico',
  'icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon.svg',
];

const DIRS = [
  'styles',
  'js',
  'vendor',
  'data',
  'assets',
  '.well-known',
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === '.DS_Store' || entry === 'Thumbs.db') continue;
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let copiedFiles = 0;
  for (const rel of FILES) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src)) {
      console.warn(`  [SKIP] Missing file: ${rel}`);
      continue;
    }
    copyRecursive(src, path.join(OUT_DIR, rel));
    copiedFiles++;
  }

  let copiedDirs = 0;
  for (const rel of DIRS) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src)) {
      console.warn(`  [SKIP] Missing dir: ${rel}`);
      continue;
    }
    copyRecursive(src, path.join(OUT_DIR, rel));
    copiedDirs++;
  }

  console.log(`[build-web] Built ./www (${copiedFiles} root files, ${copiedDirs} asset directories).`);
}

main();
