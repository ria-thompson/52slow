// index.html is the editorial source of truth. Keep the standalone week URL
// available without a framework, runtime fetch, or duplicate copy editing.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const output = home
  .replace('<title>52slow</title>', '<title>52slow — week</title>')
  .replace('<body data-page="home">', '<body data-page="week">')
  .replace('<div class="shell">', '<div class="shell" hidden>');
const target = path.join(root, 'week.html');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== output) {
    console.error('week.html is out of sync. Run node scripts/sync-week.cjs.');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(target, output);
}
