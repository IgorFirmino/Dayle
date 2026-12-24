/* ==========================================================
   Desenho da tela, avisos e gravação
   ========================================================== */

let dl = null; // recurso de downloads (para o CSV)

// Redesenha a aba atual, mantendo o foco onde estava
function draw() {
  const f = document.activeElement?.id;
  sujo = false;
  $('dia').value = S.d;

  $('nav')
    .querySelectorAll('button')
    .forEach((b) =>
      b.dataset.v === S.v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')
    );

  $('save').hidden = S.v !== 'form' || !carregou();
  if (!carregou()) return;

  $('main').innerHTML = S.v === 'form' ? vForm() : S.v === 'painel' ? vPainel() : vAjustes();
  totais();

  if (f && $('main').contains($(f))) $(f).focus({ preventScroll: true });
}

// O usuário está digitando em algum campo?
const digitando = () => {
  const e = document.activeElement;
  return e && $('main').contains(e) && /INPUT|TEXTAREA|SELECT/.test(e.tagName);
};

// Chegaram dados novos: não redesenha no meio da digitação
function chegou() {
  if (digitando()) {
    sujo = true;
    const d = $('deps');
    if (d) d.innerHTML = deps();
    totais();
  } else {
    draw();
  }
}

const carregou = () => Object.keys(DB).every((c) => pronto[c]);

// Redesenha quando o usuário sai do campo (ou solta o dedo/mouse)
let apertando = false;

$('main').addEventListener('focusout', () =>
  setTimeout(() => {
    if (sujo && !digitando() && !apertando) draw();
  }, 60)
);

addEventListener('pointerdown', () => (apertando = true), true);

addEventListener(
  'pointerup',
  () =>
    setTimeout(() => {
      apertando = false;
      if (sujo && !digitando()) draw();
    }, 80),
  true
);

addEventListener('pointercancel', () => (apertando = false), true);

// ---------- Avisos ----------
let tm;
let fixo = ''; // aviso que volta depois dos temporários

const aviso = (t, ms) => {
  clearTimeout(tm);
  $('msg').hidden = !t;
  $('msg').firstElementChild.textContent = t || '';
  if (t && ms) {
    tm = setTimeout(() => {
      $('msg').hidden = true;
      if (fixo) aviso(fixo);
    }, ms);
  }
};

const guarda = () => ls.s('daily-rascunho', S.D);

const erro = (e) => {
  console.error(e);
  let t;
  if (e?.code === 'invalid_argument') {
    t = 'Não foi salvo. Seu acesso pode ser só de leitura: peça permissão de Colaborador a quem compartilhou.';
  } else if (e?.code === 'quota_exceeded') {
    t = 'Não foi salvo: o armazenamento está cheio.';
  } else {
    t = 'Não foi salvo. Confira a internet e tente de novo. O que você digitou continua aqui.';
  }
  aviso(t, 12000);
};

// ---------- Gravação ----------

// Executa uma gravação, bloqueando cliques repetidos
async function grava(fn) {
  if (!store) {
    aviso('Os dados ainda não estão disponíveis para salvar.', 6000);
    return false;
  }
  if (ro) {
    aviso('Seu acesso é só de leitura.', 6000);
    return false;
  }
  if (ocup) return false;

  ocup = true;
  totais();
  try {
    await fn();
    return true;
  } catch (e) {
    erro(e);
    return false;
  } finally {
    ocup = false;
    totais();
  }
}

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Guarda um valor no rascunho
function poe(dk, k, v) {
  (S.D[dk] ??= {})[k] = v;
  guarda();
}

// Converte texto em número (aceita vírgula). Retorna NaN se inválido
const num = (s, d) => {
  s = s.trim().replace(',', '.');
  if (!s) return null;
  const n = +s;
  return isFinite(n) && n >= 0 && (d || Number.isInteger(n)) ? n : NaN;
};

// Salva o Daily do departamento atual
async function salvaDia() {
  const a = area();
  const k = chave();
  const d = S.d;
  const dr = { ...S.D[k] };
  const o = { ...dia(a.id, d), ...dr };

  // Validações
  if (!o.resp?.trim()) {
    aviso('Informe quem está preenchendo.', 6000);
    $('f-resp').focus();
    return;
  }
  if (!o.status) {
    aviso('Marque o status do dia.', 6000);
    document.querySelector('[data-status]').focus();
    return;
  }
  for (const f of a.f) {
    if (f.de && o[f.k] != null && o[f.de] != null && o[f.k] > o[f.de]) {
      const base = a.f
        .find((x) => x.k === f.de)
        .l.replace(/^\d\.\d /, '')
        .toLowerCase();
      aviso(`${f.l} não pode ser maior que ${base}.`, 8000);
      $('f-' + f.k).focus();
      return;
    }
  }

  dr.resp = o.resp.trim();
  dr.em = new Date().toISOString();

  const m = mes(d);
  const pk = 'plano|' + m;
  const pl = a.id === 'parada' && S.D[pk] && { ...S.D[pk] };

  const ok = await grava(async () => {
    await store.merge('dias/' + m + '_' + a.id, {
      area: a.id,
      mes: m,
      ano: ano(d),
      d: { [d.slice(8)]: dr },
    });
    if (pl) await store.merge('plano/' + m, pl);
  });

  if (ok) {
    limpa(k, dr);
    if (pl) limpa(pk, pl);
    guarda();
    aviso(`Daily de ${a.n} salvo.`, 4000);
    draw();
  }
}

// Tira do rascunho o que já foi enviado
function limpa(k, enviado) {
  const x = S.D[k];
  if (!x) return;
  for (const c in x) {
    if (x[c] === enviado[c] || c === 'resp') delete x[c];
  }
  if (!Object.keys(x).length) delete S.D[k];
}

// Adiciona um item a uma lista (ou reativa um removido)
async function addItem(id) {
  const e = $(id);
  const n = e.value.trim();
  const t = e.dataset.add;
  const ar = e.dataset.ar || '';

  if (!n) {
    e.focus();
    return;
  }

  const ex = itens(t, ar).find((x) => x.nome.toLowerCase() === n.toLowerCase());
  if (ex && ex.ativo !== false) {
    aviso(`"${n}" já está na lista.`, 5000);
    return;
  }

  const ord = itens(t, ar).reduce((m, x) => Math.max(m, x.ordem || 0), 0) + 1;

  const ok = await grava(() =>
    ex
      ? store.merge('itens/' + ex.id, { ativo: true })
      : store.merge('itens/' + novoId(), { tipo: t, area: ar, nome: n, ordem: ord, ativo: true })
  );

  if (ok) {
    e.value = '';
    draw();
    $(id)?.focus();
  }
}
