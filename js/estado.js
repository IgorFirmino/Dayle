/* ==========================================================
   Estado da aplicação e consultas aos dados
   ========================================================== */

// Dados vindos do banco, por coleção
const DB = {
  dias: {},
  itens: {},
  reclamacoes: {},
  pendencias: {},
  reunioes: {},
  metas: {},
  plano: {},
  config: {},
};

// Quais coleções já chegaram
const pronto = {};

// Estado da tela:
//   v = aba atual, a = departamento, d = data,
//   D = rascunhos não salvos, ed = registros em edição
let S = {
  v: 'form',
  a: ls.g('daily-area') || 'parada',
  d: hoje(),
  D: ls.g('daily-rascunho') || {},
  ed: {},
};

let store = null; // banco (local ou remoto)
let ro = false;   // acesso só de leitura
let ocup = false; // salvando
let sujo = false; // chegaram dados enquanto o usuário digitava
let arma = '';    // botão de exclusão aguardando confirmação

// ---------- Atalhos ----------
const area = () => AR.find((a) => a.id === S.a);
const mes = (d = S.d) => d.slice(0, 7);
const ano = (d = S.d) => d.slice(0, 4);
const im = () => mes() + '-01';
const ia = () => ano() + '-01-01';
const un = () => DB.config.geral?.un || 'min';
const chave = () => S.d + '|' + S.a;

// Registro de um departamento num dia
const dia = (a, d) => DB.dias[mes(d) + '_' + a]?.d?.[d.slice(8)] || {};

// Itens de uma lista (clientes, responsáveis, etc.), ordenados
const itens = (t, ar) =>
  Object.entries(DB.itens)
    .filter(([, x]) => x.tipo === t && (!ar || x.area === ar))
    .map(([id, x]) => ({ id, ...x }))
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0) || a.nome.localeCompare(b.nome));

const ativos = (t, ar) => itens(t, ar).filter((x) => x.ativo !== false);

const lista = (c) => Object.entries(DB[c]).map(([id, x]) => ({ id, ...x }));

// Quantidade de reclamações de um departamento num período
const nrec = (a, i, f) =>
  lista('reclamacoes').filter((r) => r.area === a && r.data >= i && r.data <= f).length;

// Valor de um campo; para grupos, soma os itens
const val = (o, f) => {
  if (f.t !== 'g') return o[f.k] ?? null;
  const v = Object.keys(o).filter((k) => k.startsWith(f.k + '.') && o[k] != null);
  return v.length ? v.reduce((s, k) => s + o[k], 0) : null;
};

// Percorre todos os dias de um departamento num período
function cada(a, ini, fim, fn) {
  for (const m of Object.values(DB.dias)) {
    if (m.area !== a) continue;
    for (const [k, o] of Object.entries(m.d || {})) {
      const d = m.mes + '-' + k;
      if (d >= ini && d <= fim) fn(o, d);
    }
  }
}

const soma = (a, f, ini, fim) => {
  let s = 0;
  cada(a, ini, fim, (o) => {
    s += typeof f === 'string' ? o[f] || 0 : val(o, f) || 0;
  });
  return s;
};

const media = (a, k, ini, fim) => {
  const v = [];
  cada(a, ini, fim, (o) => {
    if (o[k] != null) v.push(o[k]);
  });
  return v.length ? v.reduce((x, y) => x + y) / v.length : null;
};

// Metas do mês e do ano
const meta = (k) => (k ? DB.metas[mes()]?.[k] ?? null : null);
const metaA = (k) => DB.metas[ano()]?.[k] ?? null;

// Campos obrigatórios que faltam
const falta = (a, o) => {
  const r = [];
  if (!o.resp) r.push('responsável');
  if (!o.status) r.push('status');
  for (const f of a.f) {
    if ((f.t === 'n' || f.t === 'd') && o[f.k] == null) {
      r.push(f.l.replace(/^\d\.\d /, ''));
    }
  }
  return r;
};

// Situação do preenchimento: [texto, cor]
const estado = (a, d) => {
  const o = dia(a.id, d);
  if (!o.em) return ['Pendente', 'er'];
  return falta(a, o).length ? ['Incompleto', 'wa'] : ['Preenchido', 'ok'];
};

const tag = (t, c) => `<span class="tag ${c || ''}">${esc(t)}</span>`;
