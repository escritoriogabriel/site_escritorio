#!/usr/bin/env node
'use strict';

/**
 * Importa publicações LIVE do Google Business Profile e cria rascunhos locais.
 * Não publica, compila, commita ou envia alterações ao GitHub.
 * Requer Node.js 18+ (fetch nativo) e credenciais OAuth.
 */
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DRAFT_DIR = path.join(ROOT_DIR, 'content', 'blog-drafts');
const PUBLISHED_DIR = path.join(ROOT_DIR, 'content', 'blog');
const QUEUE_FILE = path.join(ROOT_DIR, 'data', 'gmn-posts.json');
const API_BASE = 'https://mybusiness.googleapis.com/v4';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_SCOPE = 'https://www.googleapis.com/auth/business.manage';

const ALLOWED_CATEGORIES = new Set([
  'servidores', 'trabalhista', 'concursos', 'familia', 'criminal', 'contratos',
]);

function loadLocalEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || Object.prototype.hasOwnProperty.call(process.env, match[1])) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

function cleanText(value) {
  return String(value || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function slugify(text) {
  return cleanText(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60).replace(/-+$/g, '');
}

function truncateText(text, maxLen) {
  const clean = cleanText(text);
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function detectCategory(post) {
  const explicit = String(post.category || '').toLowerCase().trim();
  if (ALLOWED_CATEGORIES.has(explicit)) return explicit;
  const text = `${post.title || ''} ${post.summary || ''}`.toLowerCase();
  if (/(magistério|piso|servidor|estatutário|licença-prêmio|progressão|insalubridade|tema 1308)/i.test(text)) return 'servidores';
  if (/(concurso|banca|edital|questão|gabarito|nomeação|etapa)/i.test(text)) return 'concursos';
  if (/(maria da penha|medida protetiva|flagrante|custódia|inquérito|delegacia|prisão|criminal)/i.test(text)) return 'criminal';
  if (/(pensão|divórcio|guarda|inventário|família|alimentos)/i.test(text)) return 'familia';
  if (/(contrato|locação|inadimplemento|indenização|responsabilidade civil)/i.test(text)) return 'contratos';
  return 'trabalhista';
}

function defaultBadge(category) {
  return ({
    servidores: 'Servidores Públicos', trabalhista: 'Direito Trabalhista',
    concursos: 'Concursos Públicos', familia: 'Direito de Família',
    criminal: 'Direito Criminal', contratos: 'Direito Civil e Contratos',
  })[category] || 'Informativo Jurídico';
}

function firstSentence(text) {
  const clean = cleanText(text);
  const sentence = clean.match(/^.{1,180}?(?:[.!?](?:\s|$)|$)/);
  return (sentence ? sentence[0] : clean).replace(/[.!?]+$/, '').trim();
}

function secureHttpsUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

async function getAccessToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return process.env.GOOGLE_ACCESS_TOKEN;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('OAuth não configurado. Defina GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REFRESH_TOKEN em .env local, usando o escopo business.manage.');
  }

  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' });
  const response = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    const detail = payload.error_description || payload.error || `HTTP ${response.status}`;
    throw new Error(`Não foi possível renovar o token OAuth do Google: ${detail}`);
  }
  return payload.access_token;
}

async function fetchGoogleLocalPosts() {
  const accountId = process.env.GOOGLE_BUSINESS_ACCOUNT_ID;
  const locationId = process.env.GOOGLE_BUSINESS_LOCATION_ID;
  if (!accountId || !locationId) throw new Error('Defina GOOGLE_BUSINESS_ACCOUNT_ID e GOOGLE_BUSINESS_LOCATION_ID para o perfil autorizado.');

  if (!/^\d+$/.test(accountId) || !/^\d+$/.test(locationId)) {
    throw new Error('GOOGLE_BUSINESS_ACCOUNT_ID e GOOGLE_BUSINESS_LOCATION_ID devem conter apenas IDs numéricos, sem os prefixos accounts/ ou locations/.');
  }

  const accessToken = await getAccessToken();
  const parent = `accounts/${accountId}/locations/${locationId}`;
  const posts = [];
  let pageToken = '';
  let pageCount = 0;
  do {
    const url = new URL(`${API_BASE}/${parent}/localPosts`);
    url.searchParams.set('pageSize', '100');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload.error?.message || `HTTP ${response.status}`;
      throw new Error(`Falha ao consultar a Business Profile API: ${message}. Confira acesso à localização, configuração e aprovação da API.`);
    }
    posts.push(...(Array.isArray(payload.localPosts) ? payload.localPosts : []));
    pageToken = payload.nextPageToken || '';
    pageCount += 1;
    if (pageCount >= 50 && pageToken) throw new Error('A consulta excedeu 50 páginas; interrompida por segurança.');
  } while (pageToken);

  return posts.filter((post) => !post.state || post.state === 'LIVE').map((post) => {
    const summary = cleanText(post.summary);
    const title = cleanText(post.event?.title) || firstSentence(summary) || 'Publicação informativa';
    const category = detectCategory({ title, summary });
    const imageUrl = secureHttpsUrl(post.media?.find((item) => item.sourceUrl)?.sourceUrl);
    return {
      source: 'google-business-profile', sourcePostId: cleanText(post.name),
      sourceUrl: secureHttpsUrl(post.searchUrl), sourcePublishedAt: cleanText(post.createTime),
      title, cardTitle: truncateText(title, 58), summary,
      description: truncateText(summary || title, 155), category,
      badge: defaultBadge(category), imageUrl,
      languageCode: cleanText(post.languageCode || 'pt-BR'),
    };
  }).filter((post) => post.sourcePostId && post.summary);
}

function markdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((file) => file.endsWith('.md')).map((file) => path.join(dir, file));
}

function readFrontmatter(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) return {};
    const meta = {};
    for (const line of match[1].split(/\r?\n/)) {
      const index = line.indexOf(':');
      if (index >= 0) meta[line.slice(0, index).trim()] = line.slice(index + 1).trim();
    }
    return meta;
  } catch { return {}; }
}

function getExistingSourceIds() {
  const ids = new Set();
  for (const file of [...markdownFiles(DRAFT_DIR), ...markdownFiles(PUBLISHED_DIR)]) {
    const meta = readFrontmatter(file);
    if (meta.sourcePostId) ids.add(meta.sourcePostId);
  }
  return ids;
}

function getExistingSlugs() {
  const slugs = new Set();
  for (const file of [...markdownFiles(DRAFT_DIR), ...markdownFiles(PUBLISHED_DIR)]) {
    const meta = readFrontmatter(file);
    if (meta.slug) slugs.add(meta.slug);
  }
  const publicBlogDir = path.join(ROOT_DIR, 'blog');
  if (fs.existsSync(publicBlogDir)) {
    for (const entry of fs.readdirSync(publicBlogDir, { withFileTypes: true })) {
      if (entry.isDirectory()) slugs.add(entry.name);
      else if (entry.isFile() && entry.name.endsWith('.html')) slugs.add(entry.name.slice(0, -5));
    }
  }
  return slugs;
}

function shortId(value) {
  let hash = 2166136261;
  for (const char of value) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(36).slice(0, 7);
}

function makeDraftMarkdown(post, slug) {
  const title = truncateText(post.title || firstSentence(post.summary) || 'Publicação informativa', 110);
  const cardTitle = truncateText(post.cardTitle || title, 58);
  const description = truncateText(post.description || post.summary || title, 155);
  const sourcePostId = cleanText(post.sourcePostId || `manual-${slug}`);
  const category = detectCategory(post);
  const badge = cleanText(post.badge || defaultBadge(category));
  const image = secureHttpsUrl(post.imageUrl || post.googleUrl);
  const sourceUrl = secureHttpsUrl(post.sourceUrl || '');
  const summary = cleanText(post.summary || post.description || title);
  const date = cleanText(post.sourcePublishedAt || post.date || '');
  const lines = [
    '---', `slug: ${slug}`, 'status: draft', `title: ${title}`,
    `cardTitle: ${cardTitle}`, `description: ${description}`,
    `category: ${category}`, `badge: ${badge}`, image ? `image: ${image}` : '',
    'readingTime: 1 min', `source: ${cleanText(post.source || 'manual-queue')}`,
    `sourcePostId: ${sourcePostId}`, date ? `sourcePublishedAt: ${date}` : '',
    sourceUrl ? `sourceUrl: ${sourceUrl}` : '',
    `languageCode: ${cleanText(post.languageCode || 'pt-BR')}`, '---',
  ].filter(Boolean);

  return `${lines.join('\n')}\n\n${summary}\n\n## Checklist de revisão (remover antes de publicar)\n\n- Conferir fundamento legal, jurisprudência e atualidade das informações.\n- Complementar o texto com contexto e orientação revisados pelo advogado responsável.\n- Revisar título, descrição, imagem, categoria e links.\n- Após aprovação jurídica, mover para content/blog, alterar status para published e executar node scripts/build-blog.js.\n`;
}

async function createDrafts(posts) {
  fs.mkdirSync(DRAFT_DIR, { recursive: true });
  const knownIds = getExistingSourceIds();
  const usedSlugs = getExistingSlugs();
  let created = 0;
  let skipped = 0;
  for (const post of posts) {
    const sourceId = cleanText(post.sourcePostId || '');
    if (sourceId && knownIds.has(sourceId)) {
      skipped += 1;
      console.log(`[IGNORADO] Já importado: ${sourceId}`);
      continue;
    }
    const baseSlug = slugify(post.slug || post.title || post.summary);
    if (!baseSlug) { skipped += 1; console.warn('[AVISO] Publicação sem título/resumo utilizável.'); continue; }
    let slug = baseSlug;
    if (usedSlugs.has(slug)) slug = `${baseSlug.slice(0, 51)}-${shortId(sourceId || JSON.stringify(post))}`;
    if (usedSlugs.has(slug)) { skipped += 1; console.warn(`[AVISO] Conflito de slug: ${slug}`); continue; }
    const target = path.join(DRAFT_DIR, `${slug}.md`);
    fs.writeFileSync(target, makeDraftMarkdown(post, slug), { encoding: 'utf8', flag: 'wx' });
    usedSlugs.add(slug);
    if (sourceId) knownIds.add(sourceId);
    created += 1;
    console.log(`[RASCUNHO] ${path.relative(ROOT_DIR, target)}`);
  }
  return { created, skipped };
}

function readQueue() {
  if (!fs.existsSync(QUEUE_FILE)) {
    console.warn(`[AVISO] Fila manual não encontrada: ${path.relative(ROOT_DIR, QUEUE_FILE)}`);
    return [];
  }
  const posts = JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
  if (!Array.isArray(posts)) throw new Error('data/gmn-posts.json deve conter uma lista JSON.');
  return posts;
}

function usage() {
  console.log('Uso: node scripts/sync-gmn-blog.js [--from-google | --queue | --both]');
  console.log('  --from-google  Busca posts LIVE da API autorizada e cria rascunhos.');
  console.log('  --queue        Importa data/gmn-posts.json (padrão).');
  console.log('  --both         Importa do Google e da fila legada.');
  console.log(`Escopo OAuth: ${API_SCOPE}`);
}

async function main() {
  loadLocalEnv();
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) return usage();
  const mode = args.includes('--from-google') ? 'google' : args.includes('--both') ? 'both' : 'queue';
  const posts = [];
  if (mode === 'google' || mode === 'both') {
    const googlePosts = await fetchGoogleLocalPosts();
    console.log(`[INFO] ${googlePosts.length} publicação(ões) LIVE recebida(s) do perfil.`);
    posts.push(...googlePosts);
  }
  if (mode === 'queue' || mode === 'both') posts.push(...readQueue());
  if (!posts.length) { console.log('[INFO] Nenhuma publicação nova. Nenhum conteúdo foi publicado.'); return; }
  const result = await createDrafts(posts);
  console.log(`[CONCLUÍDO] ${result.created} rascunho(s) criado(s), ${result.skipped} ignorado(s).`);
  console.log(`[PRÓXIMO PASSO] Revise os arquivos em ${path.relative(ROOT_DIR, DRAFT_DIR)}; a publicação é manual.`);
}

main().catch((error) => { console.error(`[ERRO] ${error.message}`); process.exitCode = 1; });
