#!/usr/bin/env node
/*
 * Servidor MCP do DEGRAU para o Vicente (agente 12). SÓ LEITURA (só faz GET), sem dependências.
 * Separado do Sistema VEX, do AGROVEX, da COMBINAÊ e do Aura OS: outra chave, outro endereço.
 *
 * Variáveis (o escritório passa sozinho, vindas do arquivo de segredos):
 *   DEGRAU_AGENTE_TOKEN  chave do Vicente (degrau_...), gerada no Degrau em Backup e senha › Vicente.
 *   DEGRAU_API_URL       endereço do Degrau (padrão https://degrau.net)
 *
 * Teste rápido no terminal (sem Claude):  node servidor.js --teste
 */
'use strict';

const API = (process.env.DEGRAU_API_URL || 'https://degrau.net').replace(/\/+$/, '');
const TOKEN = process.env.DEGRAU_AGENTE_TOKEN || '';
const log = (...a) => process.stderr.write('[mcp-degrau] ' + a.join(' ') + '\n'); // stdout é só do protocolo

const texto = (description) => ({ type: 'string', description });
const data = (d) => ({ type: 'string', description: d + ' no formato AAAA-MM-DD', pattern: '^\\d{4}-\\d{2}-\\d{2}$' });
const mes = (d) => ({ type: 'string', description: d + ' no formato AAAA-MM', pattern: '^\\d{4}-\\d{2}$' });
const lado = texto('De quem: juntos (padrão), pessoal, empresas ou parte do nome de uma empresa');

// o nome da ferramenta é o recurso da API do Degrau
const FERRAMENTAS = [
  { name: 'quem_sou', description: 'Confere a ligação com o Degrau, lista as empresas cadastradas e diz em que tela se lança cada coisa.', props: {} },
  { name: 'resumo', description: 'Visão geral de hoje: total a pagar e composição, vencido, a vencer em 7/15/30 dias, previsto para entrar, saldo das contas, mês atual e o que falta confirmar.', props: { lado } },
  { name: 'vencimentos', description: 'O que vence de hoje até N dias e o que já venceu (faturas, parcelas, despesas fixas, contas), com totais.', props: { lado, dias: { type: 'integer', minimum: 0, maximum: 30, description: 'Quantos dias à frente (padrão 7)' } } },
  { name: 'a_pagar', description: 'Tudo que falta pagar, da mais urgente para a menos urgente, com motivos, juros, parcela e vencimento.', props: { lado } },
  { name: 'faturas', description: 'Faturas de cartão. Padrão: só as que ainda têm valor a pagar. Devolve o id para ver os lançamentos.', props: { lado, cartao: texto('Parte do nome do cartão'), mes: mes('Mês em que a fatura vence'), todas: { type: 'boolean', description: 'true para incluir as pagas' } } },
  { name: 'fatura', description: 'Lançamentos de uma fatura e soma por categoria. O id vem de faturas.', props: { id: texto('id da fatura') }, obrig: ['id'] },
  { name: 'contas', description: 'Contas bancárias: saldo, limite, situação e de quem é.', props: { lado } },
  { name: 'empresas', description: 'Quadro de cada empresa: saldo, a pagar em 30 dias, quanto dá para retirar, medições e extratos em dia ou não.', props: {} },
  { name: 'recebimentos', description: 'O que está previsto para entrar, o que atrasou, o que foi avisado como pago mas o banco não confirmou, e o que foi recebido no período (padrão: este mês).', props: { lado, de: data('Início dos recebidos'), ate: data('Fim dos recebidos') } },
  { name: 'pagamentos', description: 'Pagamentos feitos no período (padrão: este mês; até 400 dias), com total e juros.', props: { lado, de: data('Início'), ate: data('Fim'), busca: texto('Parte do nome de quem recebeu ou da categoria') } },
  { name: 'despesas_fixas', description: 'Despesas fixas de um mês: previsto, pago, vencimento e situação.', props: { lado, mes: mes('Mês (padrão: atual)') } },
  { name: 'parcelamentos', description: 'Compras parceladas que ainda vão cair em faturas futuras (fora do total a pagar).', props: { lado } },
  { name: 'fluxo', description: 'Recebido x pago mês a mês.', props: { lado, meses: { type: 'integer', minimum: 1, maximum: 24, description: 'Quantos meses, contando o atual (padrão 6)' } } },
  { name: 'plano', description: 'Simula o plano de pagamento: quanto falta, quando termina, juros no caminho e a ordem. Sem lado, usa só o pessoal. É estimativa.', props: { lado, extra: texto('Quanto a mais por mês além das parcelas, ex.: 500,00'), estrategia: { type: 'string', enum: ['prioridade', 'juros', 'menor', 'vencidas'] }, taxa_padrao: texto('% ao mês para os itens sem taxa cadastrada (padrão 0)') } },
];

async function chamarApi(recurso, args) {
  if (!TOKEN) throw new Error('Sem chave do Vicente (DEGRAU_TOKEN). Confira o arquivo de segredos do escritório.');
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(args || {})) if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim());
  const ctrl = new AbortController();
  const corta = setTimeout(() => ctrl.abort(), 45000);
  try {
    // redirect: 'error' → a chave nunca acompanha um desvio para outro endereço
    const r = await fetch(`${API}/api/agente/${recurso}${q.toString() ? '?' + q : ''}`, { headers: { Authorization: 'Bearer ' + TOKEN }, redirect: 'error', signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`O Degrau respondeu ${r.status}: ${j.error || 'erro'}`);
    return j;
  } finally { clearTimeout(corta); }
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
        serverInfo: { name: 'degrau', version: '1.0.0' },
        instructions: 'Ferramentas do Degrau, só leitura: finanças pessoais e das empresas do dono. Não invente valores que não vieram daqui; diga quando o valor é estimado ou a confirmar.',
      });
    case 'ping':
      return responde({});
    case 'tools/list':
      return responde({ tools: FERRAMENTAS.map(f => ({
        name: f.name, description: f.description, inputSchema: esquema(f.props, f.obrig),
        annotations: { title: f.name, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      })) });
    case 'tools/call': {
      const f = FERRAMENTAS.find(x => x.name === (params && params.name));
      if (!f) return falha(-32602, 'Ferramenta desconhecida: ' + (params && params.name));
      try {
        const j = await chamarApi(f.name, (params && params.arguments) || {});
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
    try { const eu = await chamarApi('quem_sou', {}); console.log('Conectado ao Degrau:', eu.acesso, '| empresas:', eu.empresas.length); }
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
