/* ==========================================================
   Aba "Painel": resumo do dia, totais do mês e do ano
   ========================================================== */

// Linhas da tabela de um departamento
function linhas(a) {
  const o = dia(a.id, S.d);
  const L = [];

  for (const f of a.f) {
    // Planejamento estratégico
    if (f.t === 'p') {
      const p = DB.plano[mes()] || {};
      L.push({ l: f.l + (p.nome ? ': ' + p.nome : ''), pl: p });
      continue;
    }

    // Reclamações
    if (f.t === 'r') {
      L.push({
        l: f.l,
        d: nrec(a.id, S.d, S.d),
        m: nrec(a.id, im(), S.d),
      });
      continue;
    }

    // Média SLA
    if (f.t === 'd') {
      L.push({
        l: `${f.l} (${un()})`,
        d: o[f.k] ?? null,
        m: media(a.id, f.k, im(), S.d),
        dec: 1,
        alvo: meta(f.meta),
      });
      continue;
    }

    // Número ou grupo
    L.push({
      l: f.l,
      b: f.t === 'g',
      d: val(o, f),
      m: soma(a.id, f, im(), S.d),
      y: f.ano ? soma(a.id, f, ia(), S.d) : undefined,
      mm: meta(f.meta),
      ma: f.t === 'g' && f.meta ? metaA(f.meta) : null,
    });

    // Taxa (absenteísmo, não atendimento)
    if (f.r) {
      const t = soma(a.id, f.de, im(), S.d);
      L.push({
        l: f.r,
        p: 1,
        b: 1,
        d: o[f.de] ? (o[f.k] || 0) / o[f.de] : null,
        m: t ? soma(a.id, f.k, im(), S.d) / t : null,
      });
    }

    // Itens do grupo
    if (f.t === 'g') {
      for (const x of itens(f.lista)) {
        const k = f.k + '.' + x.id;
        const m = soma(a.id, k, im(), S.d);
        const y = soma(a.id, k, ia(), S.d);
        if (m || y || o[k]) {
          L.push({ l: x.nome, s: 1, d: o[k] ?? null, m, y: f.ano ? y : undefined });
        }
      }
    }
  }

  return L;
}

// Célula com valor e, se houver meta, barra de progresso
const cel = (v, x, mt) => {
  if (v === undefined) return '';
  const valor = x.p ? pct(v) : nf(v, x.dec ? 1 : 0);
  if (!(mt != null && mt > 0)) return valor;
  return (
    valor +
    `<small>de ${nf(mt)} · ${pct((v || 0) / mt)}</small>` +
    `<div class="bar"><i style="width:${Math.min(100, ((v || 0) / mt) * 100)}%"></i></div>`
  );
};

// Dados da Prysmian: última e próxima reunião, pendências
function prys() {
  const h = S.d;
  const r = lista('reunioes')
    .filter((x) => x.data)
    .sort((a, b) => a.data.localeCompare(b.data));
  const u = r.filter((x) => x.data <= h).pop();
  const p = r.find((x) => x.data > h);
  const pe = lista('pendencias').filter((x) => x.sit !== 'Concluída');
  return { u, p, pe, at: pe.filter(atras).length };
}

// ---------- Partes do painel ----------
function cartaoDep(a) {
  const o = dia(a.id, S.d);
  return (
    `<div class="rec">` +
    `<p><b>${a.n}</b> ${tag(...estado(a, S.d))} ${o.status ? tag(o.status, SC[o.status]) : ''}</p>` +
    `<p class="hint">${o.resp ? 'Preenchido por ' + esc(o.resp) : 'Sem preenchimento'}</p>` +
    (o.des ? `<p>${esc(o.des)}</p>` : '') +
    (o.dec ? `<p><b>Diretoria:</b> ${esc(o.dec)}</p>` : '') +
    `</div>`
  );
}

function secaoPrysmian(P) {
  const atrasadas = P.at ? ' ' + tag(P.at + ' atrasada' + (P.at > 1 ? 's' : ''), 'er') : '';
  return (
    `<section><h2>Prysmian</h2><table>` +
    `<thead><tr><th>3.1 Reunião quinzenal</th><th>Situação</th></tr></thead>` +
    `<tr><td>Última reunião</td><td>${P.u ? br(P.u.data) : '–'}</td></tr>` +
    `<tr><td>Próxima reunião</td><td>${P.p ? br(P.p.data) : '–'}</td></tr>` +
    `<tr><td>ATA enviada</td><td>${P.u ? tag(P.u.ata || 'Não', SC[P.u.ata || 'Não']) : '–'}</td></tr>` +
    `<tr><td>Pendências em aberto hoje</td><td>${P.pe.length}${atrasadas}</td></tr>` +
    `</table>` +
    P.pe.map((r) => `<div class="rec">${penCard(r)}</div>`).join('') +
    `</section>`
  );
}

function linhaTabela(x) {
  if (x.pl) {
    const prev = x.pl.prev != null ? nf(x.pl.prev, 1) + '%' : '–';
    const real = x.pl.real != null ? nf(x.pl.real, 1) + '%' : '–';
    return `<tr><td>${esc(x.l)}</td><td colspan="3">Previsto ${prev}<br>Realizado ${real}</td></tr>`;
  }

  const alvo = x.alvo != null ? `<small>meta ${nf(x.alvo, 1)}</small>` : '';
  return (
    `<tr class="${x.b ? 'b' : ''} ${x.s ? 's' : ''}">` +
    `<td>${esc(x.l)}</td>` +
    `<td>${cel(x.d, x)}</td>` +
    `<td>${cel(x.m, x, x.mm)}${alvo}</td>` +
    `<td>${cel(x.y, x, x.ma)}</td>` +
    `</tr>`
  );
}

function secaoDep(a, rec) {
  return (
    `<section><h2>${a.n}</h2><table>` +
    `<thead><tr><th style="width:44%">Indicador</th><th>Dia</th><th>Mês</th><th>Ano</th></tr></thead>` +
    linhas(a).map(linhaTabela).join('') +
    `</table>` +
    rec
      .filter((r) => r.area === a.id)
      .map((r) => `<div class="rec">${recCard(r)}</div>`)
      .join('') +
    `</section>`
  );
}

// ---------- Tela do painel ----------
function vPainel() {
  const ok = AR.filter((a) => dia(a.id, S.d).em).length;
  const P = prys();
  const rec = lista('reclamacoes').filter((r) => r.data === S.d);
  const quando = S.d === hoje() ? 'hoje' : 'em ' + br(S.d);

  const topo = `<h2 style="font-size:26px">${ok} de 5 departamentos preencheram ${quando}</h2>`;

  const acoes =
    `<div class="act">` +
    `<button class="pri" id="copia">Copiar resumo</button>` +
    `<button id="csv" ${dl ? '' : 'hidden'}>Baixar mês em CSV</button>` +
    `</div>` +
    `<textarea id="res" readonly hidden style="height:260px;margin-top:10px" aria-label="Resumo do Daily"></textarea>`;

  const cartoes = `<section>${AR.map(cartaoDep).join('')}</section>`;

  const tabelas = AR.map((a) => (a.id === 'prysmian' ? secaoPrysmian(P) : secaoDep(a, rec))).join('');

  return [topo, acoes, cartoes, tabelas].join('\n');
}

// Texto para copiar e colar (WhatsApp, e-mail)
function resumo() {
  const L = [`*Daily Operacional | ${br(S.d)}*`];

  for (const a of AR) {
    const o = dia(a.id, S.d);
    L.push('', `*${a.n}*: ${o.status || 'pendente'}${o.resp ? ' (' + o.resp + ')' : ''}`);
    if (o.des) L.push('Destaque: ' + o.des);
    if (o.dec) L.push('Diretoria: ' + o.dec);

    if (a.id === 'prysmian') {
      const P = prys();
      L.push(
        `Última reunião: ${P.u ? br(P.u.data) + ', ATA enviada: ' + (P.u.ata || 'Não') : '–'}`,
        `Próxima reunião: ${P.p ? br(P.p.data) : '–'}`,
        `Pendências em aberto: ${P.pe.length}${P.at ? ', atrasadas: ' + P.at : ''}`
      );
    } else if (o.em) {
      for (const x of linhas(a)) {
        if (x.s) continue;
        if (x.pl) {
          L.push(`${x.l}: previsto ${x.pl.prev ?? '–'}%, realizado ${x.pl.real ?? '–'}%`);
        } else {
          L.push(
            `${x.l}: ${x.p ? pct(x.d) : nf(x.d, 1)} | mês ${x.p ? pct(x.m) : nf(x.m, 1)}${x.mm ? ' de ' + nf(x.mm) : ''}`
          );
        }
      }
    }
  }

  return L.join('\n');
}

// Arquivo CSV do mês (separado por ponto e vírgula, para o Excel)
function csv() {
  const q = (s) => {
    s = String(s ?? '');
    if (/^[=+\-@]/.test(s) && isNaN(+s)) s = "'" + s; // evita fórmulas no Excel
    return '"' + s.replace(/"/g, '""') + '"';
  };

  const R = [['Data', 'Departamento', 'Responsável', 'Status', 'Indicador', 'Detalhe', 'Valor']];

  for (const a of AR) {
    cada(a.id, im(), mes() + '-31', (o, d) => {
      const h = [br(d), a.n, o.resp, o.status];
      if (o.des) R.push([...h, 'Destaque do dia', o.des, '']);
      if (o.dec) R.push([...h, 'Decisão ou apoio da diretoria', o.dec, '']);
      if (!a.f.length && !o.des && !o.dec) R.push([...h, '', '', '']);

      for (const f of a.f) {
        if (f.t === 'g') {
          for (const k in o) {
            if (k.startsWith(f.k + '.') && o[k] != null) {
              R.push([...h, f.l, DB.itens[k.slice(f.k.length + 1)]?.nome || '', o[k]]);
            }
          }
        } else if (o[f.k] != null) {
          R.push([...h, f.l, '', mostra(o[f.k])]);
        }
      }
    });
  }

  for (const r of lista('reclamacoes').filter((r) => mes(r.data) === mes())) {
    R.push([
      br(r.data),
      AR.find((a) => a.id === r.area)?.n,
      '',
      r.sit,
      'Reclamação: ' + r.cli,
      r.txt + (r.prov ? ' | Providência: ' + r.prov : ''),
      1,
    ]);
  }

  return '\ufeff' + R.map((l) => l.map(q).join(';')).join('\r\n');
}
