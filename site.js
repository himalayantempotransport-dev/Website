// Set the company's WhatsApp number here, including its country code (digits only).
const WHATSAPP_NUMBER = '';

function whatsappQuoteUrl(number, message) {
  if (!/^[1-9]\d{6,14}$/.test(number)) return null;
  const url = new URL('https://wa.me/' + number);
  url.searchParams.set('text', message);
  return url;
}

const menu = document.querySelector('.menu-toggle');
const header = menu?.closest('header');

if (menu && header) {
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
  }

  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) setMenu(false);
  });
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
}

const quote = document.querySelector('#quote');
if (quote) setupQuote(quote);

function setupQuote(form) {
  const { from, to, type, size, mobile } = form.elements;
  const details = document.querySelector('#details');
  const review = document.querySelector('#review-request');
  const message = document.querySelector('#message');
  const copyStatus = document.querySelector('#copy-status');
  const homeSizes = ['1 BHK / Studio', '2 BHK', '3 BHK', '4+ BHK', 'A few items'];
  const freightSizes = ['Part load', 'Full truck', 'Multiple trucks'];
  const sizes = {
    home: homeSizes, local: homeSizes,
    office: ['1–10 workstations', '11–30 workstations', '31+ workstations'],
    car: ['1 car', '2 cars', '3+ cars'],
    bike: ['1 bike', '2 bikes', '3+ bikes'],
    warehouse: freightSizes, commercial: freightSizes, machinery: freightSizes,
    furniture: ['Single item', '2–5 pieces', '6+ pieces'],
    hire: ['Small tempo', 'Large tempo', 'Truck', 'Multiple vehicles'],
  };

  function updateSizes() {
    const options = [...sizes[type.value], 'Help me choose'];
    const previous = size.value;
    size.replaceChildren(...options.map(label => new Option(label)));
    if (options.includes(previous)) size.value = previous;
  }

  type.addEventListener('change', updateSizes);
  updateSizes();

  document.querySelectorAll('[data-type]').forEach(link => {
    link.addEventListener('click', () => {
      type.value = link.dataset.type;
      updateSizes();
    });
  });

  document.querySelectorAll('.explore[data-service]').forEach(button => {
    button.addEventListener('click', () => {
      const card = button.closest('article');
      details.dataset.service = button.dataset.service;
      details.querySelector('h2').textContent = card.querySelector('h3').textContent;
      details.querySelector('#service-description').textContent = card.querySelector('p').textContent;
      details.querySelector('#service-tip').textContent = card.querySelector('.tip').textContent;
      details.showModal();
    });
  });

  document.querySelector('#choose-service')?.addEventListener('click', () => {
    type.value = details.dataset.service;
    updateSizes();
    details.close();
    location.hash = 'quote';
    form.scrollIntoView({ block: 'start' });
    (from.value.trim() ? type : from).focus({ preventScroll: true });
  });

  form.addEventListener('invalid', event => {
    event.target.setAttribute('aria-invalid', 'true');
    const error = document.getElementById(event.target.id + '-error');
    if (error) event.target.setAttribute('aria-describedby', error.id);
  }, true);
  form.addEventListener('input', event => {
    if (event.target.validity.valid && event.target.hasAttribute('aria-invalid')) {
      event.target.removeAttribute('aria-invalid');
      event.target.removeAttribute('aria-describedby');
    }
  });

  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.querySelector('.btn-label');
  const quoteSentDialog = document.querySelector('#quote-sent');
  const sentSummary = document.querySelector('#sent-summary');

  function setSubmitting(loading) {
    submitButton.disabled = loading;
    submitButton.classList.toggle('is-loading', loading);
    submitButton.setAttribute('aria-busy', String(loading));
    if (submitLabel) {
      submitLabel.textContent = loading ? 'Sending Request…' : 'Ask for a Quote';
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitButton.disabled) return;
    const request = [
      'Hello HTT, please send me a quote.',
      '',
      'From: ' + from.value.trim(),
      'To: ' + to.value.trim(),
      'Service: ' + type.selectedOptions[0].text,
      'Move size: ' + size.value,
      'Mobile: +91 ' + mobile.value.replace(/\D/g, '').slice(-10),
    ].join('\n');

    const summary = [
      'From: ' + from.value.trim(),
      'To: ' + to.value.trim(),
      'Service: ' + type.selectedOptions[0].text,
      'Move size: ' + size.value,
      'Mobile: +91 ' + mobile.value.replace(/\D/g, '').slice(-10),
    ].join('\n');

    const payload = {
      from: from.value.trim(),
      to: to.value.trim(),
      type: type.selectedOptions[0].text,
      size: size.value,
      mobile: '+91 ' + mobile.value.replace(/\D/g, '').slice(-10),
      'bot-field': form.elements['bot-field']?.value || '',
    };

    const fields = new URLSearchParams(new FormData(form));
    fields.set('type', payload.type);
    fields.set('mobile', payload.mobile);
    setSubmitting(true);
    try {
      const response = await fetch('/.netlify/functions/send-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || 'Submission was not accepted');
      }
      // Also forward to Netlify Forms when registered at deploy time as a dashboard backup.
      if (!form.hasAttribute('data-netlify')) {
        fetch(form.action, { method: 'POST', body: fields }).catch(() => {});
      }
    } catch (error) {
      console.error('Quote submission failed:', error);
      message.textContent = request;
      copyStatus.textContent = '';
      review.showModal();
      return;
    } finally {
      setSubmitting(false);
    }
    form.reset();
    updateSizes();
    if (quoteSentDialog && typeof quoteSentDialog.showModal === 'function') {
      if (sentSummary) sentSummary.textContent = summary;
      quoteSentDialog.showModal();
    }
    const chat = whatsappQuoteUrl(WHATSAPP_NUMBER, request);
    if (chat) window.location.assign(chat.href);
  });

  document.querySelector('#copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.textContent);
      copyStatus.textContent = 'Request copied.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(message);
      copyStatus.textContent = 'Your request is selected. Use Copy to copy it.';
    }
  });
}

const callDialog = document.getElementById('call-options');
if (callDialog && typeof callDialog.showModal === 'function') {
  document.getElementById('call-us').addEventListener('click', event => {
    event.preventDefault();
    callDialog.showModal();
  });
}

if (callDialog) {
  const feedback = callDialog.querySelector('.call-feedback');
  callDialog.addEventListener('close', () => { feedback.textContent = ''; });
  for (const button of callDialog.querySelectorAll('.copy-phone')) {
    button.addEventListener('click', async () => {
      const card = button.closest('.phone-card');
      const number = card.querySelector('.dial').getAttribute('href').slice(4);
      try {
        await navigator.clipboard.writeText(number);
        feedback.textContent = card.querySelector('.phone-number').textContent.trim() + ' copied.';
      } catch {
        window.getSelection().selectAllChildren(card.querySelector('.phone-number'));
        feedback.textContent = 'Number selected. Use Copy to copy it.';
      }
    });
  }
}
