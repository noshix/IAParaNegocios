# Imagens editoriais

## Sistema visual das capas

As capas devem parecer registros editoriais de trabalho real: luz natural, pequenos negócios brasileiros, objetos cotidianos e interfaces discretas. A paleta pode aproximar tinta, índigo e verde-petróleo do design system, sem filtros neon. Evite robôs, cérebros, circuitos, hologramas, mãos artificiais, excesso de telas flutuantes, logotipos de terceiros e texto incorporado à imagem.

Fontes editoriais ficam em `src/assets/images/articles/`. Produza cada capa em alta qualidade, preferencialmente com pelo menos `1800×1200` em proporção `3:2`, sem upscale. A versão social é um arquivo separado de `1200×630` em `src/assets/images/og/`; ela pode reutilizar a mesma cena quando o recorte continuar legível.

## Manifesto dos seis artigos

### `automatizar-atendimento-whatsapp-ia`

- **Conceito:** atendimento organizado sem apagar a presença humana.
- **Cena principal:** balcão de pequeno negócio com celular exibindo uma conversa genérica e uma pessoa atendente ao fundo.
- **Composição:** telefone em primeiro plano à direita; área respirável à esquerda; pequenos sinais gráficos de triagem e transferência humana.
- **Evitar:** logotipo oficial do WhatsApp, chatbot humanoide, enxurrada de notificações e estética de call center.
- **Proporção:** capa `3:2`; recorte de artigo `16:9` preservando telefone e atendente.
- **Alt proposto:** “Celular com conversa de atendimento ao lado do balcão de um pequeno negócio.”
- **OG:** abrir o enquadramento lateral para o corte `1200×630`, sem inserir título na imagem.

### `chatgpt-pequena-empresa`

- **Conceito:** IA como assistente prático para várias tarefas da rotina.
- **Cena principal:** proprietária de pequeno comércio entre notebook, bloco de pedidos e embalagens reais.
- **Composição:** visão diagonal da bancada; dez cartões ou notas discretas sugerem usos diferentes sem virar infográfico numerado.
- **Evitar:** tela com marca do ChatGPT, escritório corporativo genérico e pose publicitária olhando para a câmera.
- **Proporção:** capa `3:2`; manter pessoa e bancada no centro seguro.
- **Alt proposto:** “Dona de pequeno comércio organizando tarefas no notebook sobre o balcão.”
- **OG:** usar enquadramento mais horizontal, com a ação concentrada no terço central.

### `prompts-responder-clientes`

- **Conceito:** escrever respostas claras a partir de contexto e revisão.
- **Cena principal:** mãos revisando mensagens em um celular ao lado de um caderno com tópicos de atendimento.
- **Composição:** close editorial de cima; blocos de conversa legíveis como formas, sem texto real ou marcas.
- **Evitar:** balões lotados, frases geradas dentro da imagem, teclados futuristas e dedos deformados.
- **Proporção:** capa `3:2`; celular inteiro dentro da área segura.
- **Alt proposto:** “Pessoa revisando mensagens de clientes no celular ao lado de anotações.”
- **OG:** ampliar o fundo ao redor do celular para suportar `1200×630` sem cortar as mãos.

### `melhores-ferramentas-ia-pequenas-empresas`

- **Conceito:** escolher poucas ferramentas pelo problema resolvido.
- **Cena principal:** mesa de trabalho com notebook, celular, agenda e uma checklist curta de decisão.
- **Composição:** natureza-morta organizada em módulos; destaque para comparação e simplicidade, não para quantidade.
- **Evitar:** colagem de logotipos, catálogo de aplicativos, troféus, ranking visual e dispositivos excessivos.
- **Proporção:** capa `3:2`; objetos principais distribuídos em uma faixa horizontal.
- **Alt proposto:** “Notebook, celular e agenda organizados para comparar ferramentas de trabalho.”
- **OG:** manter os três objetos principais reconhecíveis no centro do recorte.

### `chatgpt-para-mei`

- **Conceito:** uma pessoa autônoma usando IA como apoio, com controle sobre a decisão final.
- **Cena principal:** profissional trabalhando sozinho em mesa compacta com celular, notebook e materiais do próprio serviço.
- **Composição:** plano médio íntimo, luz de janela e sinais de operação real; foco na pessoa, não na tecnologia.
- **Evitar:** solidão dramática, luxo corporativo, excesso de papéis fiscais e interface com marca comercial.
- **Proporção:** capa `3:2`; rosto, mãos e ferramenta de trabalho na área central.
- **Alt proposto:** “Profissional autônomo usando notebook e celular em uma mesa de trabalho compacta.”
- **OG:** preservar rosto e mãos no centro e retirar detalhes pequenos das bordas.

### `automacoes-para-mei`

- **Conceito:** pequenas conexões eliminando repetição sem criar um sistema gigante.
- **Cena principal:** vista superior de agenda, formulário, planilha e celular ligados por uma sequência visual simples.
- **Composição:** fluxo da esquerda para a direita com quatro etapas e objetos reais; grafismos editoriais mínimos podem indicar conexão.
- **Evitar:** diagrama técnico complexo, esteira industrial, engrenagens, circuitos e dezenas de setas.
- **Proporção:** capa `3:2`; fluxo completo dentro da área segura.
- **Alt proposto:** “Agenda, formulário, planilha e celular organizados como etapas de uma automação.”
- **OG:** condensar as quatro etapas no centro do quadro `1200×630`, mantendo leitura imediata.

## Checklist de produção

Antes de adicionar uma capa, confirme relação direta com o artigo, ausência de marcas não autorizadas, nitidez no menor card, área segura para os recortes, `imageAlt` específico e arquivo OG realmente preparado em `1200×630`. Nenhum nome de arquivo substitui o trabalho editorial de escrever o alt.
