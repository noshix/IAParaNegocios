# Design System — Editorial de Campo

## Direção

Editorial de Campo combina clareza jornalística com utilidade para quem administra um negócio. A interface usa fundo levemente quente, superfícies claras, texto tinta, índigo profundo e verde-petróleo funcional. Gradientes, brilhos, glassmorphism, sombras grandes e arredondamento excessivo não fazem parte da direção.

Esta etapa implementa somente fundações e primitivas compartilhadas. Layouts editoriais completos, cards de artigo, header, footer e páginas serão tratados incrementalmente.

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
