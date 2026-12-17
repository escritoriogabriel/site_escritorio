# Gabriel Corrêa Advocacia

Site institucional estático publicado no GitHub Pages, com páginas orientadas a problemas reais, qualificação de potenciais clientes e atendimento direto por WhatsApp.

## Páginas públicas

A página inicial apresenta as áreas de atuação por situações concretas. As páginas de área funcionam como landing pages independentes, com H1 orientado à intenção, problemas atendidos, forma de atuação, FAQ, informações úteis e CTAs para WhatsApp.

A arquitetura atual inclui as páginas institucionais `/sobre` e `/contato`; a página canônica de Direito do Trabalho para trabalhadores em `/trabalhista`; a página empresarial em `/trabalhista-empresa`; o hub de Direito de Família em `/familia`; e as páginas específicas `/divorcio`, `/pensao-alimenticia` e `/inventario`. Também estão disponíveis `/criminal`, `/servidores-publicos`, `/concurso` e `/licitacoes`.

A URL `/novo` permanece como variante de campanha do Direito do Trabalho, com `noindex,follow` e canonical para `/trabalhista`, evitando competição entre páginas com a mesma intenção. Os arquivos `/busca-e-apreensao` e `/contrato` foram convertidos em redirecionamentos informativos para `/contato` até que exista conteúdo específico para essas intenções.

## Estrutura principal

- `index.html`: página inicial e entrada por problemas.
- `/sobre`: metodologia, autoridade e forma de trabalho.
- `/contato`: canais, fluxo pós-contato e canais diretos de atendimento.
- `/trabalhista`: direitos trabalhistas para trabalhadores.
- `/trabalhista-empresa`: prevenção, defesa e orientação para empresas.
- `/familia`: hub de Direito de Família.
- `/divorcio`, `/pensao-alimenticia` e `/inventario`: landing pages específicas de Família.
- `/criminal`, `/servidores-publicos`, `/concurso` e `/licitacoes`: landing pages específicas por intenção.
- `assets/css/cro-pages.css`: identidade visual e comportamento responsivo compartilhados.
- `assets/js/landing-pages.js`: cabeçalho, menu mobile acessível, FAQ e rastreamento de conversões.
- `assets/img/`: imagens usadas nas páginas públicas.
- `sitemap.xml`: URLs canônicas indexáveis.

## SEO e conversão

Cada página indexável possui title, meta description, canonical, Open Graph, dados estruturados de serviço jurídico e, nas landing pages, FAQ Schema. Os links internos conectam hubs, subpáginas, Contato e áreas relacionadas. As mensagens de WhatsApp e os eventos de conversão identificam a página e a situação informada pelo visitante.

A comunicação é informativa e responsável. O site evita promessa de resultado, garantia de vitória, comparação indevida e afirmações absolutas; a persuasão vem de clareza, especificidade, metodologia e explicação do próximo passo.

## Blog e tipografia

Os títulos usam Zodiak Bold, o texto corrido usa Supreme Regular e elementos de interface/badges usam General Sans. As fontes são carregadas por `assets/css/fonts.css`. O índice do blog e as páginas de artigo compartilham `assets/css/blog.css`; a prévia na página inicial é horizontal, acessível por teclado e limitada a até 60svh.

## Importação de publicações do Google Business Profile

O importador `scripts/sync-gmn-blog.js` usa a Business Profile API (Local Posts API v4) para buscar publicações `LIVE` e gravar somente arquivos Markdown com `status: draft` em `content/blog-drafts/`. Essa pasta é ignorada pelo Git. A sincronização não executa build, não altera o índice público e nunca faz commit ou push. O script deduplica pela identificação estável da publicação do Google e sugere categoria; isso não substitui revisão editorial ou jurídica.

### Pré-requisitos de acesso

O proprietário do Perfil da Empresa deve configurar um projeto Google Cloud, habilitar/obter aprovação para a Business Profile API conforme os requisitos vigentes do Google, autorizar OAuth para a conta e localização corretas e usar o escopo `https://www.googleapis.com/auth/business.manage`. O link compartilhado do perfil, por si só, não concede acesso à API. Nunca coloque tokens no repositório nem os envie em mensagens.

Referências do Google: [requisitos básicos e configuração do projeto](https://developers.google.com/my-business/content/basic-setup), [fluxo OAuth](https://developers.google.com/my-business/content/implement-oauth) e [endpoint de listagem de publicações locais](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.localPosts/list).

Crie um arquivo `.env` local (já ignorado pelo Git) com os valores obtidos de forma segura:

```dotenv
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...
GOOGLE_BUSINESS_ACCOUNT_ID=...
GOOGLE_BUSINESS_LOCATION_ID=...
```

O token de atualização precisa ter sido emitido com o escopo indicado e para um usuário que possa administrar a localização. Alternativamente, `GOOGLE_ACCESS_TOKEN` aceita um token de curta duração para teste, mas não é adequado para execução recorrente.

### Importar e revisar

Com Node.js 18 ou superior, execute:

```sh
node scripts/sync-gmn-blog.js --from-google
```

Para usar apenas a fila JSON legada `data/gmn-posts.json`, execute `node scripts/sync-gmn-blog.js --queue`; `--both` lê as duas fontes. O arquivo `scripts/rodar-sync-blog.bat` importa do Google, mas não publica nem sincroniza alterações com o GitHub.

Abra os Markdown em `content/blog-drafts/` e confirme a precisão, atualidade e adequação de toda informação jurídica. O post original é apenas insumo: o importador não inventa fundamentação nem transforma automaticamente uma publicação curta em parecer ou orientação jurídica. Após revisão e aprovação do responsável, mova manualmente o arquivo aprovado para `content/blog/`, remova o checklist interno, troque `status: draft` por `status: published` e execute `node scripts/build-blog.js`. Revise o diff e publique pelo fluxo normal do repositório. O build ignora rascunhos; a aprovação e o envio permanecem ações explícitas.
