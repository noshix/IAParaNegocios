# Dívida editorial

Este registro separa correções de fundação das tarefas de conteúdo e design que continuam pendentes.

## Páginas por segmento

As seis páginas abaixo receberam correções gramaticais e exemplos específicos mínimos, mas continuam curtas. Permanecem com `noindex,follow` e fora do sitemap até uma reescrita baseada em processos reais:

- `ia-para/barbearia.html`
- `ia-para/clinica.html`
- `ia-para/loja.html`
- `ia-para/oficina.html`
- `ia-para/restaurante.html`
- `ia-para/salao.html`

Cada reescrita deve explicar problemas do segmento, fluxo antes/depois, limites da automação, intervenção humana, ferramentas possíveis e exemplos úteis. Não remover `noindex` apenas por atingir uma contagem de palavras.

## Artigos existentes

Os artigos abaixo precisam de revisão e expansão editorial. As contagens anteriores aproximadas do corpo mostram a prioridade, não uma meta artificial:

- `automacoes-para-mei.html`: cerca de 142 palavras.
- `chatgpt-para-mei.html`: cerca de 124 palavras.
- `chatgpt-pequena-empresa.html`: cerca de 192 palavras.
- `melhores-ferramentas-ia-pequenas-empresas.html`: cerca de 124 palavras.
- `prompts-responder-clientes.html`: cerca de 280 palavras.
- `automatizar-atendimento-whatsapp-ia.html`: cerca de 590 palavras; é a base editorial mais completa da V1.

Faltam revisão autoral, referências quando necessárias, relacionados, navegação entre artigos e critérios consistentes para tempo de leitura.

## Datas dos artigos

Não há evidência confiável de que os seis artigos existentes já tenham sido publicados editorialmente. Por isso, `datePublished` e `dateModified` permanecem omitidos do schema e da interface até o primeiro deploy editorial oficial; datas de commits de código não devem ser usadas como substitutas.

No primeiro deploy editorial, registrar `datePublished` com base no evento real de publicação. Usar `dateModified` apenas após uma mudança editorial substancial, nunca por correções cosméticas, de marca ou de layout. Toda data presente nos dados estruturados também deve aparecer de forma coerente nos metadados visíveis do artigo.

## Imagens e compartilhamento

Ainda não existem capas editoriais adequadas. Twitter Card básico foi adicionado sem imagem. `og:image`, `twitter:image`, imagens de capa e a propriedade `image` do Article schema ficam pendentes para a etapa de design; não usar uma imagem genérica apenas para preencher metadados.

## Estrutura editorial futura

Continuam fora do escopo da fundação: redesign da home, busca, recentes, populares, categorias completas, autor individual, compartilhamento, newsletter e migração para templates ou gerador de site estático.
