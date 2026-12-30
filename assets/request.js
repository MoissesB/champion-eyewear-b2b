(function () {
  'use strict';

  const catalog = window.CHAMPION_CATALOG;
  const i18n = window.ChampionI18n;
  if (!catalog || !Array.isArray(catalog.products) || !i18n) return;
  const siteBase = new URL('/', window.location.href);

  const STORAGE_KEY = 'champion-professional-request-v3';
  const LEGACY_KEY = 'champion-b2b-request-v2';
  const MINIMUM_UNITS = 24;
  const SPECIAL_ORDER_CODE = 'DAN2026';
  const productMap = new Map(catalog.products.map((product) => [product.id, product]));
  const defaultClient = { name: '', company: '', optical: '', email: '', phoneCountryCode: '', phone: '', city: '', country: '', notes: '' };
  const requiredFields = ['name', 'company', 'optical', 'email', 'phoneCountryCode', 'phone', 'city', 'country'];
  let toastTimer;
  let lastFocused;
  let pdfBusy = false;
  let sending = false;
  let promoDraft = '';
  let promoFeedback = '';

  const copy = {
    es: {
      fab: 'Mi pedido', fabAria: 'Abrir mi pedido Champion', kicker: 'Selección profesional', title: 'Solicitud profesional Champion', intro: 'Seleccione todos los productos y cantidades. Nuestro equipo comercial revisará la disponibilidad y las condiciones de tu selección.', close: 'Cerrar pedido', requestNumber: 'Selección', references: 'referencias', reference: 'referencia', units: 'piezas', unit: 'pieza', minimum: 'Mínimo 24 piezas', ready: 'La selección ya cumple el mínimo de 24 piezas.', remaining: 'Faltan {count} piezas para completar el mínimo de 24 piezas.', quantity: 'Cantidad', remove: 'Quitar', emptyTitle: 'Todavía no ha seleccionado productos.', emptyText: 'Vaya al catálogo, abra una montura o lente de sol y pulse “Añadir a mi pedido”. Puede combinar modelos hasta llegar a 24 piezas.', goCatalog: 'Ir a seleccionar productos', clientTitle: 'Datos de la óptica', clientIntro: 'Complete todos los campos obligatorios. Estos datos se incluirán en el PDF para su óptica e Innova.', name: 'Nombre y apellido', company: 'Empresa / razón social', optical: 'Nombre de la óptica', email: 'Correo profesional', phonePrefix: 'Prefijo internacional', phone: 'Número telefónico', city: 'Ciudad', country: 'País o región', notes: 'Observaciones', namePh: 'Nombre del contacto', companyPh: 'Razón social', opticalPh: 'Nombre comercial', emailPh: 'nombre@empresa.com', phonePh: 'Número sin prefijo', cityPh: 'Ciudad', countryPh: 'País o región', notesPh: 'Surtido, fecha requerida o comentarios…', requiredHelp: 'Para habilitar el envío faltan: {fields}.', invalidEmail: 'Escriba un correo profesional válido.', invalidPhone: 'Selecciona un prefijo y escribe un número telefónico válido.', readyHelp: 'Pedido completo y listo para enviar.', pdf: 'Descargar PDF de mi selección', emailAction: 'Enviar solicitud con PDF', actionNote: 'Recibirás una copia de tu selección en el correo indicado. Nuestro equipo comercial se pondrá en contacto contigo.', noItems: 'Seleccione productos antes de continuar.', incomplete: 'Complete los datos obligatorios y llegue a 24 piezas.', pdfDownloaded: 'PDF del pedido descargado', pdfUnavailable: 'No se pudo generar el PDF. Inténtelo de nuevo.',
      missingNames: { name: 'nombre', company: 'empresa', optical: 'óptica', email: 'correo', phoneCountryCode: 'prefijo internacional', phone: 'número telefónico', city: 'ciudad', country: 'país' }
    },
    en: {
      fab: 'My order', fabAria: 'Open my Champion order', kicker: 'Professional selection', title: 'Champion professional request', intro: 'Select all products and quantities. Our sales team will review availability and terms for your selection.', close: 'Close order', requestNumber: 'Selection', references: 'references', reference: 'reference', units: 'pieces', unit: 'piece', minimum: '24-piece minimum', ready: 'The selection meets the 24-piece minimum.', remaining: '{count} more pieces are needed to reach the 24-piece minimum.', quantity: 'Quantity', remove: 'Remove', emptyTitle: 'You have not selected any products yet.', emptyText: 'Go to the catalog, open an optical frame or sunglass and click “Add to my order”. You may combine models until you reach 24 pieces.', goCatalog: 'Select products', clientTitle: 'Optical-store details', clientIntro: 'Complete every required field. These details will appear in the PDF for your optical store and Innova.', name: 'Full name', company: 'Company / legal name', optical: 'Optical-store name', email: 'Professional email', phonePrefix: 'International prefix', phone: 'Phone number', city: 'City', country: 'Country or region', notes: 'Notes', namePh: 'Contact name', companyPh: 'Legal company name', opticalPh: 'Trading name', emailPh: 'name@company.com', phonePh: 'Number without prefix', cityPh: 'City', countryPh: 'Country or region', notesPh: 'Assortment, required date or comments…', requiredHelp: 'To enable sending, complete: {fields}.', invalidEmail: 'Enter a valid professional email.', invalidPhone: 'Select an international prefix and enter a valid phone number.', readyHelp: 'The complete order is ready to send.', pdf: 'Download my selection as PDF', emailAction: 'Send request with PDF', actionNote: 'We’ll send a copy of your selection to the email address provided. Our sales team will contact you.', noItems: 'Select products before continuing.', incomplete: 'Complete all required details and reach 24 pieces.', pdfDownloaded: 'Order PDF downloaded', pdfUnavailable: 'The PDF could not be generated. Please try again.',
      missingNames: { name: 'name', company: 'company', optical: 'optical store', email: 'email', phoneCountryCode: 'international prefix', phone: 'phone', city: 'city', country: 'country' }
    }
  };

  Object.assign(copy.es, { pdfProgressTitle: 'Preparando tu PDF', pdfProgressLibrary: 'Cargando el generador de PDF…', pdfProgressImages: 'Cargando las imágenes del pedido…', pdfProgressBuilding: 'Creando el documento…', pdfProgressBarLabel: 'PDF en preparación' });
  Object.assign(copy.en, { pdfProgressTitle: 'Preparing your PDF', pdfProgressLibrary: 'Loading the PDF generator…', pdfProgressImages: 'Loading order images…', pdfProgressBuilding: 'Creating the document…', pdfProgressBarLabel: 'Preparing PDF' });
  Object.assign(copy.es, { promoTitle: 'Código promocional', promoPlaceholder: 'Código de pedido especial', promoApply: 'Aplicar', promoRemove: 'Quitar código', promoHelp: 'Con un código autorizado puede preparar una selección de cualquier cantidad, sujeta a confirmación comercial.', promoPending: 'Pulse Aplicar para activar el código.', promoInvalid: 'Código no reconocido. Se mantiene el mínimo de 24 piezas.', promoApplied: 'Código aplicado. Puede preparar una selección de cualquier cantidad, sujeta a confirmación de Innova.', promoSpecial: 'Pedido especial', promoExempt: 'Exento', promoCodeLabel: 'Código aplicado', promoIncomplete: 'Complete los datos obligatorios para preparar la selección especial.', promoEmpty: 'Añada al menos una referencia para preparar el pedido especial.' });
  Object.assign(copy.en, { promoTitle: 'Promotional code', promoPlaceholder: 'Special order code', promoApply: 'Apply', promoRemove: 'Remove code', promoHelp: 'An authorized code lets you prepare a selection of any quantity, subject to commercial confirmation.', promoPending: 'Select Apply to activate the code.', promoInvalid: 'Code not recognized. The 24-piece minimum still applies.', promoApplied: 'Code applied. You may prepare a selection of any quantity, subject to Innova confirmation.', promoSpecial: 'Special order', promoExempt: 'Exempt', promoCodeLabel: 'Applied code', promoIncomplete: 'Complete the required details to prepare the special selection.', promoEmpty: 'Add at least one reference to prepare the special order.' });

  const mailPreview = window.location.origin === 'http://127.0.0.1:8768'
    && document.querySelector('meta[name="champion-mail-preview"]');
  if (mailPreview) {
    Object.assign(copy.es, {
      actionNote: 'Prueba local. Use datos ficticios y un correo @example.invalid. Se guardarán dos copias con PDF en este equipo.',
      captured: 'Prueba completada. Se guardaron las copias para la óptica y el equipo de Innova.',
      uncertain: 'La captura quedó pendiente. Revise el comprobante antes de continuar.',
      invalidPreview: 'Use un correo de prueba @example.invalid.',
      conflict: 'Esta solicitud ya tiene una selección registrada. Inicie otra solicitud para cambiarla.'
    });
    Object.assign(copy.en, {
      actionNote: 'Local test. Use fictional details and an @example.invalid address. Two copies with the PDF will be saved on this computer.',
      captured: 'Test complete. Copies for the optical store and Innova team were saved.',
      uncertain: 'Capture pending. Check the receipt before continuing.',
      invalidPreview: 'Use an @example.invalid test address.',
      conflict: 'This request already has a saved selection. Start a new request to change it.'
    });
  }

  Object.assign(copy.es, {
    pending: 'Procesando solicitud…', sent: 'Gracias por tu solicitud. Hemos enviado una copia a tu correo.',
    partial: 'Hemos recibido tu solicitud. El envío del PDF está pendiente de confirmación. Espera antes de volver a enviarla.',
    failed: 'No se pudo confirmar la solicitud. Conserve su selección y vuelva a intentarlo.',
    limit: 'Espere antes de volver a enviar la solicitud.',
    readyHelp: 'Su selección está lista para revisión.'
  });
  Object.assign(copy.en, {
    pending: 'Processing request…', sent: 'Thank you for your request. We sent a copy to your email.',
    partial: 'We received your request. The PDF email is awaiting confirmation. Please wait before resubmitting.',
    failed: 'We could not confirm the request. Keep your selection and try again.',
    limit: 'Please wait before submitting again.',
    readyHelp: 'Your selection is ready for review.'
  });

  function lang() { return i18n.language === 'en' ? 'en' : 'es'; }
  function tr(key, vars) {
    const value = copy[lang()][key] ?? key;
    return String(value).replace(/\{(\w+)\}/g, (_match, name) => vars && name in vars ? vars[name] : '');
  }
  function escapeHtml(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
  function orderNumber() {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const bytes = new Uint8Array(3);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes); else bytes.forEach((_value, index) => { bytes[index] = Math.floor(Math.random() * 256); });
    return `CH-${date}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }

  function loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || '{}';
      const parsed = JSON.parse(stored);
      const client = { ...defaultClient, ...(parsed.client || {}) };
      client.country = window.ChampionAudience?.normalizeCountryCode?.(client.country) || '';
      const specialCode = String(parsed.specialCode || '').trim().toUpperCase() === SPECIAL_ORDER_CODE ? SPECIAL_ORDER_CODE : '';
      return { items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {}, client, orderNumber: parsed.orderNumber || orderNumber(), specialCode };
    } catch (_error) { return { items: {}, client: { ...defaultClient }, orderNumber: orderNumber(), specialCode: '' }; }
  }
  let state = loadState();
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  function selectedEntries() {
    return Object.entries(state.items).map(([id, quantity]) => ({ product: productMap.get(id), quantity: Math.max(1, Number(quantity) || 1) })).filter((entry) => entry.product);
  }
  function totalUnits(entries = selectedEntries()) { return entries.reduce((sum, entry) => sum + entry.quantity, 0); }
  function specialOrderEnabled() { return state.specialCode === SPECIAL_ORDER_CODE; }
  function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim()); }
  function readiness() {
    const entries = selectedEntries(); const units = totalUnits(entries);
    const missing = requiredFields.filter((field) => !String(state.client[field] || '').trim());
    const emailInvalid = !missing.includes('email') && !validEmail(state.client.email);
    const phoneInvalid = !missing.includes('phoneCountryCode') && !missing.includes('phone') && !window.ChampionAudience?.validPhoneWithPrefix?.(state.client.phoneCountryCode, state.client.phone);
    const special = specialOrderEnabled();
    return { entries, units, missing, emailInvalid, phoneInvalid, special, ready: entries.length > 0 && (special || units >= MINIMUM_UNITS) && missing.length === 0 && !emailInvalid && !phoneInvalid };
  }

  function showToast(message) {
    const toast = document.getElementById('siteToast'); if (!toast) return;
    toast.textContent = message; toast.classList.add('is-visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3000);
  }

  function pdfProgressDialog() {
    let dialog = document.getElementById('requestPdfProgress');
    if (dialog) return dialog;
    const style = document.createElement('style');
    style.textContent = '.request-pdf-progress{position:fixed;inset:0;margin:auto;width:min(420px,calc(100% - 2rem));max-width:none;border:0;border-radius:22px;padding:2rem;background:#fff;color:#111a35;box-shadow:0 28px 90px #050b255c}.request-pdf-progress::backdrop{background:#07102c99;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}.request-pdf-progress-inner{display:grid;justify-items:center;gap:.85rem;text-align:center}.request-pdf-progress img{width:150px;height:auto;object-fit:contain}.request-pdf-progress h2{margin:.3rem 0 0;font-size:clamp(1.35rem,4vw,1.75rem);line-height:1.2}.request-pdf-progress p{min-height:2.5em;margin:0;color:#647087;font-size:.9rem}.request-pdf-progress-track{width:100%;height:14px;overflow:hidden;border-radius:999px;background:#e8ebf2}.request-pdf-progress-track span{display:block;width:35%;height:100%;border-radius:999px;background:#d1122b;animation:request-pdf-loading 1.2s ease-in-out infinite alternate}@keyframes request-pdf-loading{from{transform:translateX(-100%)}to{transform:translateX(290%)}}@media(prefers-reduced-motion:reduce){.request-pdf-progress-track span{animation-duration:2.5s}}';
    document.head.appendChild(style);
    dialog = document.createElement('dialog');
    dialog.id = 'requestPdfProgress';
    dialog.className = 'request-pdf-progress';
    dialog.setAttribute('aria-labelledby', 'requestPdfProgressTitle');
    dialog.setAttribute('aria-describedby', 'requestPdfProgressDetail');
    dialog.innerHTML = `<div class="request-pdf-progress-inner"><img src="${new URL('assets/images/brand/champion-header-display.webp', siteBase).href}" alt="Champion Eyewear" width="150" height="28"><h2 id="requestPdfProgressTitle"></h2><p id="requestPdfProgressDetail" aria-live="polite"></p><div class="request-pdf-progress-track" role="progressbar" aria-label="PDF en preparación"><span></span></div></div>`;
    dialog.addEventListener('cancel', (event) => event.preventDefault());
    document.body.appendChild(dialog);
    return dialog;
  }

  function setPdfProgress(detailKey) {
    const dialog = pdfProgressDialog();
    dialog.querySelector('#requestPdfProgressDetail').textContent = tr(detailKey);
  }

  function shellMarkup() {
    return `<button class="request-fab" type="button" data-request-open aria-label="${escapeHtml(tr('fabAria'))}">${escapeHtml(tr('fab'))} <span data-request-count>0</span></button>
      <div class="request-overlay" data-request-close></div>
      <aside class="request-drawer" id="requestDrawer" role="dialog" aria-modal="true" aria-labelledby="requestTitle" aria-hidden="true">
        <header class="request-drawer-header"><div><span class="eyebrow">${escapeHtml(tr('kicker'))}</span><h2 id="requestTitle">${escapeHtml(tr('title'))}</h2><p>${escapeHtml(tr('intro'))}</p><span class="request-number">${escapeHtml(tr('requestNumber'))} ${escapeHtml(state.orderNumber)}</span></div><button class="drawer-close" type="button" data-request-close aria-label="${escapeHtml(tr('close'))}">×</button></header>
        <div class="request-drawer-body"><div class="request-summary" id="requestSummary"></div><div class="request-progress" id="requestProgress"></div><div class="request-items" id="requestItems"></div>
          <div class="request-promo" aria-describedby="requestPromoStatus"><label for="requestPromoCode">${escapeHtml(tr('promoTitle'))}</label><div class="request-promo-controls"><input id="requestPromoCode" type="text" placeholder="${escapeHtml(tr('promoPlaceholder'))}" autocomplete="off" value="${escapeHtml(specialOrderEnabled() ? SPECIAL_ORDER_CODE : promoDraft)}"><button type="button" data-promo-apply>${escapeHtml(tr('promoApply'))}</button><button type="button" data-promo-remove hidden>${escapeHtml(tr('promoRemove'))}</button></div><p id="requestPromoStatus" role="status">${escapeHtml(tr('promoHelp'))}</p></div>
          <form class="client-form" id="clientForm" novalidate><h3>${escapeHtml(tr('clientTitle'))}</h3><p>${escapeHtml(tr('clientIntro'))}</p><div class="client-form-grid">
            ${fieldMarkup('name', 'name', 'namePh', 'name')}${fieldMarkup('company', 'company', 'companyPh', 'organization')}${fieldMarkup('optical', 'optical', 'opticalPh', 'organization-title')}${fieldMarkup('email', 'email', 'emailPh', 'email', 'email')}${phoneFieldMarkup()}${fieldMarkup('city', 'city', 'cityPh', 'address-level2')}${countryFieldMarkup()}
            <label class="field field-wide"><span>${escapeHtml(tr('notes'))}</span><textarea name="notes" placeholder="${escapeHtml(tr('notesPh'))}">${escapeHtml(state.client.notes)}</textarea></label>
          </div><p class="request-requirements" id="requestRequirements" aria-live="polite"></p></form>
          <div class="request-actions">
            <button type="button" data-request-pdf>${escapeHtml(tr('pdf'))}</button>
            <button class="action-primary" type="button" data-request-submit>${escapeHtml(tr('emailAction'))}</button>
            <p class="request-note" id="mailReceipt" role="status" hidden></p>
            <p class="request-note">${escapeHtml(tr('actionNote'))}</p>
          </div>
        </div>
      </aside>`;
  }
  function fieldMarkup(name, labelKey, placeholderKey, autocomplete, type = 'text') {
    return `<label class="field"><span>${escapeHtml(tr(labelKey))} *</span><input name="${name}" type="${type}" autocomplete="${autocomplete}" value="${escapeHtml(state.client[name])}" placeholder="${escapeHtml(tr(placeholderKey))}" required></label>`;
  }

  function phoneFieldMarkup() {
    return window.ChampionAudience?.renderPhoneField?.('request', state.client.phoneCountryCode, 'phone', tr('phone'), state.client.phone, 'requestPhoneHelp', 'field-wide request-phone-field') || fieldMarkup('phone', 'phone', 'phonePh', 'tel');
  }

  function countryFieldMarkup() {
    return window.ChampionAudience?.renderCountryCombobox?.('request', state.client.country, 'country', tr('country'), 'audience-field-wide field field-wide') || fieldMarkup('country', 'country', 'countryPh', 'country-name');
  }

  function fullClientPhone() {
    return window.ChampionAudience?.formattedPhone?.(state.client.phoneCountryCode, state.client.phone) || state.client.phone;
  }

  function renderShell() {
    const portal = document.getElementById('requestPortal'); if (!portal) return;
    const wasOpen = document.body.classList.contains('drawer-open'); portal.innerHTML = shellMarkup(); render();
    if (wasOpen) { document.querySelector('.request-overlay')?.classList.add('is-open'); document.getElementById('requestDrawer')?.classList.add('is-open'); document.getElementById('requestDrawer')?.setAttribute('aria-hidden', 'false'); }
  }

  function render() {
    const status = readiness();
    document.querySelectorAll('[data-request-count]').forEach((node) => { node.textContent = String(status.entries.length); });
    const summary = document.getElementById('requestSummary');
    if (summary) summary.innerHTML = `<span><strong>${status.entries.length}</strong> ${escapeHtml(status.entries.length === 1 ? tr('reference') : tr('references'))}</span><span><strong>${status.units}</strong> ${escapeHtml(status.units === 1 ? tr('unit') : tr('units'))}</span>`;
    const progress = document.getElementById('requestProgress');
    if (progress) {
      const remaining = Math.max(0, MINIMUM_UNITS - status.units); const percent = status.special ? 100 : Math.min(100, (status.units / MINIMUM_UNITS) * 100);
      progress.innerHTML = `<div class="request-progress-top"><strong>${escapeHtml(status.special ? tr('promoApplied') : remaining ? tr('remaining', { count: remaining }) : tr('ready'))}</strong><span>${status.special ? escapeHtml(tr('promoSpecial')) : `${status.units}/${MINIMUM_UNITS}`}</span></div><div class="request-progress-track"><span style="width:${percent}%"></span></div>`;
    }
    const items = document.getElementById('requestItems');
    if (items) items.innerHTML = status.entries.length ? status.entries.map(({ product: source, quantity }) => {
      const product = i18n.localizeProduct(source);
      return `<article class="request-item"><img src="${escapeHtml(new URL(product.cover, siteBase).href)}" alt="${escapeHtml(product.displayModel)}"><div><h3>${escapeHtml(product.displayModel)}</h3><p>${escapeHtml(product.color)}</p><p>${escapeHtml(product.sku)}</p></div><div class="request-item-controls"><label>${escapeHtml(tr('quantity'))} <input type="number" min="1" max="9999" value="${quantity}" data-request-quantity="${escapeHtml(product.id)}" aria-label="${escapeHtml(tr('quantity'))}: ${escapeHtml(product.displayModel)}"></label><button class="request-remove" type="button" data-request-remove="${escapeHtml(product.id)}">${escapeHtml(tr('remove'))}</button></div></article>`;
    }).join('') : `<div class="request-empty"><strong>${escapeHtml(tr('emptyTitle'))}</strong><p>${escapeHtml(tr(status.special ? 'promoEmpty' : 'emptyText'))}</p><a class="button button-dark" href="/${i18n.language}/b2b/#monturas" data-request-go-catalog>${escapeHtml(tr('goCatalog'))}</a></div>`;
    renderPromo(status);
    updateReadiness(status);
  }
  function renderPromo(status = readiness()) {
    const input = document.getElementById('requestPromoCode');
    const apply = document.querySelector('[data-promo-apply]');
    const remove = document.querySelector('[data-promo-remove]');
    const message = document.getElementById('requestPromoStatus');
    if (!input || !apply || !remove || !message) return;
    input.readOnly = status.special;
    input.value = status.special ? SPECIAL_ORDER_CODE : promoDraft;
    input.setAttribute('aria-invalid', String(Boolean(promoFeedback)));
    apply.hidden = status.special;
    apply.disabled = status.special || !promoDraft.trim();
    remove.hidden = !status.special;
    message.textContent = status.special ? tr('promoApplied') : promoFeedback || (promoDraft.trim() ? tr('promoPending') : tr('promoHelp'));
  }

  function updateReadiness(status = readiness()) {
    const receipt = document.getElementById('mailReceipt');
    if (receipt) receipt.hidden = true;
    const requirements = document.getElementById('requestRequirements');
    if (requirements) {
      if (status.emailInvalid) requirements.textContent = tr('invalidEmail');
      else if (status.phoneInvalid) requirements.textContent = tr('invalidPhone');
      else if (status.missing.length) requirements.textContent = tr('requiredHelp', { fields: status.missing.map((field) => copy[lang()].missingNames[field]).join(', ') });
      else if (status.units < MINIMUM_UNITS && !status.special) requirements.textContent = tr('remaining', { count: MINIMUM_UNITS - status.units });
      else requirements.textContent = tr('readyHelp');
      requirements.classList.toggle('is-ready', status.ready);
    }
    requiredFields.forEach((field) => { const input = document.querySelector(`#clientForm [name="${field}"]`); if (input) input.setAttribute('aria-invalid', String((!state.client[field] || (field === 'email' && status.emailInvalid) || ((field === 'phone' || field === 'phoneCountryCode') && status.phoneInvalid)) && input === document.activeElement ? true : false)); });
    document.querySelectorAll('[data-request-pdf], [data-request-submit]').forEach((button) => { button.disabled = !status.ready || sending || pdfBusy; });
  }

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const openButton = event.target.closest('[data-request-open]'); if (openButton) { event.preventDefault(); openDrawer(openButton); return; }
      if (event.target.closest('[data-request-close]')) { event.preventDefault(); closeDrawer(); return; }
      const catalogLink = event.target.closest('[data-request-go-catalog]'); if (catalogLink) { closeDrawer(); return; }
      const addButton = event.target.closest('[data-request-add]'); if (addButton) { event.preventDefault(); const input = addButton.dataset.quantityTarget ? document.getElementById(addButton.dataset.quantityTarget) : null; add(addButton.dataset.productId, input ? input.value : 1); return; }
      const removeButton = event.target.closest('[data-request-remove]'); if (removeButton) { remove(removeButton.dataset.requestRemove); return; }
      if (event.target.closest('[data-request-pdf]')) downloadPdf();
      if (event.target.closest('[data-request-submit]')) submitRequest();
      if (event.target.closest('[data-promo-apply]')) applyPromo();
      if (event.target.closest('[data-promo-remove]')) removePromo();
    });
    document.addEventListener('change', (event) => { const quantity = event.target.closest('[data-request-quantity]'); if (quantity) updateQuantity(quantity.dataset.requestQuantity, quantity.value); });
    document.addEventListener('input', (event) => {
      if (event.target.id === 'requestPromoCode') {
        promoDraft = event.target.value;
        promoFeedback = '';
        event.target.setAttribute('aria-invalid', 'false');
        document.querySelector('[data-promo-apply]').disabled = !promoDraft.trim();
        document.getElementById('requestPromoStatus').textContent = promoDraft.trim() ? tr('promoPending') : tr('promoHelp');
        return;
      }
      const field = event.target.closest('#clientForm [name]'); if (!field || !(field.name in defaultClient)) return;
      state.client[field.name] = field.value; saveState(); updateReadiness();
    });
    document.addEventListener('keydown', (event) => { if (pdfBusy) { if (event.key === 'Escape') event.preventDefault(); return; } if (event.key === 'Escape' && !event.target.closest?.('[data-phone-search], [data-country-search]')) closeDrawer(); });
  }

  function openDrawer(trigger) {
    lastFocused = trigger || document.activeElement; document.body.classList.add('drawer-open'); document.querySelector('.request-overlay')?.classList.add('is-open'); const drawer = document.getElementById('requestDrawer'); drawer?.classList.add('is-open'); drawer?.setAttribute('aria-hidden', 'false');
    drawer?.querySelector('.drawer-close')?.focus();
  }
  function closeDrawer() { document.body.classList.remove('drawer-open'); document.querySelector('.request-overlay')?.classList.remove('is-open'); const drawer = document.getElementById('requestDrawer'); drawer?.classList.remove('is-open'); drawer?.setAttribute('aria-hidden', 'true'); if (lastFocused?.focus) lastFocused.focus(); }
  function applyPromo() {
    if (!promoDraft.trim()) return;
    if (promoDraft.trim().toUpperCase() !== SPECIAL_ORDER_CODE) {
      promoFeedback = tr('promoInvalid');
      renderPromo();
      return;
    }
    state.specialCode = SPECIAL_ORDER_CODE;
    promoDraft = '';
    promoFeedback = '';
    saveState();
    render();
  }
  function removePromo() {
    state.specialCode = '';
    promoDraft = '';
    promoFeedback = '';
    saveState();
    render();
    document.getElementById('requestPromoCode')?.focus();
  }
  function add(id, quantity = 1) { const product = productMap.get(id); if (!product) return; const requested = Math.max(1, Math.min(9999, Number(quantity) || 1)); state.items[id] = (Number(state.items[id]) || 0) + requested; saveState(); render(); showToast(i18n.t('added', { model: product.displayModel })); window.ChampionAnalytics?.track('add_to_cart', { items: [{ item_id: product.id, item_name: product.displayModel, item_brand: 'Champion', item_category: product.family, item_category2: product.series, item_variant: product.variant, quantity: requested }] }); }
  function remove(id) {
    delete state.items[id];
    if (!selectedEntries().length) {
      state.orderNumber = orderNumber();
      document.querySelector('.request-number').textContent = tr('requestNumber') + ' ' + state.orderNumber;
    }
    saveState();
    render();
  }
  function updateQuantity(id, quantity) { if (!productMap.has(id)) return; state.items[id] = Math.max(1, Math.min(9999, Number(quantity) || 1)); saveState(); render(); }
  function guardReady() { const status = readiness(); if (status.ready) return status; showToast(status.entries.length ? (status.special ? tr('promoIncomplete') : tr('incomplete')) : tr('noItems')); return null; }

  function triggerDownload(blob, name) { const link = document.createElement('a'); const url = URL.createObjectURL(blob); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1800); }

  const endpoint = 'https://meta.champion-innova.com/api/champion-request';

  async function prepareAttempt() {
    const items = selectedEntries().map(({ product, quantity }) => ({ id: product.id, quantity }));
    const client = { ...state.client, phone: fullClientPhone() };
    const payload = { items, client, lang: lang(), specialCode: state.specialCode };
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
    const key = 'champion-request-v2:' + Array.from(new Uint8Array(digest)).join('-');
    const attempt = JSON.parse(localStorage.getItem(key) || 'null') || { id: crypto.randomUUID() };
    localStorage.setItem(key, JSON.stringify(attempt));
    const session = sessionStorage.getItem('champion-session') || crypto.randomUUID();
    sessionStorage.setItem('champion-session', session);
    return { key, attempt, payload: { ...payload, id: attempt.id, session } };
  }

  async function requestDocument(payload, action) {
    const response = await fetch(mailPreview ? '/__preview/request' : endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      body: JSON.stringify({ ...payload, action }), signal: AbortSignal.timeout(60000)
    });
    const reply = await response.json();
    if (!response.ok || reply.ok !== true) throw Error(reply.error === 'try_later' ? 'limit' : 'failed');
    const result = reply.result;
    if (!/^CH-\d{8}-[A-F0-9]{12}$/.test(result?.reference || '') ||
        !result.reference.endsWith(payload.id.replace(/-/g, '').slice(0, 12).toUpperCase())) throw Error('failed');
    return result;
  }

  async function downloadPdf() {
    if (sending || pdfBusy || !guardReady()) return;
    if (mailPreview && !/@example\.invalid$/.test(state.client.email)) return;
    pdfBusy = true;
    const dialog = pdfProgressDialog();
    dialog.querySelector('#requestPdfProgressTitle').textContent = tr('pdfProgressTitle');
    setPdfProgress('pdfProgressBuilding');
    dialog.showModal();
    try {
      const { payload } = await prepareAttempt();
      const result = await requestDocument(payload, 'champion.document');
      if (result.pdf !== 'ready' || !result.document?.startsWith('JVBERi0')) throw Error('pdf');
      const data = Uint8Array.from(atob(result.document), c => c.charCodeAt(0));
      triggerDownload(new Blob([data], { type: 'application/pdf' }), result.reference + '.pdf');
      showToast(tr('pdfDownloaded'));
    } catch {
      showToast(tr('pdfUnavailable'));
    } finally {
      dialog.close();
      pdfBusy = false;
    }
  }

  function showThanks(language, reference) {
    const target = new URL(language === 'es' ? '/es/b2b/gracias/' : '/en/b2b/thank-you/', siteBase);
    const originParams = new URLSearchParams(location.search);
    for (const [key, value] of originParams) {
      if (/^(utm_(source|medium|campaign|content|term|id)|gclid|gbraid|wbraid|champion_ad_model)$/i.test(key)) {
        target.searchParams.append(key, value);
      }
    }
    const model = location.pathname.match(/\/modelos\/([a-z0-9-]+)\//)?.[1] || originParams.get('id');
    sessionStorage.setItem('champion-thanks', JSON.stringify({
      reference, language, model: productMap.has(model) ? model : null
    }));
    location.assign(target.href);
  }

  async function submitRequest() {
    if (sending || pdfBusy || !guardReady()) return;
    const feedback = document.getElementById('mailReceipt');
    const button = document.querySelector('[data-request-submit]');
    sending = button.disabled = true;
    feedback.hidden = false;
    feedback.textContent = tr('pending');
    try {
      if (mailPreview && !/@example\.invalid$/.test(state.client.email)) {
        feedback.textContent = tr('invalidPreview');
        return;
      }
      const { key, attempt, payload } = await prepareAttempt();
      if (attempt.receipt) {
        feedback.textContent = attempt.complete ? tr('sent') : tr('partial');
        return;
      }
      const result = await requestDocument(payload, 'champion.submit');
      const complete = result.pdf === 'ready' && result.team === 'accepted' && result.customer === 'accepted';
      attempt.receipt = result.reference;
      attempt.complete = complete;
      localStorage.setItem(key, JSON.stringify(attempt));
      feedback.textContent = tr(complete ? 'sent' : 'partial');
      if (complete && !mailPreview) showThanks(payload.lang, result.reference);
      else feedback.scrollIntoView({ block: 'nearest' });
    } catch (error) {
      feedback.textContent = tr(error.message === 'limit' ? 'limit' : 'failed');
    } finally {
      sending = false;
      button.disabled = !readiness().ready;
    }
  }

  function mount() { saveState(); renderShell(); bindEvents(); i18n.onChange(renderShell); }
  window.ChampionRequest = { add, open: openDrawer, close: closeDrawer, count: () => selectedEntries().length, readiness, constants: { minimumUnits: MINIMUM_UNITS } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
})();
