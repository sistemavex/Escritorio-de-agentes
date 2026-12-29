#!/usr/bin/env node
/*
 * Servidor MCP do Sistema VEX para os agentes do Escritório — leitura, sem dependências.
 * Gravações: CRM (crm_gravar) e Expansão Comercial (expansao_gravar), só para a chave com a permissão (Lola);
 * AGROVEX (agro_gravar): lançamentos próprios da fazenda pedidos no grupo (Bento).
 * ALTERAÇÕES A PEDIDO DO DONO (Max, Benício, Luíza, Lúcia): procurar_registro e alterar_registro, só com VEX_PEDIDO_POR.
 * O Claude Code inicia este arquivo (stdio) quando o agente tem "Sistema VEX" conectado no agente.json.
 *
 * Variáveis (o escritório passa sozinho, vindas do arquivo de segredos):
 *   VEX_AGENTE_TOKEN  chave do agente (vexag_...), gerada no Sistema VEX (SQL X02)
 *   VEX_API_URL       endereço do sistema (padrão https://sistemavex.com.br)
 *
 * Teste rápido no terminal (sem Claude):  node servidor.js --teste
 */
'use strict';

const API = (process.env.VEX_API_URL || 'https://sistemavex.com.br').replace(/\/+$/, '');
const TOKEN = process.env.VEX_AGENTE_TOKEN || '';
// (28/12/2026) nome do dono quando foi ELE quem pediu (o escritório passa); sem isso, as ações alterar_* nem aparecem
const PEDIDO_POR = (process.env.VEX_PEDIDO_POR || '').trim();
const log = (...a) => process.stderr.write('[mcp-vex] ' + a.join(' ') + '\n'); // stdout é só do protocolo

const obra = { type: 'string', description: 'Id da obra ou parte do nome (ex.: "34.2", "Aruanã"). Vazio = todas as obras liberadas.' };
const data = (d) => ({ type: 'string', description: d + ' no formato AAAA-MM-DD', pattern: '^\\d{4}-\\d{2}-\\d{2}$' });

// recurso da API -> ferramenta
const FERRAMENTAS = [
  { name: 'quem_sou', recurso: 'eu', description: 'Mostra quem é este agente no Sistema VEX: recursos liberados e lista de obras que pode consultar. Use primeiro, se não souber os nomes das obras.', props: {} },
  { name: 'obras', recurso: 'obras', description: 'Obras liberadas com status, datas, avanço físico, previsão de prazo (sinal verde/amarelo/vermelho, término estimado), atividades atrasadas e abaixo do ritmo, avanço e situação POR ETAPA (Fundação, Estrutura…) e data do último RDO.', props: { obra } },
  { name: 'rdos', recurso: 'rdos', description: 'Diários de obra (RDO) de um período: atividades, ocorrências, não conformidades, clima, fotos, equipe, se está aprovado. Traz também, por obra, os dias úteis sem RDO (dias_sem_rdo = falta) e os dias sem atividade (dias_sem_atividade). Dia útil de obra = segunda a sexta, menos feriado nacional; sábado e domingo nunca são falta. Dia útil sem RDO mas com RDO depois = sem atividade (não é falta); falta é só dia útil sem RDO depois do último RDO da obra. O prazo do RDO é o dia seguinte, então hoje e ontem ainda não contam. Pedidos de sábado, domingo e feriado sem RDO aparecem no RDO seguinte. Padrão: últimos 7 dias.', props: { obra, desde: data('Início do período'), ate: data('Fim do período') } },
  { name: 'atividades', recurso: 'atividades', description: 'Atividades do cronograma das obras com etapa, situação (atrasada, em_andamento, nao_iniciada = já devia ter começado, futura, concluida), se está abaixo do ritmo (20 pontos ou mais atrás do que o tempo pede), datas, % de avanço, empreiteiro e o histórico: data do último avanço, dias sem avanço, se está parada e quantos RDOs dos últimos 14 dias citaram a atividade (no_rdo_mas_sem_avanco = aparece no RDO mas o % não sai do lugar).', props: { obra, situacao: { type: 'string', enum: ['abertas', 'atrasadas', 'paradas', 'todas'], description: 'abertas (padrão) = atrasadas, em andamento, não iniciadas e as que começam em 30 dias; paradas = abertas sem mudar o % há 14 dias ou mais' } } },
  { name: 'pendencias', recurso: 'pendencias', description: 'Pendências de projeto: descrição, disciplina, responsável, status e há quantos dias está aberta.', props: { obra, status: { type: 'string', enum: ['abertas', 'todas'], description: 'abertas (padrão) ou todas' } } },
  { name: 'suprimentos', recurso: 'suprimentos', description: 'Solicitações de material e ordens de compra dos últimos 60 dias, com status, fornecedor e valor.', props: { obra } },
  { name: 'custos', recurso: 'custos', description: 'Custo das obras: orçado, gasto, pago, compromissos, projeção final, desvio % e sinal, por categoria.', props: { obra } },
  { name: 'alertas', recurso: 'alertas', description: 'Alertas abertos das obras e previsão de prazo (obras caminhando para atraso, atividades que vão atrasar, atividades que não começaram).', props: { obra } },
  { name: 'financeiro', recurso: 'financeiro', description: 'Financeiro da empresa: contas a pagar por faixa (atrasadas, hoje, resto desta semana, próxima semana, depois) com as maiores de cada faixa, mão de obra estimada da semana por obra, fluxo de caixa das próximas 8 semanas e projeção ao término de cada obra. Agente restrito a algumas obras vê só as contas e o término delas, sem o fluxo da empresa.', props: { data: data('Data de referência; padrão: hoje') } },
  { name: 'decisoes', recurso: 'decisoes', description: 'Caixa de decisões do dia (a mesma mensagem das 7h no grupo VEX Pendências): o que depende da gestão — aprovar/decidir (OC/OS, cotação aprovada sem OC, solicitações, medições), pagamentos de hoje e atrasados, compras que podem parar a obra, notificações sem ciência do contratado, RDOs sem aprovação há mais de 3 dias, apontamentos de visita técnica em aberto, atividades atrasadas e alertas. Com semanal=1, inclui o resumo da semana (custo previsto, obras caminhando para atraso, contratos com 90% medido, recibos, dias sem diário). Só para agente com acesso a todas as obras.', props: { data: data('Dia de referência; padrão: hoje'), semanal: { type: 'string', enum: ['0', '1'], description: '1 = inclui o resumo da semana' } } },
  // (21/12/2026) AGROVEX — só para a chave da conta da fazenda (Bento). Tudo SEM valores em reais.
  { name: 'rebanho', recurso: 'rebanho', description: 'AGROVEX — rebanho e agenda da fazenda: o que fazer hoje ou na semana (pré-parto, secagem, vacinas da terça, BST, DG, desmama, alojamento) com brinco e motivo, atrasadas, alertas de hematócrito, DG pendente (lista do veterinário), partos previstos em 30 dias, animais por categoria, ALERTAS DO COLAR (bloco colar: cio com a janela de inseminação e alertas de saúde, cada um com o status — janela aberta/encerrada, em aberto/resolvido — e o horário da COLETA do SCR) e, com brinco=, a ficha do animal (situação, lactação, gestação, IA, colar, origem dos dados, alertas do colar, últimos eventos).', props: { periodo: { type: 'string', enum: ['hoje', 'semana'], description: 'hoje (padrão) ou semana (próximos 7 dias)' }, brinco: { type: 'string', description: 'Brinco de um animal para ver a ficha dele' } } },
  { name: 'leite', recurso: 'leite', description: 'AGROVEX — leite: litros por dia e por turno, descarte, no tanque, litros por vaca, coletas do laticínio, vacas em carência (leite não vai para o tanque) e a última análise de qualidade (gordura, proteína, CCS, CBT).', props: { dias: { type: 'string', description: 'Quantos dias para trás (1 a 10; padrão 7)' } } },
  { name: 'trato', recurso: 'trato', description: 'AGROVEX — trato do gado: lotes na ordem do trato, receita de cada lote (quantidade por animal), quem já foi tratado hoje e quem falta.', props: {} },
  { name: 'equipe', recurso: 'equipe', description: 'AGROVEX — folgas da escala PUBLICADA: quem está de folga hoje e nos próximos 14 dias. Sem salário, ponto ou hora extra.', props: {} },
  { name: 'tarefas', recurso: 'tarefas', description: 'AGROVEX — tarefas e rotinas do dia da fazenda, com local, responsável e situação (a fazer, em andamento, concluída, não feita).', props: {} },
  { name: 'estoque', recurso: 'estoque', description: 'AGROVEX — almoxarifado: saldo e mínimo de cada item, unidade e o que está abaixo do mínimo. Sem preço.', props: { busca: { type: 'string', description: 'Parte do nome do item (ex.: "milho", "sal")' } } },
  { name: 'lavoura', recurso: 'lavoura', description: 'AGROVEX — lavoura: talhões (área, cultura), safras ativas, operações dos últimos 30 dias (plantio, adubação, pulverização com carência, colheita) com produtos e quantidades, e horas das máquinas. Sem custo nem arrendamento.', props: {} },
  // (21/12/2026) gestão da fazenda, COM valores (chave com a permissão "valores"; o grupo da fazenda é só da gestão)
  { name: 'ponto', recurso: 'ponto', description: 'AGROVEX — ponto e folha: quem registrou ponto hoje e quem não registrou; por pessoa no mês: dias, horas, extras, noturno, faltas, dias sem lançamento, salário e valores estimados. Com nome=, o dia a dia da pessoa.', props: { mes: { type: 'string', description: 'Mês AAAA-MM (padrão: o atual)', pattern: '^\\d{4}-\\d{2}$' }, nome: { type: 'string', description: 'Parte do nome da pessoa' } } },
  { name: 'custos_fazenda', recurso: 'custos_fazenda', description: 'AGROVEX — custos da lavoura em reais, por safra e talhão: insumos, serviços, máquinas, arrendamento, custo por hectare e por unidade colhida, e o custo de cada operação.', props: { safra: { type: 'string', description: 'Parte do nome da safra (padrão: a ativa)' } } },
  { name: 'registros', recurso: 'registros', description: 'AGROVEX — QUALQUER outro cadastro ou lançamento da fazenda, com valores: pessoas, contratos, diárias, recibos, tarefas feitas e não feitas, animais e eventos, ordenhas antigas, tratos, talhões, preços de insumos, entradas e saídas do estoque, locais, ferramentas, equipamentos, checklists, EPIs, ocorrências, compras, cotações, notas fiscais, contas e contratos. Chame SEM tipo para ver a lista de tipos; depois com tipo=. Use antes de dizer que não vê uma informação.', props: { tipo: { type: 'string', description: 'Tipo de registro (a lista vem quando chama sem tipo)' }, desde: data('Início do período'), ate: data('Fim do período'), busca: { type: 'string', description: 'Texto para filtrar (nome, item, fornecedor…)' }, limite: { type: 'string', description: 'Quantos mostrar (padrão 60, máximo 200)' } } },
  { name: 'crm', recurso: 'crm', description: 'CRM comercial do Grupo VEX: funil por estágio (novo_lead, qualificacao, proposta_enviada, negociacao, ganho, perdido) com quantidade e valor, por empresa do grupo (Vexor, EAP, Sistema VEX, VEX View…), oportunidades ABERTAS com contato, proposta ligada, último registro, dias_sem_contato, parada (7+ dias sem registro) e próxima tarefa; tarefas vencidas, de hoje e dos próximos 7 dias; ganhas e perdidas dos últimos 90 dias; lista de contatos (para conferir repetido antes de cadastrar).', props: { estagio: { type: 'string', enum: ['novo_lead', 'qualificacao', 'proposta_enviada', 'negociacao'], description: 'Filtra as abertas por estágio' }, empresa: { type: 'string', description: 'Parte do nome da empresa do grupo (ex.: "vexor", "eap")' }, busca: { type: 'string', description: 'Parte do nome do contato, da empresa cliente, do CNPJ ou do título' } } },
  { name: 'crm_gravar', recurso: 'crm_gravar', metodo: 'POST', caminho: 'crm', escrita: true, description: 'GRAVA no CRM do Sistema VEX (uma ação por chamada). Ações: novo_contato {nome, empresa_cliente, documento (CNPJ/CPF), cargo, email, telefone, observacoes} — se já existir (CNPJ, e-mail, telefone ou nome+empresa) NÃO duplica e devolve o existente; completar_contato {contato_id, …} — só preenche campo vazio; nova_oportunidade {contato_id, titulo, empresa (do grupo: Vexor, EAP, Sistema VEX, VEX View), estagio novo_lead|qualificacao, valor_estimado?, origem?, data_prevista_fechamento?}; registrar_interacao {oportunidade_id, tipo ligacao|reuniao|whatsapp|email|visita|nota, descricao, data?}; nova_tarefa {oportunidade_id, titulo, data_vencimento}; concluir_tarefa {tarefa_id}; mudar_estagio {oportunidade_id, estagio novo_lead|qualificacao|proposta_enviada|negociacao, motivo}. Proibido: apagar, marcar ganho/perdido, reabrir, trocar dado já gravado. Ids vêm da ferramenta crm.', props: {
    acao: { type: 'string', enum: ['novo_contato', 'completar_contato', 'nova_oportunidade', 'registrar_interacao', 'nova_tarefa', 'concluir_tarefa', 'mudar_estagio'] },
    contato_id: { type: 'string' }, oportunidade_id: { type: 'string' }, tarefa_id: { type: 'string' },
    nome: { type: 'string' }, empresa_cliente: { type: 'string' }, documento: { type: 'string' }, cargo: { type: 'string' },
    email: { type: 'string' }, telefone: { type: 'string' }, observacoes: { type: 'string' },
    titulo: { type: 'string' }, empresa: { type: 'string', description: 'Empresa do GRUPO que vai atender' },
    estagio: { type: 'string', enum: ['novo_lead', 'qualificacao', 'proposta_enviada', 'negociacao'] },
    valor_estimado: { type: 'number' }, origem: { type: 'string' }, data_prevista_fechamento: data('Previsão de fechamento'),
    tipo: { type: 'string', enum: ['ligacao', 'reuniao', 'whatsapp', 'email', 'visita', 'nota'] }, descricao: { type: 'string' },
    data: data('Data do contato (padrão: agora)'), data_vencimento: data('Vencimento da tarefa'), motivo: { type: 'string' },
  } },
  // (23/12/2026) Expansão Comercial — prospecção NACIONAL de indústrias para a parceira PLLENA Obras Industriais (Lola)
  { name: 'expansao', recurso: 'expansao', description: 'Expansão Comercial (parceria com a PLLENA Obras Industriais, abrangência nacional): carteira de empresas-alvo (segmento, estados, score 0-10, potencial, projeto previsto, por que entra, melhor ponto de entrada, nº de contatos, oportunidade aberta e a lista "faltando" do que ainda não está preenchido: cnpj, site, contatos, fonte…), resumo da carteira, funil (prospeccao, contato_realizado, portfolio_enviado, reuniao_realizada, levantamento_demanda, proposta_enviada, negociacao, ganho, perdido, standby), oportunidades abertas com dias sem contato e próxima tarefa, tarefas vencidas/hoje/7 dias. Com empresa=<id ou nome>, a FICHA completa (todos os campos, contatos, oportunidades, registros e tarefas).', props: { busca: { type: 'string', description: 'Parte do nome, CNPJ, segmento ou cidade' }, segmento: { type: 'string' }, estado: { type: 'string', description: 'Sigla da UF (ex.: GO)' }, estagio: { type: 'string', description: 'Filtra as oportunidades abertas por estágio' }, faltando: { type: 'string', enum: ['cnpj', 'site', 'estado', 'segmento', 'score', 'por_que_entra', 'melhor_ponto_entrada', 'fonte_informacao', 'contatos'], description: 'Só empresas em que falta este campo' }, empresa: { type: 'string', description: 'Id ou parte do nome: devolve a ficha completa' } } },
  { name: 'expansao_gravar', recurso: 'expansao_gravar', metodo: 'POST', caminho: 'expansao', escrita: true, description: 'GRAVA na Expansão Comercial (PLLENA), uma ação por chamada. Ações: nova_empresa {nome, fonte_informacao (OBRIGATÓRIO: links), cnpj, segmento, porte, cidade, estado (UF), estados [UFs], cidades, regiao, site, potencial, score 0-10, projeto_previsto, projeto_previsto_data, projeto_previsto_obs, por_que_entra, melhor_ponto_entrada, contatos_publicos, responsaveis_identificados (só cargo/nome PÚBLICO), fonte_ri, fonte_fornecedores, observacoes} — empresa repetida (CNPJ ou nome) NÃO duplica e devolve a existente; completar_empresa {empresa_id, mesmos campos} — só preenche o que está VAZIO; novo_contato {empresa_id, nome (pode ser o setor), cargo, departamento, email, telefone, linkedin} — só canais CORPORATIVOS públicos; nova_oportunidade {empresa_id, titulo, contato_id?, estagio prospeccao|contato_realizado, potencial_estimado?, pontos_favoraveis, pontos_atencao, acoes_recomendadas, proxima_visita_prevista?}; registrar_interacao {oportunidade_id, tipo visita|ligacao|reuniao|email|whatsapp|evento|nota, descricao, data?}; nova_tarefa {oportunidade_id, titulo, data_vencimento}; concluir_tarefa {tarefa_id}; mudar_estagio {oportunidade_id, estagio prospeccao..negociacao, motivo}. Proibido: apagar, marcar ganho/perdido/standby, trocar dado gravado, mexer em contratos/comissões/despesas. Ids vêm da ferramenta expansao.', props: {
    acao: { type: 'string', enum: ['nova_empresa', 'completar_empresa', 'novo_contato', 'nova_oportunidade', 'registrar_interacao', 'nova_tarefa', 'concluir_tarefa', 'mudar_estagio'] },
    empresa_id: { type: 'string' }, contato_id: { type: 'string' }, oportunidade_id: { type: 'string' }, tarefa_id: { type: 'string' },
    nome: { type: 'string' }, cnpj: { type: 'string' }, segmento: { type: 'string' }, porte: { type: 'string' }, cidade: { type: 'string' },
    estado: { type: 'string' }, estados: { type: 'array', items: { type: 'string' } }, cidades: { type: 'array', items: { type: 'string' } },
    regiao: { type: 'string' }, site: { type: 'string' }, potencial: { type: 'string' }, score: { type: 'integer', minimum: 0, maximum: 10 },
    projeto_previsto: { type: 'boolean' }, projeto_previsto_data: data('Data prevista do projeto'), projeto_previsto_obs: { type: 'string' },
    por_que_entra: { type: 'string' }, melhor_ponto_entrada: { type: 'string' }, fonte_informacao: { type: 'string' }, contatos_publicos: { type: 'string' },
    responsaveis_identificados: { type: 'string' }, fonte_ri: { type: 'string' }, fonte_fornecedores: { type: 'string' }, observacoes: { type: 'string' },
    cargo: { type: 'string' }, departamento: { type: 'string' }, email: { type: 'string' }, telefone: { type: 'string' }, linkedin: { type: 'string' },
    titulo: { type: 'string' }, estagio: { type: 'string', enum: ['prospeccao', 'contato_realizado', 'portfolio_enviado', 'reuniao_realizada', 'levantamento_demanda', 'proposta_enviada', 'negociacao'] },
    potencial_estimado: { type: 'number' }, pontos_favoraveis: { type: 'string' }, pontos_atencao: { type: 'string' }, acoes_recomendadas: { type: 'string' },
    proxima_visita_prevista: data('Próxima visita prevista'),
    tipo: { type: 'string', enum: ['visita', 'ligacao', 'reuniao', 'email', 'whatsapp', 'evento', 'nota'] }, descricao: { type: 'string' },
    data: data('Data do contato (padrão: agora)'), data_vencimento: data('Vencimento da tarefa'), motivo: { type: 'string' },
  } },
  // (23/12/2026) Bento grava lançamentos PRÓPRIOS do AGROVEX a pedido de qualquer pessoa do grupo da fazenda
  { name: 'agro_gravar', recurso: 'agro_gravar', metodo: 'POST', caminho: 'agro', escrita: true, description: 'GRAVA no AGROVEX, uma ação por chamada, a pedido de alguém do grupo da fazenda (pedido_por = nome de quem pediu, OBRIGATÓRIO; data padrão = hoje; nunca no futuro). Ações: ordenha {turno manha|tarde|noite, data, litros, descarte_litros, vacas_ordenhadas, observacao} — se já existe ordenha nesse dia/turno, CORRIGE só os campos enviados (só as lançadas no AGROVEX); se não existe, lança (precisa de litros); evento_animal {tipo vacina|bst|hematocrito|temperatura|avaliacao|tratamento|ia|dg|parto|secagem|entrada_pre_parto|desmama|ccs|mudanca_local|observacao, brincos [..] (ou brinco), data, dados {produto, motivo, semen sexado|convencional, touro, resultado Prenhe|FOD|CLOD|Limpa|Retoque, cria, valor, nota}} — entra no histórico; campo do animal que veio do SCR/Ideagri NÃO muda (a resposta diz quais ficaram); saída de animal e alerta do colar NÃO; nova_tarefa {titulo, data_programada, responsavel_nome, urgente, observacoes}; concluir_tarefa {titulo (parte do nome) ou tarefa_id, data, observacao}; estoque {tipo entrada|saida, item (nome) ou insumo_id, quantidade, data, destino, retirado_por, observacao}. Nunca apaga nada. Se a resposta disser "mais de um parecido", pergunte qual.', props: {
    acao: { type: 'string', enum: ['ordenha', 'evento_animal', 'nova_tarefa', 'concluir_tarefa', 'estoque'] },
    pedido_por: { type: 'string', description: 'Nome de quem pediu no grupo' }, data: data('Data do lançamento (padrão: hoje)'),
    turno: { type: 'string', enum: ['manha', 'tarde', 'noite'] }, litros: { type: 'number' }, descarte_litros: { type: 'number' },
    vacas_ordenhadas: { type: 'integer' }, observacao: { type: 'string' },
    tipo: { type: 'string', description: 'evento_animal: tipo do evento; estoque: entrada ou saida' },
    brincos: { type: 'array', items: { type: 'string' } }, brinco: { type: 'string' }, dados: { type: 'object' },
    titulo: { type: 'string' }, data_programada: data('Data da tarefa'), responsavel_nome: { type: 'string' }, urgente: { type: 'boolean' },
    observacoes: { type: 'string' }, tarefa_id: { type: 'string' },
    item: { type: 'string' }, insumo_id: { type: 'string' }, quantidade: { type: 'number' }, destino: { type: 'string' }, retirado_por: { type: 'string' },
  } },
];

/* (28/12/2026) Max, Benício, Luíza e Lúcia: alteram registros da ÁREA deles, só quando o dono pediu esta conversa.
   Quem decide a área e os campos é o Sistema VEX, pela permissão da chave (lib/agentes-registros.ts). Nunca dado financeiro. */
const PERMISSOES_ALTERAR = ['gestao_gravar', 'campo_gravar', 'suprimentos_gravar', 'cadastros_gravar'];
if (PEDIDO_POR) FERRAMENTAS.push(
  { name: 'procurar_registro', recurso: PERMISSOES_ALTERAR, caminho: 'alteracoes', description: 'Procura os registros que você PODE alterar, com o id e os valores de hoje. Sem tipo: a lista dos seus tipos, os campos de cada um e se dá para criar. Com tipo: até 60 registros, filtrados por obra e busca. Use SEMPRE antes de alterar_registro, para pegar o id certo e ver o valor atual.', props: { tipo: { type: 'string', description: 'Tipo do registro (a lista vem quando chama sem tipo)' }, obra, busca: { type: 'string', description: 'Palavras que aparecem no registro (ex.: "reboco", "cimento", nome do fornecedor)' } } },
  { name: 'alterar_registro', recurso: PERMISSOES_ALTERAR, metodo: 'POST', caminho: 'alteracoes', escrita: true, description: 'O DONO PEDIU ESTA CONVERSA: altera ou cria UM registro da sua área por chamada. acao "alterar" {tipo, id, campos: {só os que mudam}}; acao "criar" {tipo, obra, campos}. Para criar: atividade precisa de descricao e data_inicio; pendencia, de descricao; tarefa, de titulo; solicitacao, de nome e itens [{nome, quantidade, unidade, data_necessidade?, urgencia?, local_aplicacao?, observacoes?}] (o número sai sozinho); item, de solicitacao_id, nome e quantidade; recebimento (material que chegou), de material_id (id do item), data e quantidade; fornecedor, de nome; prestador, de nome e documento. Datas em AAAA-MM-DD; sim/não em true/false; números sem unidade; null limpa o campo. A resposta traz o antes e o depois ("feito": true) e avisos que você deve repassar. Não apaga nada, não altera NENHUM dado financeiro (valor, custo, orçamento, pagamento, PIX, salário) e não aprova RDO, cotação, ordem de compra nem medição.', props: {
    acao: { type: 'string', enum: ['alterar', 'criar'] }, tipo: { type: 'string' }, id: { type: 'string', description: 'Id vindo de procurar_registro (só em alterar)' },
    obra: { type: 'string', description: 'Obra do registro novo (só em criar)' }, campos: { type: 'object', description: 'campo: valor novo' } } },
);

/* Alterações a pedido do dono (Lola): trocam dado já gravado e marcam qualquer estágio. O Sistema VEX guarda o antes e o depois. */
const TROCA = 'O DONO PEDIU ESTA CONVERSA: além das ações acima, você pode ALTERAR o que já está gravado (envie só os campos que mudam; o antes e o depois ficam no histórico). ';
const ALTERAR = {
  crm_gravar: {
    acoes: ['alterar_contato', 'alterar_oportunidade', 'alterar_tarefa', 'alterar_estagio'],
    estagios: ['ganho', 'perdido'],
    texto: TROCA + 'alterar_oportunidade {oportunidade_id, titulo?, valor_estimado?, data_prevista_fechamento?, origem?, empresa?}; alterar_contato {contato_id, nome?, empresa_cliente?, documento?, cargo?, email?, telefone?, observacoes?}; alterar_tarefa {tarefa_id, titulo?, data_vencimento?, concluida?}; alterar_estagio {oportunidade_id, estagio (qualquer um, até ganho, perdido e reabrir), motivo}. Ganho e perdido só quando ele disser isso claramente. Apagar continua proibido.',
    props: { concluida: { type: 'boolean' } },
  },
  expansao_gravar: {
    acoes: ['alterar_empresa', 'alterar_contato', 'alterar_oportunidade', 'alterar_tarefa', 'alterar_estagio'],
    estagios: ['ganho', 'perdido', 'standby'],
    texto: TROCA + 'alterar_empresa {empresa_id, qualquer campo da empresa}; alterar_contato {contato_id, nome?, cargo?, departamento?, email?, telefone?, linkedin?}; alterar_oportunidade {oportunidade_id, titulo?, potencial_estimado?, proxima_visita_prevista?, pontos_favoraveis?, pontos_atencao?, acoes_recomendadas?}; alterar_tarefa {tarefa_id, titulo?, data_vencimento?, concluida?}; alterar_estagio {oportunidade_id, estagio (qualquer um, até ganho, perdido e standby), motivo, data_reativar_standby?}. Ganho, perdido e standby só quando ele disser isso claramente. Apagar continua proibido.',
    props: { concluida: { type: 'boolean' }, data_reativar_standby: data('Quando retomar a oportunidade em standby') },
  },
};
if (PEDIDO_POR) for (const f of FERRAMENTAS) {
  const a = ALTERAR[f.name];
  if (!a) continue;
  f.description = f.description.replace(/Proibido: [^.]*\. /, '') + ' ' + a.texto;
  f.props = { ...f.props, ...a.props,
    acao: { ...f.props.acao, enum: [...f.props.acao.enum, ...a.acoes] },
    estagio: { ...f.props.estagio, enum: [...f.props.estagio.enum, ...a.estagios] } };
}
/** O nome de quem pediu vem do escritório, nunca do agente. */
function comPedido(f, args) {
  if (f.name === 'alterar_registro') return { ...args, pedido_por: PEDIDO_POR };
  if (!ALTERAR[f.name]) return args;
  if (String(args.acao || '').startsWith('alterar_') && !PEDIDO_POR) throw new Error('Trocar dado já gravado só quando o dono pede (grupo dos agentes ou modo Resolver). Diga a ele o que mudaria.');
  const { pedido_por, ...resto } = args;
  return PEDIDO_POR ? { ...resto, pedido_por: PEDIDO_POR } : resto;
}

async function chamarApi(recurso, args, metodo) {
  if (!TOKEN) throw new Error('Sem chave do Sistema VEX (VEX_AGENTE_TOKEN). Confira o arquivo de segredos do escritório.');
  const q = new URLSearchParams();
  const post = metodo === 'POST';
  if (!post) for (const [k, v] of Object.entries(args || {})) if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim());
  const url = `${API}/api/agentes/${recurso}${q.toString() ? '?' + q : ''}`;
  const ctrl = new AbortController();
  const corta = setTimeout(() => ctrl.abort(), 45000);
  try {
    const opcoes = { headers: { Authorization: 'Bearer ' + TOKEN }, signal: ctrl.signal };
    if (post) { opcoes.method = 'POST'; opcoes.headers['Content-Type'] = 'application/json'; opcoes.body = JSON.stringify(args || {}); }
    const r = await fetch(url, opcoes);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error(`Sistema VEX respondeu ${r.status}: ${j.erro || 'erro'}`);
    return j;
  } finally { clearTimeout(corta); }
}

let liberados = null; // recursos da chave (para listar só as ferramentas permitidas)
async function ferramentasPermitidas() {
  if (liberados === null) {
    try { liberados = (await chamarApi('eu', {})).dados.recursos || []; }
    catch (e) { log('não consegui ler os recursos da chave:', e.message); liberados = []; }
  }
  return FERRAMENTAS.filter(f => f.recurso === 'eu' || [].concat(f.recurso).some(r => liberados.includes(r)));
}

const esquema = (props) => ({ type: 'object', properties: props, additionalProperties: false });

async function tratar(msg) {
  const { id, method, params } = msg;
  const responde = (result) => id !== undefined && enviar({ jsonrpc: '2.0', id, result });
  const falha = (code, message) => id !== undefined && enviar({ jsonrpc: '2.0', id, error: { code, message } });

  switch (method) {
    case 'initialize':
      return responde({
        protocolVersion: (params && params.protocolVersion) || '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'vex', version: '1.0.0' },
        instructions: 'Ferramentas do Sistema VEX (obras, RDOs, cronograma, pendências, suprimentos, custos, alertas, CRM) e, para o agente do AGROVEX, as da fazenda (rebanho, leite, trato, equipe, tarefas, estoque, lavoura). Todas só leem, menos crm_gravar, expansao_gravar, agro_gravar e alterar_registro (só para quem tem a permissão; alterar_registro só quando o dono pede). Cite a data da consulta e não invente dados que não vieram daqui.',
      });
    case 'ping':
      return responde({});
    case 'tools/list': {
      const lista = await ferramentasPermitidas();
      return responde({ tools: lista.map(f => ({
        name: f.name, description: f.description, inputSchema: esquema(f.props),
        annotations: { title: f.name, readOnlyHint: !f.escrita, destructiveHint: false, idempotentHint: !f.escrita, openWorldHint: false },
      })) });
    }
    case 'tools/call': {
      const f = FERRAMENTAS.find(x => x.name === (params && params.name));
      if (!f) return falha(-32602, 'Ferramenta desconhecida: ' + (params && params.name));
      try {
        const j = await chamarApi(f.caminho || f.recurso, comPedido(f, (params && params.arguments) || {}), f.metodo);
        const texto = JSON.stringify({ consultado_em: j.consultado_em || j.gravado_em, dados: j.dados });
        return responde({ content: [{ type: 'text', text: texto.length > 90000 ? texto.slice(0, 90000) + ' …(cortado: filtre por obra ou período)' : texto }] });
      } catch (e) {
        return responde({ content: [{ type: 'text', text: 'Erro: ' + e.message }], isError: true });
      }
    }
    default:
      if (method && method.startsWith('notifications/')) return; // notificações não têm resposta
      return falha(-32601, 'Método não suportado: ' + method);
  }
}

function enviar(obj) { process.stdout.write(JSON.stringify(obj) + '\n'); }

// --- teste no terminal ---
if (process.argv.includes('--teste')) {
  (async () => {
    try {
      const eu = await chamarApi('eu', {});
      console.log('Conectado como', eu.dados.agente, '| recursos:', eu.dados.recursos.join(', '));
      console.log('Obras liberadas:', eu.dados.obras.map(o => o.nome).join(' | '));
    } catch (e) { console.error('Falhou:', e.message); process.exitCode = 1; }
  })();
} else {
  // --- protocolo MCP por stdio: uma mensagem JSON por linha ---
  let buffer = '', pendentes = 0, fim = false;
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (pedaco) => {
    buffer += pedaco;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const linha = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!linha) continue;
      let msg;
      try { msg = JSON.parse(linha); } catch (e) { log('linha inválida'); continue; }
      pendentes++;
      Promise.resolve(tratar(msg)).catch(e => log('erro:', e.message)).finally(() => { pendentes--; if (fim && !pendentes) process.exit(0); });
    }
  });
  // entrada fechou: espera as respostas que ainda estão a caminho
  process.stdin.on('end', () => { fim = true; if (!pendentes) process.exit(0); });
}
