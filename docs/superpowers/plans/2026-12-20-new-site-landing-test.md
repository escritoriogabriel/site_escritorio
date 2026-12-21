# Nova versão em /new — Plano de Implementação

> **Para agentes de implementação:** executar as tarefas em ordem e validar cada etapa antes de publicar.

**Objetivo:** Integrar a nova versão do site em `https://www.gabrielcorrea.adv.br/new` sem alterar a homepage consolidada, permitindo um teste controlado de Google Ads.

**Arquitetura:** A versão existente continuará na raiz do repositório `site_escritorio`. A nova versão será copiada para `new/` como uma landing page estática isolada, com seus próprios CSS, JavaScript e assets. Os links, canonical, robots e sitemap serão ajustados para impedir conflitos de SEO, enquanto o rastreamento de WhatsApp/Google Ads será mantido compatível com o site principal.

**Tecnologias:** HTML estático, CSS, JavaScript vanilla, assets locais e GitHub Pages/custom domain já utilizado pelo repositório principal.

**Especificação:** Solicitação do usuário de integrar `novo_site_escritorio` em `https://www.gabrielcorrea.adv.br/new` para teste de Google Ads.

## Restrições globais

- A homepage atual (`/`) e suas páginas existentes não devem ser alteradas funcionalmente.
- A nova variação deve estar disponível em `/new/`.
- Assets da variação devem ser locais e não sobrescrever assets do site principal.
- A variação deve funcionar em desktop, tablet e mobile.
- A variação deve ser marcada como `noindex, nofollow` e não deve substituir URLs canônicas existentes.
- O rastreamento de cliques de WhatsApp e parâmetros UTM deve identificar a variação `/new`.

## Foco de revisão

- Links relativos dentro de `/new/` não podem apontar acidentalmente para arquivos inexistentes na raiz.
- CSS e JavaScript da nova versão não podem interferir no site consolidado.
- A URL `/new/` precisa carregar seus assets e o mapa corretamente em hospedagem estática.
- A versão de teste não deve criar URLs indexáveis concorrentes.
- O evento de conversão deve preservar a identificação da origem da campanha.

---

### Tarefa 1: Copiar e isolar a nova versão

**Arquivos:**
- Criar: `new/index.html`, `new/privacy.html`, `new/404.html`, `new/styles.css`, `new/blog.css`, `new/script.js`, `new/site-config.js`
- Criar: `new/assets/*`
- Fonte: repositório `novo_site_escritorio`, branch `main`

- [ ] Copiar os arquivos da versão publicada em `novo_site_escritorio` para `new/`, sem copiar `.git` ou o `dist/` completo.
- [ ] Preservar somente os assets usados pela página e manter nomes isolados dentro de `new/assets/`.

### Tarefa 2: Adaptar URLs e SEO da variação

**Arquivos:**
- Modificar: `new/index.html`
- Modificar: `new/privacy.html`
- Modificar: `new/robots.txt` ou regras equivalentes do site principal
- Modificar: `sitemap.xml` somente se necessário para manter `/new/` fora do sitemap público

- [ ] Ajustar referências relativas para funcionar a partir de `/new/`.
- [ ] Definir `meta robots` como `noindex, nofollow` na landing de teste.
- [ ] Ajustar links internos de privacidade e retorno para `/new/` quando apropriado.
- [ ] Não adicionar `/new/` ao sitemap indexável.

### Tarefa 3: Integrar rastreamento do teste

**Arquivos:**
- Modificar: `new/site-config.js`
- Modificar: `new/script.js`
- Modificar: `new/index.html`

- [ ] Manter compatibilidade com os IDs públicos de GA4, Google Ads e Clarity configurados no projeto principal.
- [ ] Registrar `page_variant: "new"` nos eventos de clique do WhatsApp.
- [ ] Preservar UTMs recebidas na URL ao abrir o WhatsApp ou registrar conversão.
- [ ] Garantir que a versão existente continue usando `page_variant: "control"` sem mudança comportamental.

### Tarefa 4: Validar publicação estática e responsividade

**Arquivos:**
- Teste: arquivos em `new/` e URLs do site principal

- [ ] Validar HTML e referências de assets com script local.
- [ ] Executar `git diff --check`.
- [ ] Confirmar que `new/index.html` contém `noindex, nofollow`, endereço, mapa e CTA de WhatsApp.
- [ ] Confirmar que a homepage raiz continua sem alterações funcionais.
- [ ] Servir o repositório com `python3 -m http.server` e verificar `/new/`, `/new/privacy.html` e assets principais.

### Tarefa 5: Publicar na main

**Arquivos:**
- Commitar todos os arquivos da integração no repositório `site_escritorio`.

- [ ] Criar commit com mensagem `Integra nova versão em /new para teste de Google Ads`.
- [ ] Enviar para `origin/main`.
- [ ] Confirmar que `HEAD` e `origin/main` estão sincronizados.
- [ ] Informar a URL final e os eventos/UTMs disponíveis para o teste.
