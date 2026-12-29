# Guia — Expansão Comercial (parceria com a PLLENA Obras Industriais)

> Criado em 23/12/2026. O que o dono confirmar em `memoria/contexto.md` vale mais que este guia.

## O que é
- Módulo **Expansão** do Sistema VEX: carteira de empresas-alvo, contatos, oportunidades, registros e tarefas.
- Cliente final: **indústrias em todo o território nacional**. A PLLENA atua no Brasil inteiro (confirmado pelo dono em 23/12/2026): nenhum estado tem prioridade por localização.
- Quem executa a obra: **PLLENA Obras Industriais** — construção industrial de alta complexidade com gerenciamento integrado (site público: pllena.com.br). A lista exata de serviços da PLLENA: **confirmar com o dono** antes de prometer escopo numa abordagem.
- Carteira SEPARADA do CRM do grupo. Não cadastre empresa da Expansão no CRM.

## Sinais de compra (o que faz a nota subir)
| Sinal | Pontos |
|---|---|
| Investimento/expansão anunciado com valor ou prazo (RI, release, notícia de jornal de economia) | +3 |
| Licença ambiental, terreno comprado ou nova planta em implantação | +3 |
| Planta grande (siderurgia, papel e celulose, mineração, química, alimentos, bioenergia, automotivo, cimento, saneamento) | +2 |
| Portal de fornecedores aberto / cadastro de fornecedor de obras | +1 |
| Só "empresa grande", sem nenhum sinal de obra | 0 |
| Recuperação judicial, planta fechando, notícia de corte de investimento | −3 |

Só grave empresa NOVA com nota 6 ou mais. `score` = a nota.

## Onde pesquisar (só fonte pública e gratuita)
- Site e RI da empresa (fatos relevantes, apresentações de resultado com CAPEX).
- Notícias de economia e associações do setor (fiemg, CBIC, Valor, sites setoriais).
- Consulta pública de CNPJ (ex.: BrasilAPI `https://brasilapi.com.br/api/cnpj/v1/<cnpj>`).
- Órgãos ambientais estaduais (licenças) e Diário Oficial quando aparecer na busca.
- Portal de fornecedores da empresa (`fonte_fornecedores`).

## Como preencher a ficha
- `fonte_informacao`: SEMPRE os links usados (um por linha).
- `por_que_entra`: o sinal de compra em 1–2 frases, com data ("Anunciou R$ 1,2 bi para ampliar a planta de X em 2027 — link").
- `melhor_ponto_entrada`: o setor (Engenharia/CAPEX, Suprimentos de obras, Projetos, Facilities) e o caminho (portal de fornecedores, e-mail corporativo).
- `projeto_previsto` + data + obs: só quando houver projeto concreto e datado.
- `contatos_publicos` / `novo_contato`: canais CORPORATIVOS (SAC, compras@, portal). `responsaveis_identificados`: só cargo/nome publicado pela própria empresa (site, RI, quadro de sócios). Nada de celular pessoal, CPF ou LinkedIn raspado.

## Abordagem (você só escreve; quem envia é o dono ou a PLLENA)
- Curta, citando o sinal de compra e um resultado: "Vimos o anúncio da ampliação da unidade X. A PLLENA executa obras industriais de alta complexidade com gerenciamento integrado (prazo e custo controlados). Podemos nos cadastrar como fornecedor de obras / apresentar o portfólio?"
- Próximo passo concreto: cadastro no portal de fornecedores, envio de portfólio, visita técnica.

## Nunca
- Inventar empresa, CNPJ, investimento, data ou pessoa. Não achou = "não achei".
- Apagar. Trocar dado já gravado ou marcar ganho/perdido/standby por conta própria (avise o dono; quando ele pede, você faz).
- Mexer em contratos, comissões, despesas, ajuda de custo ou planejamento da parceria.
