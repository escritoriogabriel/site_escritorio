const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const QUEUE_FILE = path.join(ROOT_DIR, "data", "gmn-posts.json");
const BLOG_CONTENT_DIR = path.join(ROOT_DIR, "content", "blog");
const BLOG_IMG_DIR = path.join(ROOT_DIR, "assets", "img", "blog");
const BUILD_SCRIPT = path.join(ROOT_DIR, "scripts", "build-blog.js");

const ALLOWED_CATEGORIES = new Set([
  "servidores",
  "trabalhista",
  "concursos",
  "familia",
  "criminal",
]);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function truncateText(text, maxLen) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + "…";
}

function detectCategory(post) {
  const explicit = String(post.category || "").toLowerCase().trim();
  if (ALLOWED_CATEGORIES.has(explicit)) return explicit;

  const text = `${post.title || ""} ${post.summary || ""}`.toLowerCase();
  if (/(magistério|piso|servidor|estatutário|licença-prêmio|progressão|insalubridade|tema 1308)/i.test(text)) {
    return "servidores";
  }
  if (/(concurso|banca|edital|questão|gabarito|nomeação|etapa)/i.test(text)) {
    return "concursos";
  }
  if (/(maria da penha|medida protetiva|flagrante|custódia|inquérito|delegacia|prisão|criminal)/i.test(text)) {
    return "criminal";
  }
  if (/(pensão|divórcio|guarda|inventário|família|alimentos)/i.test(text)) {
    return "familia";
  }
  return "trabalhista";
}

function defaultBadge(category) {
  const map = {
    servidores: "Servidores Públicos",
    trabalhista: "Direito Trabalhista",
    concursos: "Concursos Públicos",
    familia: "Direito de Família",
    criminal: "Direito Criminal",
  };
  return map[category] || "Direito Trabalhista";
}

async function downloadImage(imageUrl, destPath) {
  if (!imageUrl) return false;
  if (typeof fetch !== "function") {
    console.warn(`[AVISO] fetch indisponível no Node. Baixe manualmente: ${imageUrl}`);
    return false;
  }
  const response = await fetch(imageUrl, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ao baixar ${imageUrl}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  fs.writeFileSync(destPath, Buffer.from(arrayBuffer));
  return true;
}

function buildMarkdown(post, slug, category) {
  const rawTitle =
    post.title ||
    String(post.summary || "")
      .split(/\r?\n/)[0]
      .replace(/\?$/, "")
      .trim() ||
    "Orientação Jurídica";

  const cardTitle = truncateText(
    post.cardTitle || rawTitle.replace(/\s*\(.*?\)\s*/g, "").trim(),
    55
  );
  const seoTitle = truncateText(
    post.seoTitle || `${rawTitle} | Gabriel Corrêa Advogado`,
    75
  );
  const description = truncateText(
    post.description ||
      `${rawTitle}. Entenda seus direitos, documentos necessários e como funciona a análise jurídica com o escritório Gabriel Corrêa Advogado.`,
    155
  );
  const badge = post.badge || defaultBadge(category);
  const imageRelPath = `/assets/img/blog/${slug}.webp`;

  const bodyContext = String(post.summary || "")
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .join("\n\n");

  return `---
slug: ${slug}
cardTitle: ${cardTitle}
title: ${seoTitle}
description: ${description}
category: ${category}
badge: ${badge}
image: ${imageRelPath}
readingTime: 4 min
---

${bodyContext}

## Quem tem direito

- Pessoas que se enquadram na situação descrita acima e buscam orientação jurídica clara e objetiva.
- Casos com indícios de irregularidade, violação de direito ou necessidade de defesa técnica, respeitados os prazos legais aplicáveis.
- Atendimento presencial em Balneário Camboriú (SC) e online em todo o Brasil, com atuação estadual em Santa Catarina.

## Quais documentos reunir

- Documentos pessoais básicos (RG, CPF e comprovante de residência).
- Contratos, notificações, comprovantes de pagamento, extratos ou decisões relacionadas ao caso.
- Mensagens, registros, protocolos ou comprovantes que ajudem a demonstrar os fatos ocorridos.

## Como funciona a análise do caso

- Avaliamos os documentos e o relato do caso para identificar o cenário jurídico, os prazos e os caminhos possíveis.
- Explicamos de forma direta os riscos, as provas necessárias e as medidas cabíveis antes de qualquer passo definitivo.
- Fale com nossa equipe pelo WhatsApp (47) 98867-0233 ou acesse https://www.gabrielcorrea.adv.br/.
`;
}

function hasGitChanges() {
  const status = execSync("git status --porcelain", { cwd: ROOT_DIR, encoding: "utf8" }).trim();
  return status.length > 0;
}

function gitCommitAndPush(createdOrUpdatedSlugs) {
  execSync("git add content/blog assets/img/blog", { cwd: ROOT_DIR, stdio: "inherit" });
  if (fs.existsSync(path.join(ROOT_DIR, "blog"))) {
    execSync("git add blog", { cwd: ROOT_DIR, stdio: "inherit" });
  }
  if (!hasGitChanges()) {
    console.log("[GIT] Nenhuma alteração nova para commit.");
    return;
  }

  const msg = `chore(blog): atualiza artigos e imagens (${createdOrUpdatedSlugs.join(", ")})`;
  execSync(`git commit -m "${msg.replace(/"/g, '\\"')}"`, { cwd: ROOT_DIR, stdio: "inherit" });
  execSync("git push", { cwd: ROOT_DIR, stdio: "inherit" });
  console.log("[GIT] Alterações enviadas ao GitHub com sucesso.");
}

async function main() {
  ensureDir(BLOG_CONTENT_DIR);
  ensureDir(BLOG_IMG_DIR);
  ensureDir(path.dirname(QUEUE_FILE));

  if (!fs.existsSync(QUEUE_FILE)) {
    fs.writeFileSync(QUEUE_FILE, JSON.stringify([], null, 2), "utf8");
    console.log(`[INIT] Criado ${QUEUE_FILE}. Adicione publicações nele para processar.`);
    return;
  }

  const posts = JSON.parse(fs.readFileSync(QUEUE_FILE, "utf8"));
  if (!Array.isArray(posts) || posts.length === 0) {
    console.log("[INFO] Nenhuma publicação em data/gmn-posts.json.");
    return;
  }

  const processedSlugs = [];
  let changed = false;

  for (const post of posts) {
    const slug = slugify(post.slug || post.title || post.summary);
    if (!slug) continue;

    const category = detectCategory(post);
    const mdPath = path.join(BLOG_CONTENT_DIR, `${slug}.md`);
    const imgPath = path.join(BLOG_IMG_DIR, `${slug}.webp`);

    if (!fs.existsSync(mdPath) || post.forceUpdate === true) {
      const mdContent = buildMarkdown(post, slug, category);
      fs.writeFileSync(mdPath, mdContent, "utf8");
      console.log(`[MD] Gerado: content/blog/${slug}.md`);
      changed = true;
    }

    const imageSource = post.imageUrl || post.googleUrl || "";
    if (imageSource && (!fs.existsSync(imgPath) || post.forceUpdate === true)) {
      try {
        const ok = await downloadImage(imageSource, imgPath);
        if (ok) {
          console.log(`[IMG] Baixada: assets/img/blog/${slug}.webp`);
          changed = true;
        }
      } catch (err) {
        console.warn(`[IMG] Falha ao baixar imagem de "${slug}": ${err.message}`);
      }
    }

    processedSlugs.push(slug);
  }

  if (!changed) {
    console.log("[INFO] Nenhum arquivo novo criado ou atualizado.");
    return;
  }

  if (fs.existsSync(BUILD_SCRIPT)) {
    console.log("[BUILD] Executando scripts/build-blog.js...");
    execSync("node scripts/build-blog.js", { cwd: ROOT_DIR, stdio: "inherit" });
  } else {
    console.warn("[AVISO] scripts/build-blog.js não encontrado.");
  }

  gitCommitAndPush(processedSlugs);
}

main().catch((err) => {
  console.error("[ERRO]", err);
  process.exit(1);
});
