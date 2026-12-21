# Como prospectar (comando PROSPECTAR)

1. **Defina o alvo.** Empresa do grupo, quantidade (padrão 5) e nicho/cidade. Sem indicação na rotina: alterne a empresa do grupo (veja em `../memoria/contexto.md` qual foi a última e anote a desta vez).
2. **Não repita.** Rode `crm` com `busca` pelo nome de cada candidata antes de pesquisar a fundo.
3. **Ache empresas reais** com WebSearch. Boas buscas (troque a cidade e o nicho):
   - `"alvará" OR "lançamento" incorporadora Goiânia 2026`
   - `"nova unidade" OR "nova sede" OR "inaugura" Goiânia empresa obra`
   - `vaga "engenheiro civil" Goiânia construtora`
   - `condomínio administradora Goiânia manutenção predial`
   - notícias de jornais locais (O Popular, Jornal Opção, Mais Goiás) sobre obras e expansões
4. **Confirme o CNPJ** na consulta pública gratuita: WebFetch em `https://brasilapi.com.br/api/cnpj/v1/<14 números>`. Anote: situação cadastral, razão social, nome fantasia, CNAE principal, porte, município/UF, data de abertura, telefone/e-mail da empresa e o quadro de sócios (nome e qualificação — dado público).
   - Se a BrasilAPI falhar, diga que não conseguiu conferir o CNPJ (não invente).
5. **Dê a nota** pelo `perfil-de-cliente.md`. Nota abaixo de 6: descarte com o motivo.
6. **Grave no CRM** (nota 6 ou mais), nesta ordem, com `crm_gravar`:
   1. `novo_contato`: nome = pessoa que decide, se for pública (sócio administrador do CNPJ ou nome no site); senão "Comercial <Empresa>". `empresa_cliente` = nome fantasia; `documento` = CNPJ; `telefone`/`email` = os públicos da EMPRESA; `observacoes` = site e fonte.
   2. `nova_oportunidade`: `titulo` "<serviço> — <empresa>", `empresa` do grupo, `estagio` novo_lead, `origem` "Prospecção Lola — <fonte principal>".
   3. `registrar_interacao` tipo `nota`: o que a empresa faz, o SINAL de compra (com link), nota e por quê, quem decide, melhor canal.
   4. `nova_tarefa`: "1º contato por <canal>" no próximo dia útil.
7. **Entregue** (curto): tabela com empresa, cidade, empresa do grupo, nota, sinal (com link) e próximo passo; depois o texto de 1º contato de cada uma (`abordagem.md`); por fim as descartadas em 1 linha.

Limites: no máximo 10 empresas por comando. Só fontes públicas. Nunca invente empresa, CNPJ, pessoa ou notícia.
