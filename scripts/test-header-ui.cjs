// Source/release contracts; native geometry is checked separately in browser QA.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'app.config.json'), 'utf8'));
const targets = process.argv.includes('--source-only') ? ['src/index.template.html'] :
  ['src/index.template.html', 'dist/index.html', 'dist/index.self-extract.html', 'pocket-level.html'];
for (const target of targets) {
  let html = fs.readFileSync(path.join(root, target), 'utf8');
  if (target.includes('self-extract') && !html.includes('class="brand-name"')) {
    const payload = html.match(/<script\b[^>]*id="self-extract-payload"[^>]*>([\s\S]*?)<\/script>/)?.[1]
      || html.match(/['"](H4sI[A-Za-z0-9+/=]+)['"]/)?.[1];
    assert.ok(payload, target + ': gzip payload exists');
    html = zlib.gunzipSync(Buffer.from(payload.trim(), 'base64')).toString('utf8');
  }
  const favicon = html.match(/<link rel="icon" href="([^"]+)"/)?.[1];
  const brandIcon = html.match(/<div class="brand-mark"[^>]*><img src="([^"]+)" alt=""><\/div>/)?.[1];
  assert.ok(favicon && favicon.startsWith('data:image/svg+xml,'), target + ': inline favicon exists');
  assert.equal(brandIcon, favicon, target + ': header icon uses exactly the favicon image');
  assert.match(decodeURIComponent(favicon), /viewBox='0 0 64 64'/, target + ': expected favicon geometry');
  const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  assert.ok(header?.includes('Pocket Level'), target + ': title in header');
  assert.doesNotMatch(html, /versionBadge|version-badge|pageTitle/, target + ': no redundant version or hero');
  const help = html.match(/APP:HELP:BEGIN([\s\S]*?)APP:HELP:END/)?.[1];
  assert.match(help, /<details data-bk-about class="build-details">[\s\S]*<\/details>\s*<!--\s*$/, target + ': app info at end of Help');
  assert.match(help, /<circle cx="12" cy="12" r="9"\/><path d="M12 11v5"\/><circle cx="12" cy="8" r="\.8" fill="currentColor" stroke="none"\/>/);
  const license = help.match(/id="appLicenseText">([\s\S]*?)<\/pre>/)?.[1];
  const normalize = s => s?.replace(/\r\n/g, '\n').trim();
  assert.equal(normalize(license), normalize(fs.readFileSync(path.join(root, 'LICENSE'), 'utf8')), target + ': exact MIT text');
  const footer = html.match(/<footer data-bk-footer>([\s\S]*?)<\/footer>/)?.[1];
  assert.match(footer, /id="footerVersion"[\s\S]*MIT License/);
  assert.ok(footer.includes('href="https://github.com/' + config.repository.owner + '/' + config.repository.name + '"'));
  assert.match(footer, /target="_blank" rel="noopener noreferrer"/);
  console.log('PASS header, footer and Help: ' + target);
}
