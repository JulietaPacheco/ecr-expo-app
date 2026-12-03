/**
 * Post-processes the static web build in dist/.
 *
 * `expo export` writes assets that come from packages to
 * dist/assets/node_modules/... Netlify (and other hosts) skip any folder named
 * `node_modules` when publishing, so those files 404 in production
 * (icons, fonts, navigation images). This moves them to dist/assets/vendor/
 * and rewrites every reference in the generated JS/HTML/CSS.
 */
const fs = require('fs');
const path = require('path');

const dist = path.resolve(__dirname, '..', 'dist');
const from = path.join(dist, 'assets', 'node_modules');
const to = path.join(dist, 'assets', 'vendor');

if (!fs.existsSync(dist)) {
  console.error('dist/ not found. Run `expo export --platform web` first.');
  process.exit(1);
}

if (fs.existsSync(from)) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.renameSync(from, to);
}

let rewritten = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(js|html|css|json)$/.test(entry.name)) {
      const src = fs.readFileSync(p, 'utf8');
      const out = src.split('/assets/node_modules/').join('/assets/vendor/');
      if (out !== src) {
        fs.writeFileSync(p, out);
        rewritten++;
      }
    }
  }
};
walk(dist);

const leftovers = [];
const findNodeModules = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const p = path.join(dir, entry.name);
    if (entry.name === 'node_modules') leftovers.push(path.relative(dist, p));
    else findNodeModules(p);
  }
};
findNodeModules(dist);
if (leftovers.length) {
  console.error('Some folders are still named node_modules and will not be published:', leftovers);
  process.exit(1);
}

console.log(`Web build ready: assets moved to assets/vendor, ${rewritten} file(s) updated.`);
