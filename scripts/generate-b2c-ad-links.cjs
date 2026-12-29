const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const products = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8')).products;
const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;

for (const family of ['sun', 'optical']) {
  const selected = products.filter((product) => product.family === family);
  const rows = [['sku', 'model', 'variant', 'language', 'product_id', 'canonical_url', 'google_ads_url_template']];
  for (const product of selected) {
    if (!product.sku || !/^ch(?:s-)?\d{2}-c\d+$/i.test(product.id)
      || product.series.toLowerCase().replace(/^chs(\d{2})$/, 'chs-$1') !== product.id.replace(/-c\d+$/i, '')) {
      throw new Error(`Invalid model identity: ${product.id}`);
    }
    for (const language of ['es', 'en']) {
      const url = `https://champion-innova.com/${language}/b2c/modelos/${product.id}/`;
      const page = path.join(root, language, 'b2c', 'modelos', product.id, 'index.html');
      if (!fs.existsSync(page) || !fs.readFileSync(page, 'utf8').includes(`<link rel="canonical" href="${url}">`)) {
        throw new Error(`Missing canonical B2C page: ${language}/${product.id}`);
      }
      rows.push([product.sku, product.series, product.variant, language, product.id, url,
        `${url}?utm_source=google&utm_medium=cpc&utm_campaign=champion_REEMPLAZAR_LOTE&utm_content=${product.id}_REEMPLAZAR_CREATIVO&champion_ad_model=${product.series}`]);
    }
  }
  const output = path.join(root, `integrations/champion-b2c-${family}-ad-links.csv`);
  fs.writeFileSync(output, `${rows.map((row) => row.map(quote).join(',')).join('\n')}\n`, 'utf8');
  console.log(`ad-links-ok (${family}: ${selected.length} variants, ${rows.length - 1} language URLs)`);
}
