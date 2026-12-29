const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'product.html'), 'utf8');
const result = source
  .replace(/target\.hash = .*?;/, "target.hash = location.hash === '#productContact' ? '' : location.hash;")
  .replace(/assets\/product\.min\.js\?v=[^"]+/g, 'assets/product.min.js?v=b2c-20261230')
  .replace(/assets\/product\.min\.js\?v=[^"]+/g, 'assets/product.min.js?v=b2c-20261230')
  .replace('<html lang="es-419">', '<html lang="es-419" data-champion-route-profile="b2c">')
  .replace('<body data-page="product">', '<body data-page="product" data-audience="b2c">')
  .replace('<title>Producto Champion Eyewear</title>', '<title>Explora un modelo Champion Eyewear</title>')
  .replace('INNOVA EYEWEAR · Catálogo profesional para ópticas, cadenas y distribuidores', 'CHAMPION EYEWEAR · Explora modelos y colores')
  .replace(/Catálogo profesional distribuido por Innova Eyewear\./g, 'Modelos Champion para tu estilo.')
  .replace('Antes de enviar el pedido', 'Información útil')
  .replace('Resuelva aquí sus preguntas', 'Preguntas sobre tus monturas Champion')
  .replace('Compra mínima, proceso de revisión, garantía, cobertura, despacho y condiciones comerciales en un solo lugar.', 'Explora el catálogo y consulta a una óptica por el modelo y color que te interesa.')
  .replace('<strong data-i18n="footerConditions">Condiciones del pedido</strong>', '<strong>Champion Eyewear</strong>')
  .replace('<span data-i18n="footerMinimum">Pedido inicial mínimo: 24 piezas</span>', '<span>Explora monturas y gafas de sol</span>')
  .replace('<span data-i18n="footerMix">Combine modelos, colores y cantidades</span>', '<span>Compara modelos y colores</span>')
  .replace(/<a href="https:\/\/wa\.me\/17542360600"[^>]*>WhatsApp Innova<\/a>/, '')
  .replace('<a href="mailto:sales@innova-eyewear.com">sales@innova-eyewear.com</a>', '<span>Pregunta en una óptica cercana por Champion.</span>')
  .replace(/\s*<script defer src="\.\/assets\/request-loader\.min\.js[^\"]*"><\/script>/, '')
  .replace(/\s*<button type="button" data-request-open><span data-i18n="requestShort">[\s\S]*?<\/button>/, '')
  .replace(/    <section class="product-contact-section"[\s\S]*?    <\/section>/, '')
  .replace(/\s*<div id="requestPortal"><\/div>/, '')
  .replace(/\s*<div id="interestPortal"><\/div>/, '')
  .replace(/<div><strong data-i18n="footerService">[\s\S]*?<\/div>/, '<div><strong>Champion Eyewear</strong><span>Explora la colección Champion.</span></div>');

if (result.includes('id="findOptics"') || result.includes('id="productContact"') || result.includes('data-request-open>')) {
  throw new Error('La ficha personal no quedó separada del pedido profesional.');
}
fs.writeFileSync(path.join(root, 'product-consumer.html'), result, 'utf8');
console.log('consumer-product-ok (ficha personal independiente)');
