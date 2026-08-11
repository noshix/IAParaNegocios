# Inventário de URLs públicas

Última revisão: 11 de agosto de 2026.

Este arquivo protege URLs existentes durante futuras mudanças de arquitetura. As URLs públicas oficiais não usam `.html`, embora os arquivos físicos mantenham a extensão. Não alterar slugs ou caminhos sem avaliar tráfego, links internos, canonical, sitemap e a necessidade de redirecionamento permanente.

## URLs indexáveis

| URL | Tipo | Observação |
| --- | --- | --- |
| `https://iaparanegocios.shop/` | Home | Canonical principal. |
| `/automacao` | Categoria | Automação. |
| `/comece-aqui` | Hub | Entrada para artigos. |
| `/contato` | Conversão | Formulário direciona ao WhatsApp. |
| `/ferramentas` | Categoria | Ferramentas de IA. |
| `/ia-para-negocios` | Hub | Entrada para páginas por segmento. |
| `/marketing` | Categoria | IA para Marketing. |
| `/privacidade` | Legal | Política de Privacidade. |
| `/servicos` | Comercial | Serviços próprios. |
| `/sobre` | Institucional | Apresentação do portal. |
| `/termos` | Legal | Termos de Uso. |
| `/vendas` | Categoria | IA para Vendas. |
| `/whatsapp-ia` | Categoria | WhatsApp + IA. |
| `/artigos/automacoes-para-mei` | Artigo | Automação para MEI. |
| `/artigos/automatizar-atendimento-whatsapp-ia` | Artigo | Atendimento no WhatsApp. |
| `/artigos/chatgpt-para-mei` | Artigo | Guia para MEI. |
| `/artigos/chatgpt-pequena-empresa` | Artigo | Usos do ChatGPT. |
| `/artigos/melhores-ferramentas-ia-pequenas-empresas` | Artigo | Ferramentas de IA. |
| `/artigos/prompts-responder-clientes` | Artigo | Prompts para atendimento. |

## URLs temporariamente noindex

Os arquivos e canonicals permanecem válidos, mas estas páginas usam `noindex,follow` e não aparecem no sitemap enquanto aguardam reescrita substancial:

| URL | Motivo |
| --- | --- |
| `/ia-para/barbearia` | Conteúdo ainda curto. |
| `/ia-para/clinica` | Conteúdo ainda curto. |
| `/ia-para/loja` | Conteúdo ainda curto. |
| `/ia-para/oficina` | Conteúdo ainda curto. |
| `/ia-para/restaurante` | Conteúdo ainda curto. |
| `/ia-para/salao` | Conteúdo ainda curto. |

## Documento técnico

| Arquivo | Indexação | Observação |
| --- | --- | --- |
| `404.html` | `noindex,follow` | Não possui URL pública ou canonical própria; o deploy deve devolver este documento com status HTTP 404 para qualquer caminho inexistente. |

Ao reativar uma página de segmento, remover `noindex` somente depois da revisão editorial e recolocar a URL no sitemap na mesma alteração.
