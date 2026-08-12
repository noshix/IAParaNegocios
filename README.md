# IA Para Negócios

Portal brasileiro sobre inteligência artificial, automação, WhatsApp, vendas e produtividade para pequenos negócios.

- Domínio: [iaparanegocios.shop](https://iaparanegocios.shop)
- Repositório: `noshix/IAParaNegocios`
- Hospedagem: Cloudflare Pages
- Arquitetura: HTML, CSS e JavaScript estáticos

## Estrutura

- `index.html` e demais arquivos HTML na raiz: páginas principais.
- `artigos/`: artigos publicados.
- `ia-para/`: páginas por segmento de negócio.
- `assets/css/styles.css`: estilos compartilhados.
- `assets/js/main.js`: menu, navegação, formulário e ano do rodapé.
- `docs/`: inventário de URLs e dívida editorial.

## Executar localmente

A versão legada atualmente publicada não possui etapa de compilação. Na raiz do repositório, execute:

```powershell
python -m http.server 8000
```

Abra `http://localhost:8000/`. Antes de enviar mudanças, verifique desktop, mobile, console, formulário, links internos e metadados afetados.

Os arquivos físicos continuam usando a extensão `.html`, mas as URLs públicas oficiais não usam extensão, como `/contato` e `/artigos/automatizar-atendimento-whatsapp-ia`. O servidor simples do Python não reproduz a normalização do Cloudflare Pages; para testes locais, acesse os arquivos `.html` diretamente ou use o preview do Cloudflare para validar as rotas finais.

## Migração Eleventy (V2.1A–V2.1C)

Existe uma arquitetura Eleventy em paralelo ao site legado para validar a publicação por Markdown. Nesta fase, os seis artigos e cinco páginas editoriais de categoria/listagem são gerados em `_site/`; os HTMLs da raiz continuam sendo a fonte usada pelo Cloudflare Pages.

Use Node 22 conforme `.node-version` e execute:

```powershell
npm ci
npm run dev
npm run build
npm run validate
```

`npm run build` valida os metadados, gera os artigos e listagens migrados em `_site/` e compara cada saída semanticamente com seu HTML legado. A configuração de deploy ainda não deve apontar para `_site`. Consulte `docs/ELEVENTY_MIGRATION.md` antes de migrar outro tipo de página.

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
