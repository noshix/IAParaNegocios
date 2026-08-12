# Migração do site para Eleventy

## Arquitetura final da V2.1D

O site completo é gerado com Eleventy 3.1.6, Nunjucks, Markdown com YAML front matter e dados JSON. Node 22.16.0 é a versão de referência em `.node-version`; `package-lock.json` permanece versionado para builds reproduzíveis. `_site/` é descartável e não deve ser versionado.

Os 26 registros de `routes.json` são produzidos pela nova arquitetura. Os HTMLs legados continuam no repositório somente como baseline de comparação e ainda são publicados pelo Cloudflare até o cutover controlado da V2.1E.

## Estrutura e tipos de página

- `src/content/articles/`: seis artigos Markdown, gerados com `layouts/article.njk`.
- `src/content/categories/`: seis categorias/hubs baseados em `categories.json` e `layouts/category.njk`.
- `src/content/pages/`: home, hub por negócio, contato, serviços, institucionais, legais e 404.
- `src/content/segments/`: seis páginas noindex geradas por `segments.json` e `layouts/segment.njk`.
- `src/infrastructure/`: `robots.txt` e `sitemap.xml` gerados.
- `src/_includes/`: layouts, partials e schemas compartilhados.
- `scripts/`: validações de conteúdo, rotas, saída e equivalência com o legado.

Header, footer, navegação, head, breadcrumbs, cards e schemas não são duplicados nos arquivos de conteúdo.

## Fonte única de verdade

- `site.json`: marca, domínio e contatos.
- `navigation.json`: menus desktop, mobile e rodapé.
- `categories.json`: metadados e atalhos das categorias.
- `segments.json`: conteúdo estruturado das páginas por segmento.
- Markdown/front matter e páginas Nunjucks: conteúdo e metadados editoriais.
- `routes.json`: contrato técnico de URL, arquivo de saída, tipo e indexabilidade; não armazena conteúdo.

A home busca título, excerpt, URL e categoria dos três guias diretamente em `collections.articles`. Listas de IDs guardam apenas a ordem histórica de apresentação. Cards temáticos permanecem dados de apresentação e não são tratados como artigos fictícios.

## URLs, SEO e sitemap

URLs públicas não usam `.html` nem barra final, com exceção de `/`. Os arquivos gerados mantêm o formato físico necessário ao Cloudflare, por exemplo `_site/contato.html` para `/contato`. Canonical, Open Graph, breadcrumbs e JSON-LD usam `https://iaparanegocios.shop`.

O sitemap é criado a partir dos registros `indexable` de `routes.json`. Ele contém exatamente 19 URLs, sem `.html`, 404, previews, páginas noindex ou datas inventadas. As seis páginas `/ia-para/` permanecem com `noindex,follow`; a 404 também é noindex, não possui canonical e é gravada em `_site/404.html`. `robots.txt` libera o rastreamento e aponta para `https://iaparanegocios.shop/sitemap.xml`.

Artigos `legacy-undated` não declaram `datePublished` nem `dateModified`. Datas editoriais futuras só podem entrar quando comprovadas e devem aparecer de modo coerente na interface e no Article schema.

## Publicação e comandos

Para editar conteúdo existente ou adicionar uma publicação aprovada:

1. altere/crie o arquivo correspondente em `src/content/`;
2. use autores e categorias cadastrados nos dados centrais;
3. registre qualquer URL nova em `routes.json` e no inventário humano;
4. execute a instalação e o build reproduzível.

```powershell
npm ci
npm run build
npm run validate
```

`npm run build` valida conteúdo, gera `_site/` e compara todas as páginas com os baselines. As verificações cobrem rotas ausentes/inesperadas, duplicações, metadados, canonical, H1, JSON-LD, links, assets, formulário, categorias, autoria, sitemap, robots, noindex e equivalência estrutural.

## Diferenças intencionais e limitações

As diferenças aceitas são whitespace/formatação do HTML gerado e links internos absolutos (`/contato`) em vez de referências relativas (`../contato`); ambos resolvem para a mesma URL pública. Conteúdo, ordem, classes, comportamento e SEO permanecem equivalentes.

Antes do cutover ainda é necessário revisar a branch, gerar um preview controlado com `_site/`, confirmar a normalização HTTP/404 do Cloudflare e então alterar o build output. Não há busca, CMS, imagens editoriais, pipeline de CSS, datas editoriais comprovadas nem redesign. Essas melhorias ficam fora da V2.1D.
