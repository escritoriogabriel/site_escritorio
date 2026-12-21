(() => {
  'use strict';
  const config = window.SITE_CONFIG || {};
  const phone = config.whatsappNumber || '5547988670233';
  const consentKey = 'gc-analytics-consent';
  const pageVariant = config.pageVariant || document.documentElement.dataset.pageVariant || 'new';
  const landingParams = Object.fromEntries(new URLSearchParams(window.location.search));

  const encodeMessage = (situation) =>
    `Olá, Dr. Gabriel. Vim pelo site e preciso de orientação sobre: ${situation}.`;

  const track = (name, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, page_variant: pageVariant, ...landingParams, ...params });
  };

  const loadScript = (src, id) => {
    if (document.getElementById(id)) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    script.id = id;
    document.head.appendChild(script);
  };

  const initAnalytics = () => {
    if (!config.gaMeasurementId) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', config.gaMeasurementId, { anonymize_ip: true });
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaMeasurementId)}`, 'ga4-script');
    if (config.googleAdsId) window.gtag('config', config.googleAdsId);
    if (config.clarityId) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      const clarityScript = document.createElement('script');
      clarityScript.async = true;
      clarityScript.src = `https://www.clarity.ms/tag/${encodeURIComponent(config.clarityId)}`;
      clarityScript.id = 'clarity-script';
      document.head.appendChild(clarityScript);
    }
  };

  const banner = document.querySelector('[data-cookie-banner]');
  const savedConsent = localStorage.getItem(consentKey);
  if (savedConsent === 'accepted') initAnalytics();
  if (!savedConsent && banner) banner.hidden = false;

  document.querySelector('[data-cookie-accept]')?.addEventListener('click', () => {
    localStorage.setItem(consentKey, 'accepted');
    if (banner) banner.hidden = true;
    initAnalytics();
  });

  document.querySelector('[data-cookie-reject]')?.addEventListener('click', () => {
    localStorage.setItem(consentKey, 'rejected');
    if (banner) banner.hidden = true;
  });

  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    link.addEventListener('click', () => {
      const area = link.dataset.area || 'geral';
      const situation = link.dataset.situation || 'atendimento jurídico';
      const position = link.dataset.position || 'unknown';
      link.href = `https://wa.me/${phone}?text=${encodeURIComponent(encodeMessage(situation))}`;
      track('whatsapp_click', { area, situation, position, page_location: window.location.href, page_variant: pageVariant, utm_source: landingParams.utm_source || '', utm_medium: landingParams.utm_medium || '', utm_campaign: landingParams.utm_campaign || '', utm_content: landingParams.utm_content || '' });
    });
  });

  const areaCopy = {
    geral: {
      title: 'Identifique a sua situação',
      summary: 'Selecione uma área ou clique no problema mais próximo do que você enfrenta para iniciar o atendimento.',
      footer: 'Selecione uma área acima para ver as situações específicas.'
    },
    trabalhista: {
      title: 'Trabalhista: qual problema ocorreu no seu contrato?',
      summary: 'Clique na situação mais próxima para enviar seu relato e conferir verbas rescisórias, registro ou jornada.',
      footer: 'Situações trabalhistas filtradas. Clique em um cartão para abrir o WhatsApp.'
    },
    familia: {
      title: 'Família: qual questão precisa ser resolvida?',
      summary: 'Divórcio, guarda, pensão ou inventário. Escolha a opção correspondente para receber orientação sobre documentos e prazos.',
      footer: 'Situações de família filtradas. Clique em um cartão para abrir o WhatsApp.'
    },
    criminal: {
      title: 'Criminal: você recebeu intimação ou responde a procedimento?',
      summary: 'Antes de comparecer à delegacia ou apresentar resposta, envie o documento para análise imediata do prazo e dos riscos.',
      footer: 'Situações criminais filtradas. Clique em um cartão para abrir o WhatsApp.'
    },
    servidores: {
      title: 'Servidor público: qual ato ou procedimento foi instaurado?',
      summary: 'Notificação, sindicância, PAD ou penalidade disciplinar. Selecione o caso para verificar o prazo de defesa.',
      footer: 'Situações de servidores públicos filtradas. Clique em um cartão para abrir o WhatsApp.'
    },
    concursos: {
      title: 'Concursos públicos: qual decisão prejudicou sua participação?',
      summary: 'Envie o edital e o ato da banca para avaliar impugnação, recurso administrativo ou medida judicial.',
      footer: 'Situações de concursos públicos filtradas. Clique em um cartão para abrir o WhatsApp.'
    },
    licitacoes: {
      title: 'Licitações: qual decisão afetou sua empresa?',
      summary: 'Impugnação de edital, inabilitação, desclassificação ou sanção contratual. Selecione o tema para análise do prazo.',
      footer: 'Situações de licitações filtradas. Clique em um cartão para abrir o WhatsApp.'
    }
  };

  const situationTitle = document.querySelector('[data-situations-title]');
  const situationSummary = document.querySelector('[data-situations-summary]');
  const situationFooter = document.querySelector('[data-situations-footer]');
  const situationCards = [...document.querySelectorAll('[data-situation-card]')];
  const urgentCallout = document.querySelector('[data-urgent-callout]');
  const summaryCards = [...document.querySelectorAll('[data-summary-card]')];
  const areaControls = [...document.querySelectorAll('[data-area-target]')];

  const renderSituations = (area = 'geral', shouldScroll = false) => {
    const copy = areaCopy[area] || areaCopy.geral;
    if (situationTitle) situationTitle.textContent = copy.title;
    if (situationSummary) situationSummary.textContent = copy.summary;
    if (situationFooter) situationFooter.textContent = copy.footer;
    if (urgentCallout) urgentCallout.hidden = area !== 'criminal';

    situationCards.forEach((card) => {
      const visible = area !== 'geral' && card.dataset.area === area;
      card.hidden = !visible;
      card.setAttribute('aria-hidden', String(!visible));
      if (visible) card.classList.add('is-visible');
    });

    summaryCards.forEach((card) => {
      const visible = area === 'geral';
      card.hidden = !visible;
      card.setAttribute('aria-hidden', String(!visible));
      if (visible) card.classList.add('is-visible');
    });

    areaControls.forEach((control) => {
      const active = control.dataset.areaTarget === area;
      control.classList.toggle('is-active', active);
      if (control.matches('[role="tab"]')) {
        control.setAttribute('aria-selected', String(active));
      } else if (control.matches('a, button')) {
        control.setAttribute('aria-current', active ? 'true' : 'false');
      }
    });

    if (shouldScroll) {
      document.querySelector('#situacoes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  areaControls.forEach((control) => {
    control.addEventListener('click', (event) => {
      event.preventDefault();
      const targetArea = control.dataset.areaTarget || 'geral';
      const fromAreasList = control.classList.contains('area-row') || control.classList.contains('summary-card');
      renderSituations(targetArea, fromAreasList);
      history.replaceState(null, '', '#situacoes');
    });
  });

  document.querySelector('[data-area-reset]')?.addEventListener('click', (event) => {
    event.preventDefault();
    renderSituations('geral', false);
    document.querySelector('#atuacao')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', '#atuacao');
  });

  renderSituations('geral');

  const menuToggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('#site-nav');

  const closeMenu = () => {
    menuToggle?.setAttribute('aria-expanded', 'false');
    nav?.classList.remove('menu-open');
    document.body.classList.remove('menu-open');
  };

  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!open));
    nav?.classList.toggle('menu-open', !open);
    document.body.classList.toggle('menu-open', !open);
  });

  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav?.classList.contains('menu-open')) {
      closeMenu();
      menuToggle?.focus();
    }
  });

  const header = document.querySelector('[data-header]');
  const updateHeader = () => header?.classList.toggle('scrolled', window.scrollY > 16);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, obs) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    }), { threshold: 0.12 })
    : null;

  document.querySelectorAll('.reveal').forEach((el) => (observer ? observer.observe(el) : el.classList.add('is-visible')));
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
