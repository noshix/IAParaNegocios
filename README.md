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
- `assets/css/styles.css`: estilos compartilhados.
- `assets/js/main.js`: menu, navegação, formulário e ano do rodapé.
- `_site/`: saída completa do build; ignorada pelo Git.
- HTMLs na raiz, `artigos/` e `ia-para/`: baselines legados temporários.

## Executar localmente

A versão legada atualmente publicada não possui etapa de compilação. Na raiz do repositório, execute:

```powershell
python -m http.server 8000
```

Abra `http://localhost:8000/`. Antes de enviar mudanças, verifique desktop, mobile, console, formulário, links internos e metadados afetados.

Os arquivos físicos continuam usando a extensão `.html`, mas as URLs públicas oficiais não usam extensão, como `/contato` e `/artigos/automatizar-atendimento-whatsapp-ia`. O servidor simples do Python não reproduz a normalização do Cloudflare Pages; para testes locais, acesse os arquivos `.html` diretamente ou use o preview do Cloudflare para validar as rotas finais.

## Migração Eleventy (V2.1A–V2.1D)

O Eleventy gera todo o site em `_site/`, incluindo 26 páginas, sitemap e robots. Os HTMLs legados permanecem somente como baseline de validação, mas a configuração atual do Cloudflare Pages ainda publica a raiz até o cutover da V2.1E.

Use Node 22 conforme `.node-version` e execute:

```powershell
npm ci
npm run dev
npm run build
npm run validate
```

`npm run build` valida metadados e rotas, gera o site completo e compara cada página semanticamente com seu HTML legado. A configuração de deploy ainda não deve apontar para `_site`. Consulte `docs/ELEVENTY_MIGRATION.md` antes do cutover.

## Deploy no Cloudflare Pages

Conecte o projeto Pages ao repositório GitHub `noshix/IAParaNegocios` e use `main` como branch de produção. O site não usa framework:

- Framework preset: nenhum;
- Build command: `exit 0`;
- Build output directory: `.`;
- Root directory: raiz padrão do repositório.

Cada push aceito em `main` deve gerar o deploy de produção; outras branches podem gerar previews. Depois do primeiro deploy, associe o domínio `iaparanegocios.shop` e valide SSL, página 404, canonical, sitemap e formulário. Consulte a [documentação oficial para HTML estático](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/).

O Cloudflare Pages normaliza automaticamente os arquivos `.html` para URLs públicas sem extensão. Não adicione `_redirects` apenas para repetir esse comportamento.

## Configuração pública

O WhatsApp usado pelo formulário está em `assets/js/main.js`. Dados no JavaScript do navegador são públicos; nunca adicione credenciais ou chaves privadas. O formulário prepara uma mensagem no WhatsApp e ainda não possui backend.

Antes de mudar ou remover páginas, consulte `docs/URL_INVENTORY.md`. Pendências de conteúdo e metadados editoriais estão em `docs/EDITORIAL_DEBT.md`.
