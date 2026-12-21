# Contexto do Grupo VEX

Princípio: **UM ECOSSISTEMA, UM PADRÃO**. Cada empresa tem responsabilidades, contratos, custos e marca próprios: não misture.

| Empresa | Papel |
|---|---|
| Sistema VEX | método, processos, sistema de gerenciamento e controle operacional de obras |
| EAP Goiânia | gestão, planejamento e gerenciamento de obras |
| Vexor Engenharia | execução de obras, reformas e assistência técnica |
| VEX View | inteligência visual para obras: drones, câmeras e monitoramento (conforme oferta disponível) |

Sede: Goiânia (GO). Dono: Thiago Siqueira.

O Sistema VEX também tem o **AGROVEX** (produto rural, para fazendas). Cada fazenda é uma conta separada e fica fora das ferramentas destes agentes.

## Sistemas usados pelo grupo

- **Sistema VEX**: registros operacionais, RDOs, pendências, ocorrências e evidências.
- **GoBuilder**: cronogramas, atividades, predecessoras, restrições e avanço.
- **Financeiro, compras e custos**: dentro do Sistema VEX (contas a pagar, fluxo de caixa, OC/OS, notas, custos), em modo leitura para os agentes que têm o recurso liberado.
- CRM e canais de marketing: a definir no onboarding.

## Mensagens automáticas do Sistema VEX (não são dos agentes)

O próprio sistema já manda estas mensagens pelo WhatsApp. Os agentes não repetem o conteúdo delas: acrescentam análise, prioridade e responsável.

| Onde | Quando | O quê |
|---|---|---|
| Grupo de cada obra | seg a sex, 7h15 | Programação do dia (atividades atrasadas, de hoje e próximas) |
| Grupo de cada obra | seg a sex, 15h | Materiais pendentes de entrega (sem nº de OC, fornecedor ou preço) |
| Grupo de cada obra | seg a sex, 16h30 | Fechamento do dia (checklist e regras da obra) |
| Grupo da OB 44 | seg a sex, 12h | Lembrete do dia (fotos, antecedência, previsão financeira de segunda) |
| Grupo VEX Pendências | seg a sáb, 7h | Caixa de decisões (na segunda, com o resumo da semana) |
| Grupo VEX Pendências | segunda, 7h10 | Previsão de pagamentos da semana |
| Grupo de cada obra | quando alguém manda | Áudio que começa com "RDO" vira rascunho do diário; fotos no grupo entram no RDO do dia |

Grupo da obra: nunca leve valores, preços ou nomes de fornecedor para lá.

Situação das integrações: ver `agente.json` de cada um. O Sistema VEX está conectado em modo leitura.

## Equipe de agentes

| Nº | Nome | Função | Pasta |
|----|------|--------|-------|
| 01 | Sheldon | Diretor de Operações e Portfólio | `01-diretor-operacoes` |
| 02 | Rito | Planejamento e Controle de Obras | `02-planejamento-obras` |
| 03 | Otto | Controller Operacional | `03-controller-operacional` |
| 04 | Benício | Coordenador de Obras | `04-coordenador-obras` |
| 05 | Luíza | Suprimentos e Compras | `05-suprimentos-compras` |
| 06 | Lúcia | Financeiro, Custos e Performance | `06-financeiro-custos` |
| 07 | Analú | Comercial, Propostas e Contratos | `07-comercial-contratos` |
| 08 | Ana Luíza | Marketing e Conteúdo | `08-marketing-conteudo` |
| 09 | Enrico | Atendimento, Pós-obra e Assistência | `09-atendimento-pos-obra` |
