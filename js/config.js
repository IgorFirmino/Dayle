/* ==========================================================
   Configuração: departamentos, indicadores, listas e coleções
   ========================================================== */

// Tipos de campo:
//   n = número        g = grupo (soma de itens de uma lista)
//   d = decimal (SLA) r = reclamações (contagem automática)
//   p = planejamento estratégico
const N = (k, l, x) => ({ t: 'n', k, l, ...x });
const G = (k, l, lista, x) => ({ t: 'g', k, l, lista, ...x });

// Campos comuns de Acompanhamento e Pronta Resposta
const op = (n, tot, meta, k4, l4, m4) => [
  G('tot', `${n}.1 ${tot}`, 'cliente', { meta, ano: 1 }),
  { t: 'd', k: 'sla', l: `${n}.3 Média SLA`, meta: 'sla' + n },
  N('n4', `${n}.4 ${l4}`, { meta: m4 }),
  N('sol', `${n}.5 Solicitações`),
  N('nat', 'Não atendidas', { de: 'sol', sub: 1, r: 'Não atendimento' }),
  { t: 'r', k: 'rec', l: `${n}.6 Reclamações de clientes` },
  G('sin', `${n}.7 Sinistros`, 'cliente', { ano: 1 }),
];

// Efetivo previsto + faltas (gera o absenteísmo)
const efet = (n) => [
  N('efe', `${n} Efetivo previsto`, { rep: 1 }),
  N('fal', 'Faltas', { de: 'efe', sub: 1, r: 'Absenteísmo' }),
];

// ---------- Departamentos ----------
const AR = [
  {
    id: 'parada',
    n: 'Parada Segura',
    f: [
      G('par', '1.1 Paradas', 'parada'),
      N('aud', '1.2 Auditorias realizadas'),
      N('nc', 'Não conformidades', { sub: 1 }),
      ...efet('1.3'),
      { t: 'p', k: 'plano', l: '1.4 Planejamento estratégico' },
      G('ft', '1.5 FT', 'ft', { ano: 1 }),
    ],
  },
  {
    id: 'desktop',
    n: 'Desktop',
    f: [
      N('ron', '2.1 Rondas'),
      N('ala', '2.2 Alarmes'),
      N('que', '2.3 Quedas de sinal'),
      ...efet('2.4'),
      N('pr', '2.5 Pronta Resposta'),
      G('ft', '2.6 FT', 'ft', { ano: 1 }),
    ],
  },
  {
    id: 'prysmian',
    n: 'Prysmian',
    f: [],
  },
  {
    id: 'acomp',
    n: 'Acompanhamento',
    f: op(4, 'Total de acompanhamentos', 'acomp', 'n4', 'Pernoites', 'pern'),
  },
  {
    id: 'pr',
    n: 'Pronta Resposta',
    f: op(5, 'Total de PRs', 'prs', 'n4', 'Novos agentes captados'),
  },
];

// ---------- Listas editáveis: [título, nome no singular] ----------
const LI = {
  cliente: ['Clientes', 'cliente'],
  parada: ['Tipos de parada', 'tipo de parada'],
  ft: ['Motivos de FT', 'motivo de FT'],
};

// ---------- Situações e cores ----------
const SIT = ['Aberta', 'Em andamento', 'Concluída'];

const SC = {
  Normal: 'ok',
  Atenção: 'wa',
  Crítico: 'er',
  Aberta: 'er',
  'Em andamento': 'wa',
  Concluída: 'ok',
  Sim: 'ok',
  Não: 'er',
};

// ---------- Coleções com cadastro (campo: [chave, rótulo, tipo]) ----------
const COL = {
  reclamacoes: {
    t: 'Reclamação',
    f: [
      ['data', 'Data', 'date'],
      ['cli', 'Cliente', 'cli'],
      ['txt', 'Reclamação', 'area'],
      ['prov', 'Providência', 'area'],
      ['sit', 'Situação', SIT],
    ],
    req: ['data', 'cli', 'txt'],
  },
  pendencias: {
    t: 'Pendência',
    f: [
      ['acao', 'Ação', 'area'],
      ['resp', 'Responsável', 'text'],
      ['prazo', 'Prazo', 'date'],
      ['sit', 'Situação', SIT],
    ],
    req: ['acao'],
  },
  reunioes: {
    t: 'Reunião',
    f: [
      ['data', 'Data da reunião', 'date'],
      ['ata', 'ATA enviada?', ['Não', 'Sim']],
    ],
    req: ['data'],
  },
};
