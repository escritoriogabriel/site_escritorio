(() => {
  'use strict';

  const CFG = { phone: '5547988670233', ga: 'G-67LWWXKZ9B', ads: 'AW-18128635569', clarity: 'yq0ywh10ra', variant: 'simple' };
  const $ = (selector) => document.querySelector(selector);
  const modal = $('#modal');
  const form = $('#form');
  const options = $('#opcoes');
  const error = $('#erro');
  const details = $('#detalhes');
  let area = 'outro';
  let lastFocused;

  const track = (name, extra = {}) => {
    const params = { area, page_variant: CFG.variant, ...extra };
    window.gtag?.('event', name, params);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...params });
  };

  const messageFor = (situation) => `Olá, Dr. Gabriel. Vim pelo site e preciso de orientação sobre: ${situation}.`;

  const openModal = (trigger) => {
    area = trigger.dataset.area || 'outro';
    const data = AREAS[area] || AREAS.outro;
    lastFocused = trigger;
    form.reset();
    error.textContent = '';
    $('#m-titulo').textContent = data.nome;
    options.hidden = !data.itens.length;
    options.querySelector('div').innerHTML = data.itens.map((text) => `<label><input type="radio" name="s" value="${text}"><span>${text}</span></label>`).join('');
    modal.showModal();
    modal.scrollTop = 0;
    window.setTimeout(() => (data.itens.length ? options.querySelector('input') : details)?.focus(), 0);
    track('modal_open', { position: trigger.dataset.position || 'area-card' });
  };

  document.querySelectorAll('[data-area]:not([data-whatsapp])').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      openModal(button);
    });
  });

  $('#fechar')?.addEventListener('click', () => modal.close());
  modal?.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
  modal?.addEventListener('close', () => lastFocused?.focus?.());
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && modal?.open) modal.close(); });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const situation = form.querySelector('[name=s]:checked')?.value;
    const report = details.value.trim();
    const name = $('#nome').value.trim();
    if (!situation && !report) {
      error.textContent = 'Escolha uma ocorrência ou conte o que aconteceu.';
      (options.hidden ? details : options.querySelector('input'))?.focus();
      return;
    }
    const lines = [
      'Olá, Dr. Gabriel. Vim pelo site e preciso de atendimento imediato.',
      name && `Meu nome é ${name}.`,
      `Área: ${(AREAS[area] || AREAS.outro).nome}.`,
      situation && `Situação: ${situation}.`,
      report && `Relato: ${report}`,
      $('#prazo').checked && 'Tenho prazo, intimação ou audiência próxima.'
    ].filter(Boolean).join('\n');
    track('whatsapp_click', { position: 'modal', situation: situation || 'relato livre' });
    window.open(`https://wa.me/${CFG.phone}?text=${encodeURIComponent(lines)}`, '_blank', 'noopener,noreferrer');
    modal.close();
  });

  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    link.addEventListener('click', () => {
      const linkArea = link.dataset.area || 'geral';
      const situation = link.dataset.situation || 'atendimento imediato';
      link.href = `https://wa.me/${CFG.phone}?text=${encodeURIComponent(messageFor(situation))}`;
      track('whatsapp_click', { area: linkArea, situation, position: link.dataset.position || 'link' });
    });
  });

  const load = (src) => document.head.appendChild(Object.assign(document.createElement('script'), { async: true, src }));
  const analytics = () => {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CFG.ga);
    window.gtag('config', CFG.ads);
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load(`https://www.googletagmanager.com/gtag/js?id=${CFG.ga}`);
    load(`https://www.clarity.ms/tag/${CFG.clarity}`);
  };

  const key = 'gc-analytics-consent';
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  if (saved === 'accepted') analytics();
  if (!saved) $('#cookies').hidden = false;
  document.querySelectorAll('[data-c]').forEach((button) => button.addEventListener('click', () => {
    try { localStorage.setItem(key, button.dataset.c); } catch {}
    $('#cookies').hidden = true;
    if (button.dataset.c === 'accepted') analytics();
  }));

  document.querySelectorAll('[data-year]').forEach((element) => { element.textContent = new Date().getFullYear(); });
})();
