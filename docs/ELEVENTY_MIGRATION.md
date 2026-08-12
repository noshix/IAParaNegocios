# Migração incremental para Eleventy

## Arquitetura escolhida

A V2.1A–V2.1C usa Eleventy 3.1.6, Nunjucks, Markdown com YAML front matter e dados JSON. O gerador existe em paralelo ao HTML estático legado: os seis artigos e as páginas `/automacao`, `/comece-aqui`, `/ferramentas`, `/vendas` e `/whatsapp-ia` são produzidos por templates compartilhados. CSS, JavaScript, favicon, conteúdo e aparência permanecem os mesmos.

O projeto requer Node 22. A versão de referência está em `.node-version`, e `package-lock.json` deve permanecer versionado para builds reproduzíveis.

## Comandos

- `npm ci`: instala exatamente as dependências registradas no lockfile.
- `npm run dev`: inicia o servidor de desenvolvimento do Eleventy.
- `npm run build`: valida conteúdo, gera `_site/` e valida a saída.
- `npm run validate`: repete as validações sobre conteúdo e saída existente.

## Estrutura

- `src/content/articles/`: artigos Markdown.
- `src/content/categories/`: paginação única que gera as categorias e listagens migradas.
- `src/_data/`: marca, autores, categorias, navegação e inventário de rotas.
- `src/_includes/layouts/`: estrutura base e layouts de artigo e categoria.
- `src/_includes/partials/`: head, header, footer, breadcrumb e cards reutilizáveis.
- `src/_includes/schemas/`: componentes de JSON-LD.
- `scripts/`: validações do conteúdo e da saída.
- `_site/`: resultado descartável do build; não é versionado.

## Política de URLs

A URL pública é calculada como `/artigos/{slug}`, sem extensão e sem barra final. O arquivo físico gerado é `_site/artigos/{slug}.html`, preservando a normalização já confirmada no Cloudflare Pages. Canonical, Open Graph, JSON-LD e links públicos usam exclusivamente a URL sem `.html`.

O domínio canônico sempre é `https://iaparanegocios.shop`, inclusive em previews. `routes.json` registra todas as URLs existentes e diferencia fontes `legacy` e `eleventy`. `docs/URL_INVENTORY.md` continua sendo o contrato humano de preservação de SEO.

## Source e output

O Markdown e os templates são fontes editáveis. `_site/` é apenas artefato gerado e pode ser recriado com `npm run build`. Os HTMLs legados não foram removidos nem modificados. A configuração atual do Cloudflare continua publicando a raiz do repositório, não `_site/`.

## Como adicionar um artigo

Os seis artigos existentes já seguem este fluxo. Não adicionar novos artigos sem ampliar formalmente o escopo. Quando uma nova publicação for aprovada:

1. criar o Markdown em `src/content/articles/`;
2. preencher todos os campos obrigatórios do front matter;
3. usar IDs existentes de `authors.json` e `categories.json` ou cadastrá-los explicitamente;
4. registrar a URL e o arquivo físico em `routes.json`;
5. executar `npm run build` e revisar o HTML produzido.

`canonical` não deve ser escrito no Markdown. Conteúdos `legacy-undated` não podem declarar `datePublished` ou `dateModified`. Quando existirem datas editoriais reais, elas deverão aparecer tanto na interface quanto no Article schema.

## Collections, categorias e cards

O Eleventy expõe três collections centralizadas em `eleventy.config.js`:

- `collections.articles`: todos os artigos;
- `collections.articlesByCategory`: artigos agrupados pela categoria principal e por listagens adicionais;
- `collections.featuredArticles`: artigos cujo campo `featured` seja `true`.

`categories.json` é a fonte de título, descrição, breadcrumb, URL e conteúdo de apresentação das categorias. O componente `article-card.njk` recebe um item da collection e usa `title`, `excerpt`, `publicUrl` e a categoria diretamente do Markdown. Assim, título, resumo e destino não são repetidos nas páginas.

Os cards menores de Automação, Ferramentas, Vendas e WhatsApp são atalhos temáticos legados, não artigos independentes. Eles permanecem como `supportingCards` em `categories.json` e usam `topic-card.njk`; essa separação preserva o design sem criar artigos fictícios.

Um artigo entra automaticamente na página indicada por `category`. O campo opcional `listings` inclui o mesmo artigo em um hub adicional sem duplicar seus dados. Hoje, o guia de WhatsApp usa `listings: [comece-aqui]` para preservar a composição do hub `/comece-aqui`.

## Regra de ordenação

Artigos com `datePublished` editorial legítimo são ordenados primeiro, do mais recente para o mais antigo. Conteúdos `legacy-undated` usam `legacyOrder`, um inteiro positivo que preserva a ordem observada no HTML legado. A ordem deve ser única dentro de cada categoria/listagem. Data de commit Git nunca substitui data editorial.

Na V2.1C, `/comece-aqui` mantém: guia de WhatsApp (`1`), ChatGPT para pequena empresa (`2`) e ChatGPT para MEI (`3`). As demais páginas possuem um artigo editorial, com ordem `1`.

## Comparação com o legado

A validação não exige igualdade byte a byte. Nos artigos, compara URL/canonical, title, description, H1 e demais headings, texto principal, links, robots, breadcrumb e propriedades essenciais de Article/BreadcrumbList. Nas categorias, também compara Open Graph, Twitter Card, quantidade, ordem, conteúdo, destino e estrutura dos cards, CTAs e classes importantes.

As diferenças intencionais são somente formatação/whitespace do HTML gerado pelo Markdown e o uso de links internos absolutos a partir da raiz (`/contato`) no lugar de referências relativas (`../contato`). As duas formas resolvem para a mesma URL pública.

## Limitações atuais

- somente os seis artigos e cinco páginas editoriais de categoria/listagem são gerados;
- links para páginas `legacy` são validados contra `routes.json`, mas essas páginas não são servidas pelo `npm run dev` enquanto não forem migradas ou copiadas para `_site/`;
- home, `/marketing`, `/ia-para-negocios`, páginas institucionais, segmentos, sitemap e robots ainda são legados;
- `/marketing` não foi migrada porque seus cards atuais são tópicos que apontam para um artigo de outra categoria, não uma listagem de artigos de Marketing;
- o build de `_site/` não é usado pelo Cloudflare Pages;
- não existe busca, CMS, imagens editoriais ou pipeline de CSS;
- o servidor local do Eleventy não substitui a validação final da normalização de URLs no preview da Cloudflare;
- os artigos continuam com dívida editorial e sem datas comprovadas.

## Próximos passos possíveis

Após aprovação das categorias, a próxima etapa pode migrar outro grupo pequeno de páginas previsto no plano. A troca do output do Cloudflare deve ocorrer apenas quando `_site/` reproduzir todo o inventário público e todas as validações estiverem aprovadas.
