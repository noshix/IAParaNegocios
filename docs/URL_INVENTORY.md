# Inventário de URLs públicas

Última revisão: 11 de agosto de 2026.

Este arquivo protege URLs existentes durante futuras mudanças de arquitetura. Não alterar slugs, extensões ou caminhos sem avaliar tráfego, links internos, canonical, sitemap e a necessidade de redirecionamento permanente.

## URLs indexáveis

| URL | Tipo | Observação |
| --- | --- | --- |
| `https://iaparanegocios.shop/` | Home | Canonical principal. |
| `/automacao.html` | Categoria | Automação. |
| `/comece-aqui.html` | Hub | Entrada para artigos. |
| `/contato.html` | Conversão | Formulário direciona ao WhatsApp. |
| `/ferramentas.html` | Categoria | Ferramentas de IA. |
| `/ia-para-negocios.html` | Hub | Entrada para páginas por segmento. |
| `/marketing.html` | Categoria | IA para Marketing. |
| `/privacidade.html` | Legal | Política de Privacidade. |
| `/servicos.html` | Comercial | Serviços próprios. |
| `/sobre.html` | Institucional | Apresentação do portal. |
| `/termos.html` | Legal | Termos de Uso. |
| `/vendas.html` | Categoria | IA para Vendas. |
| `/whatsapp-ia.html` | Categoria | WhatsApp + IA. |
| `/artigos/automacoes-para-mei.html` | Artigo | Automação para MEI. |
| `/artigos/automatizar-atendimento-whatsapp-ia.html` | Artigo | Atendimento no WhatsApp. |
| `/artigos/chatgpt-para-mei.html` | Artigo | Guia para MEI. |
| `/artigos/chatgpt-pequena-empresa.html` | Artigo | Usos do ChatGPT. |
| `/artigos/melhores-ferramentas-ia-pequenas-empresas.html` | Artigo | Ferramentas de IA. |
| `/artigos/prompts-responder-clientes.html` | Artigo | Prompts para atendimento. |

## URLs temporariamente noindex

Os arquivos e canonicals permanecem válidos, mas estas páginas usam `noindex,follow` e não aparecem no sitemap enquanto aguardam reescrita substancial:

| URL | Motivo |
| --- | --- |
| `/ia-para/barbearia.html` | Conteúdo ainda curto. |
| `/ia-para/clinica.html` | Conteúdo ainda curto. |
| `/ia-para/loja.html` | Conteúdo ainda curto. |
| `/ia-para/oficina.html` | Conteúdo ainda curto. |
| `/ia-para/restaurante.html` | Conteúdo ainda curto. |
| `/ia-para/salao.html` | Conteúdo ainda curto. |

## URL técnica

| URL | Indexação | Observação |
| --- | --- | --- |
| `/404.html` | `noindex,follow` | Documento de erro; o deploy deve devolver status HTTP 404 para caminhos inexistentes. |

Ao reativar uma página de segmento, remover `noindex` somente depois da revisão editorial e recolocar a URL no sitemap na mesma alteração.
