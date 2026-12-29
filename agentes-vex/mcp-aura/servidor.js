#!/usr/bin/env node
/*
 * Servidor MCP do AURA OS para a Serena (agente 11) — lê tudo e grava agendar/confirmar/pagamento, sem dependências.
 * Completamente separado do Sistema VEX, do AGROVEX e da COMBINAÊ: outra chave, outro endereço.
 *
 * Variáveis (o escritório passa sozinho, vindas do arquivo de segredos):
 *   AURA_AGENTE_TOKEN  chave da Serena: serena_adm_... (tudo) ou serena_equipe_... (só agenda, sem valores).
 *                      Gerada no Aura OS em Configurações › Grupos do WhatsApp › Serena.
 *   AURA_API_URL       endereço do Aura OS (padrão https://aurabeaute.com.br)
 *
 * Quem decide o que cada chave enxerga é o próprio Aura OS; aqui só listamos as ferramentas da chave.
 * Teste rápido no terminal (sem Claude):  node servidor.js --teste
 */
'use strict';

const API = (process.env.AURA_API_URL || 'https://aurabeaute.com.br').replace(/\/+$/, '');
const TOKEN = process.env.AURA_AGENTE_TOKEN || '';
const log = (...a) => process.stderr.write('[mcp-aura] ' + a.join(' ') + '\n'); // stdout é só do protocolo

const data = (d) => ({ type: 'string', description: d + ' no formato AAAA-MM-DD', pattern: '^\\d{4}-\\d{2}-\\d{2}$' });
const profissional = { type: 'string', description: 'Parte do nome da profissional (vazio = todas)' };

// ferramenta -> recurso da API do Aura OS. adm: true = só a chave do grupo ADM.
const FERRAMENTAS = [
  { name: 'quem_sou', recurso: 'quem_sou', description: 'Diz em qual grupo a Serena está respondendo (ADM ou Equipe) e o que pode responder lá. Use primeiro se não souber.', props: {} },
  { name: 'agenda', recurso: 'agenda', description: 'Agenda do studio num período (até 31 dias; padrão: hoje): data, dia da semana, hora de início e fim, profissional, serviço, cliente, situação (agendado, confirmado, chegou, concluído, faltou, cancelado) e os bloqueios/folgas do período. Na chave do ADM vêm também telefone, valores, forma de pagamento e observações; na da Equipe, cliente só pelo primeiro nome e nenhum valor.', props: { de: data('Primeiro dia'), ate: data('Último dia (padrão: o mesmo do início)'), profissional, status: { type: 'string', description: 'Filtra a situação: agendado, confirmado, concluído, cancelado, faltou…' } } },
  { name: 'horarios_livres', recurso: 'horarios_livres', description: 'Horários livres de um serviço num dia, por profissional (mesma regra do portal, sem a antecedência mínima). Se o nome do serviço servir para mais de um, devolve a lista para escolher.', props: { servico: { type: 'string', description: 'Parte do nome do serviço (ex.: "gel", "design")' }, data: data('Dia (padrão: hoje)'), profissional } },
  { name: 'equipe', recurso: 'equipe', description: 'Equipe do studio: quem atende, horários de trabalho por dia da semana, serviços que cada uma faz e folgas/bloqueios dos próximos 14 dias.', props: {} },
  { name: 'servicos', recurso: 'servicos', description: 'Serviços ativos: nome, categoria, duração, dias de manutenção, se aparece no agendamento online. Na chave do ADM, também o preço.', props: {} },
  { name: 'espera', recurso: 'espera', description: 'Lista de espera: quem está esperando vaga, serviço, profissional, período e datas.', props: {} },
  { name: 'clientes', recurso: 'clientes', adm: true, description: 'SÓ ADM. Procura clientes por nome ou telefone: visitas, última visita, próximo horário, gasto total, aniversário. Devolve o id para a ficha.', props: { busca: { type: 'string', description: 'Parte do nome ou do telefone (mín. 2 letras)' } } },
  { name: 'cliente', recurso: 'cliente', adm: true, description: 'SÓ ADM. Ficha da cliente pelo id (vem de clientes): dados, preferências, observações, últimos 15 atendimentos com valor e os planos (clube/pacote). Ficha de saúde nunca vem.', props: { id: { type: 'string' } } },
  { name: 'financeiro', recurso: 'financeiro', adm: true, description: 'SÓ ADM. Resultado do período (mesma conta da tela Financeiro › Visão geral): entradas por forma e categoria, saídas (equipe, aluguel, lançadas, por categoria), resultado, margem, custo e faturamento por profissional, resultado do laser (centros) e pendências. Padrão: hoje; até 400 dias.', props: { de: data('Primeiro dia'), ate: data('Último dia') } },
  { name: 'registros', recurso: 'registros', adm: true, description: 'SÓ ADM. Outros registros do Aura OS: lançamentos do financeiro, contas recorrentes, fechamentos e contratos das parceiras, recibos, comprovantes, formas de pagamento, planos das clientes, pedidos do clube, vales-presente, indicações, avaliações, metas, contatos de recaptação, conciliação bancária, turnos do laser. Chame SEM tipo para ver a lista; depois com tipo=. Use antes de dizer que não vê uma informação.', props: { tipo: { type: 'string' }, de: data('Início'), ate: data('Fim'), busca: { type: 'string', description: 'Texto para filtrar' }, limite: { type: 'string', description: 'Quantos mostrar (padrão 50, máximo 200)' } } },
  { name: 'agendar', recurso: 'agendar', grava: true, description: 'GRAVA. Marca um horário no Aura OS (mesmas regras do painel: conflito, jornada; a cliente recebe a confirmação no WhatsApp). Cliente existente: nome (ou telefone). Cliente nova: nome completo E telefone (sem isso não cadastra). Serviço e profissional pelo nome. Se o nome servir para mais de uma, o Aura OS devolve a lista: pergunte qual.', props: { cliente: { type: 'string', description: 'Nome da cliente (existente)' }, nome: { type: 'string', description: 'Nome completo (só cliente nova)' }, telefone: { type: 'string', description: 'Telefone da cliente (obrigatório para cliente nova)' }, servico: { type: 'string' }, profissional: { type: 'string' }, data: data('Dia'), hora: { type: 'string', description: 'HH:MM' }, confirmado: { type: 'boolean', description: 'true se já está confirmado' }, encaixe: { type: 'boolean', description: 'true só se pediram encaixe fora do horário de trabalho' }, observacao: { type: 'string' }, pedido_por: { type: 'string', description: 'Nome de quem pediu no grupo' } }, obrig: ['servico', 'profissional', 'data', 'hora', 'pedido_por'] },
  { name: 'confirmar', recurso: 'confirmar', grava: true, description: 'GRAVA. Confirma o atendimento da cliente no dia (situação agendado → confirmado). Se houver mais de um no dia, informe a hora.', props: { cliente: { type: 'string' }, data: data('Dia do atendimento'), hora: { type: 'string', description: 'HH:MM (se houver mais de um)' }, profissional, pedido_por: { type: 'string', description: 'Nome de quem pediu no grupo' } }, obrig: ['cliente', 'data', 'pedido_por'] },
  { name: 'lancar_pagamento', recurso: 'pagamento', adm: true, grava: true, description: 'SÓ ADM. GRAVA. Dá baixa no pagamento do atendimento: conclui (se já começou) e grava valor cobrado e forma. Valor e forma TÊM de vir de quem pediu; nunca use o preço cadastrado nem invente. Formas: pix, crédito, débito, dinheiro, transferência, pacote, cortesia.', props: { cliente: { type: 'string' }, data: data('Dia do atendimento'), hora: { type: 'string', description: 'HH:MM (se houver mais de um)' }, profissional, valor: { type: 'string', description: 'Valor pago, como escrito (ex.: 150,00)' }, forma: { type: 'string' }, pedido_por: { type: 'string', description: 'Nome de quem pediu no grupo' } }, obrig: ['cliente', 'data', 'valor', 'forma', 'pedido_por'] },
  { name: 'lancar_custo', recurso: 'lancamento', adm: true, grava: true, description: 'SÓ ADM. GRAVA. Lança no Financeiro do Aura OS um custo/despesa (tipo "saida", padrão) ou uma entrada avulsa (tipo "entrada") que NÃO é pagamento de atendimento. Valor e descrição TÊM de vir de quem pediu. Sem data = hoje; sem "a_pagar" = já pago. Forma e categoria só se disseram (categoria pelo nome; se não achar, o Aura OS devolve a lista).', props: { tipo: { type: 'string', enum: ['saida', 'entrada'] }, valor: { type: 'string', description: 'Valor, como escrito (ex.: 300 ou 1.250,00)' }, descricao: { type: 'string' }, data: data('Dia do lançamento (padrão: hoje)'), a_pagar: { type: 'boolean', description: 'true se ainda vai pagar (conta a pagar)' }, forma: { type: 'string' }, categoria: { type: 'string' }, pago_por: { type: 'string', description: 'Só se a despesa foi paga do próprio bolso de alguém (ex.: Thiago, Ana Luiza). A Aura fica devendo o valor para essa pessoa. Vazio = conta da Aura.' }, pedido_por: { type: 'string', description: 'Nome de quem pediu no grupo' } }, obrig: ['valor', 'descricao', 'pedido_por'] },
];

async function chamarApi(recurso, args, grava) {
  if (!TOKEN) throw new Error('Sem chave da Serena (AURA_AGENTE_TOKEN). Confira o arquivo de segredos do escritório.');
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(args || {})) if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim());
  const url = `${API}/api/agente/${recurso}${q.toString() ? '?' + q : ''}`;
  const ctrl = new AbortController();
  const corta = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = grava
      ? await fetch(`${API}/api/agente/${recurso}`, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}), signal: ctrl.signal })
      : await fetch(url, { headers: { Authorization: 'Bearer ' + TOKEN }, signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Aura OS respondeu ${r.status}: ${j.error || 'erro'}`);
    return j;
  } finally { clearTimeout(corta); }
}

let escopo = null; // 'adm' | 'equipe'
async function ferramentasPermitidas() {
  if (escopo === null) {
    try { escopo = (await chamarApi('quem_sou', {})).escopo || 'equipe'; }
    catch (e) { log('não consegui ler a chave:', e.message); escopo = 'equipe'; }
  }
  return FERRAMENTAS.filter(f => !f.adm || escopo === 'adm');
}

const esquema = (props, obrig) => ({ type: 'object', properties: props, ...(obrig ? { required: obrig } : {}), additionalProperties: false });

async function tratar(msg) {
  const { id, method, params } = msg;
  const responde = (result) => id !== undefined && enviar({ jsonrpc: '2.0', id, result });
  const falha = (code, message) => id !== undefined && enviar({ jsonrpc: '2.0', id, error: { code, message } });
  switch (method) {
    case 'initialize':
      return responde({
        protocolVersion: (params && params.protocolVersion) || '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'aura', version: '1.0.0' },
        instructions: 'Ferramentas do Aura OS (studio Aura Beauté): agenda, horários livres, equipe, serviços, lista de espera e, só no grupo ADM, clientes, financeiro e registros. Gravam: agendar, confirmar e (só ADM) lancar_pagamento e lancar_custo. Não invente dados que não vieram daqui nem valores que ninguém disse.',
      });
    case 'ping':
      return responde({});
    case 'tools/list': {
      const lista = await ferramentasPermitidas();
      return responde({ tools: lista.map(f => ({
        name: f.name, description: f.description, inputSchema: esquema(f.props, f.obrig),
        annotations: { title: f.name, readOnlyHint: !f.grava, destructiveHint: false, idempotentHint: !f.grava, openWorldHint: false },
      })) });
    }
    case 'tools/call': {
      const lista = await ferramentasPermitidas();
      const f = lista.find(x => x.name === (params && params.name));
      if (!f) return falha(-32602, 'Ferramenta desconhecida ou não liberada nesta chave: ' + (params && params.name));
      try {
        const j = await chamarApi(f.recurso, (params && params.arguments) || {}, !!f.grava);
        const texto = JSON.stringify({ consultado_em: new Date().toISOString(), dados: j });
        return responde({ content: [{ type: 'text', text: texto.length > 90000 ? texto.slice(0, 90000) + ' …(cortado: peça um período menor)' : texto }] });
      } catch (e) {
        return responde({ content: [{ type: 'text', text: 'Erro: ' + e.message }], isError: true });
      }
    }
    default:
      if (method && method.startsWith('notifications/')) return;
      return falha(-32601, 'Método não suportado: ' + method);
  }
}

function enviar(obj) { process.stdout.write(JSON.stringify(obj) + '\n'); }

if (process.argv.includes('--teste')) {
  (async () => {
    try { const eu = await chamarApi('quem_sou', {}); console.log('Conectada ao Aura OS:', eu.grupo, '| escopo:', eu.escopo, '|', eu.pode); }
    catch (e) { console.error('Falhou:', e.message); process.exitCode = 1; }
  })();
} else {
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
  process.stdin.on('end', () => { fim = true; if (!pendentes) process.exit(0); });
}

module.exports = { FERRAMENTAS };
