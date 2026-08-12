# IA Para Negócios

Portal brasileiro sobre inteligência artificial, automação, WhatsApp, vendas e produtividade para pequenos negócios.

- Domínio: [iaparanegocios.shop](https://iaparanegocios.shop)
- Repositório: `noshix/IAParaNegocios`
- Hospedagem: Cloudflare Pages
- Arquitetura: Eleventy com saída HTML, CSS e JavaScript estáticos

## Estrutura

- `src/content/`: artigos Markdown, páginas, categorias e segmentos gerados.
- `src/_data/`: marca, navegação, categorias, segmentos e contrato de rotas.
- `src/_includes/`: layouts, partials e schemas compartilhados.
- `assets/css/styles.css`: tokens, primitivas e estilos compartilhados.
- `assets/js/main.js`: menu, navegação, formulário e ano do rodapé.
- `_site/`: saída completa do build; ignorada pelo Git.
- HTMLs na raiz, `artigos/` e `ia-para/`: referências legadas temporárias.

## Executar localmente

Use Node 22.16.0 conforme `.node-version`. Na raiz do repositório, execute:

```powershell
npm ci
npm run dev
```

O Eleventy informa o endereço local no terminal. Antes de enviar mudanças, execute:

```powershell
npm run build
npm run validate
```

Verifique desktop, mobile, console, formulário, links internos e metadados afetados. As URLs públicas não usam `.html`, como `/contato` e `/artigos/automatizar-atendimento-whatsapp-ia`.

## Arquitetura e validação

O Eleventy gera 26 páginas, `sitemap.xml`, `robots.txt` e assets em `_site/`. Os HTMLs legados permanecem como referência editorial temporária. O validador protege conteúdo, URLs, canonical, metadados, H1, links, schemas, indexabilidade, sitemap, robots, assets e formulário sem exigir classes, wrappers ou estrutura visual idênticos.

Consulte [docs/ELEVENTY_MIGRATION.md](docs/ELEVENTY_MIGRATION.md) para os contratos da arquitetura, [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) para a fundação visual e [docs/URL_INVENTORY.md](docs/URL_INVENTORY.md) antes de alterar rotas.

## Deploy no Cloudflare Pages

O projeto Pages usa o repositório `noshix/IAParaNegocios`, com `main` como branch de produção:

- Framework preset: Eleventy;
- Build command: `npm run build`;
- Build output directory: `_site`;
- Root directory: raiz padrão do repositório;
- Runtime: Node 22.16.0.

Cada push aceito em `main` gera o deploy de produção; outras branches podem gerar previews. O Cloudflare Pages normaliza os arquivos `.html` para URLs públicas sem extensão. Não adicione `_redirects` apenas para repetir esse comportamento.

## Configuração pública

O WhatsApp usado pelo formulário está em `assets/js/main.js`. Dados no JavaScript do navegador são públicos; nunca adicione credenciais ou chaves privadas. O formulário prepara uma mensagem no WhatsApp e ainda não possui backend.

Pendências de conteúdo e metadados editoriais estão em [docs/EDITORIAL_DEBT.md](docs/EDITORIAL_DEBT.md).
