/* ===========================================================
   roster.js — quem trabalha aqui.
   BOSSES  : você (sempre em serviço, na Diretoria)
   CATALOG : o agente de exemplo + vagas sugeridas para começar
   =========================================================== */
const ROSTER = (() => {

  const KEY = 'escritorio-agentes-v1';

  /* ===========================================================
     O DONO — o nome vem de data/config.json ("dono")
     =========================================================== */
  const BOSSES = [
    {
      id: 'boss-1', name: (window.ESCRITORIO && ESCRITORIO.dono) || 'Você', role: 'CEO · Grupo VEX',
      emoji: '⭐', boss: true, dept: 'diretoria', slotId: 'DIR-1',
      status: 'trabalhando', locked: true,
      source: 'Diretoria', sistema: null,
      brief: 'Quem manda aqui. Sempre em serviço.',
      look: {
        skin: '#d9a17a', hair: '#2a1d14', style: 'curto',
        shirt: '#334155', pants: '#1e293b', shoes: '#15181f',
        glasses: null, beard: null, tattoo: false, cap: false,
        uniforme: false
      }
    }
  ];

  /* ===========================================================
     BANCO DE TALENTOS
     'detectado' = tem sistema no registro (data/sistemas.json)
     'sugerido'  = vaga de ideia; contrate e depois ligue um sistema a ela
     =========================================================== */
  const CATALOG = [
    {
      key: 'exemplo', name: 'EXEMPLO', role: 'Agente de demonstração', emoji: '🤖',
      cat: 'detectado', system: 'Agente de exemplo', sistema: 'exemplo',
      desc: 'Um sistema mínimo que vem junto, na pasta exemplo-agente: sobe na porta 4401 e mostra uma página.',
      why: 'Serve de molde. Clique no computador dele para ver o escritório ligar, embutir e conversar com um sistema. Depois cadastre os seus.',
      look: { skin: '#c9854f', hair: '#140f0c', style: 'cacheado', shirt: '#38bdf8', pants: '#26304a', glasses: null, beard: null }
    },
    { key: 'vex-diretor-operacoes', name: 'Max', role: 'Gerente de projeto', emoji: '🧭', cat: 'sugerido',
      sistema: 'vex-diretor-operacoes', system: '01 · Max — Gerente de projeto',
      desc: 'Garantir que as decisões e pendências das obras sejam resolvidas no prazo: priorizar, cobrar quem resolve e fechar a semana com o que avançou e o que travou.',
      why: 'Agente 01 do Grupo VEX: prompt completo, memória e comandos rápidos na pasta agentes-vex/.',
      look: { skin: '#c9854f', hair: '#2a1d14', style: 'curto', shirt: '#1b2030', pants: '#1e293b', glasses: 'retangular', beard: 'cheia' } },
    { key: 'vex-coordenador-obras', name: 'Benício', role: 'Obras', emoji: '🦺', cat: 'sugerido',
      sistema: 'vex-coordenador-obras', system: '04 · Benício — Obras',
      desc: 'Manter cada obra no prazo e bem registrada: cronograma, RDO, impedimentos de campo, medição de serviço e mão de obra, com dono e prazo para cada problema.',
      why: 'Agente 04 do Grupo VEX: prompt completo, memória e comandos rápidos na pasta agentes-vex/.',
      look: { skin: '#c9854f', hair: '#1a120d', style: 'raspado', shirt: '#2b3d44', pants: '#3b3f52', glasses: null, beard: 'cheia' } },
    { key: 'vex-suprimentos', name: 'Luíza', role: 'Suprimentos', emoji: '📦', cat: 'sugerido',
      sistema: 'vex-suprimentos-compras', system: '05 · Luíza — Suprimentos',
      desc: 'Fazer o material certo chegar na obra antes da data de necessidade: solicitação → cotação → OC/OS → entrega → conferência → nota, sem pedido parado.',
      why: 'Agente 05 do Grupo VEX: prompt completo, memória e comandos rápidos na pasta agentes-vex/.',
      look: { skin: '#a2643b', hair: '#140f0c', style: 'fade', shirt: '#334155', pants: '#1b2030', glasses: null, beard: null } },
    { key: 'vex-financeiro', name: 'Lúcia', role: 'Financeiro', emoji: '💰', cat: 'sugerido',
      sistema: 'vex-financeiro-custos', system: '06 · Lúcia — Financeiro',
      desc: 'Manter o caixa e o custo das obras sob controle: o que vence, o que está travado por documento, o que estourou o orçado e o que precisa ser apropriado ou corrigido.',
      why: 'Agente 06 do Grupo VEX: prompt completo, memória e comandos rápidos na pasta agentes-vex/.',
      look: { skin: '#7a4a2c', hair: '#140f0c', style: 'cacheado', shirt: '#1b2856', pants: '#1b2030', glasses: 'redondo', beard: null } },
    { key: 'vex-comercial', name: 'Lola', role: 'Comercial', emoji: '🤝', cat: 'sugerido',
      sistema: 'vex-comercial-contratos', system: '07 · Lola — Comercial',
      desc: 'Prospecção e CRM: acha empresas com perfil para todas as empresas do grupo, cadastra no CRM do Sistema VEX, prepara a abordagem (você envia) e faz o follow-up para nenhuma oportunidade ficar parada.',
      why: 'Agente 07 do Grupo VEX: prompt completo, memória e comandos rápidos na pasta agentes-vex/.',
      look: { skin: '#e0a878', hair: '#6b4423', style: 'chanel', shirt: '#2f8f94', pants: '#26304a', glasses: null, beard: null } },
    { key: 'agrovex-bento', name: 'Bento', role: 'AGROVEX — Fazenda 2 Irmãos', emoji: '🐂', cat: 'sugerido',
      sistema: 'agrovex-bento', system: '10 · Bento — AGROVEX (Fazenda 2 Irmãos)',
      desc: 'Responde no grupo VEX | Fazenda 2 Irmãos, a quem chamar o Bento, sobre rebanho, leite, trato, folgas, tarefas, estoque e lavoura. Sem valores em reais.',
      why: 'Agente 10, exclusivo do AGROVEX: chave presa à conta da fazenda, fora da reunião e do grupo VEX Pendências.',
      look: { skin: '#a2643b', hair: '#2a1d14', style: 'curto', shirt: '#2f6b3a', pants: '#3b3f52', glasses: null, beard: 'cavanhaque' } },
    { key: 'aura-serena', name: 'Serena', role: 'AURA OS — Aura Beauté', emoji: '🌸', cat: 'sugerido',
      sistema: 'aura-serena', system: '11 · Serena — AURA OS (Aura Beauté)',
      desc: 'Responde nos grupos da Aura Beauté a quem chamar a Serena: no ADM, qualquer informação do Aura OS; no grupo da Equipe, só agenda, sem valores.',
      why: 'Agente 11, exclusiva do Aura OS: chaves próprias do Aura OS, sala própria, fora da reunião e do grupo VEX Pendências.',
      look: { skin: '#d9a07a', hair: '#3a2016', style: 'longo', shirt: '#5c1f2e', pants: '#2b2228', glasses: null, beard: null } },
  ];

  /* ===========================================================
     ESTADO
     =========================================================== */
  let team = [];

  function defaults() {
    const base = BOSSES.map(b => Object.assign({}, b, { look: Object.assign({}, b.look) }));
    // começa só com o agente de exemplo, para mostrar como funciona
    for (const k of ['exemplo']) {
      const c = CATALOG.find(c => c.key === k);
      base.push(fromCatalog(c));
    }
    return base;
  }

  function fromCatalog(c) {
    return {
      id: 'ag-' + c.key,
      key: c.key,
      name: c.name,
      role: c.role,
      emoji: c.emoji,
      system: c.system || null,
      sistema: c.sistema || null,
      path: c.path || null,
      brief: c.desc,
      dept: 'servico',
      slotId: null,
      status: 'trabalhando',
      boss: false,
      locked: false,
      look: AVATAR.makeLook(c.key, c.look)
    };
  }

  /* ===========================================================
     PERSISTÊNCIA

     O disco manda. A equipe já morava só no localStorage do navegador
     e um dia voltou inteira ao padrão: nome que você deu, contratação,
     estação, horário — tudo perdido de uma vez, sem aviso. O navegador
     limpa storage quando quer. Agora o arquivo é data/equipe.json, no
     servidor, e o localStorage é só um espelho para quando ele estiver
     fora do ar.
     =========================================================== */
  const doLocal = () => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      return d && Array.isArray(d.team) && d.team.length ? d.team : null;
    } catch (e) { return null; }
  };

  async function load() {
    let vindoDoDisco = null;
    try {
      const d = await (await fetch('/api/equipe')).json();
      if (d && Array.isArray(d.team) && d.team.length) vindoDoDisco = d.team;
    } catch (e) { /* servidor fora: vale o que o navegador tiver */ }

    team = vindoDoDisco || doLocal() || defaults();
    recompor();              // equipe salva antes pode não ter os campos novos
    if (!vindoDoDisco) save();   // primeira vez ou migração: carimba no disco
  }

  /** reencaixa campos que chegaram depois de a equipe já ter sido salva,
      como o id do sistema que o agente opera */
  function recompor() {
    for (const a of team) {
      const c = CATALOG.find(c => c.key === a.key);
      if (c) {
        if (!a.sistema && c.sistema) a.sistema = c.sistema;
        if (c.path && a.path !== c.path) a.path = c.path;
      }
      const b = BOSSES.find(b => b.id === a.id);
      if (b && !a.sistema && b.sistema) a.sistema = b.sistema;
      // sem look o boneco não é desenhado: fica um funcionário invisível na
      // mesa. Reconstrói a partir da key, que é determinística — o mesmo
      // agente volta com a mesma cara de sempre.
      if (!a.look || !a.look.skin) {
        const base = (c && c.look) || (b && b.look) || {};
        a.look = AVATAR.makeLook(a.key || a.id, Object.assign({}, base));
      }
    }
  }

  let gravando = null;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ team, v: 1 })); }
    catch (e) { /* storage bloqueado: o disco ainda pega */ }
    // junta as chamadas seguidas num POST só — arrastar um agente dispara
    // save() várias vezes por segundo
    clearTimeout(gravando);
    gravando = setTimeout(() => {
      fetch('/api/equipe', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team, v: 1 })
      }).catch(() => { /* offline: fica o espelho do navegador */ });
    }, 300);
  }

  function reset() { team = defaults(); save(); }

  /* ---------- operações ---------- */
  function hire(key) {
    const c = CATALOG.find(c => c.key === key);
    if (!c || team.some(a => a.key === key)) return null;
    const a = fromCatalog(c);
    team.push(a); save();
    return a;
  }

  function hireCustom(data) {
    const key = 'custom-' + Date.now().toString(36);
    const a = {
      id: 'ag-' + key, key,
      name: data.name || 'Novo agente',
      role: data.role || 'Função a definir',
      emoji: data.emoji || '🤖',
      system: data.system || null, path: data.path || null,
      sistema: data.sistema || null, reuniao: data.reuniao !== false,
      brief: data.brief || '',
      dept: 'servico', slotId: null, status: 'trabalhando',
      boss: false, locked: false, custom: true,
      look: AVATAR.makeLook(key, data.look || {})
    };
    team.push(a); save();
    return a;
  }

  function fire(id) {
    const i = team.findIndex(a => a.id === id);
    if (i < 0 || team[i].locked) return false;
    team.splice(i, 1); save();
    return true;
  }

  const get = (id) => team.find(a => a.id === id);
  const all = () => team;
  const isHired = (key) => team.some(a => a.key === key);
  const count = (st) => team.filter(a => a.status === st).length;

  return { BOSSES, CATALOG, load, save, reset, hire, hireCustom, fire,
           get, all, isHired, count, fromCatalog };
})();
