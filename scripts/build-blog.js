/**
 * Uso: node scripts/build-blog.js
 * Lê arquivos .md em content/blog/ (ignorando arquivos iniciados com "_")
 * e gera blog/<slug>/index.html + atualiza os cards em blog/index.html
 * com a imagem do Google Meu Negócio acima do título.
 */
const fs = require('fs');
const path = require('path');

const CONTENT_DIR = path.join(__dirname, '..', 'content', 'blog');
const BLOG_DIR = path.join(__dirname, '..', 'blog');
const BLOG_INDEX = path.join(BLOG_DIR, 'index.html');

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInline(text) {
  return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
}

function parseMarkdown(md) {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('Frontmatter ausente no arquivo Markdown.');

  const meta = {};
  match[1].split(/\r?\n/).forEach((line) => {
    const idx = line.indexOf(':');
    if (idx > -1) {
      meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  });

  if (!meta.slug || !meta.title || !meta.description) {
    throw new Error('Frontmatter deve conter ao menos: slug, title e description.');
  }

  const htmlBody = match[2]
    .trim()
    .split(/\r?\n\r?\n/)
    .map((block) => {
      if (block.startsWith('## ')) return `<h2>${formatInline(block.slice(3))}</h2>`;
      if (block.startsWith('### ')) return `<h3>${formatInline(block.slice(4))}</h3>`;
      if (block.startsWith('- ')) {
        const items = block
          .split(/\r?\n/)
          .map((li) => `<li>${formatInline(li.replace(/^- /, ''))}</li>`)
          .join('\n          ');
        return `<ul>\n          ${items}\n        </ul>`;
      }
      if (/^\d+\.\s/.test(block)) {
        const items = block
          .split(/\r?\n/)
          .map((li) => `<li>${formatInline(li.replace(/^\d+\.\s/, ''))}</li>`)
          .join('\n          ');
        return `<ol>\n          ${items}\n        </ol>`;
      }
      return `<p>${formatInline(block)}</p>`;
    })
    .join('\n\n        ');

  return { meta, htmlBody };
}

function renderCard({ meta }) {
  const category = meta.category || 'servidores';
  const badge = meta.badge || 'Informativo Jurídico';
  const cardTitle = meta.cardTitle || meta.title;
  const image = meta.image || '/assets/img/advogado-gabriel.webp';

  return `        <article class="blog-sidebar-card blog-card" data-category="${escapeHtml(category)}">
          <a href="/blog/${escapeHtml(meta.slug)}/" class="blog-card-media" aria-label="Ler artigo: ${escapeHtml(cardTitle)}">
            <img src="${escapeHtml(image)}" alt="${escapeHtml(cardTitle)}" width="640" height="360" loading="lazy">
          </a>
          <div class="blog-card-body">
            <div>
              <span class="blog-sidebar-tag">${escapeHtml(badge)}</span>
              <h2>
                <a href="/blog/${escapeHtml(meta.slug)}/">
                  ${escapeHtml(cardTitle)}
                </a>
              </h2>
              <p>${escapeHtml(meta.description)}</p>
            </div>
            <a href="/blog/${escapeHtml(meta.slug)}/" class="blog-btn-outline blog-btn-full">
              Ler artigo completo <i class="fas fa-arrow-right" aria-hidden="true"></i>
            </a>
          </div>
        </article>`;
}

function renderArticle({ meta, htmlBody }) {
  const badge = meta.badge || 'Informativo Jurídico';
  const readingTime = meta.readingTime || '4 min';
  const image = meta.image || '/assets/img/advogado-gabriel.webp';
  const imageUrl = image.startsWith('http') ? image : `https://www.gabrielcorrea.adv.br${image}`;
  const waText = encodeURIComponent(
    `Olá, Dr. Gabriel. Li o artigo "${meta.title}" e gostaria de analisar meu caso.`
  );
  const canonical = `https://www.gabrielcorrea.adv.br/blog/${meta.slug}/`;
  const articleSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: meta.title,
    description: meta.description,
    image: imageUrl,
    author: {
      '@type': 'Person',
      name: 'Gabriel Corrêa Custódio',
      jobTitle: 'Advogado - OAB/SC 63.737',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Gabriel Corrêa Advocacia',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.gabrielcorrea.adv.br/assets/img/logo.webp',
      },
    },
    mainEntityOfPage: canonical,
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(meta.title)} | Gabriel Corrêa Advocacia</title>
  <meta name="description" content="${escapeHtml(meta.description)}">
  <link rel="canonical" href="${canonical}">

  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Gabriel Corrêa Advocacia">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:title" content="${escapeHtml(meta.title)}">
  <meta property="og:description" content="${escapeHtml(meta.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escapeHtml(imageUrl)}">

  <link rel="stylesheet" href="/assets/css/fonts.css">
  <link rel="stylesheet" href="/assets/css/icons.css">
  <link rel="stylesheet" href="/assets/css/cro-pages.css">
  <link rel="stylesheet" href="/assets/css/blog.css">

  <script type="application/ld+json">${articleSchema}</script>
  <script>window.dataLayer = window.dataLayer || []; function gtag() { dataLayer.push(arguments); } gtag('js', new Date()); gtag('config', 'AW-18128635569'); gtag('config', 'G-67LWWXKZ9B');</script>
  <script src="/assets/js/analytics-loader.js" defer></script>
</head>
<body class="cro-page blog-page" data-landing-page="Blog — ${escapeHtml(meta.title)}">
  <a class="cro-skip-link" href="#conteudo">Pular para o conteúdo</a>

  <header class="cro-header" id="lpHeader">
    <div class="cro-topbar">
      <a href="tel:+5547988670233"><i class="fas fa-phone" aria-hidden="true"></i> (47) 98867-0233</a> · Atendimento online em todo o Brasil
    </div>
    <div class="cro-container cro-header-inner">
      <a href="/" class="cro-logo" aria-label="Gabriel Corrêa Advocacia — página inicial">
        <img src="/assets/img/logo.webp" alt="Gabriel Corrêa Advocacia" width="210" height="48">
      </a>
      <button type="button" class="cro-menu-toggle" aria-controls="cro-main-nav" aria-expanded="false">
        <span class="cro-menu-toggle-icon" aria-hidden="true"><i class="fas fa-list-check"></i></span>
        <span class="cro-menu-toggle-label">Menu</span>
      </button>
      <nav id="cro-main-nav" class="cro-nav" aria-label="Navegação principal">
        <a href="/">Início</a>
        <a href="/servidores-publicos/">Servidores Públicos</a>
        <a href="/blog/">Blog</a>
        <a href="/sobre/">Como atuamos</a>
        <a href="/contato/">Contato</a>
        <a href="https://wa.me/5547988670233?text=${waText}" class="cro-button cro-button--whatsapp" target="_blank" rel="noopener noreferrer">
          <i class="fab fa-whatsapp" aria-hidden="true"></i> Falar com Advogado
        </a>
      </nav>
    </div>
  </header>

  <main id="conteudo">
    <section class="blog-hero">
      <div class="cro-container">
        <nav class="blog-breadcrumb" aria-label="Trilha de navegação">
          <a href="/">Início</a> <span aria-hidden="true">/</span>
          <a href="/blog/">Blog</a>
        </nav>
        <span class="blog-badge">${escapeHtml(badge)}</span>
        <h1>${escapeHtml(meta.title)}</h1>
        <p class="blog-lead">${escapeHtml(meta.description)}</p>
        <div class="blog-meta">
          <span><i class="fas fa-scale-balanced" aria-hidden="true"></i> Por <strong>Gabriel Corrêa</strong> (OAB/SC 63.737)</span>
          <span><i class="fas fa-globe" aria-hidden="true"></i> Atendimento em Santa Catarina e todo o Brasil</span>
          <span><i class="fas fa-clock" aria-hidden="true"></i> Leitura de ${escapeHtml(readingTime)}</span>
        </div>
      </div>
    </section>

    <div class="cro-container blog-layout">
      <article class="blog-article">
        ${htmlBody}

        <div class="blog-inline-cta">
          <div class="blog-inline-cta-copy">
            <h3>Ficou com dúvida sobre o seu caso?</h3>
            <p>Envie uma mensagem pelo WhatsApp para uma análise inicial direta com o Dr. Gabriel Corrêa.</p>
          </div>
          <a href="https://wa.me/5547988670233?text=${waText}" class="cro-button cro-button--whatsapp" target="_blank" rel="noopener noreferrer">
            <i class="fab fa-whatsapp" aria-hidden="true"></i> Analisar meu caso no WhatsApp
          </a>
        </div>
      </article>
    </div>
  </main>

  <footer class="blog-footer">
    <div class="cro-container blog-footer-inner">
      <div>
        <strong>Gabriel Corrêa Advocacia</strong> • OAB/SC 63.737<br>
        Benvenutti Business Center • Rua 700, 489 — Balneário Camboriú/SC • Atendimento online em todo o Brasil
      </div>
      <div class="blog-footer-links">
        <a href="/blog/">Blog</a>
        <a href="/privacidade/">Política de Privacidade</a>
        <a href="/contato/">Contato</a>
      </div>
    </div>
  </footer>

  <div class="cro-persistent-ctas" role="region" aria-label="Contato rápido">
    <a class="cro-floating-whatsapp" href="https://wa.me/5547988670233?text=${waText}" target="_blank" rel="noopener noreferrer" aria-label="Falar pelo WhatsApp">
      <i class="fab fa-whatsapp" aria-hidden="true"></i>
    </a>
    <div class="cro-mobile-cta">
      <a class="cro-button cro-button--whatsapp" href="https://wa.me/5547988670233?text=${waText}" target="_blank" rel="noopener noreferrer">
        <i class="fab fa-whatsapp" aria-hidden="true"></i> Analisar meu caso no WhatsApp
      </a>
    </div>
  </div>

  <script src="/assets/js/landing-pages.js" defer></script>
</body>
</html>
`;
}

if (!fs.existsSync(CONTENT_DIR)) fs.mkdirSync(CONTENT_DIR, { recursive: true });

const files = fs
  .readdirSync(CONTENT_DIR)
  .filter((f) => f.endsWith('.md') && !f.startsWith('_'));

if (files.length === 0) {
  console.log('Nenhum arquivo .md (sem prefixo "_") encontrado em content/blog/.');
} else {
  const generatedCards = [];
  files.forEach((file) => {
    const parsed = parseMarkdown(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
    const outDir = path.join(BLOG_DIR, parsed.meta.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), renderArticle(parsed), 'utf8');
    generatedCards.push(renderCard(parsed));
    console.log(`Gerado: blog/${parsed.meta.slug}/index.html`);
  });

  if (fs.existsSync(BLOG_INDEX)) {
    const indexHtml = fs.readFileSync(BLOG_INDEX, 'utf8');
    const block = `<!-- BLOG_GENERATED_CARDS_START -->\n${generatedCards.join('\n')}\n        <!-- BLOG_GENERATED_CARDS_END -->`;
    let updatedIndex = indexHtml;
    if (/<!-- BLOG_GENERATED_CARDS_START -->[\s\S]*?<!-- BLOG_GENERATED_CARDS_END -->/.test(indexHtml)) {
      updatedIndex = indexHtml.replace(
        /<!-- BLOG_GENERATED_CARDS_START -->[\s\S]*?<!-- BLOG_GENERATED_CARDS_END -->/,
        block
      );
    } else if (indexHtml.includes('<!-- BLOG_GENERATED_CARDS -->')) {
      updatedIndex = indexHtml.replace('<!-- BLOG_GENERATED_CARDS -->', block);
    }
    fs.writeFileSync(BLOG_INDEX, updatedIndex, 'utf8');
    console.log('Atualizado: blog/index.html');
  }
}
