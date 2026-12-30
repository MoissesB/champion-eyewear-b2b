(() => {
  const language = document.documentElement.lang === 'en' ? 'en' : 'es';
  const back = document.querySelector('a');
  const target = new URL(back.href);
  target.search = location.search;
  try {
    const receipt = JSON.parse(sessionStorage.getItem('champion-thanks'));
    if (receipt?.language === language && /^CH-\d{8}-[A-F0-9]{12}$/.test(receipt.reference)) {
      document.querySelector('h1').textContent = language === 'en' ? 'Thank you for your request' : 'Gracias por tu solicitud';
      document.querySelector('#confirmation').hidden = false;
      document.querySelector('#reference').textContent = receipt.reference;
      if (/^ch(?:s-)?\d{2}-c\d+$/.test(receipt.model)) target.pathname += 'modelos/' + receipt.model + '/';
    }
  } catch {
    // Direct visits and browsers with storage disabled show only the catalog link.
  }
  back.href = target.href;
})();
