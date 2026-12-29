const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const urls = ['sun', 'optical'].flatMap((family) => fs.readFileSync(
  path.join(root, `integrations/champion-b2c-${family}-ad-links.csv`), 'utf8',
).trim().split(/\r?\n/).slice(1).map((line) => [...line.matchAll(/"([^"]*)"/g)][5]?.[1]));

let index = 0;
const failures = [];
async function worker() {
  while (index < urls.length) {
    const url = urls[index++];
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.status !== 200 || response.url !== url) failures.push(`${url}: ${response.status} -> ${response.url}`);
    } catch (error) { failures.push(`${url}: ${error.message}`); }
  }
}

Promise.all(Array.from({ length: 16 }, worker)).then(() => {
  if (failures.length) {
    console.error(failures.slice(0, 20).join('\n'));
    process.exitCode = 1;
  }
  console.log(`public-ad-links: ${urls.length} checked, ${failures.length} failures`);
});
