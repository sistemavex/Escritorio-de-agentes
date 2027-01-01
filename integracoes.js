/*
 * Integrações dos agentes VEX com sistemas externos (Sistema VEX: leitura; CRM com gravação só para a Lola).
 * agente.json também aceita: "ferramentas_extras": ["WebSearch","WebFetch"] e "grava_no_sistema": true.
 *
 * Como liga um agente:
 *   1. agentes-vex/<pasta>/agente.json → integracoes: { "nome": "Sistema VEX", "conectado": true, "acesso": "leitura" }
 *   2. arquivo de segredos (FORA do repositório) com a chave do agente:  VEX_TOKEN_03=vexag_...
 *      padrão: %USERPROFILE%\.vex-agentes\segredos.env   (ou o caminho em VEX_SEGREDOS)
 * Com as duas coisas, a conversa e a reunião passam ao Claude Code o servidor MCP "vex"
 * (agentes-vex/mcp-vex/servidor.js) e liberam só as ferramentas dele (mcp__vex).
 * A chave nunca vai para a linha de comando: o Claude Code lê ${VEX_TOKEN_NN} do ambiente.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const ARQ_SEGREDOS = process.env.VEX_SEGREDOS || path.join(os.homedir(), '.vex-agentes', 'segredos.env');
const SERVIDOR_VEX = path.join(__dirname, 'agentes-vex', 'mcp-vex', 'servidor.js');
// (27/12/2026) Serena (agente 11): ferramentas do AURA OS, com chave própria (nada do Sistema VEX)
const SERVIDOR_AURA = path.join(__dirname, 'agentes-vex', 'mcp-aura', 'servidor.js');
// (01/01/2027) Vicente (agente 12): Degrau, só leitura, com chave própria
const SERVIDOR_DEGRAU = path.join(__dirname, 'agentes-vex', 'mcp-degrau', 'servidor.js');

/** Lê o arquivo de segredos (CHAVE=valor por linha; # é comentário). Relê a cada chamada: dá para trocar sem reiniciar. */
function segredos() {
  const out = {};
  let texto = '';
  try { texto = fs.readFileSync(ARQ_SEGREDOS, 'utf8'); } catch (e) { return out; }
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !linha.trim().startsWith('#')) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

/**
 * Ambiente para o processo do Claude Code: o do escritório + os segredos.
 * O Degrau é privado: a chave dele só vai para o Vicente (passe a pasta do agente), e o Vicente não recebe a de mais ninguém.
 */
const doDegrau = (chave) => chave.startsWith('DEGRAU_');
function ambiente(pasta) {
  const ag = pasta ? lerAgente(pasta) : null, privado = !!(ag && ag.exclusivo === 'degrau');
  const dele = Object.fromEntries(Object.entries(segredos()).filter(([k]) => doDegrau(k) === privado));
  return Object.assign({}, process.env, dele);
}

function lerAgente(pasta) {
  try { return JSON.parse(fs.readFileSync(path.join(pasta, 'agente.json'), 'utf8')); } catch (e) { return null; }
}

/**
 * Argumentos extras do Claude Code para este agente.
 * Devolve { args: [...], aviso: string|null }. Sem integração ligada, args vem vazio.
 * pedidoPor = nome do dono, quando foi ELE quem pediu (grupo dos agentes ou modo Resolver): libera as ações
 * "alterar_*" (trocar dado já gravado, ganho/perdido). Rotina e reunião não passam isso e continuam sem trocar nada.
 */
function argsDoAgente(pasta, { pedidoPor = null } = {}) {
  const ag = lerAgente(pasta);
  if (!ag) return { args: [], aviso: null, modoRotina: null };
  // ferramentas do próprio Claude liberadas para o agente (ex.: Lola: WebSearch e WebFetch para pesquisar empresas)
  const PERMITIDAS = ['WebSearch', 'WebFetch'];
  const extras = (Array.isArray(ag.ferramentas_extras) ? ag.ferramentas_extras : []).filter(f => PERMITIDAS.includes(f));
  // agente que grava no sistema (hoje só o CRM da Lola): a rotina roda fora do modo "plan",
  // mas só com as ferramentas liberadas abaixo (sem terminal e sem editar arquivos)
  // "altera_a_pedido" (Max, Benício, Luíza, Lúcia): só sai do modo leitura quando foi o DONO quem pediu; as rotinas seguem em 'plan'
  const modoRotina = ag.grava_no_sistema === true || (ag.altera_a_pedido === true && pedidoPor) ? 'default' : null;
  // Serena: integração "Aura OS" (conversa com o dono no escritório usa a chave do grupo ADM)
  const aura = (ag.integracoes || []).find(i => /aura os/i.test(i.nome || '') && i.conectado === true);
  if (aura) return argsDaSerena('adm', extras);
  if (ag.exclusivo === 'degrau') return argsDoVicente(pasta);
  const vex = (ag.integracoes || []).find(i => /sistema vex/i.test(i.nome || '') && i.conectado === true);
  if (!vex) return { args: extras.length ? ['--allowedTools', extras.join(',')] : [], aviso: null, modoRotina: null };

  const variavel = 'VEX_TOKEN_' + String(ag.n || '').padStart(2, '0');
  const env = ambiente();
  if (!env[variavel]) {
    return { args: extras.length ? ['--allowedTools', extras.join(',')] : [], modoRotina: null,
             aviso: `Sistema VEX marcado como conectado, mas falta ${variavel} em ${ARQ_SEGREDOS}. O agente vai trabalhar sem acesso.` };
  }
  const config = {
    mcpServers: {
      vex: {
        command: process.execPath,                // o mesmo node que roda o escritório
        args: [SERVIDOR_VEX],
        env: {
          VEX_AGENTE_TOKEN: '${' + variavel + '}', // o Claude Code expande a partir do ambiente
          VEX_API_URL: env.VEX_API_URL || 'https://sistemavex.com.br',
          ...(pedidoPor && modoRotina ? { VEX_PEDIDO_POR: String(pedidoPor).replace(/[^\p{L}\p{N} .-]/gu, '').slice(0, 80) || 'dono' } : {}),
        },
      },
    },
  };
  return {
    args: ['--mcp-config', JSON.stringify(config), '--strict-mcp-config', '--allowedTools', ['mcp__vex', ...extras].join(',')],
    aviso: null,
    modoRotina,
  };
}

/**
 * Serena: ferramentas do Aura OS com a chave do GRUPO em que a pergunta chegou.
 * ADM = AURA_TOKEN_ADM (tudo); Equipe = AURA_TOKEN_EQUIPE (só agenda, sem valores: quem trava é o Aura OS).
 */
function argsDaSerena(escopo, extras = []) {
  const variavel = escopo === 'adm' ? 'AURA_TOKEN_ADM' : 'AURA_TOKEN_EQUIPE';
  const env = ambiente();
  if (!env[variavel]) return { args: [], modoRotina: null, aviso: `Falta ${variavel} em ${ARQ_SEGREDOS} (chave gerada no Aura OS › Configurações › Grupos do WhatsApp › Serena).` };
  const config = {
    mcpServers: {
      aura: {
        command: process.execPath,
        args: [SERVIDOR_AURA],
        env: { AURA_AGENTE_TOKEN: '${' + variavel + '}', AURA_API_URL: env.AURA_API_URL || 'https://aurabeaute.com.br' },
      },
    },
  };
  return { args: ['--mcp-config', JSON.stringify(config), '--strict-mcp-config', '--allowedTools', ['mcp__aura', ...extras].join(',')], aviso: null, modoRotina: null };
}

/** Vicente: só as ferramentas do Degrau. Sem terminal, sem internet e sem ajudantes, para nada sair daqui. */
function argsDoVicente(pasta) {
  const travas = ['--strict-mcp-config', '--disallowedTools', 'Bash,PowerShell,WebFetch,WebSearch,Task,Agent'];
  const env = ambiente(pasta);
  if (!env.DEGRAU_TOKEN) return { args: travas, modoRotina: null, aviso: `Falta DEGRAU_TOKEN em ${ARQ_SEGREDOS} (chave gerada no Degrau › Backup e senha › Vicente).` };
  const config = {
    mcpServers: {
      degrau: {
        command: process.execPath,
        args: [SERVIDOR_DEGRAU],
        env: { DEGRAU_AGENTE_TOKEN: '${DEGRAU_TOKEN}', DEGRAU_API_URL: env.DEGRAU_API_URL || 'https://degrau.net' },
      },
    },
  };
  return { args: ['--mcp-config', JSON.stringify(config), ...travas, '--allowedTools', 'mcp__degrau'], aviso: null, modoRotina: null };
}

module.exports = { argsDoAgente, argsDaSerena, ambiente, segredos, ARQ_SEGREDOS };
