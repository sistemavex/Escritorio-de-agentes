/*
 * SEDE GRUPO VEX — escritório de agentes, planta 2027.
 * (O estudo de arquitetura original continua em model-estudo.js, usado pela apresentação index.html.)
 * Planta (SVG) e perspectivas (3D) são geradas a partir destes mesmos dados.
 *
 * Sistema de coordenadas, em metros:
 *   x cresce para LESTE  (0 = empena oeste, 18,6 = fachada leste envidraçada)
 *   y cresce para SUL    (0 = fachada norte envidraçada, 13 = parede do núcleo do edifício)
 *   z é a altura a partir do piso acabado.
 * Área interna da unidade: 18,60 x 13,00 = 241,8 m² (eixo das vedações de fechamento).
 *
 * Planta 2027: recepção com todas as marcas, sala do CEO, centro de operações (todos os agentes do
 * Grupo VEX), sala do AGROVEX (Bento), sala do Degrau (Vicente), sala da COMBINAÊ (2 lugares), sala da Aura Beauté (Serena), reunião, copa e jogos.
 */
(function (root) {
  const H = 3.10;      // piso acabado -> laje (pé-direito livre, laje aparente)
  const DOOR_H = 2.10; // altura das portas
  const FORRO = 2.70;  // forro acústico das salas fechadas

  const W = 18.6;
  const plate = { w: W, d: 13 };

  // Eixos estruturais (pilares 40x40 cm). Vãos de 9,30 m x 6,50 m.
  const axesX = [{ id: 'A', v: 0 }, { id: 'B', v: 9.3 }, { id: 'C', v: W }];
  const axesY = [{ id: '1', v: 0 }, { id: '2', v: 6.5 }, { id: '3', v: 13 }];
  const columns = [];
  axesX.forEach(a => axesY.forEach(b => columns.push({ x: a.v, y: b.v, s: 0.4 })));

  const rooms = [
    { id: 'ceo', n: '01', name: 'Sala do CEO', sub: 'Thiago Siqueira', x0: 0, y0: 0, x1: 5.6, y1: 4.2, floor: 'oak', ceil: 'forro', occ: 1, cap: '1 posto + 5 lugares' },
    { id: 'agrovex', n: '02', name: 'AGROVEX', sub: 'gestão rural', x0: 0, y0: 4.2, x1: 3.1, y1: 7.4, floor: 'oak', ceil: 'forro', occ: 1, cap: '1 posto + mesa' },
    { id: 'degrau', n: '13', name: 'Degrau', sub: 'finanças', x0: 3.1, y0: 4.2, x1: 5.6, y1: 7.4, floor: 'oak', ceil: 'forro', occ: 1, cap: '1 posto + 2 lugares' },
    { id: 'recepcao', n: '03', name: 'Recepção', x0: 0, y0: 7.4, x1: 6.8, y1: 13, floor: 'concrete', ceil: 'exposed', occ: 1, cap: '1 posto + 2 espera' },
    { id: 'operacoes', n: '04', name: 'Centro de Operações', short: 'Centro de Operações', x0: 5.6, y0: 0, x1: 12.6, y1: 7.4, floor: 'concrete', ceil: 'exposed', occ: 6, cap: '6 consoles + daily + TI' },
    { id: 'combinae', n: '05', name: 'COMBINAÊ', sub: 'profissionais e oportunidades', x0: 12.6, y0: 0, x1: 15.6, y1: 3.6, floor: 'concrete', ceil: 'forro', occ: 2, cap: '2 postos' },
    { id: 'aura', n: '09', name: 'Aura Beauté', sub: 'studio · Aura OS', x0: 15.6, y0: 0, x1: W, y1: 3.6, floor: 'oak', ceil: 'forro', occ: 1, cap: '1 posto + 2 lugares' },
    { id: 'copa', n: '06', name: 'Copa', sub: 'convivência', x0: 12.6, y0: 3.6, x1: W, y1: 7.4, floor: 'porcelain', ceil: 'exposed', occ: 0, cap: '8 lugares' },
    { id: 'galeria', n: '07', name: 'Galeria', sub: 'circulação', x0: 6.8, y0: 7.4, x1: W, y1: 8.9, floor: 'concrete', ceil: 'exposed', occ: 0 },
    { id: 'reuniao', n: '08', name: 'Reunião', x0: 6.8, y0: 8.9, x1: 11.8, y1: 13, floor: 'carpet', ceil: 'forro', occ: 0, cap: '9 lugares' },
    { id: 'wcf', n: '10', name: 'WC Fem.', sub: 'acessível', x0: 11.8, y0: 8.9, x1: 13.5, y1: 13, floor: 'porcelain', ceil: 'forro', occ: 0 },
    { id: 'wcm', n: '11', name: 'WC Masc.', sub: 'acessível', x0: 13.5, y0: 8.9, x1: 15.2, y1: 13, floor: 'porcelain', ceil: 'forro', occ: 0 },
    { id: 'jogos', n: '12', name: 'Jogos', sub: 'descompressão', x0: 15.2, y0: 8.9, x1: W, y1: 13, floor: 'concrete', ceil: 'exposed', occ: 0, cap: '5 pessoas' },
  ];
  rooms.forEach(r => { r.area = +((r.x1 - r.x0) * (r.y1 - r.y0)).toFixed(2); });

  // Zoneamento acústico usado na planta (camada "Ruído").
  const noise = { ceo: 'quiet', agrovex: 'quiet', degrau: 'quiet', reuniao: 'quiet', combinae: 'medium', aura: 'quiet', recepcao: 'medium', operacoes: 'medium', galeria: 'medium', wcf: 'buffer', wcm: 'buffer', copa: 'loud', jogos: 'loud' };

  /*
   * Vedações. Todas ortogonais.
   *   axis 'h': parede horizontal na coordenada y=c, de a até b (em x)
   *   axis 'v': parede vertical   na coordenada x=c, de a até b (em y)
   * Tipos: ext (alvenaria/concreto 20 cm), facade (pele de vidro), acoustic (drywall duplo com lã, 15 cm),
   *        drywall (10 cm), glass (vidro laminado em caixilho preto).
   * Vidro: frost = faixa jateada de privacidade (0,95 a 1,85 m); base = trecho cheio até essa altura (peitoril).
   * Aberturas: kind door | double | glassdoor | slide | open ; hinge start|end ; into +1 (para +x/+y) ou -1.
   */
  const T = { ext: 0.20, facade: 0.10, acoustic: 0.15, drywall: 0.10, glass: 0.06 };
  const walls = [
    // envoltória
    { id: 'fach-n', axis: 'h', c: -0.05, a: -0.2, b: W + 0.1, type: 'facade' },
    { id: 'fach-l', axis: 'v', c: W + 0.05, a: 0, b: 13.2, type: 'facade' },
    { id: 'emp-o', axis: 'v', c: -0.1, a: -0.1, b: 13.2, type: 'ext' },
    { id: 'nucleo-s', axis: 'h', c: 13.1, a: -0.2, b: W + 0.1, type: 'ext', open: [{ a: 2.2, b: 3.8, kind: 'double', into: 1, label: 'ENTRADA' }] },
    // bloco oeste: CEO, AGROVEX, recepção — vidro com faixa jateada onde há sigilo
    { id: 'ceo-l', axis: 'v', c: 5.6, a: 0, b: 4.2, type: 'glass', frost: true, open: [{ a: 3.1, b: 4.0, kind: 'glassdoor', hinge: 'end', into: -1 }] },
    { id: 'ceo-s', axis: 'h', c: 4.2, a: 0, b: 5.6, type: 'glass', frost: true },
    // (01/01/2027) a sala do AGROVEX foi dividida: a metade leste virou a sala do Degrau (Vicente). O AGROVEX entra pela recepção.
    { id: 'agro-degrau', axis: 'v', c: 3.1, a: 4.2, b: 7.4, type: 'glass', frost: true },
    { id: 'degrau-l', axis: 'v', c: 5.6, a: 4.2, b: 7.4, type: 'glass', frost: true, open: [{ a: 6.35, b: 7.25, kind: 'glassdoor', hinge: 'end', into: -1 }] },
    { id: 'heroi', axis: 'h', c: 7.4, a: 0, b: 5.6, type: 'glass', frost: true, open: [{ a: 0.2, b: 1.1, kind: 'glassdoor', hinge: 'start', into: -1 }] },
    { id: 'rec-acesso', axis: 'v', c: 6.8, a: 7.4, b: 8.9, type: 'glass', open: [{ a: 7.65, b: 8.65, kind: 'glassdoor', hinge: 'start', into: 1, label: 'acesso controlado' }] },
    { id: 'reu-o', axis: 'v', c: 6.8, a: 8.9, b: 13.0, type: 'glass', frost: true, open: [{ a: 9.1, b: 10.0, kind: 'glassdoor', hinge: 'start', into: 1 }] },
    // centro de operações x galeria, COMBINAÊ, copa
    { id: 'ops-s', axis: 'h', c: 7.4, a: 5.6, b: 12.6, type: 'glass', open: [{ a: 5.75, b: 6.65, kind: 'glassdoor', hinge: 'start', into: -1 }, { a: 10.0, b: 11.0, kind: 'open' }] },
    { id: 'ops-comb', axis: 'v', c: 12.6, a: 0, b: 3.6, type: 'glass', frost: true, open: [{ a: 0.25, b: 1.15, kind: 'glassdoor', hinge: 'start', into: 1, label: 'acesso controlado' }] },
    { id: 'ops-copa', axis: 'v', c: 12.6, a: 3.6, b: 7.4, type: 'glass' },
    { id: 'comb-s', axis: 'h', c: 3.6, a: 12.6, b: W, type: 'glass', base: 1.1, frost: true },
    // (27/12/2026) a sala da COMBINAÊ foi dividida: a metade leste virou a sala da Aura Beauté (Serena)
    { id: 'comb-aura', axis: 'v', c: 15.6, a: 0, b: 3.6, type: 'glass', frost: true, open: [{ a: 0.3, b: 1.2, kind: 'glassdoor', hinge: 'start', into: 1 }] },
    { id: 'copa-s', axis: 'h', c: 7.4, a: 12.6, b: W, type: 'glass', open: [{ a: 12.8, b: 13.7, kind: 'glassdoor', hinge: 'start', into: -1 }] },
    // faixa sul
    { id: 'reu-n', axis: 'h', c: 8.9, a: 6.8, b: 11.8, type: 'glass', frost: true, open: [{ a: 10.8, b: 11.7, kind: 'glassdoor', hinge: 'end', into: 1 }] },
    { id: 'wcf-n', axis: 'h', c: 8.9, a: 11.8, b: 13.5, type: 'drywall', open: [{ a: 11.95, b: 12.85, kind: 'slide', into: -1 }] },
    { id: 'wcm-n', axis: 'h', c: 8.9, a: 13.5, b: 15.2, type: 'drywall', open: [{ a: 13.65, b: 14.55, kind: 'slide', into: -1 }] },
    { id: 'jog-n', axis: 'h', c: 8.9, a: 15.2, b: W, type: 'glass', open: [{ a: 15.4, b: 16.3, kind: 'glassdoor', hinge: 'start', into: 1 }] },
    { id: 'reu-l', axis: 'v', c: 11.8, a: 8.9, b: 13.0, type: 'acoustic' },
    { id: 'wc-div', axis: 'v', c: 13.5, a: 8.9, b: 13.0, type: 'drywall' },
    { id: 'jog-o', axis: 'v', c: 15.2, a: 8.9, b: 13.0, type: 'acoustic' },
  ];
  walls.forEach(w => { w.t = T[w.type]; w.open = w.open || []; });

  /*
   * Mobiliário. Itens retangulares: x,y = canto noroeste; w = largura em x; d = profundidade em y.
   * Itens pontuais (cadeiras, poltronas, plantas, mesas redondas): x,y = centro; r = para onde a pessoa olha
   * (0 norte, 90 leste, 180 sul, 270 oeste).
   * 'panel' = painel autoportante (as paredes agora são de vidro): recebe ripado, telas e logos.
   */
  const F = [];
  const add = (o) => { F.push(o); return o; };

  // 03 RECEPÇÃO — painel do Grupo VEX, balcão, espera com a revista Avesso
  add({ t: 'panel', x: 1.4, y: 7.47, w: 3.2, d: 0.12, h: 3.0, mat: 'ripado' });
  add({ t: 'totem', x: 4.78, y: 7.5, w: 0.72, d: 0.1, h: 1.92 });
  add({ t: 'balcao', x: 1.7, y: 8.55, w: 2.6, d: 0.7, room: 'recepcao' });
  add({ t: 'chair', x: 3.0, y: 8.05, r: 180 });
  add({ t: 'monitor', x: 2.75, y: 8.62, w: 0.5, r: 180, h0: 1.06 });
  add({ t: 'rug', x: 4.55, y: 10.75, w: 1.95, d: 2.1, cor: 0x1f3d42 });
  add({ t: 'armchair', x: 5.1, y: 12.4, r: 0 });
  add({ t: 'armchair', x: 6.05, y: 12.4, r: 0 });
  add({ t: 'sidetable', x: 5.57, y: 11.55, s: 0.5 });
  add({ t: 'revistas', x: 3.88, y: 12.62, w: 0.75, d: 0.3, h: 1.25 });
  add({ t: 'plant', x: 1.75, y: 12.6, s: 0.55, h: 1.6 });
  add({ t: 'panel', x: 6.62, y: 10.12, w: 0.12, d: 2.78, h: 2.85, mat: 'grafite' }); // parede do AGROVEX

  // 02 AGROVEX — posto do Bento voltado para o norte, mesa redonda para receber a fazenda
  add({ t: 'desk', x: 0.85, y: 4.32, w: 1.5, d: 0.72, r: 0, mon: 2, mat: 'oak' });
  add({ t: 'chair', x: 1.6, y: 5.42, r: 0 });
  add({ t: 'rug', x: 1.2, y: 5.98, w: 1.8, d: 1.3, cor: 0x1d4a35 });
  add({ t: 'roundtable', x: 2.1, y: 6.62, s: 0.7 });
  add({ t: 'chair', x: 1.5, y: 6.62, r: 90, kind: 'guest' });
  add({ t: 'chair', x: 2.7, y: 6.62, r: 270, kind: 'guest' });
  add({ t: 'plant', x: 2.66, y: 4.62, s: 0.34, h: 0.85 });

  // 13 DEGRAU — posto do Vicente e mesa de conversa; a marca fica na parede oeste, de frente para a porta
  add({ t: 'desk', x: 3.85, y: 4.32, w: 1.5, d: 0.72, r: 0, mon: 2, mat: 'oak' });
  add({ t: 'chair', x: 4.6, y: 5.42, r: 0 });
  add({ t: 'rug', x: 3.25, y: 5.95, w: 1.45, d: 1.35, cor: 0x232a4d });
  add({ t: 'roundtable', x: 3.68, y: 6.7, s: 0.6 });
  add({ t: 'chair', x: 3.68, y: 6.12, r: 180, kind: 'guest' });
  add({ t: 'chair', x: 4.26, y: 6.7, r: 270, kind: 'guest' });

  // 01 CEO
  add({ t: 'credenza', x: 0.05, y: 0.95, w: 0.5, d: 2.3, h: 0.72, mat: 'oakDark' });
  add({ t: 'desk', x: 1.3, y: 1.0, w: 0.9, d: 2.2, r: 90, mon: 1, mat: 'oak', exec: true });
  add({ t: 'chair', x: 0.92, y: 2.1, r: 90, kind: 'exec' });
  add({ t: 'chair', x: 2.75, y: 1.6, r: 270, kind: 'guest' });
  add({ t: 'chair', x: 2.75, y: 2.6, r: 270, kind: 'guest' });
  add({ t: 'rug', x: 3.55, y: 0.35, w: 1.95, d: 2.5 });
  add({ t: 'armchair', x: 4.5, y: 0.78, r: 180 });
  add({ t: 'armchair', x: 4.5, y: 2.32, r: 0 });
  add({ t: 'armchair', x: 5.12, y: 1.55, r: 270 });
  add({ t: 'coffeetable', x: 4.1, y: 1.3, w: 0.8, d: 0.5 });
  add({ t: 'credenza', x: 0.9, y: 3.6, w: 2.6, d: 0.4, h: 0.6, mat: 'oakDark' });
  add({ t: 'panel', x: 0.95, y: 4.02, w: 2.5, d: 0.1, h: 2.2, mat: 'oakPanel' });
  add({ t: 'plant', x: 0.45, y: 0.45, s: 0.55, h: 1.5 });

  // 04 CENTRO DE OPERAÇÕES — duas fileiras de consoles voltadas para o telão
  add({ t: 'rug', x: 6.75, y: 0.75, w: 4.15, d: 5.15, cor: 0x182a2e });
  [[9.95, 1], [7.6, 4]].forEach(([x]) => [0.95, 2.55, 4.15].forEach((y) => {
    add({ t: 'desk', x, y, w: 0.8, d: 1.5, r: 90, mon: 2, console: true });
    add({ t: 'chair', x: x - 0.4, y: y + 0.75, r: 90 });
  }));
  add({ t: 'lockers', x: 5.68, y: 0.4, w: 0.45, d: 1.6, h: 2.0 });
  add({ t: 'cabinet', x: 5.68, y: 2.0, w: 0.45, d: 0.8, h: 2.0, mat: 'white' });
  add({ t: 'panel', x: 12.35, y: 1.3, w: 0.12, d: 5.0, h: 3.0, mat: 'grafite' });
  add({ t: 'hightable', x: 7.55, y: 6.32, w: 1.8, d: 0.55 });
  add({ t: 'stool', x: 8.0, y: 7.08 });
  add({ t: 'stool', x: 8.9, y: 7.08 });
  add({ t: 'booth', x: 11.1, y: 6.15, w: 1.1, d: 1.1 });
  add({ t: 'plant', x: 6.35, y: 0.42, s: 0.5, h: 1.5 });
  add({ t: 'plant', x: 11.3, y: 0.42, s: 0.5, h: 1.6 });

  // 05 COMBINAÊ — 2 postos e painel da marca (a metade leste virou a sala da Aura Beauté)
  add({ t: 'panel', x: 12.7, y: 1.35, w: 0.12, d: 2.15, h: 2.6, mat: 'petroleo' });
  [13.05, 14.3].forEach((x) => {
    add({ t: 'desk', x, y: 2.86, w: 1.2, d: 0.68, r: 180, mon: 1 });
    add({ t: 'chair', x: x + 0.6, y: 2.42, r: 180 });
  });
  add({ t: 'plant', x: 13.6, y: 0.42, s: 0.5, h: 1.5 });

  // 09 AURA BEAUTÉ — posto da Serena, painel bordô com a marca do Aura OS e cantinho de conversa
  add({ t: 'desk', x: 16.3, y: 2.86, w: 1.38, d: 0.68, r: 180, mon: 1 });
  add({ t: 'chair', x: 16.99, y: 2.42, r: 180 });
  add({ t: 'rug', x: 16.7, y: 0.25, w: 1.75, d: 1.6, cor: 0x5c1f2e });
  add({ t: 'armchair', x: 17.0, y: 1.05, r: 90 });
  add({ t: 'armchair', x: 18.05, y: 1.05, r: 270 });
  add({ t: 'roundtable', x: 17.52, y: 1.05, s: 0.5 });
  add({ t: 'plant', x: 18.25, y: 2.3, s: 0.42, h: 1.2 });

  // 07 COPA E CONVIVÊNCIA
  add({ t: 'panel', x: 13.98, y: 3.62, w: 3.0, d: 0.06, h: 2.5, mat: 'oakPanel' });
  add({ t: 'fridge', x: 12.68, y: 3.68, w: 0.7, d: 0.68 });
  add({ t: 'tower', x: 13.38, y: 3.68, w: 0.6, d: 0.6 });
  add({ t: 'counter', x: 13.98, y: 3.68, w: 3.0, d: 0.6, sink: 15.0, coffee: 16.5 });
  add({ t: 'table', x: 14.2, y: 5.6, w: 1.6, d: 0.8, mat: 'oak' });
  [[14.6, 5.25, 180], [15.4, 5.25, 180], [14.6, 6.75, 0], [15.4, 6.75, 0], [13.85, 6.0, 90], [16.15, 6.0, 270]]
    .forEach(([x, y, r]) => add({ t: 'chair', x, y, r, kind: 'cafe' }));
  add({ t: 'barcounter', x: 18.1, y: 4.4, w: 0.45, d: 1.5 });
  add({ t: 'stool', x: 17.7, y: 4.8, r: 90 });
  add({ t: 'stool', x: 17.7, y: 5.5, r: 90 });
  add({ t: 'plant', x: 17.9, y: 6.9, s: 0.5, h: 1.3 });

  // 09 REUNIÃO — mesa 2,80 x 1,20 m, 9 lugares
  add({ t: 'table', x: 7.6, y: 10.35, w: 2.8, d: 1.2, mat: 'oak' });
  [7.95, 8.65, 9.35, 10.05].forEach(x => {
    add({ t: 'chair', x, y: 9.93, r: 180, kind: 'meeting' });
    add({ t: 'chair', x, y: 11.97, r: 0, kind: 'meeting' });
  });
  add({ t: 'chair', x: 7.2, y: 10.95, r: 90, kind: 'meeting' });
  add({ t: 'panel', x: 11.53, y: 9.9, w: 0.12, d: 2.1, h: 2.3, mat: 'oakPanel' });
  add({ t: 'credenza', x: 11.05, y: 10.2, w: 0.42, d: 1.5, h: 0.6, mat: 'oakDark' });
  add({ t: 'plant', x: 11.35, y: 12.6, s: 0.45, h: 1.2 });

  // APOIO / TI — impressora e rack junto aos armários do centro de operações
  add({ t: 'printer', x: 5.68, y: 4.3, w: 0.6, d: 0.55 });
  add({ t: 'rack', x: 5.68, y: 5.0, w: 0.6, d: 0.6, h: 1.25 });

  // 11/12 BANHEIROS (acessíveis, com ducha para equipe que volta de obra)
  [[11.8, 'wcf'], [13.5, 'wcm']].forEach(([x0, id]) => {
    add({ t: 'basin', x: x0 + 0.3, y: 9.75, r: 90, room: id });
    add({ t: 'toilet', x: x0 + 1.35, y: 11.15, r: 270, room: id });
    add({ t: 'shower', x: x0 + 0.08, y: 12.05, w: 1.55, d: 0.9, room: id });
    if (id === 'wcm') add({ t: 'urinal', x: x0 + 0.22, y: 10.85, r: 90, room: id });
  });

  // 12 JOGOS — pebolim, fliperamas, dardos e TV
  add({ t: 'shelf', x: 16.5, y: 8.98, w: 1.9, d: 0.32, h: 2.0, games: true });
  add({ t: 'arcade', x: 15.3, y: 10.0, w: 0.68, d: 0.64, cor: 0x0f6b73 });
  add({ t: 'arcade', x: 15.3, y: 10.7, w: 0.68, d: 0.64, cor: 0xc8561a });
  add({ t: 'pebolim', x: 16.95, y: 9.6, w: 0.75, d: 1.45 });
  add({ t: 'rug', x: 15.7, y: 11.45, w: 2.8, d: 1.45 });
  add({ t: 'sofa', x: 17.7, y: 11.35, w: 0.88, d: 1.55, r: 270 });
  add({ t: 'armchair', x: 16.35, y: 12.45, r: 60 });
  add({ t: 'coffeetable', x: 16.55, y: 11.65, w: 0.8, d: 0.45 });

  /*
   * Itens de parede/painel (só 3D; a planta marca telas e logos com uma linha).
   * face: para onde o item "olha" (N, S, L, O). p: coordenada da face de apoio. a0/a1: extensão ao longo da face.
   * z0/z1: alturas. kind: logo | screen | finish | frame | board | text | sign. hang: quadro suspenso por cabos.
   */
  const WI = [];
  const wi = (o) => { WI.push(o); return o; };
  // Recepção — painel do Grupo VEX em caixa de luz
  wi({ kind: 'finish', mat: 'ripado', face: 'S', p: 7.59, a0: 1.4, a1: 4.6, z0: 0, z1: 3.0 });
  wi({ kind: 'logo', logo: 'grupo-vex', face: 'S', p: 7.6, a0: 2.2, a1: 3.8, z0: 1.25, z1: 2.85, plate: 'lightbox' });
  wi({ kind: 'screen', content: 'totem', face: 'S', p: 7.6, a0: 4.83, a1: 5.45, z0: 0.62, z1: 1.86 });
  // Recepção — parede do ecossistema: as 8 marcas em caixas de luz iguais, 4 por linha (o AGROVEX tem parede própria em frente)
  wi({ kind: 'finish', mat: 'cor', cor: 0x20292d, face: 'L', p: 0.005, a0: 7.48, a1: 12.95, z0: 0, z1: H });
  const eco = ['sistema-vex', 'eap-goiania', 'vexor-engenharia', 'vex-view', 'combinae', 'avesso', 'aura', 'degrau'];
  // Aura OS e Degrau ficam só nesta parede; as telas do CEO e da reunião usam as 6 primeiras
  // na parede oeste, o que está à esquerda de quem olha tem y maior
  eco.forEach((k, i) => {
    const col = i % 4, lin = Math.floor(i / 4), c = 12.18 - col * 1.31, z1 = 2.4 - lin * 0.91;
    wi({ kind: 'logo', logo: k, face: 'L', p: 0.03, a0: c - 0.6, a1: c + 0.6, z0: z1 - 0.83, z1, plate: 'lightbox' });
  });
  wi({ kind: 'texto', texto: 'UM ECOSSISTEMA, UM PADRÃO', cor: '#ffffff', face: 'L', p: 0.03, a0: 7.9, a1: 12.55, z0: 2.47, z1: 3.0 });
  // Recepção — parede do AGROVEX: mascote inteiro sobre a base, marca ao lado
  wi({ kind: 'finish', mat: 'cor', cor: 0x0c3b29, face: 'O', p: 6.615, a0: 10.12, a1: 12.9, z0: 0.02, z1: 2.85 });
  wi({ kind: 'recorte', img: 'bento', face: 'O', p: 6.61, a0: 10.16, a1: 11.76, z0: 0.97, z1: 2.5 });
  wi({ kind: 'finish', mat: 'cor', cor: 0xe2621b, face: 'O', p: 6.56, a0: 10.12, a1: 11.8, z0: 0.93, z1: 0.98 });
  wi({ kind: 'finish', mat: 'cor', cor: 0x082a1d, face: 'O', p: 6.56, a0: 10.12, a1: 11.8, z0: 0.02, z1: 0.93 });
  wi({ kind: 'texto', texto: 'BENTO', cor: '#ffffff', face: 'O', p: 6.555, a0: 10.59, a1: 11.33, z0: 0.6, z1: 0.8 });
  wi({ kind: 'logo', logo: 'agrovex', face: 'O', p: 6.61, a0: 11.9, a1: 12.84, z0: 1.5, z1: 2.16, plate: 'lightbox' });
  wi({ kind: 'texto', texto: 'TECNOLOGIA SISTEMA VEX', cor: '#ffffff', face: 'O', p: 6.61, a0: 11.86, a1: 12.88, z0: 1.28, z1: 1.41 });
  wi({ kind: 'quadro', img: 'capa-avesso', face: 'N', p: 12.98, a0: 5.1, a1: 6.05, z0: 1.15, z1: 2.25 });
  // AGROVEX — parede verde com a marca, o mascote e o painel da fazenda
  wi({ kind: 'finish', mat: 'cor', cor: 0x0c3b29, face: 'L', p: 0.005, a0: 4.23, a1: 7.37, z0: 0, z1: FORRO });
  wi({ kind: 'logo', logo: 'agrovex', face: 'L', p: 0.02, a0: 4.3, a1: 5.08, z0: 1.72, z1: 2.28, plate: 'lightbox' });
  wi({ kind: 'screen', content: 'fazenda', face: 'L', p: 0.02, a0: 4.3, a1: 5.08, z0: 1.12, z1: 1.56 });
  wi({ kind: 'recorte', img: 'bento', face: 'L', p: 0.02, a0: 5.16, a1: 6.26, z0: 1.06, z1: 2.35 });
  wi({ kind: 'finish', mat: 'cor', cor: 0xe2621b, face: 'L', p: 0.06, a0: 5.14, a1: 6.28, z0: 1.03, z1: 1.07 });
  wi({ kind: 'finish', mat: 'cor', cor: 0x082a1d, face: 'L', p: 0.06, a0: 5.14, a1: 6.28, z0: 0, z1: 1.03 });
  // DEGRAU — parede azul-noite com a marca, a tela e o nome do Vicente (lado leste da divisória)
  wi({ kind: 'finish', mat: 'cor', cor: 0x151a30, face: 'L', p: 3.182, a0: 4.24, a1: 7.36, z0: 0.02, z1: FORRO });
  wi({ kind: 'logo', logo: 'degrau', face: 'L', p: 3.19, a0: 5.5, a1: 7.1, z0: 1.78, z1: 2.3, plate: 'lightbox' });
  wi({ kind: 'screen', content: 'degrau', face: 'L', p: 3.19, a0: 5.68, a1: 6.92, z0: 0.96, z1: 1.66 });
  wi({ kind: 'texto', texto: 'VICENTE', cor: '#ffe56b', face: 'L', p: 3.19, a0: 4.38, a1: 5.3, z0: 1.9, z1: 2.14 });
  // COMBINAÊ — painel petróleo com a marca e a tela do aplicativo
  wi({ kind: 'finish', mat: 'cor', cor: 0x004e5a, face: 'L', p: 12.822, a0: 1.35, a1: 3.5, z0: 0.02, z1: 2.6 });
  wi({ kind: 'logo', logo: 'combinae', face: 'L', p: 12.83, a0: 1.5, a1: 3.35, z0: 1.78, z1: 2.42, plate: 'lightbox' });
  wi({ kind: 'screen', content: 'combinae', face: 'L', p: 12.83, a0: 1.72, a1: 3.13, z0: 0.82, z1: 1.62 });
  // AURA BEAUTÉ — parede bordô com a marca do Aura OS e o nome da Serena (lado leste da divisória)
  wi({ kind: 'finish', mat: 'cor', cor: 0x5c1f2e, face: 'L', p: 15.682, a0: 1.4, a1: 3.5, z0: 0.02, z1: 2.6 });
  wi({ kind: 'logo', logo: 'aura', face: 'L', p: 15.69, a0: 1.55, a1: 3.35, z0: 1.7, z1: 2.4, plate: 'lightbox' });
  wi({ kind: 'texto', texto: 'SERENA', cor: '#d8b46a', face: 'L', p: 15.69, a0: 2.0, a1: 2.9, z0: 1.3, z1: 1.5 });
  // CEO
  wi({ kind: 'finish', mat: 'oakPanel', face: 'L', p: 0.005, a0: 0, a1: 4.2, z0: 0, z1: FORRO });
  wi({ kind: 'logo', logo: 'grupo-vex', face: 'L', p: 0.04, a0: 1.75, a1: 2.45, z0: 1.3, z1: 2.0, plate: 'white' });
  wi({ kind: 'finish', mat: 'oakPanel', face: 'N', p: 4.015, a0: 0.95, a1: 3.45, z0: 0, z1: 2.2 });
  wi({ kind: 'screen', content: 'ceo', face: 'N', p: 4.0, a0: 1.5, a1: 2.95, z0: 1.0, z1: 1.82 });
  // Centro de Operações — telão 4 x 2 e letreiro
  wi({ kind: 'finish', mat: 'cor', cor: 0x141b1e, face: 'O', p: 12.345, a0: 1.3, a1: 6.3, z0: 0.02, z1: 3.0 });
  ['obras', 'cronograma', 'rdo', 'crm', 'restricoes', 'suprimentos', 'caixa', 'produtividade'].forEach((c, i) => {
    const col = i % 4, row = Math.floor(i / 4), a0 = 1.42 + col * 1.195, z1 = 2.42 - row * 0.685;
    wi({ kind: 'screen', content: c, face: 'O', p: 12.34, a0, a1: a0 + 1.185, z0: z1 - 0.675, z1 });
  });
  wi({ kind: 'texto', texto: 'CENTRO DE OPERAÇÕES', cor: '#7fe3ec', face: 'O', p: 12.335, a0: 2.0, a1: 5.6, z0: 2.5, z1: 2.92 });
  // Reunião
  wi({ kind: 'finish', mat: 'felt', face: 'N', p: 12.98, a0: 6.9, a1: 11.7, z0: 0.0, z1: FORRO });
  wi({ kind: 'finish', mat: 'oakPanel', face: 'O', p: 11.525, a0: 9.9, a1: 12.0, z0: 0, z1: 2.3 });
  wi({ kind: 'screen', content: 'reuniao', face: 'O', p: 11.52, a0: 10.0, a1: 11.9, z0: 0.95, z1: 2.02 });
  wi({ kind: 'text', content: 'camera', face: 'O', p: 11.52, a0: 10.7, a1: 11.2, z0: 2.08, z1: 2.16 });
  // Galeria de obras: quadros suspensos por cabos diante do vidro da sala de reunião
  ['PLANEJAMENTO', 'EXECUÇÃO', 'CONTROLE', 'ENTREGA'].forEach((s, i) => {
    const c = 7.4 + i * 0.85;
    wi({ kind: 'frame', content: 'obra', stage: s, img: ['obra-planejamento', 'obra-execucao', 'obra-controle', 'obra-entrega'][i], face: 'N', p: 8.8, a0: c - 0.38, a1: c + 0.38, z0: 1.2, z1: 1.74, hang: true });
  });
  wi({ kind: 'frame', content: 'obra', stage: 'VEX VIEW · AÉREA', img: 'obra-aerea', face: 'S', p: 7.5, a0: 14.3, a1: 16.4, z0: 1.05, z1: 2.15, hang: true });
  // Copa — cardápio e letreiro sobre a bancada
  wi({ kind: 'texto', texto: 'CAFÉ PADRÃO VEX', cor: '#ffd9a0', face: 'S', p: 3.69, a0: 14.3, a1: 16.7, z0: 1.82, z1: 2.3 });
  // Jogos — dardos e supergráfico de eixos e cotas em laranja queimado sobre grafite
  wi({ kind: 'finish', mat: 'supergrafico', face: 'N', p: 12.995, a0: 15.3, a1: W - 0.05, z0: 0, z1: H });
  wi({ kind: 'screen', content: 'tv', face: 'L', p: 15.28, a0: 11.55, a1: 12.8, z0: 1.0, z1: 1.72 });
  wi({ kind: 'dardos', face: 'N', p: 12.985, a0: 18.0, a1: 18.44, z0: 1.55, z1: 1.99 });
  wi({ kind: 'texto', texto: 'PLAY', cor: '#ff8a3c', face: 'L', p: 15.29, a0: 10.15, a1: 11.2, z0: 2.1, z1: 2.55 });
  // Sanitários: porcelanato cimentício nas paredes até 2,10 m
  [[11.8, 13.5], [13.5, 15.2]].forEach(([x0, x1]) => {
    wi({ kind: 'finish', mat: 'porcelainWall', face: 'L', p: x0 + 0.055, a0: 9.0, a1: 12.98, z0: 0, z1: 2.1 });
    wi({ kind: 'finish', mat: 'porcelainWall', face: 'O', p: x1 - 0.055, a0: 9.0, a1: 12.98, z0: 0, z1: 2.1 });
    wi({ kind: 'finish', mat: 'porcelainWall', face: 'N', p: 12.995, a0: x0 + 0.06, a1: x1 - 0.06, z0: 0, z1: 2.1 });
  });
  // Placas de porta (sinalização adesiva no vidro ou na parede)
  [['01 CEO', 'L', 5.64, 2.7], ['02 AGROVEX', 'S', 7.44, 1.13], ['13 DEGRAU', 'L', 5.64, 5.95], ['04 OPERAÇÕES', 'S', 7.44, 9.6], ['05 COMBINAÊ', 'O', 12.56, 1.2], ['09 AURA BEAUTÉ', 'O', 15.56, 1.3],
   ['06 COPA', 'S', 7.44, 13.8], ['08 REUNIÃO', 'N', 8.86, 10.42], ['10 WC FEM.', 'N', 8.84, 12.95],
   ['11 WC MASC.', 'N', 8.84, 14.65], ['12 JOGOS', 'N', 8.86, 16.4]].forEach(([s, face, p, c]) =>
    wi({ kind: 'sign', text: s, face, p, a0: c, a1: c + 0.34, z0: 1.5, z1: 1.62 }));

  // Iluminação: linhas suspensas/embutidas (x0,y0)-(x1,y1) na altura z
  const lights = [
    // recepção
    { x0: 0.7, y0: 9.7, x1: 6.0, y1: 9.7, z: 2.8 }, { x0: 0.7, y0: 10.9, x1: 6.0, y1: 10.9, z: 2.8 }, { x0: 0.7, y0: 12.1, x1: 6.0, y1: 12.1, z: 2.8 },
    // operações
    { x0: 8.0, y0: 1.0, x1: 8.0, y1: 5.7, z: 2.6 }, { x0: 10.35, y0: 1.0, x1: 10.35, y1: 5.7, z: 2.6 }, { x0: 6.55, y0: 0.8, x1: 6.55, y1: 6.6, z: 2.8 },
    // galeria
    { x0: 7.1, y0: 8.15, x1: W - 0.4, y1: 8.15, z: 2.9 },
    // copa e jogos
    { x0: 13.2, y0: 4.9, x1: 18.0, y1: 4.9, z: 2.7 }, { x0: 14.3, y0: 6.0, x1: 15.7, y1: 6.0, z: 2.15 },
    { x0: 16.4, y0: 10.3, x1: 17.6, y1: 10.3, z: 2.2 }, { x0: 15.6, y0: 12.0, x1: 18.2, y1: 12.0, z: 2.8 },
    // salas com forro (embutidas)
    { x0: 0.8, y0: 1.4, x1: 3.2, y1: 1.4, z: FORRO - 0.01 }, { x0: 0.8, y0: 2.9, x1: 3.2, y1: 2.9, z: FORRO - 0.01 }, { x0: 3.9, y0: 0.6, x1: 3.9, y1: 3.3, z: FORRO - 0.01 },
    { x0: 0.5, y0: 5.6, x1: 2.7, y1: 5.6, z: FORRO - 0.01 }, { x0: 3.5, y0: 5.6, x1: 5.2, y1: 5.6, z: FORRO - 0.01 },
    { x0: 7.5, y0: 10.95, x1: 10.5, y1: 10.95, z: FORRO - 0.01 }, { x0: 7.2, y0: 9.5, x1: 11.3, y1: 9.5, z: FORRO - 0.01 }, { x0: 7.2, y0: 12.4, x1: 11.3, y1: 12.4, z: FORRO - 0.01 },
    { x0: 13.0, y0: 1.0, x1: 18.2, y1: 1.0, z: FORRO - 0.01 }, { x0: 13.0, y0: 2.4, x1: 18.2, y1: 2.4, z: FORRO - 0.01 },
    { x0: 12.65, y0: 9.4, x1: 12.65, y1: 12.6, z: FORRO - 0.01 }, { x0: 14.35, y0: 9.4, x1: 14.35, y1: 12.6, z: FORRO - 0.01 },
  ];

  // Câmeras das perspectivas (pos/alvo em metros: x, y em planta, z altura)
  const views = [
    { id: 'aerea', title: 'Maquete — vista geral sudoeste', pos: [-6.2, 15.5, 20.5], at: [9.3, 6.2, -0.4], fov: 38, ceiling: false },
    { id: 'aerea-ne', title: 'Maquete — vista nordeste', pos: [25.5, -8.5, 16], at: [8.8, 6.8, -0.5], fov: 38, ceiling: false },
    { id: 'galeria', title: 'Galeria — eixo de circulação', pos: [7.1, 8.15, 1.6], at: [W, 8.15, 1.45], fov: 60, ceiling: true },
    { id: 'recepcao', title: 'Recepção — Grupo VEX', pos: [5.0, 12.7, 1.75], at: [2.2, 7.6, 1.5], fov: 68, ceiling: true },
    { id: 'ecossistema', title: 'Recepção — as marcas do ecossistema', pos: [5.6, 10.9, 1.75], at: [0, 10.2, 1.6], fov: 54, ceiling: true },
    { id: 'marca-agro', title: 'Recepção — parede do AGROVEX', pos: [2.2, 10.6, 1.65], at: [6.6, 11.35, 1.4], fov: 52, ceiling: true },
    { id: 'ceo', title: 'Sala do CEO', pos: [5.4, 3.95, 1.6], at: [0.6, 1.5, 1.1], fov: 66, ceiling: true },
    { id: 'operacoes', title: 'Centro de Operações', pos: [6.0, 6.75, 1.95], at: [12.0, 2.75, 1.25], fov: 68, ceiling: true },
    { id: 'painel', title: 'Centro de Operações — telão', pos: [6.55, 3.75, 1.75], at: [12.35, 3.78, 1.5], fov: 58, ceiling: true },
    { id: 'reuniao', title: 'Sala de reunião', pos: [7.0, 10.45, 1.7], at: [11.53, 11.0, 1.25], fov: 64, ceiling: true },
    { id: 'agrovex', title: 'Sala do AGROVEX', pos: [2.95, 7.2, 1.75], at: [0.5, 4.75, 1.2], fov: 74, ceiling: true },
    { id: 'degrau', title: 'Sala do Degrau', pos: [5.45, 7.2, 1.75], at: [3.3, 5.1, 1.2], fov: 74, ceiling: true },
    { id: 'combinae', title: 'Sala da COMBINAÊ', pos: [15.4, 0.35, 1.75], at: [12.9, 2.75, 1.15], fov: 68, ceiling: true },
    { id: 'aura', title: 'Sala da Aura Beauté', pos: [18.35, 0.35, 1.75], at: [15.9, 2.7, 1.15], fov: 68, ceiling: true },
    { id: 'copa', title: 'Copa e convivência', pos: [12.85, 7.15, 1.6], at: [18.2, 4.3, 1.1], fov: 70, ceiling: true },
    { id: 'jogos', title: 'Sala de jogos e descompressão', pos: [18.2, 9.4, 1.65], at: [15.3, 12.7, 0.95], fov: 74, ceiling: true },
    { id: 'wc', title: 'WC feminino acessível', pos: [12.65, 9.05, 1.6], at: [12.85, 12.9, 1.0], fov: 74, ceiling: true },
  ];

  root.VEX_MODEL = { H, DOOR_H, FORRO, plate, axesX, axesY, columns, rooms, noise, walls, furniture: F, wallItems: WI, lights, views, eco: { logos: eco.slice(0, 6), produto: 'agrovex' } };
})(typeof window !== 'undefined' ? window : globalThis);
