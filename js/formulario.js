/* ==========================================================
   Aba "Preencher": formulário do dia
   ========================================================== */

// Valor atual de um campo: rascunho, senão o que está salvo
const cur = (k) => {
  const dr = S.D[chave()];
  return dr && k in dr ? dr[k] : dia(S.a, S.d)[k] ?? null;
};

const mostra = (v) => (v == null ? '' : String(v).replace('.', ','));

// Campo numérico com botões − e +
const inp = (k, n, dec) =>
  `<div class="stp">` +
  `<button data-st="-1" data-k="${esc(k)}" aria-label="Diminuir ${esc(n)}" tabindex="-1">−</button>` +
  `<input id="f-${esc(k)}" data-k="${esc(k)}" data-num="${dec ? 'd' : 'i'}" inputmode="${dec ? 'decimal' : 'numeric'}" autocomplete="off" aria-label="${esc(n)}" value="${esc(mostra(cur(k)))}">` +
  `<button data-st="1" data-k="${esc(k)}" aria-label="Aumentar ${esc(n)}" tabindex="-1">+</button>` +
  `</div>`;

const linha = (l, c, x = '', h = '') =>
  `<div class="row ${x}"><div>${esc(l)}${h}</div>${c}</div>`;

// Último valor preenchido antes da data atual
const ultimo = (k) => {
  let b = '';
  let v = null;
  cada(S.a, '0000', S.d, (o, d) => {
    if (d < S.d && d > b && o[k] != null) {
      b = d;
      v = o[k];
    }
  });
  return v;
};

// Desenha um campo conforme o tipo
function campo(f) {
  // Número
  if (f.t === 'n') {
    const u = f.rep ? ultimo(f.k) : null;
    const repetir =
      u != null && cur(f.k) == null
        ? `<br><button class="lnk" data-rep="${f.k}" data-x="${u}">Repetir último: ${nf(u)}</button>`
        : '';
    return linha(f.l, inp(f.k, f.l), f.sub ? 'sub' : '', repetir);
  }

  // Decimal (média SLA)
  if (f.t === 'd') {
    return linha(`${f.l} (${un()})`, inp(f.k, f.l, 1));
  }

  // Reclamações (contagem automática)
  if (f.t === 'r') {
    return linha(
      f.l,
      `<b>${nrec(S.a, S.d, S.d)}</b>`,
      '',
      '<small>Contagem automática das reclamações abaixo</small>'
    );
  }

  // Planejamento estratégico (vale para o mês)
  if (f.t === 'p') {
    const k = 'plano|' + mes();
    const p = { ...DB.plano[mes()], ...S.D[k] };
    const campos = [
      ['nome', 'Ação', 'text'],
      ['prev', '% previsto'],
      ['real', '% realizado'],
    ]
      .map(
        ([c, l, t]) =>
          `<label>${l}<input id="p-${c}" data-dk="${k}" data-k="${c}" ${t ? 'maxlength="120"' : 'data-num="d" inputmode="decimal"'} autocomplete="off" value="${esc(mostra(p[c]))}"></label>`
      )
      .join('');

    return (
      `<div class="row" style="grid-template-columns:1fr">` +
      `<div>${f.l}<small>Vale para o mês ${mes().slice(5)}/${ano()}. Salva junto com o Daily.</small></div>` +
      `<div class="g2">${campos}</div>` +
      `</div>`
    );
  }

  // Grupo: total + uma linha por item da lista + campo para adicionar
  const usados = Object.keys(dia(S.a, S.d))
    .filter((k) => k.startsWith(f.k + '.'))
    .map((k) => k.slice(f.k.length + 1));
  const it = itens(f.lista).filter((x) => x.ativo !== false || usados.includes(x.id));

  return (
    linha(f.l, `<b id="t-${f.k}">0</b>`, 'tot', '<small>Total somado sozinho. Preencha só onde houve.</small>') +
    it.map((x) => linha(x.nome, inp(f.k + '.' + x.id, f.l + ' ' + x.nome), 'sub')).join('') +
    `<div class="add">` +
    `<input id="add-${f.k}" data-add="${f.lista}" maxlength="60" autocomplete="off" placeholder="Novo ${LI[f.lista][1]}" aria-label="Novo ${LI[f.lista][1]}">` +
    `<button data-addb="add-${f.k}">Adicionar</button>` +
    `</div>`
  );
}

// Lista de registros (reclamações, reuniões, pendências) com formulário
function coll(c, filtro, extra) {
  const C = COL[c];
  const k = 'novo|' + c;
  const ed = S.ed[c];
  const dr = S.D[k] || {};
  const rs = lista(c)
    .filter(filtro)
    .sort((a, b) => (b.data || b.prazo || '').localeCompare(a.data || a.prazo || ''));

  const fld = ([n, l, t]) => {
    const v = dr[n] ?? (n === 'data' ? S.d : '');
    const at = `id="n-${c}-${n}" data-dk="${k}" data-k="${n}"`;

    if (t === 'area') {
      return `<label>${l}<textarea ${at} maxlength="400">${esc(v)}</textarea></label>`;
    }

    if (t === 'cli' || Array.isArray(t)) {
      const o = t === 'cli' ? ativos('cliente').map((x) => x.nome) : t;
      if (t === 'cli' && v && !o.includes(v)) o.push(v);
      const vazio = t === 'cli' ? '<option value="">Escolha</option>' : '';
      const opcoes = o
        .map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`)
        .join('');
      return `<label>${l}<select ${at}>${vazio}${opcoes}</select></label>`;
    }

    return `<label>${l}<input type="${t}" ${at} maxlength="80" autocomplete="off" value="${esc(v)}"></label>`;
  };

  const form =
    ed !== undefined
      ? `<div class="box">` +
        `<div class="g2">${C.f.map(fld).join('')}</div>` +
        `<div class="act">` +
        `<button class="pri" data-cs="${c}">Salvar ${C.t.toLowerCase()}</button>` +
        `<button data-cx="${c}">Cancelar</button>` +
        `</div>` +
        `</div>`
      : `<button data-cn="${c}">Adicionar ${C.t.toLowerCase()}</button>`;

  const registros = rs
    .map(
      (r) =>
        `<div class="rec">${extra(r)}` +
        `<div class="act" style="margin-top:4px">` +
        `<button data-ce="${c}" data-id="${esc(r.id)}">Editar</button>` +
        `<button data-cd="${c}" data-id="${esc(r.id)}">${arma === c + r.id ? 'Confirmar exclusão' : 'Excluir'}</button>` +
        `</div>` +
        `</div>`
    )
    .join('');

  return registros + form;
}

// ---------- Cartões dos registros ----------
const recCard = (r) =>
  `<p>${tag(r.sit || 'Aberta', SC[r.sit || 'Aberta'])} <b>${esc(r.cli)}</b> · ${br(r.data)}</p>` +
  `<p>${esc(r.txt)}</p>` +
  (r.prov ? `<p class="hint">Providência: ${esc(r.prov)}</p>` : '');

const atras = (r) => r.prazo && r.prazo < hoje() && r.sit !== 'Concluída';

const penCard = (r) =>
  `<p>${tag(r.sit || 'Aberta', SC[r.sit || 'Aberta'])} ${atras(r) ? tag('Atrasada', 'er') : ''} <b>${esc(r.acao)}</b></p>` +
  `<p class="hint">${esc(r.resp || 'Sem responsável')} · prazo ${br(r.prazo)}</p>`;

const reuCard = (r) =>
  `<p><b>${br(r.data)}</b> ` +
  (r.data > hoje() ? tag('Próxima') : tag('ATA enviada: ' + (r.ata || 'Não'), SC[r.ata || 'Não'])) +
  `</p>`;

// Botões dos departamentos
const deps = () =>
  `<div class="deps">` +
  AR.map((a) => {
    const e = estado(a, S.d);
    return `<button data-a="${a.id}" aria-pressed="${a.id === S.a}">${a.n}${tag(...e)}</button>`;
  }).join('') +
  `</div>`;

// ---------- Tela do formulário ----------
function vForm() {
  const a = area();
  const rs = ativos('resp', a.id);
  const r = cur('resp') || '';
  const st = cur('status');

  const chips = rs.length
    ? `<div class="chips">` +
      rs
        .map((x) => `<button data-resp="${esc(x.nome)}" aria-pressed="${x.nome === r}">${esc(x.nome)}</button>`)
        .join('') +
      `</div>`
    : '';

  const quem =
    `<section><h2>Quem está preenchendo?</h2>${chips}` +
    `<input id="f-resp" data-k="resp" maxlength="60" autocomplete="off" placeholder="Nome do responsável" aria-label="Nome do responsável" value="${esc(r)}">` +
    `</section>`;

  const comoFoi =
    `<section><h2>Como foi o dia?</h2><div class="st">` +
    ['Normal', 'Atenção', 'Crítico']
      .map((x) => `<button class="${SC[x]}" data-status="${x}" aria-pressed="${st === x}">${x}</button>`)
      .join('') +
    `</div></section>`;

  const numeros = a.f.length
    ? `<section><h2>Números do dia</h2>${a.f.map(campo).join('')}` +
      `<div class="act"><button data-zero>Preencher vazios com 0</button></div>` +
      `</section>`
    : '';

  const recados =
    `<section><h2>Recados</h2><div class="g2">` +
    `<label>Destaque do dia<textarea id="f-des" data-k="des" maxlength="300">${esc(cur('des') || '')}</textarea></label>` +
    `<label>Decisão ou apoio da diretoria, se houver<textarea id="f-dec" data-k="dec" maxlength="300">${esc(cur('dec') || '')}</textarea></label>` +
    `</div></section>`;

  const reclamacoes =
    a.id === 'acomp' || a.id === 'pr'
      ? `<section><h2>Reclamações de clientes</h2>` +
        `<p class="hint">Do dia ${br(S.d)} e as que ainda não foram concluídas.</p>` +
        coll('reclamacoes', (x) => x.area === a.id && (x.data === S.d || x.sit !== 'Concluída'), recCard) +
        `</section>`
      : '';

  const prysmian =
    a.id === 'prysmian'
      ? `<section><h2>3.1 Reunião quinzenal</h2>` +
        `<p class="hint">Cadastre também a próxima reunião.</p>` +
        coll('reunioes', () => 1, reuCard) +
        `</section>` +
        `<section><h2>Pendências da ATA</h2>${coll('pendencias', () => 1, penCard)}</section>`
      : '';

  return [
    `<div id="deps">${deps()}</div>`,
    quem,
    comoFoi,
    numeros,
    recados,
    reclamacoes,
    prysmian,
  ].join('\n');
}

// Atualiza totais dos grupos e a barra de salvar
function totais() {
  if (S.v !== 'form') return;

  for (const f of area().f) {
    if (f.t === 'g') {
      const o = { ...dia(S.a, S.d), ...S.D[chave()] };
      const e = $('t-' + f.k);
      if (e) e.textContent = nf(val(o, f) || 0);
    }
  }

  const o = dia(S.a, S.d);
  const dr = temRasc();
  const b = $('bsave');
  b.textContent = dr || !o.em ? 'Salvar Daily' : 'Salvo';
  b.disabled = ro || ocup || !store || S.d > hoje() || (!dr && !!o.em);
  b.style.opacity = b.disabled ? 0.55 : 1;

  const ft = o.em ? falta(area(), o) : [];

  if (ro) {
    info('Você pode ver, mas não preencher.');
  } else if (S.d > hoje()) {
    info('Data futura: ainda não dá para preencher.');
  } else if (dr) {
    info(`${area().n}, ${diaTxt(S.d)}: há dados não salvos`);
  } else if (o.em) {
    const quando = new Date(o.em).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const faltam = ft.length ? ' Falta: ' + ft.join(', ') + '.' : '';
    info(`Salvo por ${o.resp || '–'} em ${quando}.${faltam}`);
  } else {
    info(`${area().n}, ${diaTxt(S.d)}`);
  }
}

const info = (t) => ($('sinfo').textContent = t);

// Há rascunho não salvo para o dia/departamento atual?
const temRasc = () =>
  !!(
    Object.keys(S.D[chave()] || {}).length ||
    (S.a === 'parada' && Object.keys(S.D['plano|' + mes()] || {}).length)
  );
