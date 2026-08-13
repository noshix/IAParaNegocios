# Arquitetura editorial com Eleventy

## Arquitetura atual

O site completo é gerado com Eleventy 3.1.6, Nunjucks, Markdown com YAML front matter e dados JSON. Node 22.16.0 é a versão de referência em `.node-version`; `package-lock.json` permanece versionado para builds reproduzíveis. `_site/` é descartável e não deve ser versionado.

Os 26 registros de `routes.json` são produzidos pela arquitetura e publicados a partir de `_site/`. Os HTMLs legados continuam no repositório como referência editorial temporária, mas não limitam a estrutura visual da V2.2.

## Estrutura e tipos de página

- `src/content/articles/`: seis artigos Markdown gerados com `layouts/article.njk`.
- `src/content/categories/`: seis categorias/hubs baseados em `categories.json` e `layouts/category.njk`.
- `src/content/pages/`: home, hub por negócio, contato, serviços, institucionais, legais e 404.
- `src/content/segments/`: seis páginas noindex geradas por `segments.json` e `layouts/segment.njk`.
- `src/infrastructure/`: `robots.txt` e `sitemap.xml` gerados.
- `src/_includes/`: layouts, partials e schemas compartilhados.
- `scripts/`: validações de conteúdo, rotas, saída e invariantes técnicos.

Header, footer, navegação, head, breadcrumbs, cards e schemas não são duplicados nos arquivos de conteúdo.

## Fontes únicas de verdade

- `site.json`: marca, domínio e contatos.
- `navigation.json`: menus desktop, mobile e rodapé.
- `categories.json`: metadados e atalhos das categorias.
- `segments.json`: conteúdo estruturado das páginas por segmento.
- Markdown/front matter e páginas Nunjucks: conteúdo e metadados editoriais.
- `routes.json`: contrato técnico de URL, arquivo de saída, tipo e indexabilidade.

A home obtém título, excerpt, URL e categoria dos três guias diretamente de `collections.articles`. Listas de IDs guardam apenas a ordem histórica de apresentação. Cards temáticos permanecem dados de apresentação e não são tratados como artigos fictícios.

## URLs, SEO e sitemap

URLs públicas não usam `.html` nem barra final, com exceção de `/`. Os arquivos gerados mantêm o formato físico necessário ao Cloudflare, por exemplo `_site/contato.html` para `/contato`. Canonical, Open Graph, breadcrumbs e JSON-LD usam `https://iaparanegocios.shop`.

O sitemap é criado a partir dos registros `indexable` de `routes.json`. Ele contém exatamente 19 URLs, sem `.html`, 404, previews, páginas noindex ou datas inventadas. As seis páginas `/ia-para/` permanecem com `noindex,follow`; a 404 também é noindex, não possui canonical e é gravada em `_site/404.html`. `robots.txt` libera o rastreamento e aponta para `https://iaparanegocios.shop/sitemap.xml`.

Artigos `legacy-undated` não declaram `datePublished` nem `dateModified`. Datas editoriais futuras só podem entrar quando comprovadas e devem aparecer de modo coerente na interface e no Article schema.

## Publicação e comandos

Para editar conteúdo existente ou adicionar uma publicação aprovada:

1. altere ou crie o arquivo correspondente em `src/content/`;
2. use autores e categorias cadastrados nos dados centrais;
3. registre qualquer URL nova em `routes.json` e no inventário humano;
4. execute a instalação e o build reproduzível.

```powershell
npm ci
npm run build
npm run validate
```

O build verifica rotas ausentes ou inesperadas, metadados, canonical, H1, JSON-LD, links, assets, formulário, autoria, sitemap, robots e noindex. O texto editorial continua protegido por uma comparação independente de ordem e markup com a referência legada. Classes, wrappers, whitespace e ordem puramente visual não fazem parte do contrato.

## Contratos e limitações

Conteúdo editorial, URLs, SEO, links válidos, schemas, indexabilidade, sitemap, assets e acessibilidade essencial permanecem invariantes. Classes CSS, wrappers e composição visual podem evoluir sem atualizar os HTMLs legados.

Ainda não há busca, CMS, capas editoriais finais, pipeline de CSS nem datas editoriais comprovadas. A fundação visual está documentada em `docs/DESIGN_SYSTEM.md`; layouts editoriais completos pertencem às próximas etapas da V2.2.

## Pipeline de imagens

A V2.2D adiciona `@11ty/eleventy-img` 7.0.0, fixado no lockfile e executado em build time com Node 22.16.0. O HTML Transform oficial processa somente imagens renderizadas pelos templates; não há CDN, API em runtime ou JavaScript de imagem no navegador.

- Fontes editoriais: `src/assets/images/articles/`, `brand/` e `ui/`.
- Open Graph público: `src/assets/images/og/`, copiado para `_site/assets/images/og/`.
- Rendições responsivas: `_site/img/`, descartáveis e ignoradas pelo Git junto com todo `_site/`.
- Contrato de presets: `src/_data/images.json`.
- Abstração de template: `src/_includes/partials/responsive-image.njk`.

O formato padrão é AVIF + WebP. JPEG não é gerado para cada largura porque ampliaria em 50% a quantidade de rendições; WebP é o fallback do `<img>`, enquanto AVIF é oferecido por `<source>`. Arquivos OG são separados porque crawlers sociais precisam de uma URL direta e do formato/dimensão preparados para `1200×630`.

O cache em memória evita trabalho repetido durante watch/serve e `_site/img/` permite reaproveitamento no segundo build local. O build continua correto quando executado do zero na Cloudflare; nenhum cache externo ou diretório de cache é versionado.

Os campos `image`, `imageAlt`, `imageDecorative` e `ogImage` permanecem opcionais para conteúdos futuros. Quando `image` existe, o alt precisa ser informativo ou explicitamente decorativo. Quando `ogImage` existe, ele deve ser raster público `1200×630`, passa a alimentar Open Graph, Twitter Card e Article schema. Os seis artigos legados receberam suas capas e versões sociais na V2.2D.1, seguindo `docs/EDITORIAL_IMAGES.md`.
