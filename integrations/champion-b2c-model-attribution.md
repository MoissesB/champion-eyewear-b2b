# Champion B2C: enlaces y atribución por modelo

Inventarios derivados de `data/products.json` y comprobados contra la ficha canónica local:

- `champion-b2c-sun-ad-links.csv`: 36 variantes solares, 72 URLs ES/EN.
- `champion-b2c-optical-ad-links.csv`: 104 variantes ópticas, 208 URLs ES/EN.

Cada fila tiene SKU oficial del catálogo, serie, variante, idioma, ID y URL canónica. La columna `google_ads_url_template` es una **plantilla**, no una asignación de video: reemplazar `REEMPLAZAR_LOTE` por el lote/campaña acordado y `REEMPLAZAR_CREATIVO` por el identificador real del anuncio antes de usarla. No publicar la plantilla con esos textos pendientes. Mantener el autoetiquetado de Google Ads; no sustituir ni borrar `gclid`. No poner nombres, teléfonos, emails u otra PII en los parámetros. Un anuncio de modelo específico debe dirigir a la fila de la variante que efectivamente muestra; si la variante no está confirmada, decidirla con el equipo publicitario antes de activar la URL.

Parámetros: `utm_source=google`, `utm_medium=cpc`, `utm_campaign=champion_REEMPLAZAR_LOTE`, `utm_content=ID_REEMPLAZAR_CREATIVO`, `champion_ad_model=SERIE`. Las rutas `/es/b2c/modelos/ID/` y `/en/b2c/modelos/ID/` son fichas canónicas; no dependen de un modal. El parámetro `champion_ad_model` se acepta para atribución solo cuando coincide con la serie de la ficha B2C de entrada y la visita trae `google/cpc`; se conserva en esta pestaña durante la navegación B2C y se descarta al llegar una campaña nueva sin modelo válido. No altera ni redirige el `gclid`.

GA4 existente: `G-10EF1REGL8`, sin añadir otro contenedor ni otra etiqueta. Los eventos existentes `page_view`, `view_item`, `select_item`, `optics_locator_open` y `optics_map_open` ahora pueden incluir `advertised_model` (serie del anuncio) y `viewed_model` (serie de la ficha o tarjeta efectivamente vista/clicada). `view_item` conserva `items[0].item_id` como variante real y `product_series`/`product_variant` propios de la ficha. `optics_locator_open` y `optics_map_open` conservan `product_id` para vincular el interés con la variante real. B2B no recibe `advertised_model`. Para informes en GA4 y Portal Innova, registrar `advertised_model` y `viewed_model` como dimensiones personalizadas de evento y usar `item_id`/`product_id` para detalle de variante; esa configuración externa no se modifica aquí.

La implementación conserva la carga y los eventos GA4 existentes. En localhost la capa de datos es inspeccionable sin enviar datos a Google. No se modifica la gestión de consentimiento existente ni se envían leads de prueba. Los clics de Google Ads, las sesiones GA4 y las vistas de producto son métricas distintas; no atribuir un video a un modelo sin la correspondencia real del anuncio.
