# Design System — Editorial de Campo

## Direção

Editorial de Campo combina clareza jornalística com utilidade para quem administra um negócio. A interface usa fundo levemente quente, superfícies claras, texto tinta, índigo profundo e verde-petróleo funcional. Gradientes, brilhos, glassmorphism, sombras grandes e arredondamento excessivo não fazem parte da direção.

O sistema implementa fundações, primitivas e o shell editorial compartilhado. Layouts completos de home, artigo, categorias e páginas internas continuam incrementais.

## Tokens de cor

| Papel | Token | Valor |
| --- | --- | --- |
| Fundo | `--color-bg` | `#F7F7F2` |
| Superfície | `--color-surface` | `#FFFFFF` |
| Superfície secundária | `--color-surface-muted` | `#EEF1F4` |
| Texto | `--color-text` | `#172033` |
| Texto secundário | `--color-text-muted` | `#596273` |
| Borda | `--color-border` | `#D9DEE7` |
| Marca | `--color-brand` | `#4B3FBF` |
| Marca forte | `--color-brand-strong` | `#312E81` |
| Acento funcional | `--color-accent` | `#0F766E` |
| Estados | `--color-success`, `--color-warning`, `--color-danger` | semânticos |

Use cores por papel, nunca copiando hexadecimais em componentes.

## Tipografia

Títulos usam `--font-display`: `Source Serif 4`, Georgia e Times como fallback. A fonte Source Serif 4 ainda não é carregada; assim não há request, peso ou risco de CLS adicional. Antes de ativá-la, testar um único arquivo variável Latin WOFF2 self-hosted, `font-display: swap`, impacto em LCP/CLS e ganho tipográfico frente ao custo.

Os tokens `--type-display`, `--type-h1`, `--type-h2`, `--type-h3`, `--type-deck`, `--type-body-editorial`, `--type-body-ui`, `--type-metadata` e `--type-small` usam a escala aprovada. Display, H1, H2, H3 e corpo editorial são fluidos com `clamp()` quando útil.

## Espaçamento, radius e sombra

- Espaçamento: `4, 8, 12, 16, 24, 32, 48, 64, 96px` em `--space-1` a `--space-9`.
- Radius: `4, 8, 12, 16, 24px` em `--radius-1` a `--radius-5`.
- Sombra: somente `--shadow-1`, `0 8px 24px rgba(23,32,51,.08)`, para elevação real ou hover justificável.

Cards normais usam superfície e borda. Prefira o menor radius compatível com o componente.

## Layout e grid

`--container-max` é `1240px`. O gutter é `16px` até 479px, `20px` a partir de 480px, `32px` a partir de 768px, `40px` a partir de 1024px e `48px` a partir de 1280px. A implementação é mobile-first: uma coluna no mobile, composições intermediárias no tablet e grade ampla no desktop.

Tokens preparados para artigos futuros: `--prose-width: 70ch`, `--toc-width: 240px` e `--article-gap: 48px`. Eles não representam um redesign do artigo nesta etapa.

## Primitivas

- Botões: Primary (`.btn-primary` e o alias legado `.btn-accent`), Secondary (`.btn-ghost`) e Text (`.btn-text`/`.card-link`). Todos têm alvo mínimo de `44px`.
- Links: links de texto editorial são sublinhados sem depender de hover; navegação não usa sublinhado; CTAs usam a primitiva de botão.
- Badges: `.badge` e `.eyebrow` usam superfície discreta, borda e texto legível.
- Formulários: labels, inputs, select, textarea, erros e avisos compartilham tokens de borda, estado e foco. A lógica existente não muda.
- Layout: `.container`, `.surface` e `.separator` fornecem largura, superfície e divisão básicas.

## Acessibilidade e movimento

O foco visível usa contorno verde-petróleo de `3px` com offset de `3px`. Controles mantêm alvos de toque adequados; estados não dependem somente de cor. Skip link, labels, mensagens associadas, `aria-live`, teclado e semântica são invariantes.

Transições usam `--motion-fast: 150ms` somente para cor, borda, opacidade e pequenos deslocamentos. `prefers-reduced-motion: reduce` desativa movimentos e rolagem suave.

## Shell editorial

### Marca e header

A marca usa o monograma textual `IA` e o nome em tipografia editorial. O mesmo partial atende header e footer, com variações de contraste por contexto; o favicon permanece independente.

O header não é sticky. A decisão preserva área útil de leitura e evita que as duas linhas ocupem permanentemente o viewport. A primeira linha tem `64px` no layout compacto e `72px` no desktop, com marca, navegação principal e o CTA discreto “Falar conosco”. A navegação principal contém Conteúdos, IA por negócio, Serviços e Sobre.

Em larguras a partir de `1280px`, uma segunda linha sólida apresenta WhatsApp + IA, Automação, Vendas, Marketing, Ferramentas e Comece aqui. Os dados das categorias vêm de `categories.json`; composição e links institucionais vêm de `navigation.json`. Estados ativos usam `aria-current="page"` e uma linha verde-petróleo, sem aparência de botão.

Uma busca futura poderá entrar em `header-actions`, antes do contato, e ganhar uma entrada equivalente no menu mobile. Nenhum controle de busca é renderizado enquanto a funcionalidade não existir.

### Menu mobile

Até `1279px`, o header permanece compacto e a barra temática fica dentro do menu. O botão tem alvo mínimo de `44px`, nome acessível, `aria-expanded` e `aria-controls`. O menu é não modal, participa do fluxo da página e não bloqueia scroll; por isso não usa focus trap. Ele inicia com `hidden`, fecha ao selecionar um link, ao pressionar Escape ou ao entrar no breakpoint desktop, e devolve foco ao botão após Escape.

Os links são agrupados em Aprender, Por negócio e Institucional e soluções. Em `768px`, os grupos usam três colunas; em 320px e 375px, permanecem empilhados.

### Footer

O footer usa fundo tinta sólido, marca, slogan e contato provenientes de `site.json`. Conteúdo, Negócios e Institucional são grupos de navegação definidos por referências em `navigation.json`; URLs e títulos temáticos continuam centralizados em `categories.json`. Em mobile os grupos são empilhados, passam a duas colunas no tablet e a quatro colunas em `1280px`.

Não existem busca, newsletter, acordeões ou controles inoperantes no shell.

## Imagens editoriais

Imagens-fonte ficam em `src/assets/images/` e são processadas no build pelo `@11ty/eleventy-img`. O HTML Transform converte a macro `responsiveImage` em `<picture>` com AVIF e WebP, `srcset`, `sizes` e dimensões intrínsecas. Os originais editoriais não são copiados para o site; arquivos gerados ficam somente em `_site/img/`.

Os presets são centralizados em `src/_data/images.json`:

- `hero`: larguras 640, 960 e 1280; crop `16:9`; `sizes` acompanha o container editorial de até 1240 px.
- `feature`: 480, 720 e 960; crop `3:2`.
- `homeLead`: 480, 720 e 960; crop `3:2` e `sizes` ajustado à coluna principal assimétrica da home.
- `card`: 320, 480 e 720; crop `3:2`.
- `compact`: 240, 360 e 480; crop `4:3`.
- `homeCompact`: 240, 360 e 480; crop `3:2` e largura específica para destaques compactos da home.
- `articleBody`: 640, 960 e 1200; proporção natural com `contain`.

O atributo `sizes` faz parte de cada preset e deve refletir a largura real do layout. Imagens abaixo da dobra usam `loading="lazy"` e `decoding="async"`. Somente uma candidata real a LCP por página pode usar `fetchpriority="high"`; a macro troca seu loading para eager. A futura home decidirá qual imagem, se alguma, receberá prioridade.

`imageAlt` é conteúdo editorial obrigatório quando `image` existe. Alt vazio só é aceito com `imageDecorative: true`; capas de artigo normalmente são informativas. Não derive alt do filename nem use descrições genéricas. As regras de conceito e produção das seis capas estão em `docs/EDITORIAL_IMAGES.md`.

Open Graph usa o campo opcional `ogImage`, separado da fonte editorial e restrito a um arquivo público `1200×630` em `src/assets/images/og/`. Isso evita publicar uma URL fictícia ou assumir que qualquer recorte de capa funciona em redes sociais.
