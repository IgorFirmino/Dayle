/* ==========================================================
   Eventos: navegação, digitação e cliques
   ========================================================== */

// Muda o estado (aba, departamento, data) e redesenha
const vai = (x) => {
  Object.assign(S, x);
  arma = '';
  if (x.a) ls.s('daily-area', x.a);
  if (x.d) assina();
  draw();
};

// Avança ou volta n dias
const anda = (n) => {
  const d = mk(S.d);
  d.setDate(d.getDate() + n);
  vai({ d: iso(d) });
};

// ---------- Cabeçalho ----------
$('ant').onclick = () => anda(-1);
$('prox').onclick = () => anda(1);
$('hoje').onclick = () => vai({ d: hoje() });
$('dia').onchange = (e) => (/^20\d\d-/.test(e.target.value) ? vai({ d: e.target.value }) : draw());

$('nav').onclick = (e) => {
  const v = e.target.dataset.v;
  if (v) {
    vai({ v });
    scrollTo(0, 0);
  }
};

$('bsave').onclick = salvaDia;

// ---------- Digitação ----------
$('main').addEventListener('input', (e) => {
  const t = e.target;
  const k = t.dataset.k;
  if (!k) return;

  const dk = t.dataset.dk || chave();
  let v = t.value;

  if (t.dataset.num) {
    v = num(v, t.dataset.num === 'd');
    const invalido = v !== v; // NaN
    t.setAttribute('aria-invalid', invalido);
    t.style.borderColor = invalido ? '#ff6f59' : '';
    if (invalido) {
      if (S.D[dk]) delete S.D[dk][k];
      guarda();
      info('Digite só número, sem letras ou sinal.');
      return;
    }
  }

  poe(dk, k, v);
  totais();

  if (k === 'resp') {
    document
      .querySelectorAll('[data-resp]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.resp === v));
  }
});

$('main').addEventListener('change', (e) => {
  const t = e.target;

  // Descarta valor inválido ao sair do campo
  if (t.getAttribute('aria-invalid') === 'true') {
    t.value = mostra(cur(t.dataset.k));
    t.removeAttribute('aria-invalid');
    t.style.borderColor = '';
    aviso('Valor inválido descartado. Use só número, zero ou maior.', 5000);
    totais();
  }

  // Renomear item de lista
  if (t.dataset.ren) {
    const n = t.value.trim();
    const x = DB.itens[t.dataset.ren];
    if (!n) {
      t.value = x.nome;
    } else if (n !== x.nome) {
      grava(() => store.merge('itens/' + t.dataset.ren, { nome: n })).then(
        (o) => o && aviso('Nome alterado.', 3000)
      );
    }
  }
});

// Enter: adiciona item ou pula para o próximo campo numérico
$('main').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;

  if (e.target.dataset.add) {
    e.preventDefault();
    addItem(e.target.id);
    return;
  }

  const l = [...$('main').querySelectorAll('.stp input')];
  const i = l.indexOf(e.target);
  if (i >= 0) {
    e.preventDefault();
    (l[i + 1] || $('f-des')).focus();
    l[i + 1]?.select();
  }
});

// ---------- Cliques ----------
$('main').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const q = b.dataset;

  // Trocar de departamento
  if (q.a) {
    vai({ a: q.a });
    return;
  }

  // Botões − e +
  if (q.st) {
    const i = $('f-' + q.k);
    const v = num(i.value, 1) || 0;
    i.value = mostra(Math.max(0, Math.round((v + +q.st) * 100) / 100));
    i.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }

  // Escolher responsável
  if (q.resp) {
    poe(chave(), 'resp', q.resp);
    $('f-resp').value = q.resp;
    document.querySelectorAll('[data-resp]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    totais();
    return;
  }

  // Escolher status do dia
  if (q.status) {
    poe(chave(), 'status', q.status);
    document.querySelectorAll('[data-status]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    totais();
    return;
  }

  // Repetir último valor
  if (q.rep) {
    poe(chave(), q.rep, +q.x);
    draw();
    return;
  }

  // Preencher vazios com 0
  if ('zero' in q) {
    for (const f of area().f) {
      if (f.t === 'n' && cur(f.k) == null) poe(chave(), f.k, 0);
    }
    draw();
    return;
  }

  // Adicionar item a uma lista
  if (q.addb) {
    addItem(q.addb);
    return;
  }

  // Coleções: novo, cancelar, editar, excluir, salvar
  if (q.cn) {
    S.ed[q.cn] = '';
    draw();
    $('n-' + q.cn + '-' + COL[q.cn].f[0][0]).focus();
    return;
  }

  if (q.cx) {
    delete S.ed[q.cx];
    delete S.D['novo|' + q.cx];
    guarda();
    draw();
    return;
  }

  if (q.ce) {
    S.ed[q.ce] = q.id;
    S.D['novo|' + q.ce] = { ...DB[q.ce][q.id] };
    draw();
    $('n-' + q.ce + '-' + COL[q.ce].f[0][0]).focus();
    return;
  }

  if (q.cd) {
    // Primeiro clique arma, segundo confirma
    if (arma !== q.cd + q.id) {
      arma = q.cd + q.id;
      draw();
      return;
    }
    arma = '';
    if (await grava(() => store.del(q.cd + '/' + q.id))) draw();
    return;
  }

  if (q.cs) {
    const c = q.cs;
    const C = COL[c];
    const o = {};
    for (const [n] of C.f) o[n] = $('n-' + c + '-' + n).value.trim();

    const m = C.req.find((n) => !o[n]);
    if (m) {
      aviso('Preencha: ' + C.f.find((f) => f[0] === m)[1] + '.', 5000);
      $('n-' + c + '-' + m).focus();
      return;
    }

    const id = S.ed[c] || novoId();
    if (c === 'reclamacoes') o.area = S.a;

    if (await grava(() => store.merge(c + '/' + id, o))) {
      delete S.ed[c];
      delete S.D['novo|' + c];
      guarda();
      aviso(C.t + ' salva.', 3000);
      draw();
    }
    return;
  }

  // Remover item de lista (primeiro clique arma, segundo confirma)
  if (q.tira) {
    if (arma !== q.tira) {
      arma = q.tira;
      draw();
      return;
    }
    arma = '';
    if (await grava(() => store.merge('itens/' + q.tira, { ativo: false }))) draw();
    return;
  }

  // Salvar metas
  if (b.id === 'smeta') {
    const ks = Object.keys(S.D).filter((k) => /^(metas|config)\|/.test(k));
    if (!ks.length) {
      aviso('Nada mudou nas metas.', 3000);
      return;
    }
    const ok = await grava(async () => {
      for (const k of ks) await store.merge(k.replace('|', '/'), S.D[k]);
    });
    if (ok) {
      ks.forEach((k) => delete S.D[k]);
      guarda();
      aviso('Metas salvas.', 3000);
      draw();
    }
    return;
  }

  // Copiar resumo
  if (b.id === 'copia') {
    const t = resumo();
    try {
      await navigator.clipboard.writeText(t);
      b.textContent = 'Resumo copiado';
    } catch {
      const r = $('res');
      r.hidden = false;
      r.value = t;
      r.focus();
      r.select();
    }
    return;
  }

  // Baixar CSV do mês
  if (b.id === 'csv') {
    try {
      await dl.save({ filename: `Daily_${mes()}.csv`, data: csv() });
    } catch (x) {
      if (x?.code !== 'declined') {
        aviso('Não foi possível baixar aqui. Abra no navegador do computador.', 6000);
      }
    }
  }
});
