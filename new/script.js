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
      title: 'Advogado Trabalhista: Rescisões, indenizações e registros',
      summary: 'Orientação para conferir verbas, provas, vínculos e direitos decorrentes da relação de trabalho.',
      footer: 'Escolha o problema mais próximo ou explique o seu caso diretamente pelo WhatsApp.'
    },
    familia: {
      title: 'Advogado de família: Orientação, responsabilidade e soluções',
      summary: 'Divórcio, guarda, pensão, partilha e inventário com análise cuidadosa dos documentos e do contexto familiar.',
      footer: 'Escolha o tema mais próximo para iniciar uma conversa reservada.'
    },
    criminal: {
      titleHtml: 'Direito Criminal: Defesa estratégica e de excelência. <span class="title-accent">Plantão 24 Horas</span>',
      summary: 'Prisão em flagrante, audiência de custódia, defesas, <i>Habeas Corpus</i> e processos criminais.',
      footer: 'Em situações urgentes, envie a intimação ou explique o que aconteceu antes de prestar declarações.'
    },
    servidores: {
      title: 'Direito de Servidores: Defesa em PAD, demissão ilegal e reintegração ao cargo para servidores municipais, estaduais e federais.',
      summary: 'Atuação na defesa funcional, em sindicâncias, processos disciplinares e revisão de atos administrativos.',
      footer: 'Selecione a situação mais próxima para organizar os documentos e prazos.'
    },
    concursos: {
      title: 'Defesa referência dos candidatos.',
      summary: 'Atuação judicial e extrajudicial em temas como nomeação de cadastro reserva, anulação de questões, reversão de exclusão, inclusão em listas de deficiência ou minorias e aptidão em exames médicos e físicos.',
      footer: 'Envie o edital e o ato da banca para uma análise objetiva do caso.'
    },
    licitacoes: {
      title: 'Licitações: qual decisão afetou sua empresa?',
      summary: 'Impugnação de edital, inabilitação, desclassificação ou sanção contratual. Selecione o tema para análise do prazo.',
      footer: 'Situações de licitações filtradas. Clique em um cartão para abrir o WhatsApp.'
    }
  };

  const commonFaq = [
    ['O atendimento pode ser feito totalmente online?', 'Sim. Realizo consultas por WhatsApp ou videoconferência, com envio digital de documentos e assinatura eletrônica. Se preferir, atendo presencialmente em Balneário Camboriú, SC.'],
    ['O que devo enviar na primeira mensagem?', 'Informe o que aconteceu, a data dos fatos e se existe audiência ou prazo correndo. Se tiver intimação, contrato, termo de rescisão ou decisão administrativa, envie junto.'],
    ['Vocês atendem casos urgentes com prazo próximo?', 'Sim. Avise logo na primeira mensagem quando houver intimação, audiência marcada, mandado ou prazo recursal. A leitura do documento e a verificação do vencimento têm prioridade.'],
    ['Como são informados os valores e a contratação?', 'Após analisar o caso e definir o serviço necessário, apresento a proposta de honorários e a forma de pagamento antes de qualquer compromisso. Você decide se deseja contratar.'],
    ['Vocês atendem clientes de outros estados?', 'Sim. O processo eletrônico permite atuar em Santa Catarina e em outros estados, com atendimento online, conforme a natureza do caso.']
  ];

  const areaFaq = {
    trabalhista: [
      ['Quais documentos ajudam a analisar uma rescisão?', 'Envie o termo de rescisão, contracheques, carteira de trabalho, extrato do FGTS e mensagens que ajudem a esclarecer a relação de trabalho.'],
      ['Trabalhei sem registro. Ainda posso buscar meus direitos?', 'É possível analisar o vínculo a partir de provas de subordinação, pessoalidade, frequência e pagamentos, mesmo sem anotação na carteira.'],
      ['Como saber se houve rescisão indireta?', 'A análise considera faltas graves do empregador, como atraso salarial, ausência de registro, falta de depósitos ou assédio, além das provas disponíveis.'],
      ['Acidente ou doença do trabalho gera estabilidade?', 'Depende do diagnóstico, do afastamento, do nexo com o trabalho e dos documentos médicos. O caso deve ser examinado individualmente.'],
      ['Posso cobrar horas extras sem controle de ponto?', 'Sim. Mensagens, escalas, testemunhas, registros de acesso e outros elementos podem ajudar a demonstrar a jornada efetiva.']
    ],
    familia: [
      ['É possível fazer divórcio sem audiência?', 'Em alguns casos, o divórcio pode ser feito em cartório; em outros, é necessário processo judicial. A escolha depende da existência de filhos menores, consenso e patrimônio.'],
      ['Como funciona a definição de guarda e convivência?', 'A prioridade é proteger a rotina e o melhor interesse dos filhos, organizando responsabilidades, períodos de convivência e decisões importantes.'],
      ['A pensão alimentícia pode ser revisada?', 'Sim. Mudanças relevantes na necessidade de quem recebe ou na capacidade de quem paga podem justificar revisão, mediante análise dos documentos.'],
      ['Como proteger os bens em uma partilha?', 'É importante reunir documentos de imóveis, veículos, contas, empresas e dívidas para identificar o patrimônio e o regime de bens aplicável.'],
      ['Quando é possível fazer inventário em cartório?', 'O inventário extrajudicial depende do atendimento dos requisitos legais e do consenso entre os herdeiros, além da documentação necessária.']
    ],
    criminal: [
      ['O que fazer ao receber uma intimação criminal?', 'Não ignore o prazo e evite prestar declarações sem entender a condição em que foi chamado. Envie o documento para análise imediata.'],
      ['O que acontece em uma audiência de custódia?', 'O juiz avalia a legalidade da prisão e a necessidade de manutenção, substituição ou relaxamento da medida, com atuação da defesa.'],
      ['Quando cabe um Habeas Corpus?', 'O instrumento pode ser avaliado quando há ameaça ou restrição ilegal à liberdade de locomoção, sempre conforme os fatos e documentos do caso.'],
      ['Posso ser acompanhado por advogado na delegacia?', 'Sim. A defesa pode orientar o cliente, acompanhar o depoimento e verificar a regularidade dos atos praticados.'],
      ['Como funciona a defesa em um processo criminal?', 'A estratégia considera a imputação, as provas, os prazos, as nulidades possíveis e a melhor forma de apresentar a versão da defesa.']
    ],
    servidores: [
      ['O que fazer ao receber uma notificação funcional?', 'Confira o prazo, preserve o documento completo e evite responder sem analisar o ato, os fatos imputados e as provas disponíveis.'],
      ['Como funciona a defesa em um PAD?', 'A defesa acompanha a portaria, a instrução, as provas, as testemunhas e os prazos para apresentar manifestação técnica.'],
      ['Uma demissão administrativa pode ser anulada?', 'A possibilidade depende de vícios no procedimento, falta de prova, desproporcionalidade, prescrição ou violação das garantias de defesa.'],
      ['Quando cabe reintegração ao cargo?', 'A reintegração pode ser analisada quando a demissão é anulada ou reconhecida como ilegal na via administrativa ou judicial.'],
      ['Servidor estadual, municipal ou federal pode ser atendido?', 'Sim. A análise considera o estatuto aplicável, o órgão responsável, o procedimento e os prazos específicos de cada carreira.']
    ],
    concursos: [
      ['Tenho direito à nomeação no cadastro reserva?', 'A resposta depende da classificação, do edital, de novas contratações e de eventual preterição, além das provas do caso concreto.'],
      ['Uma questão de prova pode ser anulada?', 'É possível avaliar erro grosseiro, conteúdo fora do edital, mais de uma resposta correta ou outro vício que comprometa a igualdade do certame.'],
      ['Fui excluído do concurso. O que posso fazer?', 'O ato de exclusão, o edital e o prazo precisam ser analisados rapidamente para verificar recurso administrativo ou medida judicial.'],
      ['Como contestar a inclusão ou exclusão em lista de cotas?', 'A contestação depende dos critérios do edital, dos documentos apresentados e da motivação do ato da banca ou comissão.'],
      ['Posso questionar resultado de exame médico ou físico?', 'Sim. Laudos, critérios do edital e a forma do exame podem ser examinados para verificar inconsistências ou ilegalidades.']
    ],
    licitacoes: [
      ['Qual é o prazo para impugnar um edital?', 'O prazo depende da modalidade, do edital e da legislação aplicável. Por isso, envie o instrumento convocatório assim que identificar o problema.'],
      ['O que fazer após uma inabilitação?', 'É necessário conferir a decisão, a documentação e o prazo recursal para definir a medida mais adequada.'],
      ['Uma proposta desclassificada pode ser recuperada?', 'A possibilidade depende do fundamento da decisão, do edital e da demonstração de que houve rigor excessivo ou erro de julgamento.'],
      ['Como me defender de uma sanção administrativa?', 'A defesa deve considerar a conduta imputada, o contrato, as provas, a proporcionalidade e o procedimento adotado pelo órgão.'],
      ['É possível pedir reequilíbrio econômico-financeiro?', 'O pedido pode ser avaliado quando fatos extraordinários alteram a equação original do contrato e há documentação que demonstre o impacto.']
    ]
  };

  const situationTitle = document.querySelector('[data-situations-title]');
  const situationSummary = document.querySelector('[data-situations-summary]');
  const situationFooter = document.querySelector('[data-situations-footer]');
  const situationCta = document.querySelector('[data-position="situations-cta"]');
  const situationCards = [...document.querySelectorAll('[data-situation-card]')];
  const urgentCallout = document.querySelector('[data-urgent-callout]');
  const summaryCards = [...document.querySelectorAll('[data-summary-card]')];
  const faqList = document.querySelector('[data-faq-list]');
  let situationArrivalTimer;

  const renderFaq = (area = 'geral') => {
    if (!faqList) return;
    const questions = area === 'geral' ? commonFaq : [...commonFaq, ...(areaFaq[area] || [])];
    faqList.innerHTML = questions.map(([question, answer]) => `<details><summary>${question}<span aria-hidden="true">+</span></summary><p>${answer}</p></details>`).join('');
  };
  const areaControls = [...document.querySelectorAll('[data-area-target]')];

  const renderSituations = (area = 'geral', shouldScroll = false) => {
    const copy = areaCopy[area] || areaCopy.geral;
    if (situationTitle) situationTitle.innerHTML = copy.titleHtml || copy.title;
    if (situationSummary) situationSummary.innerHTML = copy.summary;
    if (situationFooter) situationFooter.textContent = copy.footer;
    if (situationCta) {
      const ctaSituation = area === 'geral'
        ? 'não encontrei meu caso nos cards'
        : `não encontrei meu caso nos cards de ${area}`;
      situationCta.dataset.area = area;
      situationCta.dataset.situation = ctaSituation;
      situationCta.href = `https://wa.me/${phone}?text=${encodeURIComponent(encodeMessage(ctaSituation))}`;
    }
    renderFaq(area);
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
      const situationsSection = document.querySelector('#situacoes');
      if (situationsSection) {
        const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
        const targetTop = Math.max(0, situationsSection.getBoundingClientRect().top + window.scrollY - headerHeight - 14);
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
        situationsSection.classList.remove('is-targeted');
        window.requestAnimationFrame(() => situationsSection.classList.add('is-targeted'));
        window.clearTimeout(situationArrivalTimer);
        situationArrivalTimer = window.setTimeout(() => situationsSection.classList.remove('is-targeted'), 1100);
      }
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
  let lastScrollY = window.scrollY;
  let headerHidden = false;
  let scrollFrame = null;
  const scrollDirectionThreshold = 12;

  const updateHeader = () => {
    const currentScrollY = window.scrollY;
    header?.classList.toggle('scrolled', currentScrollY > 16);
    if (currentScrollY <= 80) {
      headerHidden = false;
    } else if (currentScrollY > lastScrollY + scrollDirectionThreshold) {
      headerHidden = true;
    } else if (currentScrollY < lastScrollY - scrollDirectionThreshold) {
      headerHidden = false;
    }
    header?.classList.toggle('is-hidden', headerHidden);
    lastScrollY = currentScrollY;
    scrollFrame = null;
  };

  const handleScroll = () => {
    if (scrollFrame !== null) return;
    scrollFrame = window.requestAnimationFrame(updateHeader);
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (window.innerWidth <= 680) {
      headerHidden = false;
      header?.classList.remove('is-hidden');
    } else {
      updateHeader();
    }
  }, { passive: true });
  updateHeader();

  const floatingWhatsapp = document.querySelector('.floating-whatsapp');
  if (floatingWhatsapp) {
    window.setTimeout(() => floatingWhatsapp.classList.add('is-attention'), 6000);
  }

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
