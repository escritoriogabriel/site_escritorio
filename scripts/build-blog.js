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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInline(text) {
  return escapeHtml(text).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
}

function escapeJsonLd(json) {
  return String(json).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function isValidSlug(slug) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(slug || '')) && slug.length <= 60;
}

function publicImageUrl(image) {
  const value = String(image || '');
  if (/^https:\/\//i.test(value)) return value;
  if (/^\/(?!\/)[a-zA-Z0-9_./-]+$/.test(value)) return value;
  return '/assets/img/advogado-gabriel.webp';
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
  if (!isValidSlug(meta.slug)) {
    throw new Error(`Slug inválido: ${meta.slug}`);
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
  const category = meta.category || 'informativo';
  const area = meta.area || meta.badge || 'Informativo jurídico';
  const cardTitle = meta.cardTitle || meta.title;
  const image = publicImageUrl(meta.image);
  const readingTime = meta.readingTime || '4 min';

  return `        <article class="cro-blog-card" data-category="${escapeHtml(category)}">
          <a href="/blog/${escapeHtml(meta.slug)}/" class="cro-blog-card-link">
            <span class="cro-blog-card-media">
              <img src="${escapeHtml(image)}" alt="${escapeHtml(cardTitle)}" width="800" height="450" loading="lazy" decoding="async">
            </span>
            <span class="cro-blog-card-body">
              <span class="cro-blog-card-meta">
                <span class="cro-blog-area">${escapeHtml(area)}</span>
                <span class="cro-blog-reading">${escapeHtml(readingTime)}</span>
              </span>
              <h3>${escapeHtml(cardTitle)}</h3>
              <p>${escapeHtml(meta.description)}</p>
              <span class="cro-blog-card-cta">Ler orientação completa <i class="fas fa-arrow-right" aria-hidden="true"></i></span>
            </span>
          </a>
        </article>`;
}

function replaceGeneratedCards(html, startMarker, endMarker, cards) {
  const start = `<!-- ${startMarker} -->`;
  const end = `<!-- ${endMarker} -->`;
  const escapedStart = start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`${escapedStart}[\\s\\S]*?${escapedEnd}`);
  if (!pattern.test(html)) {
    console.warn(`[AVISO] Marcadores ${startMarker}/${endMarker} ausentes; cards não foram atualizados nesse arquivo.`);
    return html;
  }
  return html.replace(pattern, `${start}\n${cards.join('\n')}\n${end}`);
}

function renderArticle({ meta, htmlBody }) {
  const area = meta.area || meta.badge || 'Informativo jurídico';
  const readingTime = meta.readingTime || '4 min';
  const image = publicImageUrl(meta.image);
  const imageUrl = image.startsWith('http') ? image : `https://www.gabrielcorrea.adv.br${image}`;
  const canonical = `https://www.gabrielcorrea.adv.br/blog/${meta.slug}/`;
  const publishedAt = meta.date || meta.publishedAt || '2026-12-17';
  const dateLabel = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(`${publishedAt}T12:00:00Z`));
  const waText = encodeURIComponent(`Olá, Dr. Gabriel. Li o artigo "${meta.title}" e gostaria de analisar meu caso.`);
  const related = (ALL_POSTS || []).filter((post) => post.parsed.meta.slug !== meta.slug).slice(0, 3);
  const relatedHtml = related.map(({ parsed: relatedParsed }) => { const relatedMeta = relatedParsed.meta; return `
        <article class="blog-related-card">
          <a href="/blog/${escapeHtml(relatedMeta.slug)}/">
            <img src="${escapeHtml(publicImageUrl(relatedMeta.image))}" alt="${escapeHtml(relatedMeta.cardTitle || relatedMeta.title)}" width="800" height="450" loading="lazy" decoding="async">
            <span class="blog-related-card-body">
              <span class="blog-related-area">${escapeHtml(relatedMeta.area || relatedMeta.badge || 'Informativo jurídico')}</span>
              <h3>${escapeHtml(relatedMeta.cardTitle || relatedMeta.title)}</h3>
              <span class="blog-related-description">${escapeHtml(relatedMeta.description || '')}</span>
            </span>
          </a>
        </article>`; }).join('');
  const articleSchema = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: meta.title,
    description: meta.description, image: imageUrl, datePublished: publishedAt,
    author: { '@type': 'Person', name: 'Gabriel Corrêa Custódio', jobTitle: 'Advogado',
      identifier: 'OAB/SC 63.737' },
    publisher: { '@type': 'LegalService', '@id': 'https://www.gabrielcorrea.adv.br/#organization',
      name: 'Gabriel Corrêa Advogado', telephone: '+55 47 98867-0233', url: 'https://www.gabrielcorrea.adv.br/' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical }, url: canonical,
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(meta.title)} | Gabriel Corrêa Advogado</title>
  <meta name="description" content="${escapeHtml(meta.description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article"><meta property="og:site_name" content="Gabriel Corrêa Advogado">
  <meta property="og:locale" content="pt_BR"><meta property="og:title" content="${escapeHtml(meta.title)}">
  <meta property="og:description" content="${escapeHtml(meta.description)}"><meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escapeHtml(imageUrl)}">
  <link rel="stylesheet" href="/assets/css/fonts.css"><link rel="stylesheet" href="/assets/css/icons.css">
  <link rel="stylesheet" href="/assets/css/cro-pages.css"><link rel="stylesheet" href="/assets/css/blog.css">
  <script type="application/ld+json">${escapeJsonLd(articleSchema)}</script>
  <script>window.dataLayer = window.dataLayer || []; function gtag() { dataLayer.push(arguments); } gtag('js', new Date()); gtag('config', 'AW-18128635569'); gtag('config', 'G-67LWWXKZ9B');</script>
  <script src="/assets/js/analytics-loader.js" defer></script>
</head>
<body class="cro-page blog-page" data-landing-page="Artigo — ${escapeHtml(meta.title)}">
  <a class="cro-skip-link" href="#conteudo">Pular para o conteúdo</a>
  <header class="cro-header" id="lpHeader"><div class="cro-topbar"><a href="tel:+5547988670233"><i class="fas fa-phone" aria-hidden="true"></i> (47) 98867-0233</a> · Atendimento online em todo o Brasil</div>
    <div class="cro-container cro-header-inner"><a href="/" class="cro-logo" aria-label="Gabriel Corrêa Advogado, página inicial"><img src="/assets/img/logo.webp" alt="Gabriel Corrêa Advogado" width="210" height="48"></a>
      <button type="button" class="cro-menu-toggle" aria-controls="cro-main-nav" aria-expanded="false"><span class="cro-menu-toggle-icon" aria-hidden="true"><i class="fas fa-list-check"></i></span><span class="cro-menu-toggle-label">Menu</span></button>
      <nav id="cro-main-nav" class="cro-nav" aria-label="Navegação principal"><a href="/">Início</a><a href="/blog/">Artigos</a><a href="/sobre/">Como atuamos</a><a href="/contato/">Contato</a><a href="https://wa.me/5547988670233?text=${waText}" class="cro-button cro-button--whatsapp" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Falar agora</a></nav>
    </div></header>
  <main id="conteudo"><div class="cro-container blog-article-page">
    <nav class="blog-breadcrumb" aria-label="Trilha de navegação"><a href="/">Início</a><span aria-hidden="true">›</span><a href="/blog/">Artigos</a><span aria-hidden="true">›</span><span aria-current="page">${escapeHtml(meta.cardTitle || meta.title)}</span></nav>
    <p class="blog-article-area">${escapeHtml(area)}</p><h1>${escapeHtml(meta.title)}</h1>
    <div class="blog-article-meta"><time datetime="${escapeHtml(publishedAt)}">Publicado em ${escapeHtml(dateLabel)}</time><span aria-hidden="true">·</span><span>Leitura de ${escapeHtml(readingTime)}</span></div>
    <img class="blog-featured-image" src="${escapeHtml(image)}" alt="${escapeHtml(meta.cardTitle || meta.title)}" width="1200" height="675" decoding="async">
    <article class="blog-article-content">${htmlBody}
      <section class="blog-contact-cta" aria-label="Contato"><h2>Quer entender o seu caso?</h2><p>Atendimento presencial em Balneário Camboriú/SC e 100% digital em todo o Brasil.</p><a class="cro-button cro-button--whatsapp" href="https://wa.me/5547988670233?text=${waText}" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Falar pelo WhatsApp</a></section>
    </article>
    <aside class="blog-related" aria-label="Artigos relacionados"><h2>Veja também outros artigos</h2><div class="blog-related-grid">${relatedHtml}</div></aside>
  </div></main>
  <footer class="blog-footer"><div class="cro-container blog-footer-inner"><div><strong>Gabriel Corrêa Advogado</strong> · OAB/SC 63.737<br>Balneário Camboriú/SC · Atendimento digital em todo o Brasil</div><div class="blog-footer-links"><a href="/blog/">Artigos</a><a href="/privacidade/">Privacidade</a><a href="/contato/">Contato</a></div></div></footer>
  <div class="cro-persistent-ctas" role="region" aria-label="Contato rápido"><a class="cro-floating-whatsapp" href="https://wa.me/5547988670233?text=${waText}" target="_blank" rel="noopener noreferrer" aria-label="Falar pelo WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a></div>
  <script src="/assets/js/landing-pages.js" defer></script>
</body></html>`;
}

let ALL_POSTS = [];

if (!fs.existsSync(CONTENT_DIR)) fs.mkdirSync(CONTENT_DIR, { recursive: true });

const files = fs.readdirSync(CONTENT_DIR).filter((file) => file.endsWith('.md') && !file.startsWith('_')).sort();
const approvedPosts = [];
const seenSlugs = new Set();

for (const file of files) {
  const parsed = parseMarkdown(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
  const status = String(parsed.meta.status || 'published').toLowerCase();
  if (status !== 'published') {
    console.log(`Ignorado (${status}): content/blog/${file}`);
    continue;
  }
  if (seenSlugs.has(parsed.meta.slug)) throw new Error(`Slug duplicado em content/blog: ${parsed.meta.slug}`);
  seenSlugs.add(parsed.meta.slug);
  approvedPosts.push({ file, parsed });
}

const generatedCards = [];
for (const { file, parsed } of approvedPosts) {
  ALL_POSTS = approvedPosts;
  const outDir = path.join(BLOG_DIR, parsed.meta.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), renderArticle(parsed), 'utf8');
  generatedCards.push(renderCard(parsed));
  console.log(`Gerado: blog/${parsed.meta.slug}/index.html`);
}

const HOME_INDEX = path.join(__dirname, '..', 'index.html');
for (const [filePath, startMarker, endMarker] of [
  [BLOG_INDEX, 'BLOG_GMN_CARDS_START', 'BLOG_GMN_CARDS_END'],
  [HOME_INDEX, 'BLOG_GMN_HOME_CARDS_START', 'BLOG_GMN_HOME_CARDS_END'],
]) {
  if (!fs.existsSync(filePath)) {
    console.warn(`[AVISO] Arquivo de índice ausente: ${path.relative(path.join(__dirname, '..'), filePath)}`);
    continue;
  }
  const indexHtml = fs.readFileSync(filePath, 'utf8');
  const updatedHtml = replaceGeneratedCards(indexHtml, startMarker, endMarker, generatedCards);
  if (updatedHtml !== indexHtml) {
    fs.writeFileSync(filePath, updatedHtml, 'utf8');
    console.log(`Cards atualizados: ${path.relative(path.join(__dirname, '..'), filePath)}`);
  }
}

console.log(`[CONCLUÍDO] ${approvedPosts.length} artigo(s) aprovado(s); rascunhos não foram publicados.`);
