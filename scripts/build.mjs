import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const MAX_FILE_BYTES = 25 * 1024 * 1024; // Cloudflare Pages 25 MiB per-file limit

const PRODUCTION_FILES = [
  'index.html',
  'lien-he.html',
  'GS-LOGO.avif',
  'Video-Trailer.mp4',
  '_headers',
  'css/tokens.css',
  'css/main.css',
  'js/main.js',
  'js/deck.js',
  'js/contact.js',
  'js/parallax.js',
  'assets/images/gioithieu.webp',
  'assets/images/gs-contact-skyline.svg',
  'assets/images/parallax-curves.svg',
  'assets/images/parallax-curves-light.svg',
];

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function collectFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function main() {
  // 1. Clean & rebuild dist/
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const missingSources = [];
  for (const rel of PRODUCTION_FILES) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src)) {
      missingSources.push(rel);
      continue;
    }
    const dest = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }

  if (missingSources.length > 0) {
    console.error('[BUILD FAILED] Missing source files:');
    for (const rel of missingSources) console.error(`  - ${rel}`);
    process.exit(1);
  }

  // 2. Cloudflare Pages 25 MiB per-file limit check
  const distFiles = collectFiles(DIST);
  let totalBytes = 0;
  let largest = { rel: '', size: 0 };
  const oversized = [];

  for (const full of distFiles) {
    const stat = fs.statSync(full);
    const rel = path.relative(DIST, full).replace(/\\/g, '/');
    totalBytes += stat.size;
    if (stat.size > largest.size) {
      largest = { rel, size: stat.size };
    }
    if (stat.size > MAX_FILE_BYTES) {
      oversized.push({ rel, size: stat.size });
    }
  }

  if (oversized.length > 0) {
    console.error('[CHECK FAILED] Files exceeding Cloudflare Pages 25 MiB limit:');
    for (const f of oversized) console.error(`  - ${f.rel} (${formatMB(f.size)})`);
    process.exit(1);
  }

  // 3. Relative asset reference check across HTML & CSS in dist/
  const brokenRefs = [];
  const checkFileRefs = (relFile, regex) => {
    const absFile = path.join(DIST, relFile);
    const content = fs.readFileSync(absFile, 'utf8');
    let match;
    while ((match = regex.exec(content)) !== null) {
      const rawRef = match[1].trim();
      if (
        !rawRef ||
        rawRef.startsWith('http://') ||
        rawRef.startsWith('https://') ||
        rawRef.startsWith('//') ||
        rawRef.startsWith('data:') ||
        rawRef.startsWith('mailto:') ||
        rawRef.startsWith('tel:') ||
        rawRef.startsWith('#')
      ) {
        continue;
      }
      const cleanRef = rawRef.split('#')[0].split('?')[0];
      if (!cleanRef) continue;
      const target = path.resolve(path.dirname(absFile), cleanRef);
      if (!fs.existsSync(target)) {
        brokenRefs.push(`${relFile} -> ${rawRef}`);
      }
    }
  };

  for (const htmlFile of ['index.html', 'lien-he.html']) {
    checkFileRefs(htmlFile, /(?:src|href)=["'](\.[^"']+)["']/gi);
  }
  checkFileRefs('css/main.css', /url\(\s*['"]?(\.[^'")]+)['"]?\s*\)/gi);

  if (brokenRefs.length > 0) {
    console.error('[CHECK FAILED] Broken relative references in dist/:');
    for (const ref of brokenRefs) console.error(`  - ${ref}`);
    process.exit(1);
  }

  console.log('[BUILD OK] Cloudflare Pages dist/ verified cleanly');
  console.log(`  Files copied : ${distFiles.length}`);
  console.log(`  Total size   : ${formatMB(totalBytes)}`);
  console.log(`  Largest file : ${largest.rel} (${formatMB(largest.size)} / 25.00 MB limit)`);
  console.log('  Broken links : 0');
}

main();
