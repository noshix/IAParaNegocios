# Piloto de migração para Eleventy

## Arquitetura escolhida

A V2.1A–V2.1B usa Eleventy 3.1.6, Nunjucks, Markdown com YAML front matter e dados JSON. O gerador existe em paralelo ao HTML estático legado: nesta fase, os seis artigos existentes são produzidos pelo mesmo conjunto de templates. CSS, JavaScript, favicon, conteúdo e aparência permanecem os mesmos.

O projeto requer Node 22. A versão de referência está em `.node-version`, e `package-lock.json` deve permanecer versionado para builds reproduzíveis.

## Comandos

- `npm ci`: instala exatamente as dependências registradas no lockfile.
- `npm run dev`: inicia o servidor de desenvolvimento do Eleventy.
- `npm run build`: valida conteúdo, gera `_site/` e valida a saída.
- `npm run validate`: repete as validações sobre conteúdo e saída existente.

## Estrutura

- `src/content/articles/`: artigos Markdown.
- `src/_data/`: marca, autores, categorias, navegação e inventário de rotas.
- `src/_includes/layouts/`: estrutura base e layout de artigo.
- `src/_includes/partials/`: head, header, footer e breadcrumb.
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

## Comparação com o legado

A validação não exige igualdade byte a byte. Ela compara URL/canonical, title, description, H1 e demais headings, texto principal, links internos normalizados, robots, breadcrumb e propriedades essenciais de Article/BreadcrumbList.

As diferenças intencionais são somente formatação/whitespace do HTML gerado pelo Markdown e o uso de links internos absolutos a partir da raiz (`/contato`) no lugar de referências relativas (`../contato`). As duas formas resolvem para a mesma URL pública.

## Limitações atuais

- somente os seis artigos existentes são gerados;
- links para páginas `legacy` são validados contra `routes.json`, mas essas páginas não são servidas pelo `npm run dev` enquanto não forem migradas ou copiadas para `_site/`;
- home, categorias, páginas institucionais, segmentos, sitemap e robots ainda são legados;
- o build de `_site/` não é usado pelo Cloudflare Pages;
- não existe busca, CMS, imagens editoriais ou pipeline de CSS;
- o servidor local do Eleventy não substitui a validação final da normalização de URLs no preview da Cloudflare;
- os artigos continuam com dívida editorial e sem datas comprovadas.

## Próximos passos possíveis

Após aprovação dos seis artigos, estudar a migração incremental das páginas de categoria e dos cards automáticos. A troca do output do Cloudflare deve ocorrer apenas quando `_site/` reproduzir todo o inventário público e todas as validações estiverem aprovadas.
